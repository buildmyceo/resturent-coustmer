import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createClient as createDirectClient } from '@supabase/supabase-js';
import { checkIsRestaurantOpen } from '@/lib/schedule';

export const dynamic = 'force-dynamic';

function getAdminClient() {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (serviceKey) {
    return createDirectClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://uxnswzyljpwenpinxqee.supabase.co',
      serviceKey
    );
  }
  return null;
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const latParam = searchParams.get('lat');
    const lngParam = searchParams.get('lng');
    const q = (searchParams.get('q') || '').trim().toLowerCase();

    const userLat = latParam !== null && latParam !== '' ? Number(latParam) : null;
    const userLng = lngParam !== null && lngParam !== '' ? Number(lngParam) : null;
    const hasCoords =
      userLat !== null &&
      userLng !== null &&
      Number.isFinite(userLat) &&
      Number.isFinite(userLng);

    if (!hasCoords) {
      return NextResponse.json({
        success: true,
        restaurants: [],
        hasCoords: false,
        requiresLocation: true,
      });
    }

    const supabase = getAdminClient() || (await createServerSupabaseClient());

    const { data: rows, error } = await supabase
      .from('restaurants')
      .select(
        'id, name, slug, restaurant_type, logo_url, cover_image_url, city, state, address, latitude, longitude, timezone, status, deleted_at, restaurant_settings(delivery_radius_km, delivery_enabled, booking_enabled, dine_in_menu_enabled, receipt_footer, opening_hours, timezone)'
      )
      .eq('status', 'active')
      .is('deleted_at', null)
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    const restaurantIds = (rows || []).map((r: any) => r.id);
    const pausedIds = new Set<string>();
    if (restaurantIds.length > 0) {
      const { data: creditRows } = await supabase
        .from('restaurant_credits')
        .select('restaurant_id, balance')
        .in('restaurant_id', restaurantIds);
      for (const c of creditRows || []) {
        if (c.balance !== null && c.balance !== undefined && Number(c.balance) <= 0) {
          pausedIds.add(c.restaurant_id);
        }
      }
    }

    const mapped = (rows || [])
      .filter((r: any) => !pausedIds.has(r.id))
      .map((r: any) => {
        const settings = Array.isArray(r.restaurant_settings)
          ? r.restaurant_settings[0]
          : r.restaurant_settings;

        const resolvedTimezone =
          (r.timezone && r.timezone !== 'UTC' ? r.timezone : null) ||
          (settings?.timezone && settings.timezone !== 'UTC' ? settings.timezone : null) ||
          'Asia/Kolkata';
        const openCheck = checkIsRestaurantOpen(settings?.opening_hours, resolvedTimezone);
        const isOnline = r.status === 'active' && openCheck.isOpen;
        const deliveryEnabled = Boolean(settings?.delivery_enabled);
        const dineInEnabled = settings?.dine_in_menu_enabled !== false;
        const bookingEnabled = Boolean(settings?.booking_enabled);

        const parseCoord = (val: unknown): number | null => {
          if (val === null || val === undefined || val === '') return null;
          const n = Number(val);
          return Number.isFinite(n) && n !== 0 ? n : null;
        };

        let restLat = parseCoord(r.latitude);
        let restLng = parseCoord(r.longitude);
        if ((restLat === null || restLng === null) && settings?.receipt_footer) {
          const geoMatch = String(settings.receipt_footer).match(/<!--ZOVO_GEOFENCE_CONFIG:([\s\S]*?)-->/);
          if (geoMatch?.[1]) {
            try {
              const parsed = JSON.parse(geoMatch[1]);
              if (restLat === null) restLat = parseCoord(parsed?.latitude ?? parsed?.lat);
              if (restLng === null) restLng = parseCoord(parsed?.longitude ?? parsed?.lng);
            } catch {}
          }
        }

        const rawRadius =
          settings?.delivery_radius_km !== null && settings?.delivery_radius_km !== undefined
            ? Number(settings.delivery_radius_km)
            : NaN;
        const deliveryRadiusKm = Number.isFinite(rawRadius) && rawRadius > 0 ? rawRadius : 10;

        let distanceKm: number | null = null;
        let inArea = false;

        if (
          hasCoords &&
          restLat !== null &&
          restLng !== null &&
          Number.isFinite(restLat) &&
          Number.isFinite(restLng)
        ) {
          distanceKm = Number(haversineKm(userLat!, userLng!, restLat, restLng).toFixed(2));
          inArea = distanceKm <= deliveryRadiusKm;
        }

        return {
          id: r.id,
          name: r.name,
          slug: r.slug,
          restaurantType: r.restaurant_type || 'Restaurant',
          logoUrl: r.logo_url || null,
          coverUrl: r.cover_image_url || null,
          city: r.city || '',
          state: r.state || '',
          address: r.address || '',
          isOnline,
          distanceKm,
          inArea,
          deliveryEnabled,
          dineInEnabled,
          bookingEnabled,
        };
      })
      .filter((r) => r.deliveryEnabled)
      .filter((r) => {
        if (!q) return true;
        return (
          r.name.toLowerCase().includes(q) ||
          r.city.toLowerCase().includes(q) ||
          r.address.toLowerCase().includes(q) ||
          r.restaurantType.toLowerCase().includes(q)
        );
      })
      .filter((r) => r.distanceKm !== null && r.inArea)
      .sort((a, b) => {
        if (a.isOnline !== b.isOnline) return a.isOnline ? -1 : 1;
        if (a.distanceKm !== null && b.distanceKm !== null) return a.distanceKm - b.distanceKm;
        if (a.distanceKm !== null) return -1;
        if (b.distanceKm !== null) return 1;
        return a.name.localeCompare(b.name);
      });

    return NextResponse.json({
      success: true,
      restaurants: mapped,
      hasCoords,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to load nearby restaurants' },
      { status: 500 }
    );
  }
}
