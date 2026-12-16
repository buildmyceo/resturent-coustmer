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

export function hasPersistedSessionVault(): boolean {
  const v = loadDeviceCache<StoredSessionVault>(SESSION_VAULT_KEY);
  return Boolean(v?.refresh_token);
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
  if (status >= 500 || status === 429) return true;
  return (
    msg.includes('failed to fetch') ||
    msg.includes('network') ||
    msg.includes('timeout') ||
    msg.includes('aborted') ||
    msg.includes('load failed') ||
    msg.includes('lock')
  );
}

function isTokenUnusableError(err: any): boolean {
  const msg = String(err?.message || err || '').toLowerCase();
  return (
    msg.includes('invalid refresh token') ||
    msg.includes('refresh token not found') ||
    msg.includes('already used') ||
    msg.includes('user not found') ||
    msg.includes('banned')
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
      const { data: sessData, error: sessErr } = await supabase.auth.getSession().catch((e) => ({
        data: { session: null },
        error: e,
      }));
      if (sessErr && isTransientAuthError(sessErr)) {
        return { user: null, isTransientFailure: true };
      }

      const activeSession = sessData?.session;
      if (activeSession?.access_token) {
        const expiresAtMs = (activeSession.expires_at ?? 0) * 1000;
        const isFresh = expiresAtMs === 0 || expiresAtMs > Date.now() + 30_000;

        if (isFresh && activeSession.user) {
          saveSessionToVault(activeSession);
          return { user: activeSession.user, isTransientFailure: false };
        }

        if (activeSession.refresh_token) {
          const { data: refData, error: refErr } = await supabase.auth
            .refreshSession()
            .catch((e) => ({ data: { session: null, user: null }, error: e }));
          if (refData?.session) {
            saveSessionToVault(refData.session);
            const u = refData.user ?? refData.session.user;
            if (u) return { user: u, isTransientFailure: false };
          }
          if (refErr && isTransientAuthError(refErr)) {
            return { user: null, isTransientFailure: true };
          }

          const { data: postRefSess } = await supabase.auth
            .getSession()
            .catch(() => ({ data: { session: null } }));
          if (postRefSess?.session?.user) {
            saveSessionToVault(postRefSess.session);
            return { user: postRefSess.session.user, isTransientFailure: false };
          }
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
          const u = restored.user ?? restored.session.user;
          if (u) return { user: u, isTransientFailure: false };
        }
        if (restoreErr && isTransientAuthError(restoreErr)) {
          return { user: null, isTransientFailure: true };
        }

        const { data: afterRestoreSess } = await supabase.auth
          .getSession()
          .catch(() => ({ data: { session: null } }));
        if (afterRestoreSess?.session?.user) {
          saveSessionToVault(afterRestoreSess.session);
          return { user: afterRestoreSess.session.user, isTransientFailure: false };
        }

        if (restoreErr && isTokenUnusableError(restoreErr)) {
          clearSessionVault();
        }
      }

      const { data: userData, error: userErr } = await supabase.auth.getUser().catch((e) => ({
        data: { user: null },
        error: e,
      }));
      if (userData?.user) {
        return { user: userData.user, isTransientFailure: false };
      }
      if (userErr && isTransientAuthError(userErr)) {
        return { user: null, isTransientFailure: true };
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
