'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  QrCode,
  Utensils,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  Phone,
  Mail,
  Globe,
  MapPin,
  Clock,
  Compass,
  Settings,
  Heart,
  ChevronDown,
  ExternalLink,
  MessageCircle,
} from 'lucide-react';
import { FacebookIcon, InstagramIcon, TwitterIcon, WhatsAppIcon } from '@/components/ui/SocialIcons';
import { Button } from '@/components/ui/Button';
import { getGuestSession, clearGuestSession, GuestSessionState } from '@/lib/guest-session';
import { calculateDistanceMeters, formatDistance } from '@/lib/geofence';
import { QRScannerModal } from '@/components/scanner/QRScannerModal';
import { playTap } from '@/lib/audio';
import { useCustomer } from '@/context/CustomerContext';
import { CustomerWaitingPage } from '@/components/CustomerWaitingPage';
import { NearbyRestaurantsList } from '@/components/NearbyRestaurantsList';
import { CustomerAuthModal } from '@/components/auth/CustomerAuthModal';
import { HomeBottomNav } from '@/components/HomeBottomNav';
import { createClient } from '@/lib/supabase/client';
import { LogOut, UserCheck } from 'lucide-react';
import { loadDeviceCache, removeDeviceCache, saveDeviceCache, signalAppReady } from '@/lib/device-cache';
import { recoverAuthenticatedUser, saveSessionToVault, clearSessionVault } from '@/lib/session-persistence';
import {
  isTesterSession,
  clearTesterSession,
  TESTER_CUSTOMER_USER,
} from '@/lib/tester-sandbox';

const CUSTOMER_USER_CACHE_KEY = 'ceova_customer_user_cache_v1';
const GPS_CACHE_KEY = 'ceova_gps_coords_v1';

export default function CustomerPortalLandingPage() {
  const router = useRouter();
  const { isInsideGeofence, setRestaurant: setGlobalRestaurant } = useCustomer();

  // Active Dining Session
  const [activeSession, setActiveSession] = useState<GuestSessionState | null>(null);

  // Restaurant Data
  const [restaurant, setRestaurant] = useState<any>(null);
  const [isLoadingRestaurant, setIsLoadingRestaurant] = useState(true);

  // Modals & Auth
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authUser, setAuthUser] = useState<any>(null);
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    if (isTesterSession()) {
      setAuthUser(TESTER_CUSTOMER_USER);
      setAuthChecked(true);
      return;
    }

    const cachedUser = loadDeviceCache<any>(CUSTOMER_USER_CACHE_KEY);
    if (cachedUser?.id) {
      setAuthUser(cachedUser);
      setAuthChecked(true);
    }

    const supabase = createClient();
    recoverAuthenticatedUser(supabase).then(({ user: nextUser, isTransientFailure }) => {
      if (isTesterSession()) {
        setAuthUser(TESTER_CUSTOMER_USER);
        setAuthChecked(true);
        return;
      }
      if (nextUser) {
        saveDeviceCache(CUSTOMER_USER_CACHE_KEY, nextUser);
        setAuthUser(nextUser);
      } else if (!isTransientFailure && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
        removeDeviceCache(CUSTOMER_USER_CACHE_KEY);
        setAuthUser(null);
      }
      setAuthChecked(true);
    }).catch(() => {
      setAuthChecked(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (isTesterSession()) return;
      if (session?.user) {
        saveSessionToVault(session);
        saveDeviceCache(CUSTOMER_USER_CACHE_KEY, session.user);
        setAuthUser(session.user);
      } else if (event === 'SIGNED_OUT') {
        clearSessionVault();
        removeDeviceCache(CUSTOMER_USER_CACHE_KEY);
        setAuthUser(null);
      }
      setAuthChecked(true);
    });
    return () => sub?.subscription?.unsubscribe();
  }, []);

  // Geofence & Location State
  const [userCoords, setUserCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [locationStatus, setLocationStatus] = useState<'prompt' | 'granted' | 'denied'>('prompt');

  useEffect(() => {
    const cached = loadDeviceCache<{ latitude: number; longitude: number }>(GPS_CACHE_KEY);
    if (cached?.latitude && cached?.longitude) {
      setUserCoords({ latitude: cached.latitude, longitude: cached.longitude });
      setLocationStatus('granted');
    }
  }, []);

  // 1. Load active guest session on mount
  useEffect(() => {
    const session = getGuestSession();
    if (session && session.sessionId) {
      queueMicrotask(() => setActiveSession(session));
    }
  }, []);

  // 2. Fetch Restaurant Profile & Geofence
  const fetchRestaurantInfo = async () => {
    try {
      const res = await fetch('/api/restaurant/info');
      const data = await res.json();
      if (data.success && data.restaurant) {
        setRestaurant(data.restaurant);
        setGlobalRestaurant(data.restaurant);
      }
    } catch (err) {
      console.warn('Failed to fetch restaurant info:', err);
    } finally {
      setIsLoadingRestaurant(false);
    }
  };

  useEffect(() => {
    fetchRestaurantInfo();
    if (typeof window === 'undefined') return;
    const onResume = () => {
      if (!isTesterSession()) {
        const supabase = createClient();
        recoverAuthenticatedUser(supabase).then(({ user: nextUser }) => {
          if (nextUser) {
            saveDeviceCache(CUSTOMER_USER_CACHE_KEY, nextUser);
            setAuthUser(nextUser);
          }
        }).finally(() => {
          signalAppReady();
        });
      }
      fetchRestaurantInfo();
    };
    window.addEventListener('ceova:resume-from-offline', onResume);
    window.addEventListener('online', onResume);
    return () => {
      window.removeEventListener('ceova:resume-from-offline', onResume);
      window.removeEventListener('online', onResume);
    };
  }, []);

  useEffect(() => {
    if (authChecked && !isLoadingRestaurant) {
      signalAppReady();
    }
  }, [authChecked, isLoadingRestaurant]);

  // 3. Always detect current live GPS location on mount
  useEffect(() => {
    if (!navigator.geolocation) {
      setLocationStatus('denied');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        };
        setUserCoords(coords);
        setLocationStatus('granted');
        saveDeviceCache(GPS_CACHE_KEY, { ...coords, updatedAt: Date.now() });
      },
      (err) => {
        console.warn('Geolocation error:', err.message);
        setLocationStatus('denied');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }, []);

  // 4. Calculate Distance & Geofence Status
  const { distanceMeters, isWithinGeofence } = useMemo(() => {
    if (!restaurant?.geofence) {
      return { distanceMeters: null, isWithinGeofence: false };
    }

    const { latitude: restLat, longitude: restLon, radiusMeters, enabled } = restaurant.geofence;

    // If geofence is explicitly disabled, customer is allowed inside
    if (enabled === false) {
      return { distanceMeters: null, isWithinGeofence: true };
    }

    if (!userCoords || !restLat || !restLon) {
      return { distanceMeters: null, isWithinGeofence: false };
    }

    const dist = calculateDistanceMeters(
      userCoords.latitude,
      userCoords.longitude,
      restLat,
      restLon
    );

    const within = dist <= (radiusMeters || 200);
    return { distanceMeters: dist, isWithinGeofence: within };
  }, [restaurant, userCoords]);

  const isInsideRestaurant = useMemo(() => {
    if (restaurant?.geofence?.enabled === false) return true;
    if (isInsideGeofence === true) return true;
    if (isInsideGeofence === false) return false;
    if (userCoords) return Boolean(isWithinGeofence);
    return false;
  }, [restaurant?.geofence?.enabled, isInsideGeofence, userCoords, isWithinGeofence]);

  if (restaurant?.status === 'suspended' || restaurant?.isCreditsPaused) {
    return (
      <CustomerWaitingPage
        restaurantName={restaurant?.name}
        tableNumber={activeSession?.tableNumber}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col justify-between selection:bg-rose-500 selection:text-white relative overflow-x-clip font-sans">
      {/* Background Ambient Glows */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-2xl h-96 bg-gradient-to-b from-rose-100/40 via-amber-50/30 to-transparent blur-3xl pointer-events-none -z-10" />

      {/* TOP NAVIGATION BAR */}
      <header className="fixed top-0 inset-x-0 z-50 w-full bg-white/95 backdrop-blur-md border-b border-slate-200/80 pt-[var(--ceova-customer-top,16px)] pb-3 px-4">
        <div className="max-w-md mx-auto flex items-center justify-between">
        {/* Restaurant Brand or User Profile */}
        <div className="flex items-center gap-2.5">
          {activeSession ? (
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-500 to-orange-500 text-white flex items-center justify-center font-bold text-sm shadow-xs">
                {(activeSession.guestName || 'G').charAt(0).toUpperCase()}
              </div>
              <div>
                <span className="font-extrabold text-sm tracking-tight text-slate-900 block leading-tight">
                  {activeSession.guestName || 'Valued Guest'}
                </span>
                <span className="text-[10px] text-emerald-600 font-semibold block leading-tight">
                  {activeSession.tableNumber ? `Seated at ${activeSession.tableNumber}` : 'Dining Guest'}
                </span>
              </div>
            </div>
          ) : isInsideRestaurant && restaurant?.logoUrl ? (
            <div className="flex items-center gap-2.5">
              <img
                src={restaurant.logoUrl}
                alt={restaurant.name || 'Restaurant Logo'}
                className="w-9 h-9 rounded-xl object-cover border border-slate-200/80 shadow-xs"
              />
              <div>
                <span className="font-extrabold text-sm tracking-tight text-slate-900 block leading-tight">
                  {restaurant?.name || 'Restaurant Dining'}
                </span>
                <span className="text-[10px] text-slate-400 font-semibold block leading-tight">
                  {restaurant?.restaurantType || 'Guest Portal'}
                </span>
              </div>
            </div>
          ) : isInsideRestaurant && restaurant ? (
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center font-black text-sm shadow-xs">
                {(restaurant?.name || 'R').charAt(0).toUpperCase()}
              </div>
              <div>
                <span className="font-extrabold text-sm tracking-tight text-slate-900 block leading-tight">
                  {restaurant?.name || 'Restaurant Dining'}
                </span>
                <span className="text-[10px] text-slate-400 font-semibold block leading-tight">
                  {restaurant?.restaurantType || 'Guest Portal'}
                </span>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center p-1.5 shadow-xs border border-slate-800">
                <img src="/ceova-logo.png" alt="Ceova" className="w-full h-full object-contain" />
              </div>
              <div>
                <span className="font-extrabold text-sm tracking-tight text-slate-900 block leading-tight">
                  Ceova
                </span>
                <span className="text-[10px] text-slate-400 font-semibold block leading-tight">
                  Dining Platform
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          {!authChecked ? (
            <div className="w-9 h-9 rounded-full bg-slate-100 border border-slate-200 animate-pulse" aria-hidden="true" />
          ) : authUser ? (
            <Link
              href="/profile"
              className="w-9 h-9 rounded-full bg-white border border-slate-200 flex items-center justify-center overflow-hidden hover:bg-slate-50 shadow-2xs"
              title="My Profile"
              aria-label="My Profile"
            >
              {authUser.user_metadata?.avatar_url || authUser.user_metadata?.picture ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={authUser.user_metadata.avatar_url || authUser.user_metadata.picture}
                  alt="Profile"
                  className="w-full h-full object-cover"
                />
              ) : (
                <UserCheck className="w-4 h-4 text-emerald-600" />
              )}
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => setIsAuthModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-900 text-white text-xs font-bold hover:bg-black shadow-xs cursor-pointer"
            >
              <span>Sign In</span>
            </button>
          )}
        </div>
        </div>
      </header>

      {/* MAIN CONTAINER */}
      <main className="w-full max-w-md mx-auto flex-1 px-4 pt-[calc(4rem+var(--ceova-customer-top,16px))] pb-[calc(5.5rem+var(--ceova-customer-bottom,16px))] space-y-5">
        {isTesterSession() && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs text-amber-950">
            <span className="font-semibold">
              Tester Mode (Read-Only) — Browse demo &amp; live stores safely. Orders are disabled.
            </span>
            <button
              type="button"
              onClick={() => {
                clearTesterSession();
                removeDeviceCache(CUSTOMER_USER_CACHE_KEY);
                setAuthUser(null);
              }}
              className="px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-amber-900 font-bold shrink-0 cursor-pointer"
            >
              Exit
            </button>
          </div>
        )}
        {/* 1. Resume Active Session Card (if user has an open table session) */}
        {activeSession && (
          <div className="bg-white rounded-3xl p-5 shadow-xl border border-blue-200 ring-2 ring-blue-500/10 space-y-3.5 animate-in fade-in duration-300">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-blue-600 animate-ping" />
                <span>Active Table Session</span>
              </span>
              <button
                onClick={() => {
                  clearGuestSession();
                  setActiveSession(null);
                }}
                className="text-[11px] text-slate-400 hover:text-slate-600 underline"
              >
                Leave Table
              </button>
            </div>

            <div>
              <h2 className="text-base font-bold text-slate-900">
                {activeSession.tableNumber} • {activeSession.guestName}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                You have an active dining session open at this table.
              </p>
            </div>

            <Link href={`/table/${activeSession.sessionId}`} className="block">
              <Button size="md" className="w-full gap-2 shadow-md">
                <span>Resume Dining Session</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>
        )}

        {/* 2. DYNAMIC CONTENT: GEOFENCE SWITCH */}
        {isInsideRestaurant && restaurant ? (
          /* ========================================================================= */
          /* STATE B: INSIDE RESTAURANT GEOFENCE -> SHOW RESTAURANT INFO, SOCIAL, CALL */
          /* ========================================================================= */
          <div className="space-y-5 animate-in fade-in duration-300">
            {/* Restaurant Profile Card with Dynamic Theme Customization */}
            <div className="bg-white rounded-3xl p-6 shadow-xl border border-slate-100 space-y-5 relative overflow-hidden">
              {/* Dynamic Theme Color Top Glow */}
              {restaurant.landingPage?.primaryColor && (
                <div
                  className="absolute top-0 right-0 w-52 h-52 rounded-full blur-3xl opacity-20 -z-10 pointer-events-none"
                  style={{ backgroundColor: restaurant.landingPage.primaryColor }}
                />
              )}

              {/* Floating Hero Visual Showcase (e.g. coffee cup, samosa platter, taco meal) */}
              {restaurant.landingPage?.heroImageUrl && (
                <div className="relative w-full h-44 rounded-2xl overflow-hidden shadow-md -mt-1">
                  <img
                    src={restaurant.landingPage.heroImageUrl}
                    alt={restaurant.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent" />
                  <div className="absolute bottom-3 left-3 text-white">
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-black/60 backdrop-blur-xs">
                      {restaurant.landingPage.heroBadge || 'Signature Highlights'}
                    </span>
                  </div>
                </div>
              )}

              {/* Identity Header */}
              <div className="flex items-start gap-3.5">
                <div className="w-14 h-14 rounded-2xl bg-black border border-slate-200 text-white flex items-center justify-center shrink-0 font-black text-2xl shadow-md p-1.5 overflow-hidden">
                  {restaurant.logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={restaurant.logoUrl} alt={restaurant.name} className="w-full h-full object-contain" />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src="/ceova-logo.png" alt="Ceova" className="w-full h-full object-contain" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h1 className="text-lg font-black text-slate-900 tracking-tight truncate">
                      {restaurant.landingPage?.heroHeadline || restaurant.name}
                    </h1>
                    <span className="shrink-0 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold">
                      {restaurant.landingPage?.heroBadge || 'Open'}
                    </span>
                  </div>
                  {restaurant.landingPage?.tagline && (
                    <p className="text-[11px] font-semibold text-slate-700 mt-0.5 truncate">
                      {restaurant.landingPage.tagline}
                    </p>
                  )}
                  <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">
                    {restaurant.landingPage?.subheadline || restaurant.description}
                  </p>
                  {restaurant.address && (
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-1">
                      <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                      <span className="truncate">{restaurant.address}, {restaurant.city}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Featured Category Badges / Pills */}
              {restaurant.landingPage?.featuredCategories && restaurant.landingPage.featuredCategories.length > 0 && (
                <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none pt-1">
                  {restaurant.landingPage.featuredCategories.map((c: any) => (
                    <div
                      key={c.id}
                      className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-100 text-xs font-bold text-slate-700 flex items-center gap-1.5 shadow-2xs shrink-0 hover:bg-slate-100 transition-colors"
                    >
                      <span>{c.icon || '🍽️'}</span>
                      <span>{c.name}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Quick Contact & Helpline Bar */}
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                {(restaurant.landingPage?.helplineNumber || restaurant.helpline) && (
                  <a
                    href={`tel:${restaurant.landingPage?.helplineNumber || restaurant.helpline}`}
                    className="flex items-center justify-center gap-2 p-2.5 rounded-2xl bg-emerald-50 text-emerald-700 font-bold text-xs hover:bg-emerald-100/70 transition-colors border border-emerald-100"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>Call Helpline</span>
                  </a>
                )}
                {(restaurant.landingPage?.contactEmail || restaurant.email) && (
                  <a
                    href={`mailto:${restaurant.landingPage?.contactEmail || restaurant.email}`}
                    className="flex items-center justify-center gap-2 p-2.5 rounded-2xl bg-blue-50 text-blue-700 font-bold text-xs hover:bg-blue-100/70 transition-colors border border-blue-100"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Email Us</span>
                  </a>
                )}
              </div>

              {/* Website Link */}
              {restaurant.website && (
                <a
                  href={restaurant.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-100 text-xs text-slate-700 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <Globe className="w-4 h-4 text-indigo-600" />
                    <span className="font-semibold">Official Website</span>
                  </div>
                  <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                </a>
              )}

              {/* Social Media Profiles Grid */}
              <div className="space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Connect & Follow
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {restaurant.socialLinks?.whatsapp && (
                    <a
                      href={`https://wa.me/${restaurant.socialLinks.whatsapp.replace(/[^0-9]/g, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-50/70 hover:bg-emerald-100/70 border border-emerald-200 text-emerald-800 text-xs font-semibold transition-colors"
                    >
                      <WhatsAppIcon className="w-4 h-4 text-emerald-600" />
                      <span className="truncate">WhatsApp</span>
                    </a>
                  )}

                  {restaurant.socialLinks?.instagram && (
                    <a
                      href={restaurant.socialLinks.instagram}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 p-2.5 rounded-xl bg-pink-50/60 hover:bg-pink-100/60 border border-pink-100 text-pink-700 text-xs font-semibold transition-colors"
                    >
                      <InstagramIcon className="w-4 h-4 text-pink-600" />
                      <span className="truncate">Instagram</span>
                    </a>
                  )}

                  {restaurant.socialLinks?.facebook && (
                    <a
                      href={restaurant.socialLinks.facebook}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 p-2.5 rounded-xl bg-blue-50/60 hover:bg-blue-100/60 border border-blue-100 text-blue-700 text-xs font-semibold transition-colors"
                    >
                      <FacebookIcon className="w-4 h-4 text-blue-600" />
                      <span className="truncate">Facebook</span>
                    </a>
                  )}

                  {restaurant.socialLinks?.twitter && (
                    <a
                      href={restaurant.socialLinks.twitter}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 p-2.5 rounded-xl bg-sky-50/60 hover:bg-sky-100/60 border border-sky-100 text-sky-700 text-xs font-semibold transition-colors"
                    >
                      <TwitterIcon className="w-4 h-4 text-sky-500" />
                      <span className="truncate">Twitter / X</span>
                    </a>
                  )}
                </div>
              </div>

              {/* Table QR Ordering Action */}
              <div className="pt-2">
                <Button
                  onClick={() => {
                    playTap();
                    setIsScannerOpen(true);
                  }}
                  size="lg"
                  className="w-full gap-2.5 shadow-lg text-sm font-bold text-white transition-all"
                  style={{
                    backgroundColor: restaurant.landingPage?.primaryColor || '#2563eb',
                    boxShadow: restaurant.landingPage?.primaryColor
                      ? `0 10px 25px -5px ${restaurant.landingPage.primaryColor}55`
                      : undefined,
                  }}
                >
                  <QrCode className="w-5 h-5" />
                  <span>{restaurant.landingPage?.ctaText || 'Scan Table QR to Order'}</span>
                  <ArrowRight className="w-4 h-4 ml-auto" />
                </Button>
                <p className="text-[11px] text-center text-slate-400 mt-2">
                  Scan the QR code placed on your table to browse the menu.
                </p>
              </div>
            </div>
          </div>
        ) : (
          /* ========================================================================= */
          /* STATE A: CEOVA ORDER HOME — SIGN IN FIRST, THEN DISCOVER NEARBY           */
          /* ========================================================================= */
          <div className="space-y-6 text-center animate-in fade-in duration-300">
            {!authChecked ? (
              <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm text-xs text-slate-500">
                Loading Ceova Order...
              </div>
            ) : !authUser ? (
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xl space-y-5 text-center">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 border border-rose-100 text-rose-600 text-xs font-bold">
                  <Sparkles className="w-3.5 h-3.5 text-rose-500" />
                  <span>Ceova Order</span>
                </div>
                <div className="space-y-2">
                  <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                    Order from Restaurants Near You
                  </h1>
                  <p className="text-xs text-slate-500 leading-relaxed max-w-xs mx-auto">
                    Create your account or sign in with Google or Email to see restaurants available in your area.
                  </p>
                </div>
                <Button
                  type="button"
                  onClick={() => setIsAuthModalOpen(true)}
                  size="lg"
                  className="w-full gap-2 bg-slate-900 hover:bg-black text-white font-bold shadow-md"
                >
                  <span>Sign In / Create Account</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            ) : (
              <NearbyRestaurantsList
                userCoords={userCoords}
                locationStatus={locationStatus}
                onRequestLocation={() => {
                  if (!navigator.geolocation) return;
                  navigator.geolocation.getCurrentPosition(
                    (pos) => {
                      setUserCoords({
                        latitude: pos.coords.latitude,
                        longitude: pos.coords.longitude,
                      });
                      setLocationStatus('granted');
                    },
                    () => setLocationStatus('denied'),
                    { enableHighAccuracy: true, timeout: 8000 }
                  );
                }}
              />
            )}

            {/* Compact Dine-In QR Banner */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex items-center justify-between gap-3 text-left">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                  <QrCode className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900">Dining at a table?</p>
                  <p className="text-[11px] text-slate-500 truncate">
                    Scan the table QR code to order right away.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  playTap();
                  setIsScannerOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs shrink-0 cursor-pointer transition-colors"
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>Scan QR</span>
              </button>
            </div>
          </div>
        )}
      </main>

      <HomeBottomNav />

      {/* QR CAMERA & CODE SCANNER MODAL */}
      <QRScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        restaurantSlug={restaurant?.slug || 'bikaner-w7bt'}
      />

      {/* CUSTOMER AUTH MODAL (GOOGLE / EMAIL) */}
      <CustomerAuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onSuccess={(user) => {
          setAuthUser(user);
          setIsAuthModalOpen(false);
        }}
      />
    </div>
  );
}
