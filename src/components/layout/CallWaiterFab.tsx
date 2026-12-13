'use client';

import React from 'react';
import { useCustomer } from '@/context/CustomerContext';
import { Bell, ConciergeBell } from 'lucide-react';

export function CallWaiterFab() {
  const { setIsCallWaiterModalOpen, session } = useCustomer();

  if (!session?.id) return null;

  return (
    <button
      id="call-waiter-btn"
      onClick={() => setIsCallWaiterModalOpen(true)}
      type="button"
      className="fixed bottom-[calc(5.25rem+var(--ceova-customer-bottom,16px))] right-4 z-30 inline-flex items-center justify-center gap-1.5 bg-slate-900/95 text-white hover:bg-slate-800 px-3.5 py-2.5 rounded-full shadow-lg border border-slate-700/50 transition-all duration-150 active:scale-95 cursor-pointer"
      title="Call Waiter"
    >
      <Bell className="w-3.5 h-3.5 text-amber-400 fill-amber-400/20" />
      <span className="font-label text-xs font-semibold tracking-wide">Call Waiter</span>
    </button>
  );
}
