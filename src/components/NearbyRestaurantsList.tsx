'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Compass, Loader2, MapPin, Search, Store } from 'lucide-react';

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
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (userCoords) {
        params.set('lat', String(userCoords.latitude));
        params.set('lng', String(userCoords.longitude));
      }
      if (search.trim()) {
        params.set('q', search.trim());
      }
      const res = await fetch(`/api/restaurants/nearby?${params.toString()}`, {
        cache: 'no-store',
      });
      const data = await res.json();
      if (data.success) {
        setRestaurants(data.restaurants || []);
      }
    } catch {
      // ignore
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
              ? 'Showing restaurants available in your current location.'
              : 'Showing active restaurants. Enable location to see nearest distances.'}
          </p>
        </div>
        {locationStatus !== 'granted' && onRequestLocation && (
          <button
            type="button"
            onClick={onRequestLocation}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold hover:bg-rose-100 cursor-pointer self-start sm:self-auto"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Use My Location</span>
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
          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
        />
      </div>

      {/* List */}
      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Finding restaurants near you...</span>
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
        <div className="space-y-2.5">
          {restaurants.map((r) => (
            <Link
              key={r.id}
              href={`/${r.slug}`}
              className="block bg-white border border-slate-200 hover:border-rose-300 rounded-2xl p-3.5 shadow-2xs transition-all group"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-xl border border-slate-100 bg-slate-50 overflow-hidden shrink-0 flex items-center justify-center">
                    {r.logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={r.logoUrl}
                        alt={r.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Store className="w-5 h-5 text-slate-400" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900 truncate group-hover:text-rose-600 transition-colors">
                        {r.name}
                      </h3>
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase ${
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
                  </div>
                </div>

                <div className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-900 group-hover:bg-rose-600 text-white text-[11px] font-semibold shrink-0 transition-colors">
                  <span>Order</span>
                  <ArrowRight className="w-3 h-3" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
