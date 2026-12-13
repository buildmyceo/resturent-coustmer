import React from 'react';
import { StorefrontTopBar } from '@/components/store/StorefrontTopBar';
import { StorefrontBottomNav } from '@/components/store/StorefrontBottomNav';

export default async function StorefrontLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ restaurantSlug: string }>;
}) {
  const { restaurantSlug } = await params;
  return (
    <>
      <StorefrontTopBar restaurantSlug={restaurantSlug} />
      <div className="pt-[calc(3.75rem+var(--ceova-customer-top,16px))] pb-[calc(5.25rem+var(--ceova-customer-bottom,16px))]">
        {children}
      </div>
      <StorefrontBottomNav restaurantSlug={restaurantSlug} />
    </>
  );
}
