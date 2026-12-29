import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';

const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://uxnswzyljpwenpinxqee.supabase.co';
const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InV4bnN3enlsanB3ZW5waW54cWVlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQzNjMyODMsImV4cCI6MjEwOTkzOTI4M30.DoTPDPbI_zkApaSh8MAcSUrBb5Ju3JuetV9xvRdMlGs';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const rawNext = searchParams.get('next') || '/';
  const next = rawNext.startsWith('/') && !rawNext.startsWith('//') && !rawNext.includes('\\') ? rawNext : '/';

  const forwardedHost = request.headers.get('x-forwarded-host');
  const isLocalEnv = process.env.NODE_ENV === 'development';
  const redirectBase = !isLocalEnv && forwardedHost ? `https://${forwardedHost}` : origin;

  const cookieStore = await cookies();
  const returnTo = cookieStore.get('ceova_oauth_return_to')?.value;

  const pendingCookies: Array<{ name: string; value: string; options?: Record<string, any> }> = [];
  const redirectWithCookies = (targetUrl: string) => {
    const res = NextResponse.redirect(targetUrl);
    for (const { name, value, options } of pendingCookies) {
      res.cookies.set(name, value, {
        ...options,
        path: options?.path || '/',
        sameSite: (options?.sameSite as any) || 'lax',
        maxAge: options?.maxAge ?? 60 * 60 * 24 * 365,
      });
    }
    res.cookies.delete('ceova_oauth_return_to');
    return res;
  };

  if (code) {
    const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      cookieOptions: {
        path: '/',
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 365,
      },
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach((c) => pendingCookies.push(c));
        },
      },
    });

    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error && data?.session && returnTo) {
      try {
        const targetUrl = new URL(returnTo);
        const targetNext = `${targetUrl.pathname}${targetUrl.search}` || '/';
        const handoffUrl = `${targetUrl.origin}/auth/handoff?next=${encodeURIComponent(
          targetNext
        )}#at=${encodeURIComponent(data.session.access_token)}&rt=${encodeURIComponent(
          data.session.refresh_token
        )}`;
        return redirectWithCookies(handoffUrl);
      } catch {}
    }

    if (!error) {
      return redirectWithCookies(`${redirectBase}${next}`);
    }
  }

  return redirectWithCookies(`${redirectBase}${next}`);
}
