import React from 'react';
import Link from 'next/link';

export const metadata = {
  title: 'Terms and Conditions — Ceova Customer Portal | Ceova',
  description:
    'Terms and Conditions governing access to and use of the Ceova Customer Portal when browsing digital menus, ordering, or making payments.',
};

export default function CustomerTermsPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 py-10 sm:py-12 px-4 sm:px-6 lg:px-8 pt-[max(2.5rem,env(safe-area-inset-top))] pb-[max(2.5rem,env(safe-area-inset-bottom))]">
      <div className="max-w-4xl mx-auto bg-white border border-slate-200 rounded-2xl shadow-xs p-6 sm:p-12 space-y-8">
        {/* Navigation & Brand Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-slate-200 gap-4">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/ceova-logo.png"
              alt="Ceova Order"
              className="w-9 h-9 rounded-lg object-contain p-1 bg-black"
            />
            <div>
              <h2 className="font-extrabold text-lg text-slate-900 tracking-tight leading-none">
                Ceova Customer Portal
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                QR Menus, Table Ordering &amp; Delivery Suite
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4 text-xs font-semibold">
            <Link href="/privacy" className="text-slate-600 hover:text-slate-900 transition-colors">
              Privacy Policy →
            </Link>
            <Link
              href="/"
              className="px-3 py-1.5 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors"
            >
              Open Portal
            </Link>
          </div>
        </div>

        {/* Title */}
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Terms and Conditions — Ceova Customer Portal
          </h1>
          <p className="text-xs text-slate-500">
            <strong>Effective Date:</strong> 15 Jan 2027 &bull; <strong>Last Updated:</strong> 15
            Jan 2027
          </p>
          <p className="text-sm text-slate-600 leading-relaxed pt-2">
            These Terms and Conditions (&quot;<strong>Terms</strong>&quot;) govern your access to and
            use of the <strong>Ceova Customer Portal</strong> (the &quot;<strong>Portal</strong>&quot;)
            provided by <strong>Ceova</strong> (&quot;<strong>Company</strong>,&quot; &quot;
            <strong>we</strong>,&quot; &quot;<strong>us</strong>,&quot; or &quot;
            <strong>our</strong>&quot;) when browsing digital menus, placing food or beverage orders,
            or making payments at participating restaurants and businesses (&quot;
            <strong>Restaurants</strong>&quot;).
          </p>
          <p className="text-sm text-slate-600 leading-relaxed">
            By scanning a QR code, accessing the Portal, or placing an order, you agree to be bound
            by these Terms.
          </p>
        </div>

        {/* Sections */}
        <div className="space-y-6 text-sm text-slate-600 leading-relaxed divide-y divide-slate-100">
          <section className="space-y-3 pt-2">
            <h3 className="text-base font-bold text-slate-900">1. Role of Ceova</h3>
            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-slate-600">
              <li>
                <strong>Technology Platform Only:</strong> Ceova provides the digital menu, QR
                ordering, and billing interface used by the Restaurant.
              </li>
              <li>
                <strong>Direct Contract with Restaurant:</strong> Ceova is <strong>not</strong> a
                restaurant, food manufacturer, or delivery operator. When you place an order, your
                transaction and dining contract is directly with the participating Restaurant.
              </li>
            </ul>
          </section>

          <section className="space-y-3 pt-6">
            <h3 className="text-base font-bold text-slate-900">2. Menu, Pricing, and Taxes</h3>
            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-slate-600">
              <li>
                All menu items, descriptions, images, portion sizes, prices, service charges, and
                applicable taxes (such as GST) are set and managed solely by the Restaurant.
              </li>
              <li>
                Menu availability may change in real time. If an ordered item becomes unavailable,
                the Restaurant will notify you to offer a replacement, modification, or
                cancellation.
              </li>
            </ul>
          </section>

          <section className="space-y-3 pt-6">
            <h3 className="text-base font-bold text-slate-900">
              3. Placing Orders and Cancellations
            </h3>
            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-slate-600">
              <li>
                <strong>Order Confirmation:</strong> Placing an order through the Portal transmits a
                Kitchen Order Ticket (KOT) to the Restaurant. Orders are subject to acceptance by
                the Restaurant.
              </li>
              <li>
                <strong>Modifications and Cancellations:</strong> Once the kitchen begins preparing
                your order, cancellations or modifications may not be possible. Please contact the
                Restaurant&apos;s floor staff immediately for assistance.
              </li>
            </ul>
          </section>

          <section className="space-y-3 pt-6">
            <h3 className="text-base font-bold text-slate-900">4. Payments and Refunds</h3>
            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-slate-600">
              <li>
                <strong>Payment Options:</strong> Depending on the Restaurant&apos;s configuration,
                you may pay online through integrated payment gateways (UPI, cards, wallets) or
                directly at the table/counter.
              </li>
              <li>
                <strong>Refunds and Disputes:</strong> All refund requests—including those for
                incorrect items, food quality, billing errors, or canceled orders—are governed by
                the Restaurant&apos;s refund policy. If an online payment is debited but the order
                fails to register, please contact the Restaurant or email{' '}
                <a
                  href="mailto:support@ceovaai.com"
                  className="font-semibold text-slate-900 hover:text-blue-600 hover:underline"
                >
                  support@ceovaai.com
                </a>{' '}
                with your transaction ID for resolution.
              </li>
            </ul>
          </section>

          <section className="space-y-3 pt-6">
            <h3 className="text-base font-bold text-slate-900">
              5. Food Quality, Safety, and Allergens
            </h3>
            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-slate-600">
              <li>
                The Restaurant is solely responsible for food preparation, hygiene, FSSAI compliance,
                ingredient accuracy, and allergen handling.
              </li>
              <li>
                If you have severe food allergies or dietary restrictions, you must inform the
                Restaurant&apos;s staff directly in addition to adding notes on the Portal. Ceova
                is not liable for allergic reactions, foodborne illness, or preparation errors.
              </li>
            </ul>
          </section>

          <section className="space-y-3 pt-6">
            <h3 className="text-base font-bold text-slate-900">
              6. Acceptable Use and Prohibited Conduct
            </h3>
            <p>You agree not to:</p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-slate-600">
              <li>
                Place prank, fake, or fraudulent orders, or abuse QR codes belonging to tables you
                are not seated at.
              </li>
              <li>
                Submit abusive, defamatory, or unlawful content in order notes or feedback forms.
              </li>
              <li>
                Attempt to manipulate menu prices, bypass payment steps, scrape data, or disrupt the
                Portal&apos;s operation.
              </li>
              <li>
                Copy, modify, reverse engineer, or extract source code from the Portal.
              </li>
            </ul>
          </section>

          <section className="space-y-3 pt-6">
            <h3 className="text-base font-bold text-slate-900">
              7. Offline Status and Connectivity
            </h3>
            <p>
              The Portal requires an active internet connection to transmit orders and process
              digital payments. If your device loses connectivity, orders will not reach the kitchen
              until your connection is restored and the order is confirmed.
            </p>
          </section>

          <section className="space-y-3 pt-6">
            <h3 className="text-base font-bold text-slate-900">8. Intellectual Property</h3>
            <p>
              All rights, title, and interest in the Portal&apos;s software, interface design,
              trademarks, and logos belong exclusively to <strong>Ceova</strong> or its licensors.
              Restaurant logos, menus, and dish photographs belong to the respective Restaurant.
            </p>
          </section>

          <section className="space-y-3 pt-6">
            <h3 className="text-base font-bold text-slate-900">9. Disclaimer of Warranties</h3>
            <p>
              To the maximum extent permitted by applicable law, the Portal is provided on an &quot;
              <strong>AS IS</strong>&quot; and &quot;<strong>AS AVAILABLE</strong>&quot; basis
              without warranties of any kind, whether express, implied, or statutory.
            </p>
          </section>

          <section className="space-y-3 pt-6">
            <h3 className="text-base font-bold text-slate-900">10. Limitation of Liability</h3>
            <p>
              To the maximum extent permitted by law, Ceova shall not be liable for any indirect,
              incidental, special, or consequential damages, or for any claims arising out of food
              quality, service delays, pricing errors, or disputes between you and the Restaurant.
            </p>
          </section>

          <section className="space-y-3 pt-6">
            <h3 className="text-base font-bold text-slate-900">
              11. Governing Law and Dispute Resolution
            </h3>
            <p>
              These Terms are governed by and construed in accordance with the laws of{' '}
              <strong>India</strong>. Any dispute arising out of or relating to these Terms shall be
              subject to the exclusive jurisdiction of the competent courts in{' '}
              <strong>Patna, Bihar</strong>.
            </p>
          </section>

          <section className="space-y-3 pt-6">
            <h3 className="text-base font-bold text-slate-900">12. General Provisions</h3>
            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-slate-600">
              <li>
                <strong>Severability:</strong> If any provision of these Terms is held
                unenforceable, the remaining provisions remain in full force.
              </li>
              <li>
                <strong>Updates:</strong> We may update these Terms from time to time. Continued use
                of the Portal after updates take effect constitutes acceptance of the revised Terms.
              </li>
            </ul>
          </section>

          <section className="space-y-3 pt-6">
            <h3 className="text-base font-bold text-slate-900">13. Contact Information</h3>
            <p>For technical or platform-related questions regarding these Terms, contact:</p>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs sm:text-sm space-y-1.5">
              <p>
                <strong>Company Name:</strong> Ceova
              </p>
              <p>
                <strong>Email:</strong>{' '}
                <a
                  href="mailto:support@ceovaai.com"
                  className="text-slate-900 font-medium hover:text-blue-600 hover:underline"
                >
                  support@ceovaai.com
                </a>
              </p>
              <p>
                <strong>Website:</strong>{' '}
                <a
                  href="https://ceovaai.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-slate-900 font-medium hover:text-blue-600 hover:underline"
                >
                  https://ceovaai.com
                </a>
              </p>
              <p>
                <strong>Address:</strong> Patna, Bihar
              </p>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-3">
          <p>&copy; 2027 Ceova. All rights reserved.</p>
          <div className="flex gap-4">
            <Link href="/privacy" className="hover:text-slate-700 transition-colors">
              Privacy Policy
            </Link>
            <Link href="/" className="hover:text-slate-700 transition-colors">
              Back to Ceova Order
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
