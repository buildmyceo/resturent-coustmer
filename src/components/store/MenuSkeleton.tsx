'use client';

import React from 'react';

export function MenuSkeleton() {
  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-5 space-y-6 pb-16">
      {/* Hero Banner Skeleton */}
      <div className="w-full h-[190px] sm:h-[230px] rounded-2xl bg-slate-200/80 animate-pulse" />

      {/* Promo Banner Skeleton */}
      <div className="w-full aspect-[3/1] sm:aspect-[16/5] rounded-2xl bg-slate-100 animate-pulse" />

      {/* Search & Category Pills Skeleton */}
      <div className="space-y-3">
        <div className="h-11 w-full rounded-full bg-slate-100 animate-pulse" />
        <div className="flex items-center gap-2 overflow-hidden">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-9 w-24 shrink-0 rounded-full bg-slate-100 animate-pulse" />
          ))}
        </div>
      </div>

      {/* Dish Cards Grid Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div
            key={i}
            className="bg-white border border-slate-200/80 rounded-2xl p-3.5 flex gap-3.5"
          >
            <div className="w-24 h-24 shrink-0 rounded-xl bg-slate-200/80 animate-pulse" />
            <div className="flex-1 flex flex-col justify-between py-0.5">
              <div className="space-y-2">
                <div className="h-4 w-3/4 rounded bg-slate-200 animate-pulse" />
                <div className="h-3 w-full rounded bg-slate-100 animate-pulse" />
              </div>
              <div className="flex items-center justify-between pt-2">
                <div className="h-4 w-16 rounded bg-slate-200 animate-pulse" />
                <div className="h-8 w-20 rounded-full bg-slate-200 animate-pulse" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
