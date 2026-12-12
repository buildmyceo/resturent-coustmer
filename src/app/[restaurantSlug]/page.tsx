import React from 'react';
import { StorefrontView } from '@/components/store/StorefrontView';
import { StorefrontTopBar } from '@/components/store/StorefrontTopBar';
import { StorefrontBottomNav } from '@/components/store/StorefrontBottomNav';

export default async function SlugStorefrontPage({
  params,
}: {
  params: Promise<{ restaurantSlug: string }>;
}) {
  const { restaurantSlug } = await params;
  return (
    <>
      <StorefrontTopBar restaurantSlug={restaurantSlug} />
      <div className="pt-[calc(3.75rem+env(safe-area-inset-top))] pb-[calc(5rem+env(safe-area-inset-bottom))]">
        <StorefrontView restaurantSlug={restaurantSlug} />
      </div>
      <StorefrontBottomNav restaurantSlug={restaurantSlug} />
    </>
  );
}
