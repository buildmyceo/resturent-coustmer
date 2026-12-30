import QRCode from 'qrcode';
import { formatCurrency } from '@/lib/format';

export const CEOVA_ORDER_HELP_URL = 'https://qr.order.restaurant.ceovaai.com/help';

export interface PrintableBillItem {
  name: string;
  quantity: number;
  unitPrice: number;
  totalPrice?: number;
  notes?: string | null;
  variantName?: string | null;
}

export interface PrintableBillData {
  restaurantName: string;
  restaurantLogoUrl?: string | null;
  restaurantAddress?: string | null;
  restaurantPhone?: string | null;
  gstNumber?: string | null;
  billNumber: string;
  orderNumber?: string | null;
  orderTiming?: string | null;
  tableNumber?: string | null;
  orderType?: string | null;
  customerName?: string | null;
  customerPhone?: string | null;
  customerEmail?: string | null;
  deliveryAddress?: string | null;
  paymentStatusLabel?: string | null;
  currency?: string;
  items: PrintableBillItem[];
  subtotal: number;
  discountAmount?: number;
  deliveryFee?: number;
  taxAmount?: number;
  serviceFee?: number;
  platformFee?: number;
  totalAmount: number;
  totalPaid?: number;
  payableAmount?: number;
  footerNote?: string | null;
  helpUrl?: string;
}

function escapeHtml(value: string | number | null | undefined): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function generateHelpQrDataUrl(helpUrl?: string): Promise<string> {
  const url =
    helpUrl ||
    (typeof window !== 'undefined' && window.location.origin
      ? `${window.location.origin}/help`
      : CEOVA_ORDER_HELP_URL);
  return QRCode.toDataURL(url, {
    width: 180,
    margin: 1,
    color: { dark: '#000000', light: '#FFFFFF' },
    errorCorrectionLevel: 'M',
  });
}

export async function printCeovaBill(data: PrintableBillData, paperSize: '80mm' | '58mm' | 'a4' = '80mm') {
  if (typeof window === 'undefined') return;
  const currency = data.currency || 'INR';
  const qrDataUrl = await generateHelpQrDataUrl(data.helpUrl);
  const pageWidth = paperSize === '58mm' ? '58mm' : paperSize === '80mm' ? '80mm' : '210mm';
  const bodyWidth = paperSize === '58mm' ? '52mm' : paperSize === '80mm' ? '74mm' : '180mm';
  const fontSize = paperSize === '58mm' ? '10px' : paperSize === '80mm' ? '11.5px' : '13px';

  const itemsRows = data.items
    .map((item) => {
      const qty = Math.max(1, Number(item.quantity || 1));
      const amt = item.totalPrice != null ? Number(item.totalPrice) : qty * Number(item.unitPrice || 0);
      const variant = item.variantName ? ` (${escapeHtml(item.variantName)})` : '';
      const note = item.notes ? `<div class="sub">${escapeHtml(item.notes)}</div>` : '';
      return `
        <tr>
          <td class="qty">${qty}x</td>
          <td class="name">${escapeHtml(item.name)}${variant}${note}</td>
          <td class="amt">${escapeHtml(formatCurrency(amt, currency))}</td>
        </tr>
      `;
    })
    .join('');

  const cleanedFooter = (data.footerNote || '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .trim();

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Bill ${escapeHtml(data.billNumber)}</title>
  <style>
    @page {
      size: ${paperSize === 'a4' ? 'A4' : `${pageWidth} auto`};
      margin: ${paperSize === 'a4' ? '12mm' : '3mm'};
    }
    * { box-sizing: border-box; color: #000 !important; }
    html, body { background: #fff !important; margin: 0; padding: 0; }
    body {
      font-family: 'Courier New', ui-monospace, SFMono-Regular, Menlo, monospace;
      width: ${bodyWidth};
      max-width: 100%;
      margin: 0 auto;
      padding: ${paperSize === 'a4' ? '16px' : '6px'};
      font-size: ${fontSize};
      line-height: 1.4;
    }
    .center { text-align: center; }
    .logo {
      width: 48px;
      height: 48px;
      object-fit: contain;
      margin: 0 auto 6px;
      display: block;
      filter: grayscale(100%) contrast(1.2);
      border: 1px solid #000;
      padding: 3px;
    }
    .title { font-size: ${paperSize === '58mm' ? '14px' : '16px'}; font-weight: 800; margin: 0 0 2px; text-transform: uppercase; letter-spacing: 0.03em; }
    .meta { font-size: ${paperSize === '58mm' ? '9.5px' : '10.5px'}; margin: 1px 0; word-break: break-word; }
    .badge {
      display: inline-block;
      border: 1.5px solid #000;
      padding: 2px 10px;
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      margin-top: 6px;
    }
    .hr { border: 0; border-top: 1px dashed #000; margin: 5px 0; }
    .hr-solid { border: 0; border-top: 1.5px solid #000; margin: 5px 0; }
    .row { display: flex; justify-content: space-between; gap: 8px; margin: 2px 0; }
    .row .k { font-weight: 700; white-space: nowrap; }
    .row .v { text-align: right; word-break: break-word; }
    table { width: 100%; border-collapse: collapse; }
    th {
      text-align: left;
      font-size: 10px;
      text-transform: uppercase;
      border-bottom: 1px dashed #000;
      padding: 3px 0;
    }
    th.amt, td.amt { text-align: right; white-space: nowrap; }
    td { padding: 4px 0; vertical-align: top; }
    td.qty { width: 28px; font-weight: 700; }
    td.name { padding-right: 6px; }
    .sub { font-size: 9.5px; margin-top: 1px; }
    .totals td { padding: 2px 0; }
    .totals tr.grand td {
      font-size: ${paperSize === '58mm' ? '13px' : '14.5px'};
      font-weight: 800;
      border-top: 1.5px solid #000;
      border-bottom: 1.5px solid #000;
      padding: 5px 0;
    }
    .qr-wrap {
      text-align: center;
      margin-top: 8px;
      padding-top: 4px;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .qr-wrap img {
      width: 78px;
      height: 78px;
      display: block;
      margin: 0 auto 3px;
      border: 1px solid #000;
      padding: 2px;
      background: #fff;
    }
    .footer-note {
      font-size: 10px;
      text-align: center;
      margin-top: 6px;
      break-inside: avoid;
      page-break-inside: avoid;
    }
  </style>
</head>
<body>
  <div class="center">
    ${data.restaurantLogoUrl ? `<img class="logo" src="${escapeHtml(data.restaurantLogoUrl)}" alt="Logo" />` : ''}
    <div class="title">${escapeHtml(data.restaurantName)}</div>
    ${data.restaurantAddress ? `<div class="meta">${escapeHtml(data.restaurantAddress)}</div>` : ''}
    ${data.restaurantPhone ? `<div class="meta">Ph: ${escapeHtml(data.restaurantPhone)}</div>` : ''}
    ${data.gstNumber ? `<div class="meta">GSTIN: ${escapeHtml(data.gstNumber)}</div>` : ''}
    ${data.paymentStatusLabel ? `<div class="badge">${escapeHtml(data.paymentStatusLabel)}</div>` : ''}
  </div>

  <hr class="hr" />

  <div class="row"><span class="k">Bill No</span><span class="v">${escapeHtml(data.billNumber)}</span></div>
  ${data.orderNumber ? `<div class="row"><span class="k">Order No</span><span class="v">${escapeHtml(data.orderNumber)}</span></div>` : ''}
  ${data.orderTiming ? `<div class="row"><span class="k">Date &amp; Time</span><span class="v">${escapeHtml(data.orderTiming)}</span></div>` : ''}
  ${data.tableNumber ? `<div class="row"><span class="k">Table</span><span class="v">${escapeHtml(data.tableNumber)}</span></div>` : ''}
  ${data.orderType ? `<div class="row"><span class="k">Type</span><span class="v">${escapeHtml(data.orderType)}</span></div>` : ''}

  ${
    data.customerName || data.customerPhone || data.customerEmail || data.deliveryAddress
      ? `<hr class="hr" />
         ${data.customerName ? `<div class="row"><span class="k">Customer</span><span class="v">${escapeHtml(data.customerName)}</span></div>` : ''}
         ${data.customerPhone ? `<div class="row"><span class="k">Phone</span><span class="v">${escapeHtml(data.customerPhone)}</span></div>` : ''}
         ${data.customerEmail ? `<div class="row"><span class="k">Email</span><span class="v">${escapeHtml(data.customerEmail)}</span></div>` : ''}
         ${data.deliveryAddress ? `<div class="row"><span class="k">Address</span><span class="v">${escapeHtml(data.deliveryAddress)}</span></div>` : ''}`
      : ''
  }

  <hr class="hr" />

  <table>
    <thead>
      <tr>
        <th style="width:28px;">Qty</th>
        <th>Item</th>
        <th class="amt">Amount</th>
      </tr>
    </thead>
    <tbody>
      ${itemsRows}
    </tbody>
  </table>

  <hr class="hr" />

  <table class="totals">
    <tr><td>Subtotal</td><td class="amt">${escapeHtml(formatCurrency(data.subtotal, currency))}</td></tr>
    ${Number(data.discountAmount || 0) > 0 ? `<tr><td>Discount</td><td class="amt">-${escapeHtml(formatCurrency(Number(data.discountAmount), currency))}</td></tr>` : ''}
    ${Number(data.deliveryFee || 0) > 0 ? `<tr><td>Delivery Fee</td><td class="amt">${escapeHtml(formatCurrency(Number(data.deliveryFee), currency))}</td></tr>` : ''}
    ${Number(data.taxAmount || 0) > 0 ? `<tr><td>Tax / GST</td><td class="amt">${escapeHtml(formatCurrency(Number(data.taxAmount), currency))}</td></tr>` : ''}
    ${Number(data.serviceFee || 0) > 0 ? `<tr><td>Service Charge</td><td class="amt">${escapeHtml(formatCurrency(Number(data.serviceFee), currency))}</td></tr>` : ''}
    ${Number(data.platformFee || 0) > 0 ? `<tr><td>Platform Fee &amp; Tax</td><td class="amt">${escapeHtml(formatCurrency(Number(data.platformFee), currency))}</td></tr>` : ''}
    <tr class="grand"><td>TOTAL</td><td class="amt">${escapeHtml(formatCurrency(data.totalAmount, currency))}</td></tr>
    ${Number(data.totalPaid || 0) > 0 ? `<tr><td>Paid</td><td class="amt">${escapeHtml(formatCurrency(Number(data.totalPaid), currency))}</td></tr>` : ''}
    ${data.payableAmount != null && Number(data.payableAmount) > 0 ? `<tr><td><strong>Balance Due</strong></td><td class="amt"><strong>${escapeHtml(formatCurrency(Number(data.payableAmount), currency))}</strong></td></tr>` : ''}
  </table>

  <div class="qr-wrap">
    <img src="${qrDataUrl}" alt="Ceova Order Help QR" />
    <div class="meta" style="font-weight:700;">Scan for Help &amp; Support</div>
    <div class="meta">Ceova Order Help Center</div>
  </div>

  ${cleanedFooter ? `<div class="footer-note">${escapeHtml(cleanedFooter)}</div>` : ''}
  <hr class="hr-solid" />
  <div class="center meta">Thank you for dining with us!</div>
  <div class="center meta">Powered by Ceova Order</div>

  <script>
    window.addEventListener('load', () => {
      setTimeout(() => { window.print(); }, 250);
    });
  </script>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=420,height=720');
  if (!win) return;
  win.document.open();
  win.document.write(html);
  win.document.close();
}
