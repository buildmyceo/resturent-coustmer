import type { SupabaseClient, User, Session } from '@supabase/supabase-js';
import {
  saveDeviceCache,
  loadDeviceCache,
  removeDeviceCache,
  flushNativeCookies,
} from '@/lib/device-cache';

const SESSION_VAULT_KEY = 'ceova_session_vault_v1';

interface StoredSessionVault {
  access_token: string;
  refresh_token: string;
  user_id?: string;
  saved_at: number;
}

let listenerBound = false;
let inFlightRecovery: Promise<{ user: User | null; isTransientFailure: boolean }> | null = null;

export function saveSessionToVault(session: Session | null | undefined) {
  if (!session?.access_token || !session?.refresh_token) return;
  const payload: StoredSessionVault = {
    access_token: session.access_token,
    refresh_token: session.refresh_token,
    user_id: session.user?.id,
    saved_at: Date.now(),
  };
  saveDeviceCache(SESSION_VAULT_KEY, payload);
  flushNativeCookies();
}

export function clearSessionVault() {
  removeDeviceCache(SESSION_VAULT_KEY);
  flushNativeCookies();
}

export function bindSessionPersistence(supabase: SupabaseClient) {
  if (typeof window === 'undefined' || listenerBound) return;
  listenerBound = true;

  supabase.auth
    .getSession()
    .then(({ data }) => {
      if (data?.session) {
        saveSessionToVault(data.session);
      }
    })
    .catch(() => {});

  supabase.auth.onAuthStateChange((event, session) => {
    if (
      session &&
      (event === 'INITIAL_SESSION' ||
        event === 'SIGNED_IN' ||
        event === 'TOKEN_REFRESHED' ||
        event === 'USER_UPDATED')
    ) {
      saveSessionToVault(session);
    }
  });
}

export function isTransientAuthError(err: any): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
  const msg = String(err?.message || err || '').toLowerCase();
  const status = Number(err?.status || 0);
  if (status >= 500) return true;
  return (
    msg.includes('failed to fetch') ||
    msg.includes('network') ||
    msg.includes('timeout') ||
    msg.includes('aborted') ||
    msg.includes('load failed')
  );
}

export async function recoverAuthenticatedUser(
  supabase: SupabaseClient
): Promise<{ user: User | null; isTransientFailure: boolean }> {
  bindSessionPersistence(supabase);

  if (inFlightRecovery) {
    return inFlightRecovery;
  }

  inFlightRecovery = (async () => {
    try {
      const { data: userData, error: userErr } = await supabase.auth.getUser();
      if (userData?.user) {
        const { data: sessData } = await supabase.auth
          .getSession()
          .catch(() => ({ data: { session: null } }));
        if (sessData?.session) saveSessionToVault(sessData.session);
        return { user: userData.user, isTransientFailure: false };
      }

      if (userErr && isTransientAuthError(userErr)) {
        return { user: null, isTransientFailure: true };
      }

      const { data: sessData, error: sessErr } = await supabase.auth.getSession().catch((e) => ({
        data: { session: null },
        error: e,
      }));
      if (sessErr && isTransientAuthError(sessErr)) {
        return { user: null, isTransientFailure: true };
      }
      if (sessData?.session?.refresh_token) {
        const { data: refData, error: refErr } = await supabase.auth
          .refreshSession()
          .catch((e) => ({ data: { session: null, user: null }, error: e }));
        if (refData?.session) saveSessionToVault(refData.session);
        if (refData?.user) {
          return { user: refData.user, isTransientFailure: false };
        }
        if (refErr && isTransientAuthError(refErr)) {
          return { user: null, isTransientFailure: true };
        }
      }

      const vault = loadDeviceCache<StoredSessionVault>(SESSION_VAULT_KEY);
      if (vault?.refresh_token) {
        const { data: restored, error: restoreErr } = await supabase.auth
          .setSession({
            access_token: vault.access_token,
            refresh_token: vault.refresh_token,
          })
          .catch((e) => ({ data: { session: null, user: null }, error: e }));

        if (restored?.session) {
          saveSessionToVault(restored.session);
          if (restored.user) {
            return { user: restored.user, isTransientFailure: false };
          }
        }
        if (restoreErr && isTransientAuthError(restoreErr)) {
          return { user: null, isTransientFailure: true };
        }

        const { data: refVaultData, error: refVaultErr } = await supabase.auth
          .refreshSession({ refresh_token: vault.refresh_token })
          .catch((e) => ({ data: { session: null, user: null }, error: e }));

        if (refVaultData?.session) {
          saveSessionToVault(refVaultData.session);
          if (refVaultData.user) {
            return { user: refVaultData.user, isTransientFailure: false };
          }
        }
        if (refVaultErr && isTransientAuthError(refVaultErr)) {
          return { user: null, isTransientFailure: true };
        }

        const errText = String(refVaultErr?.message || restoreErr?.message || '').toLowerCase();
        if (
          errText.includes('invalid refresh token') ||
          errText.includes('refresh token not found') ||
          errText.includes('already used') ||
          errText.includes('user not found') ||
          errText.includes('banned')
        ) {
          clearSessionVault();
        }
      }

      return { user: null, isTransientFailure: false };
    } catch (e) {
      return { user: null, isTransientFailure: isTransientAuthError(e) };
    } finally {
      inFlightRecovery = null;
    }
  })();

  return inFlightRecovery;
}
