'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Clock,
  Compass,
  Loader2,
  LogOut,
  MapPin,
  Package,
  Plus,
  Trash2,
  User,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { formatCurrency } from '@/lib/format';
import { CustomerAuthModal } from '@/components/auth/CustomerAuthModal';

interface SavedLocation {
  id: string;
  label: string;
  address: string;
}

export default function GlobalCustomerProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);

  const [orders, setOrders] = useState<any[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);

  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);

  const [savedLocations, setSavedLocations] = useState<SavedLocation[]>([]);
  const [newLabel, setNewLabel] = useState('');
  const [newAddress, setNewAddress] = useState('');

  const loadProfileData = useCallback(async () => {
    setLoadingOrders(true);
    try {
      const supabase = createClient();
      const { data } = await supabase.auth.getUser();
      setUser(data?.user || null);
      setAuthChecked(true);

      let localIds: string[] = [];
      try {
        const raw = localStorage.getItem('ceova_order_history_ids');
        if (raw) localIds = JSON.parse(raw);
      } catch {}

      const qs = localIds.length > 0 ? `?orderIds=${encodeURIComponent(localIds.join(','))}` : '';
      const res = await fetch(`/api/customer/history${qs}`, { cache: 'no-store' });
      const json = await res.json();
      if (json.success) {
        const list = json.orders || [];
        setOrders(list);

        // Merge saved locations from localStorage + past delivery orders
        let stored: SavedLocation[] = [];
        try {
          const rawLoc = localStorage.getItem('ceova_saved_locations');
          if (rawLoc) stored = JSON.parse(rawLoc);
        } catch {}

        const seen = new Set(stored.map((l) => l.address.toLowerCase()));
        for (const o of list) {
          const addr = String(o.delivery_address || '').trim();
          if (addr && !seen.has(addr.toLowerCase())) {
            seen.add(addr.toLowerCase());
            stored.push({
              id: `ord-${o.id}`,
              label: o.delivery_landmark || 'Delivery Address',
              address: addr,
            });
          }
        }
        setSavedLocations(stored);
      }
    } catch {
      setAuthChecked(true);
    } finally {
      setLoadingOrders(false);
    }
  }, []);

  useEffect(() => {
    loadProfileData();
  }, [loadProfileData]);

  const detectLocation = () => {
    if (!navigator.geolocation) return;
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGpsLoading(false);
      },
      () => setGpsLoading(false),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const addSavedLocation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAddress.trim()) return;
    const next: SavedLocation[] = [
      {
        id: `loc-${Date.now()}`,
        label: newLabel.trim() || 'Saved Place',
        address: newAddress.trim(),
      },
      ...savedLocations,
    ];
    setSavedLocations(next);
    try {
      localStorage.setItem('ceova_saved_locations', JSON.stringify(next));
    } catch {}
    setNewLabel('');
    setNewAddress('');
  };

  const removeLocation = (id: string) => {
    const next = savedLocations.filter((l) => l.id !== id);
    setSavedLocations(next);
    try {
      localStorage.setItem('ceova_saved_locations', JSON.stringify(next));
    } catch {}
  };

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/');
  };

  const avatarUrl = user?.user_metadata?.avatar_url || user?.user_metadata?.picture || null;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Fixed Top Bar */}
      <header className="fixed top-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 pt-[max(calc(env(safe-area-inset-top)+8px),16px)] pb-3 px-4">
        <div className="max-w-xl mx-auto flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200/70 text-slate-800 text-xs font-semibold"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </Link>
          <span className="text-sm font-extrabold text-slate-900">My Profile</span>
          {user ? (
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold hover:bg-rose-100 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setAuthOpen(true)}
              className="px-3 py-1.5 rounded-full bg-slate-900 text-white text-xs font-bold"
            >
              Sign In
            </button>
          )}
        </div>
      </header>

      <main className="max-w-xl mx-auto px-4 pt-[calc(4.5rem+env(safe-area-inset-top))] pb-[max(calc(env(safe-area-inset-bottom)+24px),32px)] space-y-5">
        {/* 1. User Info */}
        <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
          {!authChecked ? (
            <div className="py-4 flex items-center justify-center">
              <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
            </div>
          ) : user ? (
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full border border-slate-200 bg-slate-100 overflow-hidden shrink-0 flex items-center justify-center">
                {avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={avatarUrl} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <User className="w-6 h-6 text-slate-500" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="text-base font-extrabold text-slate-900 truncate">
                  {user.user_metadata?.full_name || user.email?.split('@')[0] || 'Customer'}
                </h1>
                <p className="text-xs text-slate-500 truncate">{user.email}</p>
                {user.user_metadata?.phone && (
                  <p className="text-xs text-slate-600 mt-0.5">{user.user_metadata.phone}</p>
                )}
              </div>
            </div>
          ) : (
            <div className="text-center space-y-3 py-2">
              <p className="text-xs text-slate-600">
                Sign in to view your saved locations and complete order history.
              </p>
              <button
                type="button"
                onClick={() => setAuthOpen(true)}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold"
              >
                Sign In / Create Account
              </button>
            </div>
          )}
        </section>

        {/* 2. Locations */}
        <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-rose-600" />
              <span>Saved Locations</span>
            </h2>
            <button
              type="button"
              onClick={detectLocation}
              disabled={gpsLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-semibold hover:bg-rose-100 cursor-pointer"
            >
              <Compass className={`w-3.5 h-3.5 ${gpsLoading ? 'animate-spin' : ''}`} />
              <span>{gpsCoords ? 'Updated GPS' : 'Detect GPS'}</span>
            </button>
          </div>

          {gpsCoords && (
            <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-800 font-medium">
              Current GPS: {gpsCoords.lat.toFixed(4)}, {gpsCoords.lng.toFixed(4)}
            </div>
          )}

          <form onSubmit={addSavedLocation} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="Label (Home, Work)"
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
            <input
              type="text"
              value={newAddress}
              onChange={(e) => setNewAddress(e.target.value)}
              placeholder="Full delivery address..."
              className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
            <button
              type="submit"
              className="sm:col-span-3 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-black cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Save Location</span>
            </button>
          </form>

          {savedLocations.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-2">No saved locations yet.</p>
          ) : (
            <div className="space-y-2">
              {savedLocations.map((loc) => (
                <div
                  key={loc.id}
                  className="flex items-start justify-between gap-2 p-3 rounded-xl bg-slate-50 border border-slate-100"
                >
                  <div className="min-w-0">
                    <span className="text-[11px] font-bold text-slate-800 block">{loc.label}</span>
                    <span className="text-xs text-slate-600 break-words">{loc.address}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeLocation(loc.id)}
                    className="p-1 text-slate-400 hover:text-rose-600 shrink-0"
                    title="Remove location"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 3. Order History */}
        <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-rose-600" />
              <span>Order History</span>
            </h2>
            <span className="text-[11px] text-slate-400">{orders.length} orders</span>
          </div>

          {loadingOrders ? (
            <div className="py-8 flex items-center justify-center">
              <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
            </div>
          ) : orders.length === 0 ? (
            <div className="py-8 text-center space-y-1.5">
              <Package className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-xs font-semibold text-slate-700">No orders yet</p>
              <p className="text-[11px] text-slate-400">
                Your past and active orders across restaurants will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {orders.map((o) => {
                const slug = o.restaurants?.slug;
                const currency = o.restaurants?.currency || 'INR';
                return (
                  <div
                    key={o.id}
                    className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/50 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-extrabold text-slate-900">
                          {o.restaurants?.name || 'Restaurant'}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {o.order_number || `#${String(o.id).slice(0, 6)}`} ·{' '}
                          {new Date(o.created_at).toLocaleDateString()}
                        </p>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-white border border-slate-200 text-slate-700">
                        {o.status}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-200/60">
                      <span className="font-bold text-slate-900">
                        {formatCurrency(Number(o.total_amount || 0), currency)}
                      </span>
                      {slug && (
                        <Link
                          href={`/store/${slug}/orders`}
                          className="text-[11px] font-bold text-rose-600 hover:underline"
                        >
                          View Details →
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <CustomerAuthModal
        isOpen={authOpen}
        onClose={() => setAuthOpen(false)}
        onSuccess={() => loadProfileData()}
      />
    </div>
  );
}
