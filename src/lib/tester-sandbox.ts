import { Category, Dish } from '@/types';

export const TESTER_EMAIL = 'tester@ceovaai.com';
export const TESTER_PASSWORD = 'ceovaai';
export const TESTER_NAME = 'Tester';
export const TESTER_SESSION_KEY = 'ceova_tester_session_v1';

export function isTesterEmail(email: string): boolean {
  return email.trim().toLowerCase() === TESTER_EMAIL;
}

export function isTesterSession(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return (
      localStorage.getItem(TESTER_SESSION_KEY) === '1' ||
      sessionStorage.getItem(TESTER_SESSION_KEY) === '1'
    );
  } catch {
    return false;
  }
}

export function enableTesterSession(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(TESTER_SESSION_KEY, '1');
    sessionStorage.setItem(TESTER_SESSION_KEY, '1');
    localStorage.setItem('ceova_customer_user_cache_v1', JSON.stringify(TESTER_CUSTOMER_USER));
  } catch {}
}

export function clearTesterSession(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(TESTER_SESSION_KEY);
    sessionStorage.removeItem(TESTER_SESSION_KEY);
  } catch {}
}

export const TESTER_DEMO_RESTAURANT_SLUG = 'ceova-demo-bistro';
export const TESTER_DEMO_RESTAURANT_ID = 'tester-demo-restaurant';

export const TESTER_DEMO_SAVED_LOCATIONS = [
  {
    id: 'tester-loc-home',
    label: 'Home',
    category: 'HOME' as const,
    recipientName: TESTER_NAME,
    recipientPhone: '+91 98765 00000',
    recipientEmail: TESTER_EMAIL,
    address: '18 Boring Canal Road, Patna, Bihar 800001',
    landmark: 'Near Hartali More',
    pincode: '800001',
    lat: 25.612,
    lng: 85.125,
  },
];

export const TESTER_CUSTOMER_USER = {
  id: 'tester-customer-user',
  email: TESTER_EMAIL,
  user_metadata: {
    full_name: TESTER_NAME,
    name: TESTER_NAME,
    phone: '+91 98765 00000',
    saved_addresses: TESTER_DEMO_SAVED_LOCATIONS,
    default_address: TESTER_DEMO_SAVED_LOCATIONS[0].address,
    default_pincode: '800001',
  },
};

export const TESTER_NEARBY_RESTAURANT = {
  id: TESTER_DEMO_RESTAURANT_ID,
  name: 'Ceova Demo Bistro',
  slug: TESTER_DEMO_RESTAURANT_SLUG,
  restaurantType: 'Casual Dining & Cloud Kitchen',
  logoUrl: null,
  city: 'Patna',
  state: 'Bihar',
  address: '42 Fraser Road, Dakbunglow Chauraha, Patna',
  isOnline: true,
  distanceKm: 1.4,
  deliveryEnabled: true,
  dineInEnabled: true,
  bookingEnabled: true,
};

export const TESTER_DEMO_RESTAURANT = {
  id: TESTER_DEMO_RESTAURANT_ID,
  name: 'Ceova Demo Bistro',
  slug: TESTER_DEMO_RESTAURANT_SLUG,
  logoUrl: null,
  description: 'Sample demo restaurant for read-only Tester preview.',
  restaurantType: 'Casual Dining & Cloud Kitchen',
  currency: 'INR',
  address: '42 Fraser Road, Patna',
  city: 'Patna',
  state: 'Bihar',
  taxEnabled: true,
  taxRate: 5,
  gstNumber: '10AABCU9603R1ZM',
  serviceChargeEnabled: false,
  serviceCharge: 0,
  status: 'active',
  isOnline: true,
  onlineOrdersOnlinePayEnabled: true,
  onlineOrdersCodEnabled: true,
  delivery: {
    enabled: true,
    fee: 30,
    freeAbove: 499,
    maxRadiusKm: 10,
    estimatedMinutes: '25-35 mins',
  },
  booking: {
    enabled: true,
    feePerGuest: 50,
  },
};

export const TESTER_DEMO_CATEGORIES: Category[] = [
  {
    id: 'tester-cat-starters',
    restaurantId: TESTER_DEMO_RESTAURANT_ID,
    name: 'Starters & Tandoor',
    displayOrder: 1,
    isActive: true,
    itemCount: 2,
  },
  {
    id: 'tester-cat-mains',
    restaurantId: TESTER_DEMO_RESTAURANT_ID,
    name: 'North Indian Mains',
    displayOrder: 2,
    isActive: true,
    itemCount: 2,
  },
  {
    id: 'tester-cat-drinks',
    restaurantId: TESTER_DEMO_RESTAURANT_ID,
    name: 'Craft Beverages',
    displayOrder: 3,
    isActive: true,
    itemCount: 1,
  },
];

export const TESTER_DEMO_DISHES: Dish[] = [
  {
    id: 'tester-dish-1',
    restaurantId: TESTER_DEMO_RESTAURANT_ID,
    categoryId: 'tester-cat-starters',
    categoryName: 'Starters & Tandoor',
    name: 'Paneer Tikka Platter',
    description: 'Char-grilled cottage cheese cubes marinated in curd & Indian spices.',
    price: 280,
    originalPrice: 320,
    image: '',
    prepTime: 14,
    dietaryType: 'vegetarian',
    allergens: ['Dairy'],
    isAvailable: true,
    isArchived: false,
    isSignature: true,
    allowSpiceLevel: true,
  },
  {
    id: 'tester-dish-2',
    restaurantId: TESTER_DEMO_RESTAURANT_ID,
    categoryId: 'tester-cat-starters',
    categoryName: 'Starters & Tandoor',
    name: 'Crispy Corn Salt & Pepper',
    description: 'Wok-tossed sweet corn kernels with green onions and cracked pepper.',
    price: 210,
    image: '',
    prepTime: 10,
    dietaryType: 'vegan',
    allergens: [],
    isAvailable: true,
    isArchived: false,
  },
  {
    id: 'tester-dish-3',
    restaurantId: TESTER_DEMO_RESTAURANT_ID,
    categoryId: 'tester-cat-mains',
    categoryName: 'North Indian Mains',
    name: 'Dal Makhani (24-Hr Slow Cooked)',
    description: 'Creamy black lentils finished with butter and fenugreek.',
    price: 340,
    image: '',
    prepTime: 15,
    dietaryType: 'vegetarian',
    allergens: ['Dairy'],
    isAvailable: true,
    isArchived: false,
    isSignature: true,
    featuredInCart: true,
  },
  {
    id: 'tester-dish-4',
    restaurantId: TESTER_DEMO_RESTAURANT_ID,
    categoryId: 'tester-cat-mains',
    categoryName: 'North Indian Mains',
    name: 'Smoked Butter Chicken',
    description: 'Tandoori chicken tikka simmered in silky tomato-makhani gravy.',
    price: 390,
    image: '',
    prepTime: 18,
    dietaryType: 'non_vegetarian',
    allergens: ['Dairy', 'Nuts'],
    isAvailable: true,
    isArchived: false,
    allowSpiceLevel: true,
  },
  {
    id: 'tester-dish-5',
    restaurantId: TESTER_DEMO_RESTAURANT_ID,
    categoryId: 'tester-cat-drinks',
    categoryName: 'Craft Beverages',
    name: 'Mint Mojito Cooler',
    description: 'Fresh muddled mint, lime, and chilled sparkling soda.',
    price: 140,
    image: '',
    prepTime: 5,
    dietaryType: 'vegan',
    allergens: [],
    isAvailable: true,
    isArchived: false,
    featuredInCart: true,
    allowTemperature: true,
  },
];

export const TESTER_DEMO_ORDERS = [
  {
    id: 'tester-demo-ord-1',
    order_number: 'ORD-8402',
    status: 'preparing',
    delivery_status: 'preparing',
    order_type: 'delivery',
    total_amount: 420,
    delivery_address: '18 Boring Canal Road, Patna, Bihar 800001',
    delivery_landmark: 'Near Hartali More',
    created_at: new Date().toISOString(),
    restaurant: {
      id: TESTER_DEMO_RESTAURANT_ID,
      name: 'Ceova Demo Bistro',
      slug: TESTER_DEMO_RESTAURANT_SLUG,
      currency: 'INR',
    },
  },
];
