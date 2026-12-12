'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  LocateFixed,
  Mail,
  MapPin,
  Minus,
  Phone,
  Plus,
  ShieldCheck,
  Tag,
  Truck,
  User,
  X,
  AlertCircle,
  Info,
  PhoneOff,
  BellOff,
  DoorOpen,
  Navigation,
  ChevronRight,
} from 'lucide-react';
import { formatCurrency } from '@/lib/format';
import { loadRazorpayCheckoutScript } from '@/lib/razorpay-client';
import { isValidEmail, isValidPhone } from '@/lib/validation/customer';
import { StorefrontBottomNav } from '@/components/store/StorefrontBottomNav';
import { DeliveryMapPicker } from '@/components/store/DeliveryMapPicker';
import { CustomerAuthModal } from '@/components/auth/CustomerAuthModal';
import { createClient } from '@/lib/supabase/client';
import { useCustomer } from '@/context/CustomerContext';
import { loadDeviceCache, removeDeviceCache, saveDeviceCache } from '@/lib/device-cache';
import { cancelCartReminders, scheduleCartReminders } from '@/lib/cart-reminders';
import {
  AddressCategory,
  mergeWithSupabaseUser,
  SavedDeliveryAddress,
  writeLocalProfile,
} from '@/lib/customer-profile';

interface CartItem {
  dishId: string;
  dishName: string;
  price: number;
  quantity: number;
}

export default function DeliveryCheckoutPage() {
  const params = useParams<{ restaurantSlug: string }>();
  const router = useRouter();
  const restaurantSlug = params?.restaurantSlug || '';
  const { clearCart } = useCustomer();

  const [loading, setLoading] = useState(true);
  const [info, setInfo] = useState<any>(null);
  const [cart, setCart] = useState<CartItem[]>([]);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryPincode, setDeliveryPincode] = useState('');
  const [deliveryLandmark, setDeliveryLandmark] = useState('');
  const [deliveryLat, setDeliveryLat] = useState<string>('');
  const [deliveryLng, setDeliveryLng] = useState<string>('');
  const [customerNote, setCustomerNote] = useState('');

  const [locating, setLocating] = useState(false);
  const [checkingZone, setCheckingZone] = useState(false);
  const [zoneResult, setZoneResult] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [savedAddresses, setSavedAddresses] = useState<SavedDeliveryAddress[]>([]);
  const [selectedSavedId, setSelectedSavedId] = useState<string>('myself');
  const [saveForNextTime, setSaveForNextTime] = useState(true);
  const [saveCategory, setSaveCategory] = useState<AddressCategory>('HOME');
  const [saveLabel, setSaveLabel] = useState('Home');

  const [paymentMethod, setPaymentMethod] = useState<'razorpay' | 'cod'>('razorpay');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<any>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [instantSavedMsg, setInstantSavedMsg] = useState<string | null>(null);
  const [mapModalOpen, setMapModalOpen] = useState(false);
  const [authUser, setAuthUser] = useState<any>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [showTaxInfo, setShowTaxInfo] = useState(false);
  const [showPlatformFeeInfo, setShowPlatformFeeInfo] = useState(false);
  const [avoidCalling, setAvoidCalling] = useState(false);
  const [dontRingBell, setDontRingBell] = useState(false);
  const [leaveAtDoor, setLeaveAtDoor] = useState(false);
  const [locationSheetOpen, setLocationSheetOpen] = useState(false);
  const [currentLocPromptOpen, setCurrentLocPromptOpen] = useState(false);

  const syncUserProfile = (user: any) => {
    setAuthUser(user);
    const merged = mergeWithSupabaseUser(user);
    if (merged.name) setCustomerName(merged.name);
    if (merged.phone) setCustomerPhone(merged.phone);
    if (merged.email) setCustomerEmail(merged.email);
    if (merged.defaultAddress) setDeliveryAddress(merged.defaultAddress);
    if (merged.defaultPincode) setDeliveryPincode(merged.defaultPincode);
    if (merged.savedAddresses.length > 0) {
      setSavedAddresses(merged.savedAddresses);
      const homeAddr =
        merged.savedAddresses.find(
          (a) => a.category === 'HOME' || a.label.toLowerCase() === 'home'
        ) || merged.savedAddresses[0];
      if (homeAddr) {
        setSelectedSavedId(homeAddr.id);
        if (homeAddr.recipientName) setCustomerName(homeAddr.recipientName);
        if (homeAddr.recipientPhone) setCustomerPhone(homeAddr.recipientPhone);
        if (homeAddr.recipientEmail) setCustomerEmail(homeAddr.recipientEmail);
        setDeliveryAddress(homeAddr.address);
        setDeliveryPincode(homeAddr.pincode || '');
        setDeliveryLandmark(homeAddr.landmark || '');
        if (homeAddr.category) setSaveCategory(homeAddr.category);
        setSaveLabel(homeAddr.label);
        if (typeof homeAddr.lat === 'number' && typeof homeAddr.lng === 'number') {
          setDeliveryLat(String(homeAddr.lat));
          setDeliveryLng(String(homeAddr.lng));
        }
      }
    }
  };

  useEffect(() => {
    try {
      const savedLocal = loadDeviceCache<any[]>(`ceova_delivery_cart_${restaurantSlug}`);
      if (savedLocal && Array.isArray(savedLocal) && savedLocal.length > 0) {
        setCart(savedLocal);
      } else {
        const legacySession = sessionStorage.getItem(`ceova_delivery_cart_${restaurantSlug}`);
        if (legacySession) {
          const parsed = JSON.parse(legacySession);
          setCart(parsed);
          saveDeviceCache(`ceova_delivery_cart_${restaurantSlug}`, parsed);
        } else {
          const globalPersistent = loadDeviceCache<{ restaurantSlug?: string; items?: any[] }>('ceova_persistent_cart_v1');
          if (globalPersistent?.restaurantSlug === restaurantSlug && Array.isArray(globalPersistent.items) && globalPersistent.items.length > 0) {
            const simplified = globalPersistent.items.map((c: any) => ({
              dishId: c.dishId,
              dishName: c.dishName,
              price: Number(c.unitPrice ?? c.price ?? 0),
              quantity: c.quantity,
            }));
            setCart(simplified);
            saveDeviceCache(`ceova_delivery_cart_${restaurantSlug}`, simplified);
          }
        }
      }
    } catch {}

    const supabase = createClient();
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (data?.session?.user) {
          syncUserProfile(data.session.user);
        }
      })
      .catch(() => {});
    supabase.auth
      .getUser()
      .then(({ data }) => {
        if (data?.user) {
          syncUserProfile(data.user);
        }
      })
      .catch(() => {});
    const {
      data: { subscription: authSub },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      syncUserProfile(session?.user || null);
    });

    let cancelled = false;
    const loadRestaurant = async (attempt = 0) => {
      try {
        const res = await fetch(`/api/restaurant/info?slug=${encodeURIComponent(restaurantSlug)}`, {
          cache: 'no-store',
        });
        const json = await res.json();
        if (cancelled) return;
        if (json.success) {
          setInfo(json);
          setError(null);
        } else {
          setError(json.error || 'Restaurant not found.');
        }
      } catch (e: any) {
        if (cancelled) return;
        if (attempt === 0) {
          setTimeout(() => loadRestaurant(1), 350);
          return;
        }
        setError(e?.message || 'Failed to load restaurant.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    loadRestaurant();
    return () => {
      cancelled = true;
      authSub?.unsubscribe();
    };
  }, [restaurantSlug]);

  const restaurant = info?.restaurant;
  const deliveryCfg = info?.restaurant?.delivery || info?.delivery || {};
  const currency = restaurant?.currency || 'INR';

  const subtotal = useMemo(
    () => cart.reduce((sum, i) => sum + i.price * i.quantity, 0),
    [cart]
  );

  const checkZone = async (latNum: number, lngNum: number) => {
    if (!restaurant?.id) return;
    setCheckingZone(true);
    setError(null);
    try {
      const res = await fetch('/api/delivery/check-zone', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          restaurantId: restaurant.id,
          customerLat: latNum,
          customerLng: lngNum,
          discountedSubtotal: subtotal,
        }),
      });
      const json = await res.json();
      setZoneResult(json);
      if (!res.ok || !json.success) {
        setError(json.error || 'Could not verify delivery zone.');
      } else if (!json.isWithinZone) {
        setError(
          `Your location is ${json.distanceKm} km away, outside the ${json.maxRadiusKm} km delivery zone.`
        );
      }
    } catch (err: any) {
      setError(err?.message || 'Delivery zone check failed.');
    } finally {
      setCheckingZone(false);
    }
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      return;
    }
    setLocating(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setDeliveryLat(String(lat));
        setDeliveryLng(String(lng));
        checkZone(lat, lng);
        try {
          const geoRes = await fetch(`/api/geocode/reverse?lat=${lat}&lng=${lng}`);
          const geoJson = await geoRes.json();
          if (geoRes.ok && geoJson.success) {
            if (geoJson.address) setDeliveryAddress(geoJson.address);
            if (geoJson.pincode) setDeliveryPincode(geoJson.pincode);
          }
        } catch {
          // Reverse geocoding failure shouldn't block GPS coordinate usage
        } finally {
          setLocating(false);
        }
      },
      (geoErr) => {
        setLocating(false);
        setError(geoErr.message || 'Could not access your GPS location.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const freeThreshold =
    zoneResult?.freeDeliveryMinOrder !== null && zoneResult?.freeDeliveryMinOrder !== undefined
      ? Number(zoneResult.freeDeliveryMinOrder)
      : deliveryCfg?.freeMinOrder !== null && deliveryCfg?.freeMinOrder !== undefined
      ? Number(deliveryCfg.freeMinOrder)
      : deliveryCfg?.freeAbove != null
      ? Number(deliveryCfg.freeAbove)
      : null;

  const baseFee = Number(zoneResult?.deliveryFee ?? deliveryCfg?.fee ?? deliveryCfg?.charge ?? 0);

  const couponDiscount = useMemo(() => {
    if (!appliedCoupon) return 0;
    if (appliedCoupon.minOrderAmount && subtotal < Number(appliedCoupon.minOrderAmount)) return 0;
    const raw =
      appliedCoupon.discountType === 'percentage'
        ? (subtotal * Number(appliedCoupon.discountValue || 0)) / 100
        : Math.min(Number(appliedCoupon.discountValue || 0), subtotal);
    const capped =
      appliedCoupon.maxDiscountAmount && raw > Number(appliedCoupon.maxDiscountAmount)
        ? Number(appliedCoupon.maxDiscountAmount)
        : raw;
    return Number(Math.max(0, capped).toFixed(2));
  }, [appliedCoupon, subtotal]);

  const discountedSubtotal = Math.max(0, Number((subtotal - couponDiscount).toFixed(2)));
  const taxRate = restaurant?.taxEnabled ? Number(restaurant?.taxRate ?? 0) : 0;
  const taxAmount = Number(((discountedSubtotal * taxRate) / 100).toFixed(2));

  const deliveryFee =
    freeThreshold !== null && discountedSubtotal >= freeThreshold ? 0 : baseFee;

  const amountForFreeDelivery =
    freeThreshold !== null ? Math.max(0, Number((freeThreshold - discountedSubtotal).toFixed(2))) : null;

  const platformFeeAmount = Number(((discountedSubtotal * 3) / 100).toFixed(2));
  const estimatedTotal = Number(
    (discountedSubtotal + taxAmount + deliveryFee + platformFeeAmount).toFixed(2)
  );

  const updateItemQty = (dishId: string, delta: number) => {
    setCart((prev) => {
      const next = prev
        .map((item) =>
          item.dishId === dishId ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0);
      try {
        if (next.length > 0) {
          saveDeviceCache(`ceova_delivery_cart_${restaurantSlug}`, next);
          saveDeviceCache('ceova_persistent_cart_v1', {
            restaurantSlug,
            restaurantId: restaurant?.id,
            restaurantName: restaurant?.name,
            items: next.map((c) => ({
              cartItemId: `${c.dishId}_base__`,
              dishId: c.dishId,
              categoryId: '',
              dishName: c.dishName,
              dietaryType: 'vegetarian',
              basePrice: Number(c.price || 0),
              selectedAddons: [],
              quantity: c.quantity,
              unitPrice: Number(c.price || 0),
              totalPrice: Number(c.price || 0) * c.quantity,
            })),
            updatedAt: Date.now(),
          });
          const totalQty = next.reduce((s, item) => s + item.quantity, 0);
          scheduleCartReminders(restaurant?.name || '', totalQty);
        } else {
          removeDeviceCache(`ceova_delivery_cart_${restaurantSlug}`);
          removeDeviceCache('ceova_persistent_cart_v1');
          sessionStorage.removeItem(`ceova_delivery_cart_${restaurantSlug}`);
          cancelCartReminders();
        }
      } catch {}
      return next;
    });
  };

  const handleApplyCoupon = () => {
    setCouponError(null);
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    const availableCoupons: any[] = Array.isArray(restaurant?.coupons) ? restaurant.coupons : [];
    const matched = availableCoupons.find(
      (c: any) =>
        String(c.code || '').toUpperCase() === code &&
        c.isActive !== false &&
        (!c.validUntil || new Date(c.validUntil).getTime() >= Date.now())
    );
    if (!matched) {
      setCouponError('Invalid or expired coupon code.');
      return;
    }
    if (matched.minOrderAmount && subtotal < Number(matched.minOrderAmount)) {
      setCouponError(
        `Minimum order of ${formatCurrency(Number(matched.minOrderAmount), currency)} required.`
      );
      return;
    }
    setAppliedCoupon(matched);
    setCouponInput('');
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponError(null);
  };

  const handleMapSelect = async (lat: number, lng: number) => {
    setDeliveryLat(String(lat));
    setDeliveryLng(String(lng));
    checkZone(lat, lng);
    try {
      const geoRes = await fetch(`/api/geocode/reverse?lat=${lat}&lng=${lng}`);
      const geoJson = await geoRes.json();
      if (geoRes.ok && geoJson.success) {
        if (geoJson.address) setDeliveryAddress(geoJson.address);
        if (geoJson.pincode) setDeliveryPincode(geoJson.pincode);
      }
    } catch {}
  };

  const handleSelectAddressId = (id: string) => {
    setInstantSavedMsg(null);
    setSelectedSavedId(id);
    if (id === 'myself') {
      const supabase = createClient();
      supabase.auth.getUser().then(({ data }) => {
        const m = mergeWithSupabaseUser(data?.user || null);
        if (m.name) setCustomerName(m.name);
        if (m.phone) setCustomerPhone(m.phone);
        if (m.email) setCustomerEmail(m.email);
        setDeliveryAddress(m.defaultAddress || '');
        setDeliveryPincode(m.defaultPincode || '');
        setDeliveryLandmark('');
      });
      return;
    }
    if (id === 'new') {
      setDeliveryAddress('');
      setDeliveryPincode('');
      setDeliveryLandmark('');
      setDeliveryLat('');
      setDeliveryLng('');
      setZoneResult(null);
      setSaveForNextTime(true);
      return;
    }
    const addr = savedAddresses.find((a) => a.id === id);
    if (!addr) return;
    setCustomerName(addr.recipientName);
    setCustomerPhone(addr.recipientPhone);
    if (addr.recipientEmail) setCustomerEmail(addr.recipientEmail);
    setDeliveryAddress(addr.address);
    setDeliveryPincode(addr.pincode || '');
    setDeliveryLandmark(addr.landmark || '');
    if (addr.category) setSaveCategory(addr.category);
    setSaveLabel(addr.label);
    if (typeof addr.lat === 'number' && typeof addr.lng === 'number') {
      setDeliveryLat(String(addr.lat));
      setDeliveryLng(String(addr.lng));
      checkZone(addr.lat, addr.lng);
    }
  };

  const handleInstantSaveAddress = async () => {
    setError(null);
    setInstantSavedMsg(null);
    if (deliveryAddress.trim().length < 5) {
      setError('Please enter a street address before saving.');
      return;
    }
    const latNum = parseFloat(deliveryLat);
    const lngNum = parseFloat(deliveryLng);
    const newAddr: SavedDeliveryAddress = {
      id: `addr_${Date.now()}`,
      label: saveLabel.trim() || saveCategory,
      category: saveCategory,
      recipientName: customerName.trim() || 'Customer',
      recipientPhone: customerPhone.trim() || '',
      recipientEmail: customerEmail.trim() || undefined,
      address: deliveryAddress.trim(),
      pincode: deliveryPincode.trim() || undefined,
      landmark: deliveryLandmark.trim() || undefined,
      lat: Number.isNaN(latNum) ? undefined : latNum,
      lng: Number.isNaN(lngNum) ? undefined : lngNum,
    };
    const updatedList = [
      newAddr,
      ...savedAddresses.filter((a) => a.address !== newAddr.address),
    ].slice(0, 10);

    setSavedAddresses(updatedList);
    setSelectedSavedId(newAddr.id);
    writeLocalProfile({ savedAddresses: updatedList });
    try {
      const supabase = createClient();
      const { data: uData } = await supabase.auth.getUser();
      if (uData?.user) {
        await supabase.auth.updateUser({
          data: { saved_addresses: updatedList },
        });
      }
    } catch {}
    setInstantSavedMsg('Address saved to your list!');
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!authUser) {
      setAuthModalOpen(true);
      setError('Please sign in with your Google account before placing an order.');
      return;
    }

    if (cart.length === 0) {
      setError('Your cart is empty.');
      return;
    }
    if (!customerName.trim()) {
      setError('Please enter your name.');
      return;
    }
    if (!isValidPhone(customerPhone)) {
      setError('Please enter a valid 10-15 digit phone number.');
      return;
    }
    if (!isValidEmail(customerEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (deliveryAddress.trim().length < 5) {
      setError('Please enter your full delivery address.');
      return;
    }

    const latNum = parseFloat(deliveryLat);
    const lngNum = parseFloat(deliveryLng);
    if (Number.isNaN(latNum) || Number.isNaN(lngNum)) {
      setError('Please pin your delivery location using GPS or enter coordinates.');
      return;
    }

    setSubmitting(true);

    // Save customer info & delivery address if requested
    if (saveForNextTime) {
      try {
        const supabase = createClient();
        const { data: uData } = await supabase.auth.getUser();
        const newAddr: SavedDeliveryAddress = {
          id: selectedSavedId !== 'myself' ? selectedSavedId : `addr_${Date.now()}`,
          label: saveLabel.trim() || saveCategory,
          category: saveCategory,
          recipientName: customerName.trim(),
          recipientPhone: customerPhone.trim(),
          recipientEmail: customerEmail.trim(),
          address: deliveryAddress.trim(),
          pincode: deliveryPincode.trim() || undefined,
          landmark: deliveryLandmark.trim() || undefined,
          lat: latNum,
          lng: lngNum,
        };
        const updatedList =
          selectedSavedId !== 'myself'
            ? savedAddresses.map((a) => (a.id === selectedSavedId ? { ...a, ...newAddr } : a))
            : [newAddr, ...savedAddresses.filter((a) => a.address !== newAddr.address)].slice(0, 10);

        writeLocalProfile({
          name: selectedSavedId === 'myself' ? customerName.trim() : undefined,
          phone: selectedSavedId === 'myself' ? customerPhone.trim() : undefined,
          email: customerEmail.trim(),
          defaultAddress: selectedSavedId === 'myself' ? deliveryAddress.trim() : undefined,
          defaultPincode:
            selectedSavedId === 'myself' ? deliveryPincode.trim() || undefined : undefined,
          savedAddresses: updatedList,
        });
        if (uData?.user) {
          supabase.auth
            .updateUser({
              data: {
                saved_addresses: updatedList,
              },
            })
            .catch(() => {});
        }
      } catch {}
    }

    try {
      const idempotencyKey = `del_${restaurant.id}_${Date.now()}_${Math.random()
        .toString(36)
        .slice(2, 8)}`;

      const cleanAddress = deliveryAddress.trim();
      const cleanPincode = deliveryPincode.trim();
      const fullDeliveryAddress =
        cleanPincode && !cleanAddress.includes(cleanPincode)
          ? `${cleanAddress} - ${cleanPincode}`
          : cleanAddress;

      const res = await fetch('/api/orders/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          restaurantId: restaurant.id,
          orderType: 'delivery',
          paymentMethod,
          couponCode: appliedCoupon?.code || undefined,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          customerEmail: customerEmail.trim(),
          deliveryAddress: fullDeliveryAddress,
          deliveryLandmark: deliveryLandmark.trim() || undefined,
          deliveryLat: latNum,
          deliveryLng: lngNum,
          customerNote: customerNote.trim() || undefined,
          idempotencyKey,
          items: cart.map((c) => ({
            dishId: c.dishId,
            dishName: c.dishName,
            quantity: c.quantity,
            price: c.price,
          })),
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error || 'Could not place delivery order.');
        setSubmitting(false);
        return;
      }

      const saveRecentOrder = (id: string) => {
        try {
          const existing = JSON.parse(localStorage.getItem('ceova_recent_order_ids') || '[]');
          const next = [id, ...(Array.isArray(existing) ? existing.filter((x: string) => x !== id) : [])].slice(0, 20);
          localStorage.setItem('ceova_recent_order_ids', JSON.stringify(next));
        } catch {}
      };

      if (paymentMethod === 'cod' || !json.razorpay) {
        saveRecentOrder(json.orderId);
        removeDeviceCache(`ceova_delivery_cart_${restaurantSlug}`);
        removeDeviceCache('ceova_persistent_cart_v1');
        sessionStorage.removeItem(`ceova_delivery_cart_${restaurantSlug}`);
        cancelCartReminders();
        clearCart();
        router.push(`/store/${restaurantSlug}/orders/${json.orderId}?token=${encodeURIComponent(json.guestToken || '')}`);
        return;
      }

      const loaded = await loadRazorpayCheckoutScript();
      if (!loaded || !(window as any).Razorpay) {
        setError('Unable to load Razorpay payment gateway.');
        setSubmitting(false);
        return;
      }

      const rzp = new (window as any).Razorpay({
        key: json.razorpay.keyId,
        amount: json.razorpay.amountPaise,
        currency: json.razorpay.currency || 'INR',
        name: restaurant.name,
        description: `Delivery Order ${json.orderNumber}`,
        order_id: json.razorpay.orderId,
        prefill: {
          name: customerName.trim(),
          email: customerEmail.trim(),
          contact: customerPhone.trim(),
        },
        handler: async (response: any) => {
          try {
            const verifyRes = await fetch('/api/payment/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                purpose: 'order',
                restaurantId: restaurant.id,
                orderId: json.orderId,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });
            const verifyJson = await verifyRes.json();
            if (!verifyRes.ok || !verifyJson.success) {
              setError(verifyJson.error || 'Payment verification failed.');
              setSubmitting(false);
            } else {
              try {
                const existing = JSON.parse(localStorage.getItem('ceova_recent_order_ids') || '[]');
                const next = [json.orderId, ...(Array.isArray(existing) ? existing.filter((x: string) => x !== json.orderId) : [])].slice(0, 20);
                localStorage.setItem('ceova_recent_order_ids', JSON.stringify(next));
              } catch {}
              removeDeviceCache(`ceova_delivery_cart_${restaurantSlug}`);
              removeDeviceCache('ceova_persistent_cart_v1');
              sessionStorage.removeItem(`ceova_delivery_cart_${restaurantSlug}`);
              cancelCartReminders();
              clearCart();
              router.push(
                `/store/${restaurantSlug}/orders/${json.orderId}?token=${encodeURIComponent(
                  json.guestToken || ''
                )}`
              );
            }
          } catch (vErr: any) {
            setError(vErr?.message || 'Payment verification failed.');
            setSubmitting(false);
          }
        },
        modal: {
          ondismiss: () => setSubmitting(false),
        },
      });
      rzp.open();
    } catch (err: any) {
      setError(err?.message || 'Checkout failed.');
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="w-8 h-8 text-orange-600 animate-spin" />
      </main>
    );
  }

  if (cart.length === 0) {
    return (
      <main className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4 shadow-xs">
          <Truck className="w-10 h-10 text-slate-300 mx-auto" />
          <h1 className="text-xl font-bold text-slate-900">Your Cart is Empty</h1>
          <p className="text-sm text-slate-500">
            Add some dishes from the menu before proceeding to checkout.
          </p>
          <Link
            href={`/store/${restaurantSlug}`}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-orange-600 text-white text-sm font-semibold hover:bg-orange-700"
          >
            <ArrowLeft className="w-4 h-4" />
            Browse Menu
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 py-4 pb-12 px-4 sm:px-6">
      <div className="max-w-2xl mx-auto space-y-5">
        <form onSubmit={handlePlaceOrder} className="space-y-4">
          {/* Card 1: Food Items */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-xs">
            <h2 className="text-base font-bold text-slate-900">1. Food Items</h2>

            <div className="divide-y divide-slate-100 text-sm">
              {cart.map((item) => (
                <div key={item.dishId} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-slate-800 truncate">{item.dishName}</p>
                    <p className="text-xs text-slate-500">
                      {formatCurrency(item.price, currency)} each
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50">
                      <button
                        type="button"
                        onClick={() => updateItemQty(item.dishId, -1)}
                        aria-label={`Decrease ${item.dishName}`}
                        className="p-1.5 text-slate-700 hover:bg-slate-200/70 rounded-l-xl cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-2.5 text-xs font-bold text-slate-900">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateItemQty(item.dishId, 1)}
                        aria-label={`Increase ${item.dishName}`}
                        className="p-1.5 text-slate-700 hover:bg-slate-200/70 rounded-r-xl cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="font-bold text-slate-900 w-16 text-right">
                      {formatCurrency(item.price * item.quantity, currency)}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-slate-100 flex justify-between text-sm font-semibold text-slate-800">
              <span>Items Total</span>
              <span>{formatCurrency(subtotal, currency)}</span>
            </div>
          </div>

          {/* Card 2: Coupon Code */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2.5 shadow-xs">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Tag className="w-4 h-4 text-orange-600" />
              <span>2. Coupons &amp; Offers</span>
            </h2>
            {appliedCoupon ? (
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs">
                <div>
                  <span className="font-bold text-emerald-800">{appliedCoupon.code}</span>
                  <span className="text-emerald-700 ml-1.5">
                    (-{formatCurrency(couponDiscount, currency)})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleRemoveCoupon}
                  className="text-emerald-700 hover:text-rose-600 p-0.5"
                  aria-label="Remove coupon"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="Enter coupon code"
                  className="flex-1 min-w-0 px-3 py-2 border border-slate-200 rounded-xl text-xs uppercase tracking-wide"
                />
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  disabled={!couponInput.trim()}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-40"
                >
                  Apply
                </button>
              </div>
            )}
            {couponError && (
              <p className="text-[11px] font-medium text-rose-600">{couponError}</p>
            )}
          </div>

          {/* Card 3: Bill & Payment Details */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-xs">
            <h2 className="text-base font-bold text-slate-900">3. Bill &amp; Payment</h2>

            {/* Bill & Delivery Breakdown */}
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Bill Subtotal</span>
                <span>{formatCurrency(subtotal, currency)}</span>
              </div>
              {couponDiscount > 0 && (
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>Coupon Discount</span>
                  <span>-{formatCurrency(couponDiscount, currency)}</span>
                </div>
              )}
              {taxAmount > 0 && (
                <div className="space-y-1">
                  <div className="flex justify-between items-center text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <span>Taxes ({taxRate}%)</span>
                      <button
                        type="button"
                        onClick={() => setShowTaxInfo((v) => !v)}
                        aria-label="Tax and GST info"
                        className="text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        <Info className="w-3.5 h-3.5" />
                      </button>
                    </span>
                    <span>{formatCurrency(taxAmount, currency)}</span>
                  </div>
                  {showTaxInfo && (
                    <div className="p-2 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-600">
                      Restaurant GST Tax ({taxRate}%).
                      {restaurant?.gstNumber ? (
                        <span className="block font-semibold text-slate-800 mt-0.5">
                          GSTIN: {restaurant.gstNumber}
                        </span>
                      ) : null}
                    </div>
                  )}
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>Delivery Charge</span>
                <span>
                  {deliveryFee === 0 ? (
                    <span className="text-emerald-600 font-semibold">FREE</span>
                  ) : (
                    formatCurrency(deliveryFee, currency)
                  )}
                </span>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between items-center text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <span>Platform Fee (3%)</span>
                    <button
                      type="button"
                      onClick={() => setShowPlatformFeeInfo((v) => !v)}
                      aria-label="Platform fee info"
                      className="text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      <Info className="w-3.5 h-3.5" />
                    </button>
                  </span>
                  <span>{formatCurrency(platformFeeAmount, currency)}</span>
                </div>
                {showPlatformFeeInfo && (
                  <div className="p-2 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-600">
                    Platform fee for using Ceova Order and secure digital checkout.
                  </div>
                )}
              </div>
              {freeThreshold !== null && amountForFreeDelivery !== null && (
                amountForFreeDelivery > 0 ? (
                  <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 space-y-1.5">
                    <p className="text-[11px] font-medium text-amber-900">
                      Add <span className="font-bold">{formatCurrency(amountForFreeDelivery, currency)}</span> more to get <span className="font-bold">FREE delivery</span>!
                    </p>
                    <div className="w-full h-1.5 bg-amber-200/70 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-600 rounded-full transition-all"
                        style={{
                          width: `${Math.min(100, Math.round((discountedSubtotal / freeThreshold) * 100))}%`,
                        }}
                      />
                    </div>
                  </div>
                ) : (
                  <p className="text-[11px] font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 p-2 rounded-xl">
                    Free delivery unlocked!
                  </p>
                )
              )}
              <div className="flex justify-between font-bold text-base text-slate-900 pt-2 border-t border-slate-200">
                <span>Total Bill</span>
                <span>{formatCurrency(estimatedTotal, currency)}</span>
              </div>
            </div>

            {/* Payment Method Dropdown */}
            <div className="pt-2 border-t border-slate-200 space-y-1.5">
              <label
                htmlFor="checkout-payment-method"
                className="block text-xs font-bold text-slate-700"
              >
                Payment Option
              </label>
              <select
                id="checkout-payment-method"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as 'razorpay' | 'cod')}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm font-medium text-slate-800 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              >
                <option value="razorpay">Pay Online (UPI / Card / Netbanking)</option>
                <option value="cod">Cash on Delivery (COD)</option>
              </select>
            </div>

            {/* Delivery Instructions */}
            <div className="space-y-2 pt-1">
              <p className="text-xs font-bold text-slate-800">Delivery instructions</p>
              <div className="grid grid-cols-3 gap-2">
                {[
                  {
                    key: 'avoidCalling',
                    label: 'Avoid calling',
                    active: avoidCalling,
                    toggle: () => setAvoidCalling((v) => !v),
                    Icon: PhoneOff,
                  },
                  {
                    key: 'dontRingBell',
                    label: "Don't ring the bell",
                    active: dontRingBell,
                    toggle: () => setDontRingBell((v) => !v),
                    Icon: BellOff,
                  },
                  {
                    key: 'leaveAtDoor',
                    label: 'Leave at door',
                    active: leaveAtDoor,
                    toggle: () => setLeaveAtDoor((v) => !v),
                    Icon: DoorOpen,
                  },
                ].map((opt) => {
                  const Icon = opt.Icon;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={opt.toggle}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2 min-h-[74px] ${
                        opt.active
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-900'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span
                          className={`w-4 h-4 rounded border flex items-center justify-center text-[10px] font-bold ${
                            opt.active
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'bg-white border-slate-300'
                          }`}
                        >
                          {opt.active ? '✓' : ''}
                        </span>
                      </div>
                      <span className="text-[11px] font-semibold leading-tight">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Delivering To Bar */}
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <MapPin className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate">
                    Delivering to {saveLabel || 'Selected Location'}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">
                    {deliveryAddress || 'Tap Change to select delivery location'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLocationSheetOpen(true)}
                className="text-xs font-bold text-emerald-700 hover:text-emerald-800 shrink-0 px-2 py-1 rounded-lg hover:bg-emerald-50 cursor-pointer"
              >
                Change
              </button>
            </div>

            {/* Out-of-Range Warning */}
            {zoneResult && !zoneResult.isWithinZone && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 space-y-2">
                <div className="flex items-start gap-2 text-xs text-rose-800">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">Outside Delivery Range</p>
                    <p className="text-[11px] mt-0.5">
                      {restaurant?.name || 'This restaurant'} does not deliver to this location. Please select a different restaurant or change your address.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => router.push('/')}
                  className="w-full py-2 px-3 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                >
                  Select Different Restaurant
                </button>
              </div>
            )}

            {/* Place Order Button */}
            {!authUser ? (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="w-full py-3 px-4 rounded-xl bg-slate-900 hover:bg-black text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm cursor-pointer"
              >
                <User className="w-4 h-4" />
                Sign In with Google to Place Order
              </button>
            ) : (
              <button
                type="submit"
                disabled={submitting || cart.length === 0 || (zoneResult && !zoneResult.isWithinZone)}
                className="w-full py-3 px-4 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-50 shadow-sm cursor-pointer"
              >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {paymentMethod === 'cod' ? 'Placing Order...' : 'Opening Payment...'}
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  {paymentMethod === 'cod'
                    ? `Place Order (COD) · ${formatCurrency(estimatedTotal, currency)}`
                    : `Place Order & Pay · ${formatCurrency(estimatedTotal, currency)}`}
                </>
              )}
            </button>
            )}
          </div>

          {/* 2. Compact Delivery Checkout (Below Order Summary) */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-orange-600" />
                <h1 className="text-base font-bold text-slate-900">Delivery Checkout</h1>
              </div>
              <Link
                href={`/store/${restaurantSlug}/profile`}
                className="text-xs font-semibold text-orange-600 hover:underline"
              >
                Manage Saved
              </Link>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="saved-address-select"
                  className="text-xs font-bold text-slate-700"
                >
                  Delivery Address
                </label>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setMapModalOpen(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 text-[11px] font-semibold hover:bg-slate-200 cursor-pointer"
                  >
                    <MapPin className="w-3 h-3 text-orange-600" />
                    Set Address Using Map
                  </button>
                  <button
                    type="button"
                    onClick={handleUseCurrentLocation}
                    disabled={locating}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-orange-50 text-orange-700 text-[11px] font-semibold hover:bg-orange-100 cursor-pointer"
                  >
                    {locating ? <Loader2 className="w-3 h-3 animate-spin" /> : <LocateFixed className="w-3 h-3" />}
                    Use My GPS Location
                  </button>
                </div>
              </div>

              <select
                id="saved-address-select"
                value={selectedSavedId}
                onChange={(e) => handleSelectAddressId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-slate-50 focus:bg-white"
              >
                {savedAddresses.map((addr) => (
                  <option key={addr.id} value={addr.id}>
                    {addr.category ? `${addr.category} · ` : ''}
                    {addr.label}
                    {addr.isFriend ? ' (Friend)' : ''} — {addr.address}
                    {addr.pincode ? ` - ${addr.pincode}` : ''}
                  </option>
                ))}
                <option value="myself">My Default Profile Address</option>
                <option value="new">+ Add New Address (Home / Work / Hotel / Other)</option>
              </select>

              {checkingZone && (
                <div className="p-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-orange-600" />
                  <span>Checking delivery availability...</span>
                </div>
              )}

              {/* Compact Summary when a Saved Address (like HOME) is selected */}
              {selectedSavedId !== 'new' && selectedSavedId !== 'myself' && (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900 flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-orange-600" />
                      {customerName || 'Customer'} · {customerPhone || 'No phone'}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleSelectAddressId('new')}
                      className="text-[11px] font-semibold text-orange-600 hover:underline cursor-pointer"
                    >
                      + Add New
                    </button>
                  </div>
                  {customerEmail && (
                    <p className="text-slate-600 flex items-center gap-1.5">
                      <Mail className="w-3 h-3 text-slate-400" />
                      {customerEmail}
                    </p>
                  )}
                  <p className="text-slate-700 flex items-start gap-1.5 pt-0.5">
                    <MapPin className="w-3.5 h-3.5 text-orange-600 shrink-0 mt-0.5" />
                    <span>
                      {deliveryAddress || 'Address not set'}
                      {deliveryPincode ? ` - ${deliveryPincode}` : ''}
                      {deliveryLandmark ? ` (${deliveryLandmark})` : ''}
                    </span>
                  </p>
                </div>
              )}

              {/* Full Editable Fields only when adding/using New or Default address */}
              {(selectedSavedId === 'new' || selectedSavedId === 'myself') && (
                <div className="space-y-3 pt-1">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Phone Number *
                      </label>
                      <input
                        type="tel"
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="+91 9876543210"
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Complete Street Address *
                    </label>
                    <textarea
                      rows={2}
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      placeholder="House/Flat no, Building, Street, Area..."
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Pincode / ZIP
                      </label>
                      <input
                        type="text"
                        value={deliveryPincode}
                        onChange={(e) => setDeliveryPincode(e.target.value)}
                        placeholder="e.g. 800001"
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Landmark (Optional)
                      </label>
                      <input
                        type="text"
                        value={deliveryLandmark}
                        onChange={(e) => setDeliveryLandmark(e.target.value)}
                        placeholder="Near City Park..."
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                      />
                    </div>
                  </div>

                  <div className="pt-1 space-y-2 text-xs">
                    <label className="inline-flex items-center gap-2 font-medium text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={saveForNextTime}
                        onChange={(e) => setSaveForNextTime(e.target.checked)}
                        className="rounded"
                      />
                      Save this address as:
                    </label>
                    {saveForNextTime && (
                      <div className="flex flex-wrap items-center gap-2">
                        {(['HOME', 'WORK', 'HOTEL', 'OTHER'] as AddressCategory[]).map((cat) => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => {
                              setSaveCategory(cat);
                              setSaveLabel(cat.charAt(0) + cat.slice(1).toLowerCase());
                            }}
                            className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors ${
                              saveCategory === cat
                                ? 'bg-orange-600 text-white border-orange-600'
                                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {cat}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={handleInstantSaveAddress}
                          className="px-3 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-semibold hover:bg-slate-800 cursor-pointer"
                        >
                          Save Address Now
                        </button>
                      </div>
                    )}
                    {instantSavedMsg && (
                      <p className="text-[11px] font-semibold text-emerald-700">{instantSavedMsg}</p>
                    )}
                  </div>
                </div>
              )}

              {/* Delivery Instructions Tick Options */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <label className="block text-xs font-medium text-slate-700">
                  Delivery Instructions (Optional)
                </label>
                <div className="flex flex-wrap gap-2">
                  {[
                    'Ring bell',
                    'Call on arrival',
                    'Leave at door',
                    "Don't ring bell",
                    'Drop with security',
                  ].map((opt) => {
                    const parts = customerNote
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean);
                    const checked = parts.includes(opt);
                    return (
                      <label
                        key={opt}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                          checked
                            ? 'bg-orange-50 border-orange-300 text-orange-800'
                            : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => {
                            const next = checked
                              ? parts.filter((p) => p !== opt)
                              : [...parts, opt];
                            setCustomerNote(next.join(', '));
                          }}
                          className="rounded accent-orange-600"
                        />
                        <span>{opt}</span>
                      </label>
                    );
                  })}
                </div>
                <input
                  type="text"
                  value={customerNote}
                  onChange={(e) => setCustomerNote(e.target.value)}
                  placeholder="Or type custom delivery instructions..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                />
              </div>
            </div>
          </div>
        </form>
      </div>

      <CustomerAuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={async () => {
          const supabase = createClient();
          const { data } = await supabase.auth.getUser();
          syncUserProfile(data?.user || null);
        }}
      />

      {mapModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-orange-600" />
                Set Address Using Map
              </h3>
              <button
                type="button"
                onClick={() => setMapModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                aria-label="Close map"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <DeliveryMapPicker
              lat={
                deliveryLat && !Number.isNaN(parseFloat(deliveryLat))
                  ? parseFloat(deliveryLat)
                  : null
              }
              lng={
                deliveryLng && !Number.isNaN(parseFloat(deliveryLng))
                  ? parseFloat(deliveryLng)
                  : null
              }
              fallbackLat={
                typeof restaurant?.latitude === 'number' ? restaurant.latitude : 25.618193
              }
              fallbackLng={
                typeof restaurant?.longitude === 'number' ? restaurant.longitude : 85.039305
              }
              onSelectLocation={(lat, lng) => {
                setSelectedSavedId('new');
                handleMapSelect(lat, lng);
              }}
            />

            {deliveryAddress && (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                <p className="font-semibold text-slate-900">Selected Location</p>
                <p className="text-slate-700">
                  {deliveryAddress}
                  {deliveryPincode ? ` - ${deliveryPincode}` : ''}
                </p>
              </div>
            )}

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setMapModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold cursor-pointer"
              >
                Confirm &amp; Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Select Delivery Location Sheet */}
      {locationSheetOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200 p-5 max-h-[85vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">Select delivery location</h3>
              <button
                type="button"
                onClick={() => setLocationSheetOpen(false)}
                className="p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setLocationSheetOpen(false);
                setCurrentLocPromptOpen(true);
              }}
              className="w-full p-3.5 rounded-2xl border border-slate-200 hover:bg-slate-50 flex items-center justify-between text-left cursor-pointer"
            >
              <span className="inline-flex items-center gap-2 text-sm font-bold text-emerald-700">
                <Plus className="w-4 h-4" />
                <span>Add new address</span>
              </span>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>

            <div className="space-y-2.5">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Your saved addresses
              </p>
              {savedAddresses.length === 0 ? (
                <p className="text-xs text-slate-500 py-3">
                  No saved addresses yet. Tap Add new address above.
                </p>
              ) : (
                savedAddresses.map((addr) => {
                  const isSelected = selectedSavedId === addr.id;
                  return (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => {
                        setSelectedSavedId(addr.id);
                        setCustomerName(addr.recipientName || customerName);
                        setCustomerPhone(addr.recipientPhone || customerPhone);
                        setCustomerEmail(addr.recipientEmail || customerEmail);
                        setDeliveryAddress(addr.address);
                        setDeliveryPincode(addr.pincode || '');
                        setDeliveryLandmark(addr.landmark || '');
                        setSaveLabel(addr.label || 'Saved');
                        if (typeof addr.lat === 'number' && typeof addr.lng === 'number') {
                          setDeliveryLat(String(addr.lat));
                          setDeliveryLng(String(addr.lng));
                        }
                        setLocationSheetOpen(false);
                      }}
                      className={`w-full p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-start gap-3 ${
                        isSelected
                          ? 'bg-emerald-50/70 border-emerald-500'
                          : 'bg-white border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0 mt-0.5">
                        <MapPin className="w-4 h-4 text-amber-700" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-slate-900">{addr.label}</span>
                          {isSelected && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-600 text-white">
                              Selected
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{addr.address}</p>
                        {addr.recipientPhone && (
                          <p className="text-[11px] text-slate-500 mt-1">
                            Phone number: {addr.recipientPhone}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Current Location Confirmation Sheet */}
      {currentLocPromptOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200 p-6 text-center space-y-4">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setCurrentLocPromptOpen(false)}
                className="p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
              <MapPin className="w-6 h-6" />
            </div>

            <h3 className="text-lg font-extrabold text-slate-900">
              Do you want this order at your current location?
            </h3>

            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setCurrentLocPromptOpen(false);
                  if (navigator.geolocation) {
                    setLocating(true);
                    navigator.geolocation.getCurrentPosition(
                      async (pos) => {
                        const lat = pos.coords.latitude;
                        const lng = pos.coords.longitude;
                        setDeliveryLat(String(lat));
                        setDeliveryLng(String(lng));
                        setSaveLabel('Current Location');
                        try {
                          const r = await fetch(`/api/geocode/reverse?lat=${lat}&lng=${lng}`);
                          const g = await r.json();
                          if (g?.success) {
                            if (g.address) setDeliveryAddress(g.address);
                            if (g.pincode) setDeliveryPincode(g.pincode);
                          }
                        } catch {}
                        setLocating(false);
                      },
                      () => setLocating(false),
                      { enableHighAccuracy: true, timeout: 8000 }
                    );
                  }
                }}
                className="w-full py-3 px-4 rounded-xl border border-emerald-600 text-emerald-700 hover:bg-emerald-50 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                <Navigation className="w-4 h-4" />
                <span>Yes, deliver at my current location</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setCurrentLocPromptOpen(false);
                  setMapModalOpen(true);
                }}
                className="w-full py-3 px-4 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-bold text-xs cursor-pointer"
              >
                No, at some other location
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
