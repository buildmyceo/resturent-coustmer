'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, User } from 'lucide-react';
import { useCustomer } from '@/context/CustomerContext';
import { createClient } from '@/lib/supabase/client';
import { CustomerNotificationBell } from '@/components/CustomerNotificationBell';

export function StorefrontTopBar({ restaurantSlug }: { restaurantSlug: string }) {
  const { restaurant } = useCustomer();
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [userTitle, setUserTitle] = useState<string>('Profile');

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      const u = data?.user;
      if (u) {
        setAvatarUrl(u.user_metadata?.avatar_url || u.user_metadata?.picture || null);
        setUserTitle(u.user_metadata?.full_name || u.email || 'Profile');
      }
    });
  }, []);

  return (
    <header className="fixed top-0 inset-x-0 z-50 bg-light-surface/95 backdrop-blur-md border-b border-light-outline-variant/50 pt-[max(calc(env(safe-area-inset-top)+6px),14px)] pb-2.5 px-4 sm:px-6 shadow-2xs">
      <div className="max-w-[1200px] mx-auto flex items-center justify-between gap-2">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-slate-200 text-slate-800 text-xs font-semibold hover:bg-slate-50 shadow-2xs shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Restaurants</span>
        </Link>

        <span className="font-headline text-sm font-bold text-slate-900 truncate">
          {restaurant?.name || 'Menu'}
        </span>

        <div className="flex items-center gap-2 shrink-0">
          <CustomerNotificationBell />
          <Link
            href="/profile"
            title={userTitle}
            aria-label="Profile"
            className="w-9 h-9 rounded-full bg-white border border-slate-200 text-slate-800 flex items-center justify-center overflow-hidden hover:bg-slate-50 shadow-2xs shrink-0"
          >
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={avatarUrl} alt={userTitle} className="w-full h-full object-cover" />
            ) : (
              <User className="w-4 h-4 text-slate-700" />
            )}
          </Link>
        </div>
      </div>
    </header>
  );
}
