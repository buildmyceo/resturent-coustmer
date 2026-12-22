import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

const CRAVING_BUFFER_METERS = 100;
const DEFAULT_APP_ORIGIN = 'https://qr.order.restaurant.ceovaai.com';

export interface CravingGeofencePayload {
  restaurantId: string;
  restaurantName: string;
  slug: string;
  latitude: number;
  longitude: number;
  qrRadiusMeters: number;
  cravingRadiusMeters: number;
  orderCount: number;
  topDishName: string | null;
  latestDishName: string | null;
  recommendedDishName: string | null;
  dishImageUrl: string | null;
  restaurantImageUrl: string | null;
  title: string;
  body: string;
  orderUrl: string;
  directionUrl: string;
}

function normalizeImageUrl(raw?: string | null): string | null {
  const s = String(raw || '').trim();
  if (!s) return null;
  if (s.startsWith('http://') || s.startsWith('https://') || s.startsWith('/')) return s;
  return null;
}

function buildCravingCopy(
  restName: string,
  dishName: string | null,
  dishQty: number
): { title: string; body: string } {
  const hour = new Date().getHours();
  const mealHint =
    hour >= 6 && hour < 11
      ? 'Start your morning right'
      : hour >= 11 && hour < 15
      ? 'Lunchtime cravings hit different'
      : hour >= 15 && hour < 19
      ? 'Perfect timing for a quick treat'
      : 'Make tonight delicious';

  if (dishName && dishQty >= 2) {
    return {
      title: `Your fave ${dishName} is calling!`,
      body: `${mealHint} — you're right near ${restName}. You've loved ${dishName} ${dishQty}× before. Ready to reorder?`,
    };
  }
  if (dishName) {
    return {
      title: `Round 2 of ${dishName}?`,
      body: `${mealHint} — passing by ${restName}? ${dishName} is hot, fresh, and just a tap away.`,
    };
  }
  return {
    title: `Hungry near ${restName}?`,
    body: `${mealHint} — you're just around the corner! Tap to explore the menu and order fresh.`,
  };
}

function parseFooterGeofence(footer?: string | null): {
  latitude?: number;
  longitude?: number;
  radiusMeters?: number;
} | null {
  if (!footer) return null;
  const match = footer.match(/<!--ZOVO_GEOFENCE_CONFIG:([\s\S]*?)-->/);
  if (!match?.[1]) return null;
  try {
    const parsed = JSON.parse(match[1]);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const orderIdsParam = searchParams.get('orderIds');

    const authClient = await createServerSupabaseClient();
    const {
      data: { user },
    } = await authClient.auth.getUser();

    const userEmail = user?.email?.toLowerCase() || null;
    const localOrderIds = orderIdsParam
      ? orderIdsParam
          .split(',')
          .map((s) => s.trim())
          .filter((s) => /^[0-9a-f-]{8,}$/i.test(s))
          .slice(0, 40)
      : [];

    if (!userEmail && localOrderIds.length === 0) {
      return NextResponse.json({
        success: true,
        cravingAlertsEnabled: user?.user_metadata?.craving_alerts_enabled !== false,
        geofences: [],
      });
    }

    const admin = createAdminClient();
    const orFilters: string[] = [];
    // Strictly match authenticated email (1 phone can belong to multiple emails)
    if (userEmail) {
      orFilters.push(`customer_email.ilike.${userEmail}`);
    }
    if (localOrderIds.length > 0) {
      orFilters.push(`id.in.(${localOrderIds.join(',')})`);
    }

    const { data: orders, error: ordersErr } = await admin
      .from('orders')
      .select(
        'id, restaurant_id, status, order_number, created_at, total_amount, order_items(dish_id, dish_name, quantity, unit_price)'
      )
      .or(orFilters.join(','))
      .order('created_at', { ascending: false })
      .limit(120);

    if (ordersErr) {
      return NextResponse.json({ success: false, error: ordersErr.message }, { status: 500 });
    }

    const validOrders = (orders || []).filter(
      (o: any) =>
        o?.restaurant_id &&
        o.status !== 'pending_payment' &&
        o.status !== 'cancelled' &&
        !String(o.order_number || '').startsWith('ORD_STATE-') &&
        !String(o.order_number || '').startsWith('CALL-') &&
        !String(o.order_number || '').startsWith('SR_STATE-')
    );

    if (validOrders.length === 0) {
      return NextResponse.json({
        success: true,
        cravingAlertsEnabled: user?.user_metadata?.craving_alerts_enabled !== false,
        geofences: [],
      });
    }

    // Group order history per restaurant (only restaurants ordered from at least once)
    const restStats = new Map<
      string,
      {
        orderCount: number;
        latestDishName: string | null;
        latestDishId: string | null;
        dishCounts: Map<string, { qty: number; value: number; name: string; dishId: string | null }>;
      }
    >();

    for (const ord of validOrders) {
      const rid = String(ord.restaurant_id);
      let entry = restStats.get(rid);
      if (!entry) {
        entry = {
          orderCount: 0,
          latestDishName: null,
          latestDishId: null,
          dishCounts: new Map(),
        };
        restStats.set(rid, entry);
      }
      entry.orderCount += 1;

      const items = Array.isArray(ord.order_items) ? ord.order_items : [];
      for (const item of items) {
        const rawName = String(item?.dish_name || '').trim();
        if (!rawName) continue;
        const dishId = item?.dish_id ? String(item.dish_id) : null;
        const qty = Math.max(1, Number(item?.quantity || 1));
        const unitPrice = Math.max(0, Number(item?.unit_price || 0));
        if (!entry.latestDishName) {
          entry.latestDishName = rawName;
          entry.latestDishId = dishId;
        }
        const key = rawName.toLowerCase();
        const prev = entry.dishCounts.get(key) || { qty: 0, value: 0, name: rawName, dishId };
        prev.qty += qty;
        prev.value += qty * unitPrice;
        if (!prev.dishId && dishId) prev.dishId = dishId;
        entry.dishCounts.set(key, prev);
      }
    }

    const restaurantIds = Array.from(restStats.keys()).slice(0, 50);

    const [{ data: restaurants }, { data: settingsRows }, { data: dishRows }] = await Promise.all([
      admin
        .from('restaurants')
        .select('id, name, slug, logo_url, cover_image_url, latitude, longitude, status')
        .in('id', restaurantIds),
      admin
        .from('restaurant_settings')
        .select('restaurant_id, geofence_radius_meters, receipt_footer')
        .in('restaurant_id', restaurantIds),
      admin
        .from('dishes')
        .select('id, restaurant_id, name, image_url')
        .in('restaurant_id', restaurantIds),
    ]);

    const dishImageById = new Map<string, string>();
    const dishImageByRestAndName = new Map<string, string>();
    for (const d of dishRows || []) {
      const img = normalizeImageUrl((d as any).image_url);
      if (!img) continue;
      dishImageById.set(String(d.id), img);
      const restKey = `${String(d.restaurant_id)}::${String(d.name || '').trim().toLowerCase()}`;
      if (!dishImageByRestAndName.has(restKey)) {
        dishImageByRestAndName.set(restKey, img);
      }
    }

    const settingsMap = new Map<string, any>();
    for (const row of settingsRows || []) {
      settingsMap.set(String(row.restaurant_id), row);
    }

    const origin = (process.env.NEXT_PUBLIC_APP_URL || DEFAULT_APP_ORIGIN).replace(/\/+$/, '');
    const geofences: CravingGeofencePayload[] = [];

    for (const rest of restaurants || []) {
      if (rest.status === 'inactive' || rest.status === 'suspended') continue;
      const rid = String(rest.id);
      const stats = restStats.get(rid);
      if (!stats || stats.orderCount < 1) continue;

      const settings = settingsMap.get(rid);
      const footerGeo = parseFooterGeofence(settings?.receipt_footer);

      const lat =
        typeof rest.latitude === 'number'
          ? rest.latitude
          : typeof footerGeo?.latitude === 'number'
          ? footerGeo.latitude
          : null;
      const lng =
        typeof rest.longitude === 'number'
          ? rest.longitude
          : typeof footerGeo?.longitude === 'number'
          ? footerGeo.longitude
          : null;

      if (lat === null || lng === null || Number.isNaN(lat) || Number.isNaN(lng)) continue;

      const rawQrRadius = Number(
        settings?.geofence_radius_meters ?? footerGeo?.radiusMeters ?? 50
      );
      const qrRadiusMeters = Math.min(200, Math.max(10, Number.isFinite(rawQrRadius) ? rawQrRadius : 50));
      const cravingRadiusMeters = qrRadiusMeters + CRAVING_BUFFER_METERS;

      // Highest-ordered dish (most qty, tie-break by spend)
      let topDish: { qty: number; value: number; name: string; dishId: string | null } | null = null;
      for (const dish of stats.dishCounts.values()) {
        if (
          !topDish ||
          dish.qty > topDish.qty ||
          (dish.qty === topDish.qty && dish.value > topDish.value)
        ) {
          topDish = dish;
        }
      }

      const topDishName = topDish?.name || stats.latestDishName || null;
      const latestDishName = stats.latestDishName || topDishName || null;
      const pickTop = Boolean(topDish && topDish.qty >= 2);
      const recommendedDishName = pickTop ? topDish!.name : latestDishName || topDishName;
      const recommendedDishId = pickTop ? topDish!.dishId : stats.latestDishId || topDish?.dishId || null;
      const recommendedDishQty = recommendedDishName
        ? stats.dishCounts.get(recommendedDishName.toLowerCase())?.qty || 1
        : 0;

      const dishImageUrl =
        (recommendedDishId && dishImageById.get(recommendedDishId)) ||
        (recommendedDishName &&
          dishImageByRestAndName.get(`${rid}::${recommendedDishName.trim().toLowerCase()}`)) ||
        null;
      const restaurantImageUrl =
        normalizeImageUrl((rest as any).cover_image_url) ||
        normalizeImageUrl((rest as any).logo_url) ||
        null;

      const restName = String(rest.name || 'your favorite restaurant');
      const slug = String(rest.slug || '');
      const { title, body } = buildCravingCopy(restName, recommendedDishName, recommendedDishQty);

      geofences.push({
        restaurantId: rid,
        restaurantName: restName,
        slug,
        latitude: lat,
        longitude: lng,
        qrRadiusMeters,
        cravingRadiusMeters,
        orderCount: stats.orderCount,
        topDishName,
        latestDishName,
        recommendedDishName,
        dishImageUrl,
        restaurantImageUrl,
        title,
        body,
        orderUrl: slug ? `${origin}/store/${encodeURIComponent(slug)}` : `${origin}/`,
        directionUrl: `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`,
      });
    }

    return NextResponse.json({
      success: true,
      cravingAlertsEnabled: user?.user_metadata?.craving_alerts_enabled !== false,
      geofences,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to compute craving geofences' },
      { status: 500 }
    );
  }
}
