import { createServerClient } from '@supabase/ssr';
import { NextRequest, NextResponse } from 'next/server';

const DEFAULT_SUPABASE_URL = 'https://uxnswzyljpwenpinxqee.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InV4bnN3enlsanB3ZW5waW54cWVlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQzNjMyODMsImV4cCI6MjEwOTkzOTI4M30.DoTPDPbI_zkApaSh8MAcSUrBb5Ju3JuetV9xvRdMlGs';

const PLATFORM_HOSTS = new Set(
  [
    'localhost',
    '127.0.0.1',
    'coustmer.restaurant.ceovaai.com',
    'qr.order.restaurant.ceovaai.com',
    'order.restaurant.ceovaai.com',
    'coustmer.resturent.ceovaai.com',
    'qr.order.resturent.ceovaai.com',
    process.env.NEXT_PUBLIC_PLATFORM_HOST || '',
    process.env.NEXT_PUBLIC_CUSTOMER_HOST || '',
  ]
    .map((h) => h.toLowerCase().split(':')[0].trim())
    .filter(Boolean)
);

function isPlatformHost(hostname: string): boolean {
  const clean = hostname.toLowerCase().split(':')[0].trim();
  if (!clean) return true;
  if (PLATFORM_HOSTS.has(clean)) return true;
  if (clean.endsWith('.vercel.app') || clean.endsWith('.localhost')) return true;
  return false;
}

async function refreshSessionCookies(request: NextRequest, baseResponse: NextResponse) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_ANON_KEY;

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookieOptions: {
      path: '/',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 365,
    },
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        cookiesToSet.forEach(({ name, value, options }) =>
          baseResponse.cookies.set(name, value, {
            ...options,
            path: options?.path || '/',
            sameSite: (options?.sameSite as any) || 'lax',
            maxAge: options?.maxAge ?? 60 * 60 * 24 * 365,
          })
        );
      },
    },
  });

  await supabase.auth.getUser().catch(() => {});
  return baseResponse;
}

export async function proxy(request: NextRequest) {
  const hostHeader =
    request.headers.get('x-forwarded-host') || request.headers.get('host') || '';
  const hostname = hostHeader.toLowerCase().split(':')[0].trim();
  const pathname = request.nextUrl.pathname;
  const shouldRefreshAuth =
    !pathname.startsWith('/api/') &&
    pathname !== '/offline' &&
    pathname !== '/domain-not-configured';

  if (isPlatformHost(hostname)) {
    const res = NextResponse.next({ request });
    return shouldRefreshAuth ? await refreshSessionCookies(request, res) : res;
  }

  if (pathname.startsWith('/api/') || pathname === '/domain-not-configured') {
    return NextResponse.next();
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    const res = NextResponse.next({ request });
    return shouldRefreshAuth ? await refreshSessionCookies(request, res) : res;
  }

  try {
    const rpcRes = await fetch(`${supabaseUrl}/rest/v1/rpc/resolve_restaurant_by_host`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
      },
      body: JSON.stringify({ p_host: hostname }),
    });

    if (rpcRes.ok) {
      const rows = await rpcRes.json();
      const match = Array.isArray(rows) ? rows[0] : rows;

      const restaurantId = match?.restaurant_id || match?.id;
      if (restaurantId && match?.slug) {
        const requestHeaders = new Headers(request.headers);
        requestHeaders.set('x-tenant-restaurant-id', String(restaurantId));
        requestHeaders.set('x-tenant-restaurant-slug', String(match.slug));
        requestHeaders.set('x-tenant-custom-domain', hostname);

        if (pathname === '/') {
          const url = request.nextUrl.clone();
          url.pathname = `/store/${match.slug}`;
          const rewriteRes = NextResponse.rewrite(url, { request: { headers: requestHeaders } });
          return shouldRefreshAuth ? await refreshSessionCookies(request, rewriteRes) : rewriteRes;
        }

        if (
          pathname === '/book' ||
          pathname === '/checkout' ||
          pathname === '/orders' ||
          pathname === '/bills' ||
          pathname === '/profile' ||
          pathname.startsWith('/orders/')
        ) {
          const url = request.nextUrl.clone();
          url.pathname = `/store/${match.slug}${pathname}`;
          const rewriteRes = NextResponse.rewrite(url, { request: { headers: requestHeaders } });
          return shouldRefreshAuth ? await refreshSessionCookies(request, rewriteRes) : rewriteRes;
        }

        const nextRes = NextResponse.next({ request: { headers: requestHeaders } });
        return shouldRefreshAuth ? await refreshSessionCookies(request, nextRes) : nextRes;
      }
    }
  } catch (err) {
    console.warn('Custom domain resolution failed:', err);
  }

  const notConfiguredUrl = request.nextUrl.clone();
  notConfiguredUrl.pathname = '/domain-not-configured';
  notConfiguredUrl.searchParams.set('host', hostname);
  return NextResponse.rewrite(notConfiguredUrl);
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|sw.js|manifest.json|manifest.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js)$).*)',
  ],
};
