'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Compass, Loader2, MapPin, Search, Store, Truck, UtensilsCrossed, X } from 'lucide-react';
import { isTesterSession, TESTER_NEARBY_RESTAURANT } from '@/lib/tester-sandbox';

interface NearbyRestaurant {
  id: string;
  name: string;
  slug: string;
  restaurantType: string;
  logoUrl: string | null;
  city: string;
  state: string;
  address: string;
  isOnline: boolean;
  distanceKm: number | null;
  deliveryEnabled: boolean;
  dineInEnabled: boolean;
  bookingEnabled: boolean;
}

export function NearbyRestaurantsList({
  userCoords,
  locationStatus,
  onRequestLocation,
}: {
  userCoords: { latitude: number; longitude: number } | null;
  locationStatus: 'prompt' | 'granted' | 'denied';
  onRequestLocation?: () => void;
}) {
  const [restaurants, setRestaurants] = useState<NearbyRestaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const loadRestaurants = useCallback(async () => {
    if (!userCoords) {
      if (isTesterSession()) {
        setRestaurants([TESTER_NEARBY_RESTAURANT]);
      } else {
        setRestaurants([]);
      }
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('lat', String(userCoords.latitude));
      params.set('lng', String(userCoords.longitude));
      if (search.trim()) {
        params.set('q', search.trim());
      }
      const res = await fetch(`/api/restaurants/nearby?${params.toString()}`, {
        cache: 'no-store',
      });
      const data = await res.json();
      let list: NearbyRestaurant[] = data.success ? data.restaurants || [] : [];
      if (isTesterSession()) {
        const q = search.trim().toLowerCase();
        const matchesDemo =
          !q ||
          TESTER_NEARBY_RESTAURANT.name.toLowerCase().includes(q) ||
          TESTER_NEARBY_RESTAURANT.city.toLowerCase().includes(q);
        if (matchesDemo && !list.some((r) => r.slug === TESTER_NEARBY_RESTAURANT.slug)) {
          list = [TESTER_NEARBY_RESTAURANT, ...list];
        }
      }
      setRestaurants(list);
    } catch {
      if (isTesterSession()) {
        setRestaurants([TESTER_NEARBY_RESTAURANT]);
      }
    } finally {
      setLoading(false);
    }
  }, [userCoords, search]);

  useEffect(() => {
    const t = setTimeout(loadRestaurants, 200);
    return () => clearTimeout(t);
  }, [loadRestaurants]);

  return (
    <div className="w-full text-left space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-rose-600" />
            <span>Available Restaurants Near You</span>
          </h2>
          <p className="text-[11px] text-slate-500">
            {locationStatus === 'granted' && userCoords
              ? 'Showing restaurants delivering to your current location.'
              : locationStatus === 'denied'
              ? 'Location access is off. Enable GPS to find restaurants near you.'
              : 'Detecting your current location to show nearby restaurants...'}
          </p>
        </div>
        {onRequestLocation && (
          <button
            type="button"
            onClick={onRequestLocation}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold hover:bg-rose-100 cursor-pointer self-start sm:self-auto"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>{locationStatus === 'granted' ? 'Refresh GPS' : 'Detect Current Location'}</span>
          </button>
        )}
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search restaurant name or city..."
          className="w-full pl-10 pr-9 py-2.5 rounded-2xl border border-slate-200 bg-white text-xs text-slate-900 shadow-2xs focus:outline-none focus:ring-2 focus:ring-rose-500/20"
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch('')}
            aria-label="Clear search"
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* List */}
      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Finding restaurants near you...</span>
        </div>
      ) : !userCoords && !isTesterSession() ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-2">
          <Compass className="w-6 h-6 text-rose-400 mx-auto" />
          <p className="text-xs font-bold text-slate-800">
            {locationStatus === 'denied'
              ? 'Enable location to see restaurants near you'
              : 'Detecting your current location...'}
          </p>
          <p className="text-[11px] text-slate-500">
            We only show restaurants within delivery range of your current GPS location.
          </p>
          {onRequestLocation && (
            <button
              type="button"
              onClick={onRequestLocation}
              className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Detect Current Location</span>
            </button>
          )}
        </div>
      ) : restaurants.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-1.5">
          <Store className="w-6 h-6 text-slate-300 mx-auto" />
          <p className="text-xs font-bold text-slate-800">No restaurants found in your area</p>
          <p className="text-[11px] text-slate-500">
            Try clearing your search or scanning a table QR code directly.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {restaurants.map((r) => (
            <Link
              key={r.id}
              href={`/${r.slug}`}
              className="block bg-white border border-slate-200/90 hover:border-rose-300 rounded-2xl p-4 shadow-xs hover:shadow-md transition-all group"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-14 h-14 rounded-2xl border border-slate-100 bg-gradient-to-br from-slate-50 to-slate-100 overflow-hidden shrink-0 flex items-center justify-center">
                    {r.logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={r.logoUrl}
                        alt={r.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-base font-black text-slate-700">
                        {r.name.charAt(0).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm font-extrabold text-slate-900 truncate group-hover:text-rose-600 transition-colors">
                        {r.name}
                      </h3>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                          r.isOnline
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-100 text-slate-500 border border-slate-200'
                        }`}
                      >
                        {r.isOnline ? 'Open' : 'Closed'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">
                      {r.restaurantType}
                      {r.city ? ` · ${r.city}` : ''}
                      {r.distanceKm !== null ? ` · ${r.distanceKm} km away` : ''}
                    </p>
                    <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                      {r.deliveryEnabled && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-semibold">
                          <Truck className="w-2.5 h-2.5 text-rose-600" />
                          Delivery
                        </span>
                      )}
                      {r.dineInEnabled && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-semibold">
                          <UtensilsCrossed className="w-2.5 h-2.5 text-amber-600" />
                          Dine-In
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-slate-900 group-hover:bg-rose-600 text-white text-xs font-bold shrink-0 transition-colors self-center">
                  <span>Order</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
