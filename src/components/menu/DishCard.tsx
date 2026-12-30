'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { Dish } from '@/types';
import { formatCurrency } from '@/lib/format';
import { Bell, Clock, UtensilsCrossed } from 'lucide-react';

interface DishCardProps {
  dish: Dish;
  currency?: string;
  onOpenDetail: (dish: Dish) => void;
  onQuickAdd: (dish: Dish) => void;
  onDecrement?: (dish: Dish) => void;
  cartQuantity?: number;
}

export function DishCard({
  dish,
  currency = 'INR',
  onOpenDetail,
  onQuickAdd,
  onDecrement,
  cartQuantity = 0,
}: DishCardProps) {
  const [notifyOpen, setNotifyOpen] = useState(false);
  const isOutOfStock = Boolean(dish.isRecipeOutOfStock || dish.isAvailable === false);

  const hasCustomizations =
    (dish.variants && dish.variants.length > 0) || (dish.addons && dish.addons.length > 0);

  const handleAddClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isOutOfStock) return;
    if (hasCustomizations && cartQuantity === 0) {
      onOpenDetail(dish);
    } else {
      onQuickAdd(dish);
    }
  };

  const handleDecrementClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onDecrement) {
      onDecrement(dish);
    }
  };

  const hasPhoto = Boolean(dish.image && dish.image.trim() !== '');
  const dietaryLower = String(dish.dietaryType || '').toLowerCase();
  const isVeg = (dietaryLower.includes('veg') && !dietaryLower.includes('non')) || dietaryLower === 'vegan';
  const isPopular = dish.isSignature === true || (Boolean(dish.ordersCount) && (dish.ordersCount || 0) > 2);
  const prepMinutes = dish.prepTime || 12;

  return (
    <article
      onClick={() => {
        if (!isOutOfStock) onOpenDetail(dish);
      }}
      className={`menu-card group w-full overflow-hidden border rounded-2xl p-2.5 sm:p-3 flex flex-row items-stretch gap-3 transition-all duration-state-change ease-state-change shadow-xs select-none ${
        isOutOfStock
          ? 'bg-zinc-100 border-zinc-300 grayscale opacity-80 cursor-default'
          : 'bg-light-surface-container-lowest border-light-outline-variant/70 hover:border-light-primary/50 hover:shadow-sm cursor-pointer'
      }`}
    >
      {/* Left Side Photo */}
      <div className="relative w-24 h-24 sm:w-28 sm:h-28 shrink-0 bg-light-surface-container-low rounded-xl overflow-hidden self-center">
        {hasPhoto ? (
          <Image
            src={dish.image}
            alt={dish.name}
            fill
            sizes="(max-width: 640px) 96px, 112px"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-light-on-surface-variant/40 bg-light-surface-container-high/40">
            <UtensilsCrossed className="w-6 h-6 stroke-[1.5]" />
            <span className="text-[10px] font-medium mt-1">Fresh</span>
          </div>
        )}

        {/* Prep Time Tag */}
        <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 bg-light-inverse-surface/90 text-light-inverse-on-surface px-1.5 py-0.5 rounded-full shadow-xs">
          <Clock className="w-2.5 h-2.5 text-light-inverse-on-surface" />
          <span className="font-label text-[10px] font-semibold tabular-nums">{prepMinutes}m</span>
        </span>
      </div>

      {/* Right Side — All Dish Info */}
      <div className="flex-1 min-w-0 flex flex-col justify-between gap-2 py-0.5">
        <header className="flex flex-col gap-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            {/* Veg / Non-Veg Indicator */}
            <span
              className={`w-4 h-4 rounded-xs bg-light-surface-container-lowest border shrink-0 ${
                isVeg ? 'border-veg' : 'border-rose-600'
              } flex items-center justify-center`}
              title={isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
            >
              {isVeg ? (
                <span className="w-2 h-2 rounded-full bg-veg"></span>
              ) : (
                <span className="w-0 h-0 border-l-[3.5px] border-l-transparent border-r-[3.5px] border-r-transparent border-b-[7px] border-b-rose-600"></span>
              )}
            </span>

            {isPopular && (
              <span className="font-label text-[10px] font-bold text-on-amber-badge bg-amber-badge px-1.5 py-0.5 rounded-full shrink-0">
                Popular
              </span>
            )}

            <span className="font-label text-[11px] text-light-on-surface-variant truncate">
              {dish.categoryName || '1 portion'}
            </span>
          </div>

          <h3 className="font-title text-[15px] sm:text-base font-semibold text-light-on-surface line-clamp-1 group-hover:text-light-primary transition-colors leading-snug">
            {dish.name}
          </h3>

          <p className="font-body text-xs text-light-on-surface-variant line-clamp-2 text-pretty leading-snug">
            {dish.description || 'Craft recipe prepared fresh to your table.'}
          </p>
        </header>

        {/* Bottom Price & Add Row */}
        <footer className="flex items-center justify-between gap-1.5 pt-1 min-w-0">
          <span className="font-title text-sm sm:text-base font-bold text-light-on-surface tabular-nums whitespace-nowrap truncate">
            {formatCurrency(dish.price, currency)}
          </span>

          <div className="cart-action-slot shrink-0 flex items-center gap-1.5" data-item-id={dish.id} data-item-price={dish.price}>
            {isOutOfStock ? (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setNotifyOpen((v) => !v);
                  }}
                  title="Stock info"
                  aria-label="Out of stock alert"
                  className="w-7 h-7 rounded-lg border border-zinc-400 bg-white text-zinc-900 flex items-center justify-center hover:bg-zinc-200 transition-colors cursor-pointer"
                >
                  <Bell className="w-3.5 h-3.5" />
                </button>
                <span className="px-2.5 py-1 rounded-lg bg-zinc-900 text-white text-[11px] font-semibold whitespace-nowrap">
                  Sold Out
                </span>
              </>
            ) : cartQuantity > 0 ? (
              <div
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1.5 bg-light-primary text-light-on-primary rounded-lg px-2 py-0.5 shadow-xs"
              >
                <button
                  onClick={handleDecrementClick}
                  type="button"
                  className="w-5 h-5 inline-flex items-center justify-center rounded hover:bg-light-primary-container text-sm font-bold cursor-pointer active:scale-90 transition-transform"
                  aria-label="Decrease quantity"
                >
                  -
                </button>
                <span className="font-label text-xs font-bold tabular-nums min-w-3.5 text-center">
                  {cartQuantity}
                </span>
                <button
                  onClick={handleAddClick}
                  type="button"
                  className="w-5 h-5 inline-flex items-center justify-center rounded hover:bg-light-primary-container text-sm font-bold cursor-pointer active:scale-90 transition-transform"
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>
            ) : (
              <button
                onClick={handleAddClick}
                type="button"
                className="add-btn inline-flex items-center justify-center whitespace-nowrap bg-light-surface-container-lowest text-light-primary border border-light-primary/80 hover:bg-light-primary hover:text-light-on-primary px-3 py-1 rounded-lg font-label text-xs font-semibold transition-colors duration-state-change ease-state-change shadow-2xs active:scale-95 cursor-pointer"
              >
                <span>Add</span>
              </button>
            )}
          </div>
        </footer>
        {isOutOfStock && notifyOpen && (
          <p className="text-[10px] font-medium text-zinc-800 bg-white border border-zinc-300 rounded-md px-2 py-1 mt-0.5 leading-snug">
            Currently out of stock{dish.limitingIngredient ? ` (${dish.limitingIngredient})` : ''}. Cannot be ordered right now.
          </p>
        )}
      </div>
    </article>
  );
}
