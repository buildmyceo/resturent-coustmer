import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { createRazorpayOrder, buildRouteTransfers, calculateRazorpayPlatformFee } from '@/lib/razorpay';
import { isValidPhone, isValidEmail, normalizePhone, normalizeEmail } from '@/lib/validation/customer';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      restaurantId,
      bookingDate,
      bookingTime,
      slotStartAt,
      partySize,
      tableId,
      customerName,
      customerPhone,
      customerEmail,
      specialRequests,
      notes,
      guestToken,
      preorderItems,
    } = body;

    const resolvedSlotStartAt =
      slotStartAt || (bookingDate && bookingTime ? new Date(`${bookingDate}T${bookingTime}:00+05:30`).toISOString() : '');
    const resolvedRequests = specialRequests || notes || null;

    if (!restaurantId || !bookingDate || !resolvedSlotStartAt || !partySize) {
      return NextResponse.json({ success: false, error: 'Missing required booking fields' }, { status: 400 });
    }

    if (!customerName || !String(customerName).trim()) {
      return NextResponse.json({ success: false, error: 'Customer name is required' }, { status: 400 });
    }
    if (!isValidPhone(customerPhone)) {
      return NextResponse.json({ success: false, error: 'Please enter a valid 10–15 digit phone number' }, { status: 400 });
    }
    if (!isValidEmail(customerEmail)) {
      return NextResponse.json({ success: false, error: 'Please enter a valid email address' }, { status: 400 });
    }

    const admin = createAdminClient();
    const { data: enabled } = await admin.rpc('is_restaurant_ordering_enabled', {
      p_restaurant_id: restaurantId,
    });
    if (!enabled) {
      return NextResponse.json(
        { success: false, error: 'Restaurant is currently not accepting online bookings.' },
        { status: 403 }
      );
    }

    const normPhone = normalizePhone(customerPhone);
    const normEmail = normalizeEmail(customerEmail);

    const { data: holdRes, error: holdErr } = await admin.rpc('create_booking_hold', {
      p_restaurant_id: restaurantId,
      p_booking_date: bookingDate,
      p_slot_start_at: resolvedSlotStartAt,
      p_party_size: Number(partySize),
      p_customer_name: String(customerName).trim(),
      p_customer_phone: normPhone,
      p_customer_email: normEmail,
      p_table_id: tableId || null,
      p_special_requests: resolvedRequests,
      p_guest_token: guestToken || null,
    });

    if (holdErr || !holdRes?.success) {
      return NextResponse.json(
        { success: false, error: holdErr?.message || holdRes?.error || 'Slot unavailable' },
        { status: 409 }
      );
    }

    const { data: settings } = await admin
      .from('restaurant_settings')
      .select('razorpay_settlement_mode, razorpay_linked_account_id, platform_commission_bps, dine_in_food_payment_mode')
      .eq('restaurant_id', restaurantId)
      .maybeSingle();

    const foodPaymentMode = (settings?.dine_in_food_payment_mode as 'none' | 'half' | 'full') || 'none';
    let verifiedPreorderItems: Array<{ menuItemId: string; name: string; price: number; quantity: number }> = [];
    let preorderFoodTotal = 0;

    if (Array.isArray(preorderItems) && preorderItems.length > 0) {
      const itemIds = preorderItems.map((i: any) => i.menuItemId).filter(Boolean);
      if (itemIds.length > 0) {
        const { data: dbItems } = await admin
          .from('menu_items')
          .select('id, name, price')
          .eq('restaurant_id', restaurantId)
          .in('id', itemIds);
        const itemMap = new Map((dbItems || []).map((m: any) => [m.id, m]));
        for (const reqItem of preorderItems) {
          const dbItem: any = itemMap.get(reqItem.menuItemId);
          const qty = Math.max(1, Math.min(50, Number(reqItem.quantity || 1)));
          if (dbItem) {
            const unitPrice = Number(dbItem.price || 0);
            preorderFoodTotal += unitPrice * qty;
            verifiedPreorderItems.push({
              menuItemId: dbItem.id,
              name: dbItem.name,
              price: unitPrice,
              quantity: qty,
            });
          }
        }
        preorderFoodTotal = Number(preorderFoodTotal.toFixed(2));
      }
    }

    if (verifiedPreorderItems.length > 0) {
      await admin
        .from('table_bookings')
        .update({
          preorder_items: verifiedPreorderItems,
          preorder_food_total: preorderFoodTotal,
          preorder_payment_mode: foodPaymentMode,
        })
        .eq('id', holdRes.booking_id);
    }

    const foodPayable =
      verifiedPreorderItems.length === 0 || foodPaymentMode === 'none'
        ? 0
        : foodPaymentMode === 'half'
        ? Number((preorderFoodTotal * 0.5).toFixed(2))
        : preorderFoodTotal;

    const feeAmount = Number((Number(holdRes.booking_fee_amount || 0) + foodPayable).toFixed(2));
    if (feeAmount > 0) {

      const feeBreakdown = calculateRazorpayPlatformFee(feeAmount);
      const amountPaise = feeBreakdown.totalAmountPaise;
      const transfers = buildRouteTransfers({
        settlementMode: settings?.razorpay_settlement_mode,
        linkedAccountId: settings?.razorpay_linked_account_id,
        commissionBps: settings?.platform_commission_bps,
        amountPaise: feeBreakdown.baseAmountPaise,
        restaurantId,
        entityId: holdRes.booking_id,
        onHold: true,
      });

      const { order: rzpOrder, keyId } = await createRazorpayOrder({
        amountPaise,
        currency: 'INR',
        receipt: holdRes.booking_code,
        notes: {
          purpose: 'table_booking',
          booking_id: holdRes.booking_id,
          restaurant_id: restaurantId,
          base_amount: String(feeBreakdown.baseAmount),
          platform_fee: String(feeBreakdown.platformFee),
        },
        transfers,
      });

      await admin
        .from('table_bookings')
        .update({ razorpay_order_id: rzpOrder.id })
        .eq('id', holdRes.booking_id);

      return NextResponse.json({
        success: true,
        requiresPayment: true,
        booking: holdRes,
        razorpay: {
          keyId,
          orderId: rzpOrder.id,
          amountPaise,
          currency: 'INR',
        },
      });
    }

    try {
      const ch = admin.channel(`restaurant:${restaurantId}`);
      await ch.subscribe();
      await ch.send({ type: 'broadcast', event: 'BOOKING_CREATED', payload: holdRes });
      admin.removeChannel(ch);
    } catch {}

    return NextResponse.json({
      success: true,
      requiresPayment: false,
      booking: holdRes,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Booking failed' }, { status: 500 });
  }
}
