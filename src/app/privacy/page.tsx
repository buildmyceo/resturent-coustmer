import React from 'react';
import Link from 'next/link';

export const metadata = {
  title: 'Privacy Policy — Ceova Customer Portal | Ceova',
  description:
    'Privacy Policy describing how Ceova collects, uses, stores, processes, and protects information for the Ceova Customer Portal.',
};

export default function CustomerPrivacyPolicyPage() {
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
            <Link href="/terms" className="text-slate-600 hover:text-slate-900 transition-colors">
              Terms &amp; Conditions →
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
            Privacy Policy — Ceova Customer Portal
          </h1>
          <p className="text-xs text-slate-500">
            <strong>Effective Date:</strong> 15 Jan 2027 &bull; <strong>Last Updated:</strong> 15
            Jan 2027
          </p>
          <p className="text-sm text-slate-600 leading-relaxed pt-2">
            This Privacy Policy describes how <strong>Ceova</strong> (&quot;<strong>Company</strong>,&quot;
            &quot;<strong>we</strong>,&quot; &quot;<strong>us</strong>,&quot; or &quot;
            <strong>our</strong>&quot;) collects, uses, stores, processes, and protects information when
            diners, guests, and end-users (&quot;<strong>Customers</strong>&quot; or &quot;
            <strong>you</strong>&quot;) access and use the <strong>Ceova Customer Portal</strong>{' '}
            (including QR-code digital menus, table ordering pages, mobile web apps, and feedback
            portals, collectively the &quot;<strong>Portal</strong>&quot;).
          </p>
        </div>

        {/* Sections */}
        <div className="space-y-6 text-sm text-slate-600 leading-relaxed divide-y divide-slate-100">
          <section className="space-y-3 pt-2">
            <h3 className="text-base font-bold text-slate-900">1. Scope and Role Distinction</h3>
            <ul className="list-disc pl-5 space-y-2 text-xs sm:text-sm text-slate-600">
              <li>
                <strong>Restaurant as Data Fiduciary:</strong> When you scan a QR code, place an
                order, or share feedback at a participating restaurant or business (&quot;
                <strong>Restaurant</strong>&quot;), that Restaurant is the{' '}
                <strong>Data Fiduciary</strong> for your order, billing, and customer relationship
                records.
              </li>
              <li>
                <strong>Ceova as Data Processor:</strong> We act as a{' '}
                <strong>Data Processor</strong> on behalf of the Restaurant to transmit your orders,
                generate digital bills, and power the Portal. For platform security, crash
                diagnostics, and fraud prevention, Ceova acts as the Data Fiduciary.
              </li>
            </ul>
          </section>

          <section className="space-y-4 pt-6">
            <h3 className="text-base font-bold text-slate-900">2. Information We Collect</h3>

            <div className="space-y-2">
              <h4 className="text-sm font-bold text-slate-800">
                A. Identity and Contact Information
              </h4>
              <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-slate-600">
                <li>
                  Name, mobile phone number, and email address (when provided for order updates,
                  digital receipts, or loyalty programs).
                </li>
              </ul>
            </div>

            <div className="space-y-2">
              <h4 className="text-sm font-bold text-slate-800">
                B. Order and Dining Information
              </h4>
              <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-slate-600">
                <li>
                  Table number, outlet location, selected menu items, customizations, dietary or
                  allergen notes, and order history.
                </li>
                <li>Ratings, reviews, and service feedback submitted through the Portal.</li>
              </ul>
            </div>

            <div className="space-y-2">
              <h4 className="text-sm font-bold text-slate-800">
                C. Payment and Billing Information
              </h4>
              <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-slate-600">
                <li>
                  Payment method type (e.g., UPI, card, wallet, cash), transaction reference IDs,
                  invoice totals, and payment status.
                </li>
                <li>
                  <strong>No Card Storage:</strong> Online payments are processed directly by
                  authorized third-party payment gateways. Ceova does not store your full
                  debit/credit card numbers, CVV, or UPI PINs.
                </li>
              </ul>
            </div>

            <div className="space-y-2">
              <h4 className="text-sm font-bold text-slate-800">
                D. Technical and Device Data
              </h4>
              <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-slate-600">
                <li>
                  Device type, operating system, browser type, IP address, and network status
                  (online/offline).
                </li>
                <li>
                  Session identifiers and basic interaction logs required to keep your active cart
                  and order status synced.
                </li>
              </ul>
            </div>
          </section>

          <section className="space-y-3 pt-6">
            <h3 className="text-base font-bold text-slate-900">3. How We Use Information</h3>
            <p>We process collected information to:</p>
            <ol className="list-decimal pl-5 space-y-2 text-xs sm:text-sm text-slate-600">
              <li>
                <strong>Fulfill Your Order:</strong> Send your selected dishes and special
                instructions to the Restaurant&apos;s Staff and Kitchen portals in real time.
              </li>
              <li>
                <strong>Deliver Order Updates and Bills:</strong> Display live preparation status,
                issue digital invoices/receipts, and send order notifications (via web, SMS, or
                WhatsApp where opted in).
              </li>
              <li>
                <strong>Process Payments:</strong> Facilitate secure digital checkout through
                integrated payment gateways.
              </li>
              <li>
                <strong>Support Feedback and Loyalty:</strong> Share your ratings or feedback with
                the Restaurant to improve service quality.
              </li>
              <li>
                <strong>Maintain Security and Reliability:</strong> Prevent fake/spam orders,
                troubleshoot errors, and comply with applicable laws.
              </li>
            </ol>
          </section>

          <section className="space-y-3 pt-6">
            <h3 className="text-base font-bold text-slate-900">4. Data Sharing and Disclosure</h3>
            <p>
              We <strong>do not sell or rent</strong> your personal data. Information collected
              through the Portal is shared only in the following circumstances:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-slate-600">
              <li>
                <strong>The Participating Restaurant:</strong> Your name, phone number, table
                number, order details, and feedback are shared with the Restaurant where you place
                your order.
              </li>
              <li>
                <strong>Payment Gateways:</strong> Authorized payment processors required to
                complete your transaction.
              </li>
              <li>
                <strong>Infrastructure and Messaging Providers:</strong> Trusted cloud hosting,
                database, and notification service providers bound by strict confidentiality and
                data-processing agreements.
              </li>
              <li>
                <strong>Legal Requirements:</strong> When required by applicable law, court order,
                or valid regulatory request.
              </li>
              <li>
                <strong>Business Transfers:</strong> In connection with a merger, acquisition, or
                asset sale, subject to the receiving entity honoring this Privacy Policy.
              </li>
            </ul>
          </section>

          <section className="space-y-3 pt-6">
            <h3 className="text-base font-bold text-slate-900">5. Data Security</h3>
            <p>
              We implement reasonable technical and organizational safeguards in line with the{' '}
              <strong>Digital Personal Data Protection Rules, 2025</strong>, including:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-slate-600">
              <li>Encryption of data in transit (TLS/HTTPS) and at rest.</li>
              <li>
                Access controls limiting Restaurant staff to their own outlet&apos;s order records.
              </li>
              <li>
                Security and access log retention for at least one year to detect and investigate
                unauthorized access.
              </li>
            </ul>
          </section>

          <section className="space-y-3 pt-6">
            <h3 className="text-base font-bold text-slate-900">6. Data Retention and Deletion</h3>
            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-slate-600">
              <li>
                <strong>Order and Billing Records:</strong> Retained for as long as necessary to
                fulfill your order, support customer inquiries, and comply with statutory tax and
                accounting obligations.
              </li>
              <li>
                <strong>Deletion Requests:</strong> Because the Restaurant controls its customer
                records, you may request deletion through the Restaurant or by contacting us
                directly. Verified erasure requests are processed within{' '}
                <strong>30–60 days</strong>, subject to legal retention requirements.
              </li>
            </ul>
          </section>

          <section className="space-y-3 pt-6">
            <h3 className="text-base font-bold text-slate-900">7. Your Rights</h3>
            <p>
              In accordance with the <strong>Digital Personal Data Protection Act, 2023 (India)</strong>{' '}
              and the <strong>Digital Personal Data Protection Rules, 2025</strong>, you have the
              right to:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-slate-600">
              <li>
                <strong>Access</strong> a summary of the personal data processed about you.
              </li>
              <li>
                <strong>Correct or update</strong> inaccurate or incomplete personal details.
              </li>
              <li>
                <strong>Request erasure</strong> of personal data no longer required for its stated
                purpose, subject to statutory retention obligations.
              </li>
              <li>
                <strong>Withdraw consent</strong> for optional communications (such as promotional
                messages) at any time.
              </li>
              <li>
                <strong>Nominate</strong> another individual to exercise your rights in the event of
                death or incapacity.
              </li>
              <li>
                <strong>Seek grievance redressal</strong> regarding any privacy concern.
              </li>
            </ul>
            <p className="text-xs sm:text-sm text-slate-600">
              To exercise these rights, contact us at{' '}
              <a
                href="mailto:support@ceovaai.com"
                className="font-semibold text-slate-900 hover:text-blue-600 hover:underline"
              >
                support@ceovaai.com
              </a>
              .
            </p>
          </section>

          <section className="space-y-3 pt-6">
            <h3 className="text-base font-bold text-slate-900">8. Cookies and Local Storage</h3>
            <p>
              The Portal uses essential cookies and local browser storage to preserve your active
              cart, remember your table session, and display offline status if your mobile signal
              drops. Disabling essential browser storage may prevent you from placing orders.
            </p>
          </section>

          <section className="space-y-3 pt-6">
            <h3 className="text-base font-bold text-slate-900">9. Policy Updates</h3>
            <p>
              We may update this Privacy Policy periodically to reflect product or legal changes.
              Material updates will be reflected by updating the &quot;Last Updated&quot; date on
              the Portal.
            </p>
          </section>

          <section className="space-y-3 pt-6">
            <h3 className="text-base font-bold text-slate-900">
              10. Grievance Officer and Contact Information
            </h3>
            <p>
              In accordance with the Information Technology Act, 2000 and applicable rules:
            </p>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs sm:text-sm space-y-1.5">
              <p>
                <strong>Grievance Officer:</strong> Privacy &amp; Governance Desk, Ceova
              </p>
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
              <p>
                <strong>Response Timeline:</strong> We acknowledge grievances within 48 hours and
                aim to resolve them within 15–30 days.
              </p>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-3">
          <p>&copy; 2027 Ceova. All rights reserved.</p>
          <div className="flex gap-4">
            <Link href="/terms" className="hover:text-slate-700 transition-colors">
              Terms &amp; Conditions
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
