'use client';

import React, { useEffect, useState, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCustomer } from '@/context/CustomerContext';
import { clearGuestSession } from '@/lib/guest-session';
import { formatCurrency, formatDateTime } from '@/lib/format';
import { generateHelpQrDataUrl, printCeovaBill } from '@/lib/bill-printer';
import {
  FileText,
  Printer,
  Mail,
  CheckCircle2,
  Utensils,
  ArrowLeft,
  Loader2,
  Share2,
  Check,
  QrCode,
  Sparkles,
  RotateCcw,
  Download,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface ReceiptPageProps {
  params: Promise<{ sessionId: string; invoiceId: string }>;
}

export default function DigitalReceiptPage({ params }: ReceiptPageProps) {
  const resolvedParams = use(params);
  const { sessionId, invoiceId } = resolvedParams;
  const router = useRouter();

  const { restaurant, clearSessionState } = useCustomer();
  const [receipt, setReceipt] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Clear guest table session and ordering cart on bill settlement
  useEffect(() => {
    clearSessionState();
  }, [clearSessionState]);

  // Email state
  const [emailInput, setEmailInput] = useState('');
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [emailStatus, setEmailStatus] = useState<{ sent: boolean; message: string } | null>(null);
  const [helpQrDataUrl, setHelpQrDataUrl] = useState<string>('');

  useEffect(() => {
    void generateHelpQrDataUrl().then(setHelpQrDataUrl).catch(() => {});
  }, []);

  // Helper to clean raw config HTML comments from receipt footer
  const cleanReceiptFooter = (rawFooter?: string) => {
    if (!rawFooter) return 'Thank you for dining with us!';
    // Strip <!--ZOVO_...--> configuration tags that are stored inside receipt_footer
    const stripped = rawFooter.replace(/<!--[\s\S]*?-->/g, '').trim();
    return stripped || 'Thank you for dining with us!';
  };

  useEffect(() => {
    async function loadReceipt() {
      setIsLoading(true);
      try {
        const res = await fetch(`/api/receipt/get?invoiceId=${invoiceId}&sessionId=${sessionId}`);
        const data = await res.json();
        if (data.success && data.receipt) {
          setReceipt(data.receipt);
          if (data.receipt.customerEmail) {
            setEmailInput(data.receipt.customerEmail);
          }
        }
      } catch (err) {
        console.warn('Error fetching digital receipt:', err);
      } finally {
        setIsLoading(false);
      }
    }

    loadReceipt();
  }, [invoiceId, sessionId]);

  const handlePrint = () => {
    if (!receipt) {
      window.print();
      return;
    }
    void printCeovaBill({
      restaurantName: receipt.restaurantName || restaurant?.name || 'Restaurant',
      restaurantLogoUrl: receipt.restaurantLogoUrl || restaurant?.logoUrl || null,
      restaurantAddress: receipt.restaurantAddress || restaurant?.address || null,
      restaurantPhone: receipt.restaurantPhone || restaurant?.phone || null,
      gstNumber: restaurant?.settings?.gstNumber || null,
      billNumber: receipt.invoiceNumber || invoiceId,
      orderNumber: receipt.orderNumber || null,
      orderTiming: formatDateTime(receipt.createdAt),
      tableNumber: receipt.tableNumber || null,
      orderType: 'Dine-In',
      customerName: receipt.customerName || 'Guest',
      customerPhone: receipt.customerPhone || null,
      customerEmail: receipt.customerEmail || null,
      paymentStatusLabel: 'PAID',
      currency: restaurant?.currency || 'INR',
      items: (receipt.items || []).map((item: any) => ({
        name: item.dishName,
        quantity: item.quantity || 1,
        unitPrice: Number(item.unitPrice || 0),
        totalPrice: Number(item.totalPrice || 0),
        variantName: item.variantName || null,
      })),
      subtotal: Number(receipt.subtotal || 0),
      discountAmount: Number(receipt.discountAmount || 0),
      taxAmount: Number(receipt.taxAmount || 0),
      serviceFee: Number(receipt.serviceFee || 0),
      totalAmount: Number(receipt.totalAmount || receipt.totalPaid || 0),
      totalPaid: Number(receipt.totalPaid || receipt.totalAmount || 0),
      payableAmount: 0,
      footerNote: restaurant?.settings?.receiptFooter || null,
    });
  };

  const handleSendEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput || !emailInput.includes('@')) return;

    setIsSendingEmail(true);
    setEmailStatus(null);

    try {
      const res = await fetch('/api/receipt/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: emailInput,
          invoiceId,
          invoiceNumber: receipt?.invoiceNumber,
        }),
      });

      const data = await res.json();
      if (data.success && data.emailSent) {
        setEmailStatus({ sent: true, message: data.message });
      } else {
        setEmailStatus({
          sent: false,
          message: data.error || 'Email service not configured. Please download PDF.',
        });
      }
    } catch (err: any) {
      setEmailStatus({ sent: false, message: 'Failed to send email.' });
    } finally {
      setIsSendingEmail(false);
    }
  };

  const currency = restaurant?.currency || 'INR';

  if (isLoading) {
    return (
      <div className="py-24 text-center space-y-3">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin mx-auto" />
        <h3 className="text-sm font-bold text-slate-800">Generating Digital Tax Invoice...</h3>
      </div>
    );
  }

  if (!receipt) {
    return (
      <div className="px-4 py-20 text-center space-y-4">
        <h2 className="text-lg font-bold text-slate-900">Receipt Not Found</h2>
        <p className="text-xs text-slate-500">Could not retrieve invoice records for this table session.</p>
        <Link href={`/table/${sessionId}/bill`}>
          <Button variant="outline" size="sm">
            Back to Bill
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-6 max-w-lg mx-auto">
      {/* Session Invalidation Notice */}
      <div className="no-print bg-light-secondary-container/80 border border-light-secondary rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-light-primary text-light-on-primary flex items-center justify-center shrink-0 shadow-xs">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-light-on-surface uppercase tracking-wide">
              Bill Paid • Dining Session Closed
            </h4>
            <p className="text-xs text-light-on-surface-variant mt-0.5">
              Active table ordering data has been cleared. To order more dishes, please scan the table QR code.
            </p>
          </div>
        </div>
        <Link href="/" className="shrink-0 w-full sm:w-auto">
          <Button size="sm" className="w-full sm:w-auto bg-light-primary hover:bg-light-primary-container text-light-on-primary gap-2 text-xs shadow-xs">
            <QrCode className="w-4 h-4" />
            <span>Scan QR Code</span>
          </Button>
        </Link>
      </div>

      {/* Top Action Bar (hidden when printing) */}
      <div className="no-print flex items-center justify-between pb-3 border-b border-slate-100">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-900 font-semibold"
        >
          <QrCode className="w-4 h-4 text-slate-700" />
          <span>Leave Table / Scan New QR</span>
        </Link>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handlePrint}
            className="text-xs gap-1.5 border-zinc-900 text-zinc-900 hover:bg-zinc-900 hover:text-white shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Bill</span>
          </Button>
        </div>
      </div>

      {/* Official Black & White Printable Tax Invoice Card */}
      <div className="bg-white text-black rounded-2xl p-6 sm:p-8 border border-black/80 shadow-sm space-y-6 font-mono print:border-0 print:shadow-none print:p-0">
        {/* Receipt Header */}
        <div className="text-center space-y-1.5 pb-5 border-b border-dashed border-black">
          <div className="w-14 h-14 rounded-xl bg-white border border-black flex items-center justify-center mx-auto mb-2 p-1 overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={receipt.restaurantLogoUrl || restaurant?.logoUrl || '/ceova-logo.png'}
              alt={receipt.restaurantName || 'Restaurant Logo'}
              className="w-full h-full object-contain grayscale contrast-125"
            />
          </div>
          <h1 className="text-lg font-black text-black uppercase tracking-wide">
            {receipt.restaurantName}
          </h1>
          <p className="text-[11px] text-zinc-800">{receipt.restaurantAddress}</p>
          {receipt.restaurantPhone && (
            <p className="text-[11px] text-zinc-800">Ph: {receipt.restaurantPhone}</p>
          )}
          {restaurant?.settings?.gstNumber && (
            <p className="text-[11px] font-bold text-black">
              GSTIN: {restaurant.settings.gstNumber}
            </p>
          )}

          <div className="pt-2">
            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-black bg-white px-3 py-1 border border-black uppercase tracking-widest">
              <span>PAID RECEIPT</span>
            </span>
          </div>
        </div>

        {/* Invoice Metadata Grid */}
        <div className="grid grid-cols-2 gap-3 text-xs bg-white p-3.5 border border-black/30">
          <div>
            <span className="text-zinc-600 block text-[10px] uppercase font-bold tracking-wider">
              Bill / Invoice No
            </span>
            <span className="font-bold text-black text-xs">
              {receipt.invoiceNumber}
            </span>
          </div>
          <div className="text-right">
            <span className="text-zinc-600 block text-[10px] uppercase font-bold tracking-wider">
              Order Timing
            </span>
            <span className="font-medium text-black text-xs">
              {formatDateTime(receipt.createdAt)}
            </span>
          </div>
          <div>
            <span className="text-zinc-600 block text-[10px] uppercase font-bold tracking-wider">
              Table
            </span>
            <span className="font-bold text-black text-xs">{receipt.tableNumber}</span>
          </div>
          <div className="text-right">
            <span className="text-zinc-600 block text-[10px] uppercase font-bold tracking-wider">
              Customer
            </span>
            <span className="font-bold text-black text-xs truncate block">
              {receipt.customerName || 'Guest'}
            </span>
          </div>
        </div>

        {/* Itemized Items */}
        <div className="space-y-3">
          <div className="flex justify-between text-[11px] font-bold text-black uppercase border-b border-dashed border-black pb-2">
            <span>Item</span>
            <span>Amount</span>
          </div>

          <div className="divide-y divide-dashed divide-zinc-300">
            {receipt.items.map((item: any, idx: number) => (
              <div key={idx} className="py-2 flex items-start justify-between text-xs">
                <div className="flex-1 pr-3">
                  <span className="font-bold text-black">
                    {item.quantity}x {item.dishName}
                  </span>
                  {item.variantName && (
                    <span className="text-zinc-700 font-normal"> ({item.variantName})</span>
                  )}
                  <span className="block text-[10px] text-zinc-600 mt-0.5">
                    {formatCurrency(item.unitPrice, currency)} each
                  </span>
                </div>
                <span className="font-bold text-black text-right whitespace-nowrap">
                  {formatCurrency(item.totalPrice, currency)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Totals & Tax Breakdown */}
        <div className="pt-3 border-t border-dashed border-black space-y-1.5 text-xs">
          <div className="flex justify-between text-zinc-800">
            <span>Subtotal</span>
            <span>{formatCurrency(receipt.subtotal, currency)}</span>
          </div>
          {Number(receipt.taxAmount || 0) > 0 && (
            <div className="flex justify-between text-zinc-800">
              <span>Tax / GST</span>
              <span>{formatCurrency(receipt.taxAmount, currency)}</span>
            </div>
          )}
          {Number(receipt.serviceFee || 0) > 0 && (
            <div className="flex justify-between text-zinc-800">
              <span>Service Charge</span>
              <span>{formatCurrency(receipt.serviceFee, currency)}</span>
            </div>
          )}
          {receipt.discountAmount > 0 && (
            <div className="flex justify-between text-black">
              <span>Discount</span>
              <span>-{formatCurrency(receipt.discountAmount, currency)}</span>
            </div>
          )}

          <div className="pt-2 pb-2 border-y-2 border-black flex justify-between font-black text-black text-sm">
            <span>TOTAL PAID</span>
            <span className="text-base">
              {formatCurrency(receipt.totalPaid || receipt.totalAmount, currency)}
            </span>
          </div>

          {receipt.paymentReference && (
            <div className="pt-1 text-[10px] text-zinc-700 flex justify-between">
              <span>Payment Ref</span>
              <span>{receipt.paymentReference}</span>
            </div>
          )}
        </div>

        {/* Ceova Order Help QR Code */}
        {helpQrDataUrl && (
          <div className="text-center pt-2 space-y-1">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={helpQrDataUrl}
              alt="Ceova Order Help QR Code"
              className="w-24 h-24 mx-auto border border-black p-1 bg-white"
            />
            <p className="text-[10px] font-bold text-black uppercase tracking-wider">
              Scan for Help &amp; Support
            </p>
            <p className="text-[9.5px] text-zinc-600">Ceova Order Help Center</p>
          </div>
        )}

        {/* Receipt Footer Message */}
        <div className="text-center pt-4 border-t border-black text-[11px] text-zinc-700 space-y-1">
          <p>{cleanReceiptFooter(restaurant?.settings?.receiptFooter)}</p>
          <p className="text-[10px]">Powered by Ceova Order</p>
        </div>
      </div>

      {/* Email Dispatch Section (hidden on print) */}
      <div className="no-print bg-white rounded-3xl p-5 border border-slate-100 shadow-xs space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
          <Mail className="w-4 h-4 text-blue-600" />
          <span>Email Receipt</span>
        </div>

        <form onSubmit={handleSendEmail} className="flex gap-2">
          <input
            type="email"
            value={emailInput}
            onChange={(e) => setEmailInput(e.target.value)}
            placeholder="Enter email address..."
            required
            className="flex-1 text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-slate-900"
          />
          <Button type="submit" size="sm" isLoading={isSendingEmail} className="text-xs">
            Send
          </Button>
        </form>

        {emailStatus && (
          <div
            className={`text-[11px] p-2.5 rounded-xl ${
              emailStatus.sent
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-amber-50 text-amber-800 border border-amber-200'
            }`}
          >
            {emailStatus.message}
          </div>
        )}
      </div>

      {/* Done & Start New Order via QR CTA */}
      <div className="no-print pt-2 pb-10">
        <Link href="/" className="block">
          <Button
            size="lg"
            className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-4 rounded-2xl gap-2.5 shadow-xl text-sm"
          >
            <QrCode className="w-5 h-5 text-emerald-400" />
            <span>Finish Dining • Scan Table QR to Order More</span>
          </Button>
        </Link>
      </div>
    </div>
  );
}

