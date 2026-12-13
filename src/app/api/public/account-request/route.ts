import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://uxnswzyljpwenpinxqee.supabase.co';
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

const PORTAL_KEY = 'customer' as const;
const PORTAL_LABEL = 'Ceova Customer Portal';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const requestType = body.requestType === 'share_data' ? 'share_data' : body.requestType === 'delete_account' ? 'delete_account' : null;
    const fullName = String(body.fullName || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const phone = body.phone ? String(body.phone).trim() : null;
    const restaurantName = body.restaurantName ? String(body.restaurantName).trim() : null;
    const reason = body.reason ? String(body.reason).trim() : null;

    if (!requestType) {
      return NextResponse.json(
        { success: false, error: 'Please select Delete Account or Share Account Details.' },
        { status: 400 }
      );
    }

    if (!fullName || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { success: false, error: 'Please provide your full name and a valid registered email address.' },
        { status: 400 }
      );
    }

    if (email === 'tester@ceovaai.com') {
      return NextResponse.json(
        {
          success: false,
          error: 'Tester (tester@ceovaai.com) is a read-only demo sandbox with no stored database records.',
        },
        { status: 400 }
      );
    }

    const admin = getAdminClient();

    const { data: primaryData, error: primaryErr } = await admin
      .from('account_data_requests')
      .insert({
        portal: PORTAL_KEY,
        request_type: requestType,
        full_name: fullName,
        email,
        phone,
        restaurant_name: restaurantName,
        reason,
        status: 'open',
      })
      .select('id')
      .single();

    if (!primaryErr && primaryData?.id) {
      return NextResponse.json({ success: true, requestId: primaryData.id });
    }

    const errMsg = String(primaryErr?.message || '');
    const tableMissing =
      primaryErr?.code === '42P01' ||
      errMsg.includes('does not exist') ||
      errMsg.includes('Could not find the table');

    if (!tableMissing && primaryErr) {
      return NextResponse.json({ success: false, error: primaryErr.message }, { status: 500 });
    }

    const actionLabel =
      requestType === 'delete_account' ? 'Delete My Account' : 'Share All Account Details';
    const structuredSubject = `[DATA_REQUEST|portal=${PORTAL_KEY}|type=${requestType}] ${actionLabel} (${PORTAL_LABEL})`;
    const structuredMessage = [
      `Portal: ${PORTAL_LABEL} (${PORTAL_KEY})`,
      `Request Type: ${actionLabel}`,
      restaurantName ? `Restaurant / Order Reference: ${restaurantName}` : null,
      reason ? `Reason / Notes: ${reason}` : 'Reason / Notes: Not provided',
    ]
      .filter(Boolean)
      .join('\n');

    const { data: fallbackData, error: fallbackErr } = await admin
      .from('support_tickets')
      .insert({
        source: 'apply',
        restaurant_name: restaurantName,
        user_name: fullName,
        user_email: email,
        user_phone: phone,
        subject: structuredSubject,
        message: structuredMessage,
        status: 'open',
      })
      .select('id')
      .single();

    if (fallbackErr) {
      return NextResponse.json({ success: false, error: fallbackErr.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, requestId: fallbackData?.id });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to submit request.' },
      { status: 500 }
    );
  }
}
