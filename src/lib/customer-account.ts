import crypto from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { isValidEmail, isValidPhone, normalizeEmail, normalizePhone } from '@/lib/validation/customer';

export interface EnsureQrAccountResult {
  created: boolean;
  existing: boolean;
  userId?: string | null;
  error?: string;
}

/**
 * Ensures a customer Auth account exists for a QR order's email address.
 *
 * Phone is intentionally stored ONLY inside `user_metadata.phone` (not as
 * the top-level unique `auth.users.phone` column) so that a single phone
 * number can be shared across multiple email accounts without conflict.
 */
export async function ensureCustomerAccountFromQrOrder(
  adminSupabase: SupabaseClient,
  input: {
    email: string;
    phone: string;
    name: string;
  }
): Promise<EnsureQrAccountResult> {
  const cleanEmail = normalizeEmail(input.email);
  const cleanPhone = normalizePhone(input.phone);
  const cleanName = String(input.name || '').trim().slice(0, 120);

  if (!isValidEmail(cleanEmail) || !isValidPhone(cleanPhone)) {
    return { created: false, existing: false, error: 'Invalid email or phone' };
  }

  try {
    // Generate a random unguessable password; customers sign in via Google OAuth or Email OTP
    const randomPassword = crypto.randomBytes(24).toString('base64url');

    const { data, error } = await adminSupabase.auth.admin.createUser({
      email: cleanEmail,
      password: randomPassword,
      email_confirm: true,
      user_metadata: {
        full_name: cleanName || 'Guest',
        name: cleanName || 'Guest',
        phone: cleanPhone,
        created_from: 'qr_order',
        craving_alerts_enabled: true,
      },
    });

    if (error) {
      const msg = String(error.message || '').toLowerCase();
      if (
        msg.includes('already been registered') ||
        msg.includes('already registered') ||
        msg.includes('already exists') ||
        msg.includes('duplicate') ||
        (error as any).code === 'email_exists'
      ) {
        return { created: false, existing: true };
      }
      console.warn('[ensureCustomerAccountFromQrOrder] createUser error:', error.message);
      return { created: false, existing: false, error: error.message };
    }

    return {
      created: true,
      existing: false,
      userId: data?.user?.id || null,
    };
  } catch (err: any) {
    console.warn('[ensureCustomerAccountFromQrOrder] unexpected error:', err?.message);
    return { created: false, existing: false, error: err?.message };
  }
}
