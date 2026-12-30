import React from 'react';
import Link from 'next/link';
import { ArrowLeft, HelpCircle, Mail, MessageSquare, Receipt, QrCode, Clock, CreditCard } from 'lucide-react';

export const metadata = {
  title: 'Help & Support | Ceova Order',
  description: 'Need help with your restaurant order, bill, or payment? Get quick support with Ceova Order.',
};

const FAQS = [
  {
    icon: Receipt,
    q: 'Where can I view or download my bill?',
    a: 'Open your table session or Orders page and tap "Download Bill" to save a black-and-white copy of your receipt.',
  },
  {
    icon: CreditCard,
    q: 'I paid online but my bill still shows pending.',
    a: 'Online payments usually verify within 10–30 seconds. Refresh your bill page or show your payment reference ID to restaurant staff.',
  },
  {
    icon: Clock,
    q: 'How do I check my order status or cancel an item?',
    a: 'Visit the Orders tab for live kitchen updates. You can cancel before the restaurant accepts your order; afterwards, please ask your server.',
  },
  {
    icon: QrCode,
    q: 'My table QR code says invalid or expired.',
    a: 'Restaurants periodically refresh table QR codes for security. Please scan the latest QR stand placed on your table.',
  },
];

export default function CeovaOrderHelpPage() {
  return (
    <main className="min-h-screen bg-white text-zinc-900">
      <div className="max-w-2xl mx-auto px-5 py-10 space-y-8">
        {/* Top Bar */}
        <div className="flex items-center justify-between border-b border-zinc-200 pb-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-600 hover:text-black transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Ceova Order</span>
          </Link>
          <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
            Support
          </span>
        </div>

        {/* Hero */}
        <div className="space-y-2">
          <div className="w-10 h-10 rounded-xl bg-zinc-100 border border-zinc-200 flex items-center justify-center">
            <HelpCircle className="w-5 h-5 text-zinc-900" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-black">
            Ceova Order Help &amp; Support
          </h1>
          <p className="text-sm text-zinc-600 leading-relaxed">
            Quick answers for your dining order, digital bill, and payments.
          </p>
        </div>

        {/* FAQs */}
        <div className="divide-y divide-zinc-200 border border-zinc-200 rounded-2xl overflow-hidden">
          {FAQS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.q} className="p-4 sm:p-5 flex items-start gap-3.5 bg-white">
                <div className="w-8 h-8 rounded-lg bg-zinc-100 border border-zinc-200 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-zinc-800" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-sm font-semibold text-zinc-900">{item.q}</h2>
                  <p className="text-xs text-zinc-600 leading-relaxed">{item.a}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Contact Card */}
        <div className="p-5 rounded-2xl border border-zinc-200 bg-zinc-50 space-y-3">
          <h3 className="text-sm font-semibold text-zinc-900">Still need help with your order?</h3>
          <p className="text-xs text-zinc-600 leading-relaxed">
            For food, preparation, or table requests, please speak directly with the restaurant staff. For digital bill or payment issues, contact Ceova Support with your bill or order number.
          </p>
          <div className="flex flex-wrap gap-2.5 pt-1">
            <a
              href="mailto:support@ceovaai.com"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-black text-white text-xs font-semibold hover:bg-zinc-800 transition-colors"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>support@ceovaai.com</span>
            </a>
            <Link
              href="/orders"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-zinc-300 text-zinc-900 text-xs font-semibold hover:bg-zinc-100 transition-colors"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>View My Orders</span>
            </Link>
          </div>
        </div>

        <p className="text-[11px] text-center text-zinc-400">
          Powered by Ceova Order
        </p>
      </div>
    </main>
  );
}
