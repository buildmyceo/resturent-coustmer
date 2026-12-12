import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const authClient = await createServerSupabaseClient();
    const {
      data: { user },
    } = await authClient.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: true, notifications: [], unreadCount: 0 });
    }

    const admin = createAdminClient();
    const filters = [`user_id.eq.${user.id}`];
    if (user.email) {
      filters.push(`customer_email.ilike.${user.email.toLowerCase()}`);
    }

    const { data, error } = await admin
      .from('customer_notifications')
      .select('*')
      .or(filters.join(','))
      .order('created_at', { ascending: false })
      .limit(30);

    if (error) {
      if (error.code === '42P01' || error.code === 'PGRST205') {
        return NextResponse.json({ success: true, notifications: [], unreadCount: 0 });
      }
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    const list = data || [];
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
      const { error } = await admin
        .from('customer_notifications')
        .update({ read: true })
        .or(filters.join(','))
        .eq('read', false);
      if (error) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
      }
    } else if (id) {
      const { error } = await admin
        .from('customer_notifications')
        .update({ read: true })
        .eq('id', id)
        .or(filters.join(','));
      if (error) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
      }
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to update notification' },
      { status: 500 }
    );
  }
}
