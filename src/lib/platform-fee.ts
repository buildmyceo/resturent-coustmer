import { SupabaseClient } from '@supabase/supabase-js';

export const PLATFORM_FEE_RATES = {
  online_order: 3, // 3% on online delivery orders (Razorpay or COD)
  qr_online: 3, // 3% when QR / dine-in order is paid online via Razorpay
  qr_offline: 1, // 1% when QR / dine-in order is paid at counter / cash
  staff_dine_in: 1, // 1% on staff/waiter POS dine-in orders
} as const;

export const PER_ORDER_CREDIT_FEE = 0.25;

export type PlatformFeeBillingType =
  | 'platform_fee_online_cod'
  | 'platform_fee_qr_offline'
  | 'platform_fee_dine_in'
  | 'per_order_fee';

export function computePlatformFee(baseAmountInr: number, feePercent: number) {
  const baseAmount = Math.max(0, Number(baseAmountInr.toFixed(2)));
  const platformFee = Number(((baseAmount * feePercent) / 100).toFixed(2));
  const totalAmount = Number((baseAmount + platformFee).toFixed(2));
  const baseAmountPaise = Math.round(baseAmount * 100);
  const platformFeePaise = Math.round(platformFee * 100);
  const totalAmountPaise = baseAmountPaise + platformFeePaise;
  return {
    feePercent,
    baseAmount,
    platformFee,
    totalAmount,
    baseAmountPaise,
    platformFeePaise,
    totalAmountPaise,
  };
}

export async function deductPlatformFeeCredits(
  admin: SupabaseClient,
  params: {
    restaurantId: string;
    feeAmountInr: number;
    feePercent: number;
    billingType: PlatformFeeBillingType;
    label: string;
    referenceId: string;
    idempotencyKey: string;
    billAmount: number;
    orderNumber?: string | null;
    paymentMethod?: string | null;
  }
): Promise<{ ok: boolean; deducted: number; balanceAfter?: number; alreadyProcessed?: boolean }> {
  const feeInr = Number(Number(params.feeAmountInr || 0).toFixed(2));
  if (!params.restaurantId || feeInr <= 0) {
    return { ok: true, deducted: 0 };
  }

  try {
    const { data: existingLedger } = await admin
      .from('credit_ledger')
      .select('id, amount, balance_after')
      .eq('idempotency_key', params.idempotencyKey)
      .maybeSingle();

    if (existingLedger) {
      return {
        ok: true,
        deducted: Math.abs(Number(existingLedger.amount || 0)),
        balanceAfter: Number(existingLedger.balance_after || 0),
        alreadyProcessed: true,
      };
    }

    const nowIso = new Date().toISOString();
    await admin
      .from('credit_balances')
      .upsert(
        { restaurant_id: params.restaurantId, balance: 0, updated_at: nowIso },
        { onConflict: 'restaurant_id', ignoreDuplicates: true }
      );

    const { data: balRow } = await admin
      .from('credit_balances')
      .select('balance')
      .eq('restaurant_id', params.restaurantId)
      .maybeSingle();

    const prevBalance = Number(balRow?.balance ?? 0);
    const deducted = Number(feeInr.toFixed(4));
    const newBalance = Math.max(0, Number((prevBalance - deducted).toFixed(4)));

    const { error: ledgerErr } = await admin.from('credit_ledger').insert({
      restaurant_id: params.restaurantId,
      amount: -deducted,
      type: 'usage',
      feature: 'order',
      reference_id: params.referenceId,
      idempotency_key: params.idempotencyKey,
      balance_after: newBalance,
      metadata: {
        billing_type: params.billingType,
        label: params.label,
        order_number: params.orderNumber || null,
        fee_percent: params.feePercent,
        bill_amount: Number(params.billAmount.toFixed(2)),
        fee_inr: feeInr,
        payment_method: params.paymentMethod || 'offline',
      },
      created_at: nowIso,
    });

    if (ledgerErr) {
      if (ledgerErr.code === '23505') {
        return { ok: true, deducted: feeInr, alreadyProcessed: true };
      }
      console.warn('[platform-fee] ledger insert failed:', ledgerErr.message);
      return { ok: false, deducted: 0 };
    }

    await admin
      .from('credit_balances')
      .update({ balance: newBalance, updated_at: nowIso })
      .eq('restaurant_id', params.restaurantId);

    return { ok: true, deducted: feeInr, balanceAfter: newBalance };
  } catch (err: any) {
    console.warn('[platform-fee] deduct error:', err?.message || err);
    return { ok: false, deducted: 0 };
  }
}

export async function deductPerOrderFeeCredits(
  admin: SupabaseClient,
  params: {
    restaurantId: string;
    orderId: string;
    billAmount: number;
    orderNumber?: string | null;
    paymentMethod?: string | null;
    orderType?: string | null;
  }
) {
  return deductPlatformFeeCredits(admin, {
    restaurantId: params.restaurantId,
    feeAmountInr: PER_ORDER_CREDIT_FEE,
    feePercent: 0,
    billingType: 'per_order_fee',
    label: `Per-Order Fee (${PER_ORDER_CREDIT_FEE} Credits)`,
    referenceId: params.orderId,
    idempotencyKey: `order_fee:order:${params.orderId}`,
    billAmount: Number(params.billAmount || 0),
    orderNumber: params.orderNumber,
    paymentMethod: params.paymentMethod || params.orderType || 'order',
  });
}

async function refundLedgerEntryByKey(
  admin: SupabaseClient,
  params: {
    restaurantId: string;
    orderId: string;
    deductKey: string;
    refundKey: string;
    billingType: string;
    label: string;
    orderNumber?: string | null;
  }
): Promise<{ ok: boolean; refunded: number }> {
  if (!params.restaurantId || !params.orderId) return { ok: true, refunded: 0 };

  try {
    const [{ data: origEntry }, { data: existingRefund }] = await Promise.all([
      admin
        .from('credit_ledger')
        .select('id, amount, metadata')
        .eq('idempotency_key', params.deductKey)
        .maybeSingle(),
      admin
        .from('credit_ledger')
        .select('id, amount')
        .eq('idempotency_key', params.refundKey)
        .maybeSingle(),
    ]);

    if (!origEntry || Number(origEntry.amount || 0) >= 0 || existingRefund) {
      return { ok: true, refunded: 0 };
    }

    const refundAmount = Math.abs(Number(origEntry.amount || 0));
    if (refundAmount <= 0) return { ok: true, refunded: 0 };

    const nowIso = new Date().toISOString();
    const { data: balRow } = await admin
      .from('credit_balances')
      .select('balance')
      .eq('restaurant_id', params.restaurantId)
      .maybeSingle();

    const prevBalance = Number(balRow?.balance ?? 0);
    const newBalance = Number((prevBalance + refundAmount).toFixed(4));

    const { error: refundErr } = await admin.from('credit_ledger').insert({
      restaurant_id: params.restaurantId,
      amount: refundAmount,
      type: 'refund',
      feature: 'order',
      reference_id: params.orderId,
      idempotency_key: params.refundKey,
      balance_after: newBalance,
      metadata: {
        billing_type: params.billingType,
        label: params.label,
        order_number: params.orderNumber || (origEntry.metadata as any)?.order_number || null,
        original_ledger_id: origEntry.id,
        fee_inr: refundAmount,
      },
      created_at: nowIso,
    });

    if (refundErr) {
      if (refundErr.code === '23505') return { ok: true, refunded: refundAmount };
      return { ok: false, refunded: 0 };
    }

    await admin
      .from('credit_balances')
      .upsert(
        { restaurant_id: params.restaurantId, balance: newBalance, updated_at: nowIso },
        { onConflict: 'restaurant_id' }
      );

    return { ok: true, refunded: refundAmount };
  } catch (err: any) {
    console.warn('[platform-fee] refund error:', err?.message || err);
    return { ok: false, refunded: 0 };
  }
}

export async function refundPlatformFeeCredits(
  admin: SupabaseClient,
  params: {
    restaurantId: string;
    orderId: string;
    orderNumber?: string | null;
    reason?: string;
  }
): Promise<{ ok: boolean; refunded: number }> {
  return refundLedgerEntryByKey(admin, {
    restaurantId: params.restaurantId,
    orderId: params.orderId,
    deductKey: `platform_fee:order:${params.orderId}`,
    refundKey: `platform_fee_refund:order:${params.orderId}`,
    billingType: 'platform_fee_refund',
    label: `Platform Fee Refund (${params.reason || 'Order Cancelled / Paid Online'})`,
    orderNumber: params.orderNumber,
  });
}

export async function refundPerOrderFeeCredits(
  admin: SupabaseClient,
  params: {
    restaurantId: string;
    orderId: string;
    orderNumber?: string | null;
    reason?: string;
  }
): Promise<{ ok: boolean; refunded: number }> {
  return refundLedgerEntryByKey(admin, {
    restaurantId: params.restaurantId,
    orderId: params.orderId,
    deductKey: `order_fee:order:${params.orderId}`,
    refundKey: `order_fee_refund:order:${params.orderId}`,
    billingType: 'per_order_fee_refund',
    label: `Per-Order Fee Refund (${params.reason || 'Order Cancelled'})`,
    orderNumber: params.orderNumber,
  });
}
