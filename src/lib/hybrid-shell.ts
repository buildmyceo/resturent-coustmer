export function isCapacitorNative(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (window as any).Capacitor;
  return Boolean(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform());
}

export function isElectronDesktop(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    Boolean((window as any).ceovaDesktop) ||
    navigator.userAgent.toLowerCase().includes('electron')
  );
}

export function getHybridRedirectUrl(scheme: string, fallbackOrigin: string, query = ''): string {
  const q = query ? (query.startsWith('?') ? query : `?${query}`) : '';
  if (isCapacitorNative() || isElectronDesktop()) {
    return `${scheme}://auth/callback${q}`;
  }
  return `${fallbackOrigin.replace(/\/+$/, '')}/auth/callback${q}`;
}

export async function openOAuthInSystemBrowser(url: string): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  const desktop = (window as any).ceovaDesktop;
  if (desktop && typeof desktop.openExternal === 'function') {
    desktop.openExternal(url);
    return true;
  }
  const capBrowser = (window as any).Capacitor?.Plugins?.Browser;
  if (capBrowser && typeof capBrowser.open === 'function') {
    await capBrowser.open({ url });
    return true;
  }
  return false;
}
