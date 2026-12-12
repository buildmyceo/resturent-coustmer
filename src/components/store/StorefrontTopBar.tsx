'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, User } from 'lucide-react';
import { useCustomer } from '@/context/CustomerContext';
import { createClient } from '@/lib/supabase/client';

export function StorefrontTopBar({ restaurantSlug }: { restaurantSlug: string }) {
  const { restaurant } = useCustomer();
  const [userLabel, setUserLabel] = useState<string>('Profile');

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      const u = data?.user;
      if (u) {
        setUserLabel(u.user_metadata?.full_name || u.email?.split('@')[0] || 'Profile');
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

        <Link
          href={`/store/${restaurantSlug}/profile`}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-slate-200 text-slate-800 text-xs font-semibold hover:bg-slate-50 shadow-2xs shrink-0 max-w-[130px]"
        >
          <User className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{userLabel}</span>
        </Link>
      </div>
    </header>
  );
}
