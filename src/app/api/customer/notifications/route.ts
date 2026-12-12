import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const clientLocation = (searchParams.get('location') || '').trim().toLowerCase();

    const authClient = await createServerSupabaseClient();
    const {
      data: { user },
    } = await authClient.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: true, notifications: [], unreadCount: 0 });
    }

    const admin = createAdminClient();
    const filters = [
      `user_id.eq.${user.id}`,
      'and(user_id.is.null,customer_email.is.null)',
    ];
    if (user.email) {
      filters.push(`customer_email.ilike.${user.email.toLowerCase()}`);
    }

    const { data, error } = await admin
      .from('customer_notifications')
      .select('*')
      .or(filters.join(','))
      .order('created_at', { ascending: false })
      .limit(40);

    if (error) {
      if (error.code === '42P01' || error.code === 'PGRST205') {
        return NextResponse.json({ success: true, notifications: [], unreadCount: 0 });
      }
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    // Build customer's location text from query param + Supabase user_metadata
    const meta = user.user_metadata || {};
    const locationParts = [
      clientLocation,
      String(meta.default_address || ''),
      String(meta.state || ''),
      String(meta.city || ''),
      ...(Array.isArray(meta.saved_addresses)
        ? meta.saved_addresses.map((sa: any) => `${sa?.address || ''} ${sa?.state || ''} ${sa?.city || ''}`)
        : []),
    ];
    const combinedLocation = locationParts.join(' ').toLowerCase();

    const list = (data || []).filter((n: any) => {
      // Personal notifications always show
      if (n.user_id || n.customer_email) return true;
      // Broadcast notifications: check state/city region if set
      const nState = String(n.state || '').trim().toLowerCase();
      const nCity = String(n.city || '').trim().toLowerCase();
      if (!nState && !nCity) return true; // All Regions
      if (nState && !combinedLocation.includes(nState)) return false;
      if (nCity && !combinedLocation.includes(nCity)) return false;
      return true;
    });

    const unreadCount = list.filter((n: any) => !n.read).length;

    return NextResponse.json({
      success: true,
      notifications: list,
      unreadCount,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to load notifications' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const authClient = await createServerSupabaseClient();
    const {
      data: { user },
    } = await authClient.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const { id, markAll } = body as { id?: string; markAll?: boolean };
    const admin = createAdminClient();

    const filters = [`user_id.eq.${user.id}`];
    if (user.email) {
      filters.push(`customer_email.ilike.${user.email.toLowerCase()}`);
    }

    if (markAll) {
      await admin
        .from('customer_notifications')
        .update({ read: true })
        .or(filters.join(','))
        .eq('read', false);
    } else if (id) {
      await admin
        .from('customer_notifications')
        .update({ read: true })
        .eq('id', id)
        .or(filters.join(','));
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to update notification' },
      { status: 500 }
    );
  }
}
