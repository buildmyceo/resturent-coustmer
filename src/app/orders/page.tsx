'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Clock, Loader2, Package, User } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { formatCurrency } from '@/lib/format';
import { HomeBottomNav } from '@/components/HomeBottomNav';
import { CustomerAuthModal } from '@/components/auth/CustomerAuthModal';

export default function GlobalOrdersPage() {
  const [user, setUser] = useState<any>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [authOpen, setAuthOpen] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const supabase = createClient();
      const { data } = await supabase.auth.getUser();
      setUser(data?.user || null);

      let localIds: string[] = [];
      try {
        const raw = localStorage.getItem('ceova_order_history_ids');
        if (raw) localIds = JSON.parse(raw);
      } catch {}

      const qs = localIds.length > 0 ? `?orderIds=${encodeURIComponent(localIds.join(','))}` : '';
      const res = await fetch(`/api/customer/history${qs}`, { cache: 'no-store' });
      const json = await res.json();
      if (json.success) {
        const runningOrders = (json.orders || []).filter((o: any) => {
          const st = String(o.status || '').toLowerCase();
          const dSt = String(o.delivery_status || '').toLowerCase();
          if (st === 'cancelled' || st === 'rejected' || dSt === 'delivered') return false;
          if (o.order_type !== 'delivery' && (st === 'completed' || st === 'served')) {
            return false;
          }
          return true;
        });
        setOrders(runningOrders);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const avatarUrl = user?.user_metadata?.avatar_url || user?.user_metadata?.picture || null;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="fixed top-0 inset-x-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200/80 pt-[var(--ceova-customer-top,16px)] pb-3 px-4">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200/70 text-slate-800 text-xs font-semibold"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Restaurants</span>
          </Link>
          <span className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-rose-600" />
            <span>Orders</span>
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

      <main className="max-w-md mx-auto px-4 pt-[calc(4rem+var(--ceova-customer-top,16px))] pb-[calc(5.5rem+var(--ceova-customer-bottom,16px))] space-y-4">
        {loading ? (
          <div className="py-16 flex items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
          </div>
        ) : orders.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3 mt-2">
            <Package className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-800">No running orders right now</p>
            <p className="text-xs text-slate-500">
              {user
                ? 'Live active orders appear here. Completed past orders are saved in your Profile Order History.'
                : 'Sign in to track your live orders across restaurants.'}
            </p>
            {user ? (
              <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-1">
                <Link
                  href="/profile#order-history"
                  className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold"
                >
                  View Order History in Profile
                </Link>
                <Link
                  href="/"
                  className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-slate-100 text-slate-800 text-xs font-bold"
                >
                  Browse Restaurants
                </Link>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAuthOpen(true)}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold"
              >
                Sign In / Create Account
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {orders.map((o) => {
              const slug = o.restaurants?.slug;
              const currency = o.restaurants?.currency || 'INR';
              const itemsSummary = (o.order_items || [])
                .map((i: any) => `${i.quantity || 1}× ${i.dish_name}`)
                .join(', ');
              const cardContent = (
                <div className="bg-white border border-slate-200 hover:border-slate-300 rounded-2xl p-4 shadow-2xs space-y-2.5 transition-colors">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold text-slate-900 truncate">
                        {o.restaurants?.name || 'Restaurant'}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {o.order_number || `#${String(o.id).slice(0, 6)}`} ·{' '}
                        {new Date(o.created_at).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                      {itemsSummary && (
                        <p className="text-xs text-slate-600 mt-1 line-clamp-2">{itemsSummary}</p>
                      )}
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-100 text-slate-700 shrink-0">
                      {o.delivery_status === 'delivered'
                        ? 'Delivered'
                        : o.order_type === 'delivery' && o.delivery_status === 'out_for_delivery'
                        ? 'Out for Delivery'
                        : o.order_type === 'delivery' &&
                          (o.status === 'ready' || o.status === 'completed')
                        ? 'Prepared'
                        : o.status}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">
                        {formatCurrency(Number(o.total_amount || 0), currency)}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          o.payment_status === 'paid'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {o.payment_status === 'paid' ? 'Paid' : 'Unpaid'}
                      </span>
                    </div>
                    {slug && (
                      <span className="text-xs font-bold text-rose-600">
                        Track Order →
                      </span>
                    )}
                  </div>
                </div>
              );

              return slug ? (
                <Link key={o.id} href={`/store/${slug}/orders/${o.id}`} className="block">
                  {cardContent}
                </Link>
              ) : (
                <div key={o.id}>{cardContent}</div>
              );
            })}
          </div>
        )}
      </main>

      <HomeBottomNav />
      <CustomerAuthModal
        isOpen={authOpen}
        onClose={() => setAuthOpen(false)}
        onSuccess={() => loadOrders()}
      />
    </div>
  );
}
