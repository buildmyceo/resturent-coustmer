'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowUpRight,
  Bell,
  ChevronRight,
  Clock,
  Compass,
  FileText,
  Loader2,
  LogOut,
  MapPin,
  Package,
  Pencil,
  Plus,
  Scale,
  Settings,
  Shield,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { formatCurrency } from '@/lib/format';
import { CustomerAuthModal } from '@/components/auth/CustomerAuthModal';
import {
  mergeWithSupabaseUser,
  writeLocalProfile,
  clearLocalProfile,
  type SavedDeliveryAddress,
} from '@/lib/customer-profile';
import { loadDeviceCache, removeDeviceCache, saveDeviceCache, signalAppReady } from '@/lib/device-cache';
import {
  getCravingAlertsEnabled,
  setCravingAlertsEnabled as persistCravingAlertsEnabled,
  syncCravingGeofencesFromServer,
} from '@/lib/craving-geofence';
import { recoverAuthenticatedUser, clearSessionVault } from '@/lib/session-persistence';
import {
  isTesterSession,
  clearTesterSession,
  TESTER_CUSTOMER_USER,
  TESTER_DEMO_ORDERS,
  TESTER_DEMO_SAVED_LOCATIONS,
} from '@/lib/tester-sandbox';

const CUSTOMER_USER_CACHE_KEY = 'ceova_customer_user_cache_v1';
const CUSTOMER_ORDERS_CACHE_KEY = 'ceova_customer_orders_cache_v1';

interface SavedLocation {
  id: string;
  label: string;
  address: string;
  landmark?: string;
  pincode?: string;
  lat?: number;
  lng?: number;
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
  const [gpsError, setGpsError] = useState<string | null>(null);

  const [savedLocations, setSavedLocations] = useState<SavedLocation[]>([]);
  const [newLabel, setNewLabel] = useState('Home');
  const [newPincode, setNewPincode] = useState('');
  const [newLandmark, setNewLandmark] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [savingLoc, setSavingLoc] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [locationsLoaded, setLocationsLoaded] = useState(false);

  const [editingInfo, setEditingInfo] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [savingInfo, setSavingInfo] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [testerNotice, setTesterNotice] = useState<string | null>(null);

  // App Settings -> Notification Settings (Nearby Craving Alerts, default ON)
  const [showNotifSettings, setShowNotifSettings] = useState(false);
  const [cravingAlertsOn, setCravingAlertsOn] = useState(true);
  const [cravingFenceCount, setCravingFenceCount] = useState(0);
  const [savingNotifPref, setSavingNotifPref] = useState(false);
  const [hasBgLocation, setHasBgLocation] = useState(true);
  const [isNativeApp, setIsNativeApp] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setCravingAlertsOn(getCravingAlertsEnabled());
      try {
        const native = (window as any).CeovaNative;
        if (native?.syncCravingGeofences) {
          setIsNativeApp(true);
          if (typeof native.hasBackgroundLocationPermission === 'function') {
            setHasBgLocation(Boolean(native.hasBackgroundLocationPermission()));
          }
        }
      } catch {}
      void syncCravingGeofencesFromServer().then((list) => {
        setCravingFenceCount(list.length);
      });
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const handleToggleCravingAlerts = async () => {
    const next = !cravingAlertsOn;
    setCravingAlertsOn(next);
    persistCravingAlertsEnabled(next);
    if (next) {
      void syncCravingGeofencesFromServer().then((list) => setCravingFenceCount(list.length));
    }
    if (user && !isTesterSession()) {
      setSavingNotifPref(true);
      try {
        const supabase = createClient();
        await supabase.auth.updateUser({
          data: {
            ...(user.user_metadata || {}),
            craving_alerts_enabled: next,
          },
        });
      } catch {
        // local & native preference already saved
      } finally {
        setSavingNotifPref(false);
      }
    }
  };

  const handleRequestBgLocation = () => {
    try {
      const native = (window as any).CeovaNative;
      native?.requestBackgroundLocationPermission?.();
      window.setTimeout(() => {
        if (typeof native?.hasBackgroundLocationPermission === 'function') {
          setHasBgLocation(Boolean(native.hasBackgroundLocationPermission()));
        }
      }, 2000);
    } catch {}
  };

  const detectLocation = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsError('Geolocation is not supported on this device.');
      return;
    }
    setGpsLoading(true);
    setGpsError(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setGpsCoords({ lat, lng });
        try {
          const res = await fetch(`/api/geocode/reverse?lat=${lat}&lng=${lng}`, {
            cache: 'no-store',
          });
          const json = await res.json();
          if (res.ok && json.success) {
            if (json.address) setNewAddress(json.address);
            if (json.pincode) setNewPincode(json.pincode);
          }
        } catch {
          // keep coordinates even if reverse geocode fails
        } finally {
          setGpsLoading(false);
        }
      },
      (err) => {
        setGpsLoading(false);
        setGpsError(
          err?.code === 1
            ? 'Location permission denied. Enable GPS or enter your address manually.'
            : 'Unable to detect current location.'
        );
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }, []);

  const loadProfileData = useCallback(async () => {
    if (isTesterSession()) {
      setUser(TESTER_CUSTOMER_USER);
      setAuthChecked(true);
      setEditName(TESTER_CUSTOMER_USER.user_metadata.full_name);
      setEditPhone(TESTER_CUSTOMER_USER.user_metadata.phone);
      setOrders(TESTER_DEMO_ORDERS);
      setSavedLocations(
        TESTER_DEMO_SAVED_LOCATIONS.map((m) => ({
          id: m.id,
          label: m.label,
          address: m.address,
          landmark: m.landmark,
          pincode: m.pincode,
          lat: m.lat,
          lng: m.lng,
        }))
      );
      setLocationsLoaded(true);
      setLoadingOrders(false);
      signalAppReady();
      return;
    }
    const cachedUser = loadDeviceCache<any>(CUSTOMER_USER_CACHE_KEY);
    const cachedOrders = loadDeviceCache<any[]>(CUSTOMER_ORDERS_CACHE_KEY);
    if (cachedUser?.id) {
      setUser(cachedUser);
      setAuthChecked(true);
      setEditName(cachedUser.user_metadata?.full_name || '');
      setEditPhone(cachedUser.user_metadata?.phone || '');
    }
    if (Array.isArray(cachedOrders) && cachedOrders.length > 0) {
      setOrders(cachedOrders);
      setLoadingOrders(false);
    } else {
      setLoadingOrders(true);
    }

    try {
      const supabase = createClient();
      const { user: authUser, isTransientFailure } = await recoverAuthenticatedUser(supabase);
      if (authUser) {
        saveDeviceCache(CUSTOMER_USER_CACHE_KEY, authUser);
        setUser(authUser);
        setEditName(authUser.user_metadata?.full_name || '');
        setEditPhone(authUser.user_metadata?.phone || '');
      } else if (!isTransientFailure && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
        removeDeviceCache(CUSTOMER_USER_CACHE_KEY);
        setUser(null);
      }
      setAuthChecked(true);

      let localIds: string[] = [];
      try {
        const raw = localStorage.getItem('ceova_order_history_ids');
        if (raw) localIds = JSON.parse(raw);
      } catch {}

      const qs = localIds.length > 0 ? `?orderIds=${encodeURIComponent(localIds.join(','))}` : '';
      const res = await fetch(`/api/customer/history${qs}`, { cache: 'no-store' });
      const json = await res.json();

      const merged = mergeWithSupabaseUser(authUser);
      const stored: SavedLocation[] = (merged.savedAddresses || []).map((m) => ({
        id: m.id,
        label: m.label || 'Saved',
        address: m.address,
        landmark: m.landmark || '',
        pincode: m.pincode || '',
        lat: m.lat,
        lng: m.lng,
      }));
      const seen = new Set(stored.map((l) => `${l.address}`.toLowerCase()));

      if (json.success) {
        const list = json.orders || [];
        setOrders(list);
        saveDeviceCache(CUSTOMER_ORDERS_CACHE_KEY, list.slice(0, 30));
        for (const o of list) {
          const addr = String(o.delivery_address || '').trim();
          if (addr && !seen.has(addr.toLowerCase())) {
            seen.add(addr.toLowerCase());
            stored.push({
              id: `ord-${o.id}`,
              label: o.delivery_landmark || 'Order Address',
              address: addr,
              landmark: o.delivery_landmark || '',
            });
          }
        }
      }
      setSavedLocations(stored);
      setLocationsLoaded(true);
      if (stored.length === 0) {
        setShowAddForm(true);
      }
    } catch {
      setAuthChecked(true);
      setLocationsLoaded(true);
    } finally {
      setLoadingOrders(false);
      signalAppReady();
    }
  }, []);

  useEffect(() => {
    loadProfileData();
  }, [loadProfileData]);

  const persistLocations = async (next: SavedLocation[]) => {
    if (isTesterSession()) {
      setTesterNotice('Tester Mode is read-only. Saved addresses cannot be modified.');
      return;
    }
    setSavedLocations(next);
    const asDeliveryAddresses: SavedDeliveryAddress[] = next.map((l) => ({
      id: l.id,
      category:
        l.label.toLowerCase() === 'work'
          ? 'WORK'
          : l.label.toLowerCase() === 'hotel'
            ? 'HOTEL'
            : l.label.toLowerCase() === 'home'
              ? 'HOME'
              : 'OTHER',
      label: l.label,
      recipientName: user?.user_metadata?.full_name || 'Customer',
      recipientPhone: user?.user_metadata?.phone || '',
      recipientEmail: user?.email || '',
      address: l.address,
      pincode: l.pincode,
      landmark: l.landmark,
      lat: l.lat,
      lng: l.lng,
    }));

    writeLocalProfile(
      {
        savedAddresses: asDeliveryAddresses,
        defaultAddress: asDeliveryAddresses[0]?.address || '',
        defaultPincode: asDeliveryAddresses[0]?.pincode || '',
      },
      user?.id || null
    );

    if (user) {
      try {
        const supabase = createClient();
        await supabase.auth.updateUser({
          data: {
            saved_addresses: asDeliveryAddresses,
            default_address: asDeliveryAddresses[0]?.address || undefined,
            default_pincode: asDeliveryAddresses[0]?.pincode || undefined,
          },
        });
      } catch {}
    }
  };

  const addSavedLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isTesterSession()) {
      setTesterNotice('Tester Mode is read-only. Adding new addresses is disabled.');
      return;
    }
    if (!newAddress.trim()) return;
    setSavingLoc(true);
    try {
      const next: SavedLocation[] = [
        {
          id: `loc-${Date.now()}`,
          label: newLabel.trim() || 'Home',
          address: newAddress.trim(),
          landmark: newLandmark.trim() || undefined,
          pincode: newPincode.trim() || undefined,
          lat: gpsCoords?.lat,
          lng: gpsCoords?.lng,
        },
        ...savedLocations,
      ];
      await persistLocations(next);
      setNewLandmark('');
      setShowAddForm(false);
    } finally {
      setSavingLoc(false);
    }
  };

  useEffect(() => {
    if (!locationsLoaded || savedLocations.length > 0) return;
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setGpsCoords({ lat, lng });
        try {
          const res = await fetch(`/api/geocode/reverse?lat=${lat}&lng=${lng}`, {
            cache: 'no-store',
          });
          const json = await res.json();
          if (res.ok && json.success && json.address) {
            setNewAddress(json.address);
            if (json.pincode) setNewPincode(json.pincode);
            const autoHome: SavedLocation = {
              id: `loc-${Date.now()}`,
              label: 'Home',
              address: json.address,
              pincode: json.pincode || undefined,
              lat,
              lng,
            };
            await persistLocations([autoHome]);
            setShowAddForm(false);
          }
        } catch {
          // keep form open so user can enter manually
        } finally {
          setGpsLoading(false);
        }
      },
      () => setGpsLoading(false),
      { enableHighAccuracy: true, timeout: 8000 }
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locationsLoaded]);

  const removeLocation = async (id: string) => {
    if (isTesterSession()) {
      setTesterNotice('Tester Mode is read-only. Removing addresses is disabled.');
      return;
    }
    if (savedLocations.length <= 1) return;
    const next = savedLocations.filter((l) => l.id !== id);
    await persistLocations(next);
  };

  const handleSignOut = async () => {
    setLoggingOut(true);
    try {
      const wasTester = isTesterSession();
      clearTesterSession();
      if (!wasTester) {
        const supabase = createClient();
        await supabase.auth.signOut();
      }
      clearSessionVault();
      removeDeviceCache(CUSTOMER_USER_CACHE_KEY);
      removeDeviceCache(CUSTOMER_ORDERS_CACHE_KEY);
      clearLocalProfile();
      setUser(null);
      setShowLogoutConfirm(false);
      router.push(wasTester ? '/login' : '/');
    } finally {
      setLoggingOut(false);
    }
  };

  const handleSaveUserInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (isTesterSession()) {
      setTesterNotice('Tester Mode is read-only. Profile details cannot be modified.');
      setEditingInfo(false);
      return;
    }
    setSavingInfo(true);
    try {
      const cleanName = editName.trim();
      const cleanPhone = editPhone.trim();
      const supabase = createClient();
      const { data, error } = await supabase.auth.updateUser({
        data: {
          full_name: cleanName || undefined,
          phone: cleanPhone || undefined,
        },
      });
      if (!error && data?.user) {
        setUser(data.user);
      }
      writeLocalProfile(
        {
          name: cleanName,
          phone: cleanPhone,
        },
        user.id
      );
      setEditingInfo(false);
    } finally {
      setSavingInfo(false);
    }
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
              onClick={() => setShowLogoutConfirm(true)}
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
        {isTesterSession() && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 text-xs text-amber-950 space-y-1">
            <p className="font-bold">Tester Account — Read-Only Preview</p>
            <p className="text-[11px] text-amber-800">
              {testerNotice || 'You are browsing with the Tester sandbox account. Profile updates, address edits, and live orders are disabled.'}
            </p>
          </div>
        )}
        {/* 1. User Info */}
        <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
          {!authChecked ? (
            <div className="py-4 flex items-center justify-center">
              <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
            </div>
          ) : user ? (
            editingInfo ? (
              <form onSubmit={handleSaveUserInfo} className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-slate-900">Edit Profile Info</span>
                  <button
                    type="button"
                    onClick={() => setEditingInfo(false)}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={editPhone}
                      onChange={(e) => setEditPhone(e.target.value)}
                      placeholder="10-digit mobile number"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingInfo(false)}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingInfo}
                    className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold disabled:opacity-50"
                  >
                    {savingInfo ? 'Saving...' : 'Save'}
                  </button>
                </div>
              </form>
            ) : (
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
                <button
                  type="button"
                  onClick={() => {
                    setEditName(user.user_metadata?.full_name || '');
                    setEditPhone(user.user_metadata?.phone || '');
                    setEditingInfo(true);
                  }}
                  aria-label="Edit profile info"
                  title="Edit profile info"
                  className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-700 shrink-0 cursor-pointer"
                >
                  <Pencil className="w-4 h-4" />
                </button>
              </div>
            )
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

        {/* 2. Locations with Auto Detection */}
        <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-rose-600" />
              <span>Saved Locations</span>
            </h2>
            <div className="flex items-center gap-2">
              {savedLocations.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setShowAddForm((prev) => {
                      const next = !prev;
                      if (next) {
                        setNewLabel('Other');
                        setNewAddress('');
                        setNewPincode('');
                        setNewLandmark('');
                        detectLocation();
                      }
                      return next;
                    });
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-900 text-white text-[11px] font-bold hover:bg-black cursor-pointer"
                >
                  {showAddForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                  <span>{showAddForm ? 'Close' : 'Add Location'}</span>
                </button>
              )}
              {showAddForm && (
                <button
                  type="button"
                  onClick={detectLocation}
                  disabled={gpsLoading}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-semibold hover:bg-rose-100 cursor-pointer"
                >
                  <Compass className={`w-3.5 h-3.5 ${gpsLoading ? 'animate-spin' : ''}`} />
                  <span>{gpsLoading ? 'Detecting...' : 'Detect GPS'}</span>
                </button>
              )}
            </div>
          </div>

          {showAddForm && (
            <>
              {savedLocations.length === 0 && (
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 font-medium">
                  At least 1 <strong>Home</strong> location is required. Auto-detecting your GPS address...
                </div>
              )}

              {gpsCoords && (
                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-800 font-medium">
                  Location detected ({gpsCoords.lat.toFixed(4)}, {gpsCoords.lng.toFixed(4)}) — address &amp; pincode auto-filled below.
                </div>
              )}

              {gpsError && (
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-800">
                  {gpsError}
                </div>
              )}

              <form onSubmit={addSavedLocation} className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                      Label
                    </label>
                    <input
                      type="text"
                      value={savedLocations.length === 0 ? 'Home' : newLabel}
                      disabled={savedLocations.length === 0}
                      onChange={(e) => setNewLabel(e.target.value)}
                      placeholder="Home, Work"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs disabled:bg-slate-50"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                      Pincode
                    </label>
                    <input
                      type="text"
                      value={newPincode}
                      onChange={(e) => setNewPincode(e.target.value)}
                      placeholder="e.g. 248001"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                    Landmark
                  </label>
                  <input
                    type="text"
                    value={newLandmark}
                    onChange={(e) => setNewLandmark(e.target.value)}
                    placeholder="Near Main Gate / Temple / Mall"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                    Full Address *
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={newAddress}
                    onChange={(e) => setNewAddress(e.target.value)}
                    placeholder="House / Flat No., Street, Area, City..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingLoc}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-black cursor-pointer disabled:opacity-50"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{savingLoc ? 'Saving...' : 'Save Location'}</span>
                </button>
              </form>
            </>
          )}

          {savedLocations.length === 0 ? (
            !showAddForm && (
              <p className="text-xs text-slate-400 text-center py-2">No saved locations yet.</p>
            )
          ) : (
            <div className="space-y-2 pt-1">
              {savedLocations.map((loc, idx) => {
                const isCompulsoryHome = savedLocations.length === 1 || (idx === 0 && loc.label.toLowerCase() === 'home');
                return (
                  <div
                    key={loc.id}
                    className="flex items-start justify-between gap-2 p-3 rounded-xl bg-slate-50 border border-slate-100"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-bold text-slate-900">{loc.label}</span>
                        {loc.pincode && (
                          <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-semibold text-slate-600">
                            {loc.pincode}
                          </span>
                        )}
                        {isCompulsoryHome && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-[10px] font-semibold text-emerald-700">
                            Required
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 break-words">{loc.address}</p>
                      {loc.landmark && (
                        <p className="text-[11px] text-slate-400">Landmark: {loc.landmark}</p>
                      )}
                    </div>
                    {savedLocations.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeLocation(loc.id)}
                        className="p-1 text-slate-400 hover:text-rose-600 shrink-0"
                        title="Remove location"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* 3. Order History */}
        <section id="order-history" className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-3">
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
                const detailHref = slug ? `/store/${slug}/orders/${o.id}?from=profile` : null;
                const itemsSummary = (o.order_items || [])
                  .map((i: any) => `${i.quantity || 1}× ${i.dish_name}`)
                  .join(', ');
                const cardInner = (
                  <div className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/50 hover:border-slate-300 hover:bg-white transition-colors space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-slate-900 truncate">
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
                          <p className="text-[11px] text-slate-600 mt-1 line-clamp-1">
                            {itemsSummary}
                          </p>
                        )}
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-white border border-slate-200 text-slate-700 shrink-0">
                        {o.delivery_status === 'delivered' ? 'Delivered' : o.status}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-200/60">
                      <span className="font-bold text-slate-900">
                        {formatCurrency(Number(o.total_amount || 0), currency)}
                      </span>
                      {detailHref && (
                        <span className="text-[11px] font-bold text-rose-600">
                          View Details →
                        </span>
                      )}
                    </div>
                  </div>
                );

                return detailHref ? (
                  <Link key={o.id} href={detailHref} className="block">
                    {cardInner}
                  </Link>
                ) : (
                  <div key={o.id}>{cardInner}</div>
                );
              })}
            </div>
          )}
        </section>

        {/* App Settings -> Notification Settings */}
        <section id="app-settings" className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200/80 text-slate-800 flex items-center justify-center shrink-0">
              <Settings className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">App Settings</h2>
              <p className="text-[11px] text-slate-500">Manage preferences &amp; alerts</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowNotifSettings((prev) => !prev)}
            className="w-full flex items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-100/80 transition-colors text-left cursor-pointer"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-200/80 text-amber-600 flex items-center justify-center shrink-0">
                <Bell className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900">Notification Settings</p>
                <p className="text-[11px] text-slate-500 truncate">
                  Nearby craving alerts {cravingAlertsOn ? '• On' : '• Off'}
                </p>
              </div>
            </div>
            <ChevronRight
              className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                showNotifSettings ? 'rotate-90' : ''
              }`}
            />
          </button>

          {showNotifSettings && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-xs font-bold text-slate-900">Nearby Craving Alerts</p>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Get a reminder with <strong>Order Now</strong> and <strong>Direction</strong>{' '}
                    buttons when you come within 100m outside a restaurant you&apos;ve ordered from.
                  </p>
                  <p className="text-[10px] font-semibold text-emerald-700">
                    {cravingFenceCount > 0
                      ? `Enabled for ${cravingFenceCount} restaurant${cravingFenceCount > 1 ? 's' : ''} you ordered from`
                      : 'Order once from any restaurant to activate alerts for it'}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={cravingAlertsOn}
                  aria-label="Toggle nearby craving alerts"
                  disabled={savingNotifPref}
                  onClick={() => void handleToggleCravingAlerts()}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                    cravingAlertsOn ? 'bg-emerald-600' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                      cravingAlertsOn ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {isNativeApp && cravingAlertsOn && !hasBgLocation && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <p className="text-[11px] text-amber-900 leading-snug">
                    Allow background location (&ldquo;Allow all the time&rdquo;) so nearby craving
                    alerts work even when Ceova Order is closed.
                  </p>
                  <button
                    type="button"
                    onClick={handleRequestBgLocation}
                    className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-[11px] font-bold shrink-0 cursor-pointer hover:bg-black"
                  >
                    Allow Always
                  </button>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Legal, Privacy & DPDP Data Rights */}
        <section className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <Scale className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                Legal, Privacy &amp; Data Rights
              </h2>
              <p className="text-[11px] text-slate-500">
                Effective 15 Jan 2027 &bull; Governed by laws of India (Patna, Bihar)
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <Link
              href="/privacy"
              className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-100/80 transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <Shield className="w-4 h-4 text-amber-600 shrink-0" />
                <div>
                  <p className="font-bold text-slate-900">Privacy Policy</p>
                  <p className="text-[11px] text-slate-500">DPDP Act 2023 &amp; Rules 2025 rights</p>
                </div>
              </div>
              <ArrowUpRight className="w-4 h-4 text-slate-400 shrink-0" />
            </Link>

            <Link
              href="/terms"
              className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-100/80 transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <FileText className="w-4 h-4 text-slate-700 shrink-0" />
                <div>
                  <p className="font-bold text-slate-900">Terms &amp; Conditions</p>
                  <p className="text-[11px] text-slate-500">Orders, payments &amp; restaurant terms</p>
                </div>
              </div>
              <ArrowUpRight className="w-4 h-4 text-slate-400 shrink-0" />
            </Link>
          </div>

          <Link
            href="/account-request"
            className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-rose-200/80 bg-rose-50/50 hover:bg-rose-50 transition-colors text-xs"
          >
            <div className="flex items-center gap-2.5">
              <Trash2 className="w-4 h-4 text-rose-600 shrink-0" />
              <div>
                <p className="font-bold text-slate-900">Delete Account or Share My Account Details</p>
                <p className="text-[11px] text-slate-500">Submit a DPDP Act 2023 data access or account erasure request</p>
              </div>
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-400 shrink-0" />
          </Link>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px] text-slate-600 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span>
              Want to access, correct, or erase your personal data (processed within 30–60 days)?
            </span>
            <a
              href="mailto:support@ceovaai.com?subject=Customer%20Data%20Privacy%20%2F%20Erasure%20Request"
              className="font-bold text-rose-600 hover:underline shrink-0"
            >
              Request via support@ceovaai.com
            </a>
          </div>
        </section>
      </main>

      <CustomerAuthModal
        isOpen={authOpen}
        onClose={() => setAuthOpen(false)}
        onSuccess={() => loadProfileData()}
      />

      {showLogoutConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="max-w-sm w-full bg-white rounded-2xl shadow-2xl border border-slate-200 p-6">
            <h3 className="text-base font-extrabold text-slate-900">Sign Out of Ceova?</h3>
            <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
              Your saved addresses and account cache on this device will be cleared until you sign back in.
            </p>
            <div className="flex items-center justify-end gap-2 mt-5">
              <button
                type="button"
                disabled={loggingOut}
                onClick={() => setShowLogoutConfirm(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={loggingOut}
                onClick={handleSignOut}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {loggingOut && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Confirm Logout</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
