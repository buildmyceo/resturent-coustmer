'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, User } from 'lucide-react';
import { useCustomer } from '@/context/CustomerContext';
import { createClient } from '@/lib/supabase/client';
import { recoverAuthenticatedUser } from '@/lib/session-persistence';

export function StorefrontTopBar({ restaurantSlug }: { restaurantSlug: string }) {
  const { restaurant } = useCustomer();
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [userTitle, setUserTitle] = useState<string>('Profile');

  useEffect(() => {
    const supabase = createClient();
    recoverAuthenticatedUser(supabase).then(({ user }) => {
      if (user) {
        setAvatarUrl(user.user_metadata?.avatar_url || user.user_metadata?.picture || null);
        setUserTitle(user.user_metadata?.full_name || user.email || 'Profile');
      }
    });
  }, []);

  return (
    <header className="fixed top-0 inset-x-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200/80 pt-[var(--ceova-customer-top,16px)] pb-2.5 px-4 sm:px-6 shadow-2xs">
      <div className="max-w-[1200px] mx-auto flex items-center justify-between gap-2">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200/70 text-slate-800 text-xs font-semibold shadow-2xs shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Restaurants</span>
        </Link>

        <span className="font-headline text-sm font-bold text-slate-900 truncate">
          {restaurant?.name || 'Menu'}
        </span>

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
    </header>
  );
}
