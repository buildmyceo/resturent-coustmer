'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ShoppingBag, Store, User } from 'lucide-react';
import { useCustomer } from '@/context/CustomerContext';
import { createClient } from '@/lib/supabase/client';
import { HomeBottomNav } from '@/components/HomeBottomNav';
import { loadDeviceCache } from '@/lib/device-cache';

export default function GlobalCartPage() {
  const router = useRouter();
  const { restaurant, cartTotals } = useCustomer();
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  useEffect(() => {
    if (restaurant?.slug && cartTotals.itemCount > 0) {
      router.replace(`/store/${restaurant.slug}/checkout`);
      return;
    }
    const saved = loadDeviceCache<{ restaurantSlug?: string; items?: any[] }>('ceova_persistent_cart_v1');
    if (saved?.restaurantSlug && Array.isArray(saved.items) && saved.items.length > 0) {
      router.replace(`/store/${saved.restaurantSlug}/checkout`);
    }
  }, [restaurant?.slug, cartTotals.itemCount, router]);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      const u = data?.user;
      if (u) {
        setAvatarUrl(u.user_metadata?.avatar_url || u.user_metadata?.picture || null);
      }
    });
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="fixed top-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 pt-[max(calc(env(safe-area-inset-top)+8px),16px)] pb-3 px-4">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200/70 text-slate-800 text-xs font-semibold"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Restaurants</span>
          </Link>
          <span className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
            <ShoppingBag className="w-4 h-4 text-rose-600" />
            <span>Cart</span>
          </span>
          <Link
            href="/profile"
            aria-label="My Profile"
            className="w-9 h-9 rounded-full bg-white border border-slate-200 flex items-center justify-center overflow-hidden hover:bg-slate-50 shadow-2xs"
          >
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={avatarUrl} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              <User className="w-4 h-4 text-slate-700" />
            )}
          </Link>
        </div>
      </header>

      <main className="max-w-md mx-auto px-4 pt-[calc(5rem+env(safe-area-inset-top))] pb-[calc(5.5rem+env(safe-area-inset-bottom))]">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3 shadow-2xs">
          <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto" />
          <h1 className="text-base font-extrabold text-slate-900">Your Cart is Empty</h1>
          <p className="text-xs text-slate-500">
            Select a restaurant near you or scan a table QR code to add dishes to your cart.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-bold"
          >
            <Store className="w-4 h-4" />
            <span>Choose a Restaurant</span>
          </Link>
        </div>
      </main>

      <HomeBottomNav />
    </div>
  );
}
