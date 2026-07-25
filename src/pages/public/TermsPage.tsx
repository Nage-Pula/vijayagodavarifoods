import { usePageMeta } from '@/hooks/usePageMeta'

export default function TermsPage() {
  usePageMeta(
    'Terms of Service',
    'Terms and conditions for using Vijaya Godavari Foods — ordering, delivery, intellectual property, and governing law.',
  )

  return (
    <div className="py-16">
      <div className="container max-w-3xl">
        <h1 className="font-display text-4xl font-bold mb-8">Terms of Service</h1>
        <p className="text-muted-foreground text-sm mb-8">Last updated: January 2026</p>
        <div className="space-y-6 text-muted-foreground">
          <h2 className="font-display text-xl font-bold text-foreground">1. Acceptance of Terms</h2>
          <p>By using Vijaya Godavari Foods' website and services, you agree to these Terms of Service. If you do not agree, please do not use our services.</p>
          <h2 className="font-display text-xl font-bold text-foreground">2. Products & Availability</h2>
          <p>All products are subject to availability. Seasonal items (e.g., Pulasa Fish Curry) are only available during specific months. We reserve the right to limit quantities and modify pricing without notice.</p>
          <h2 className="font-display text-xl font-bold text-foreground">3. Orders & Payment</h2>
          <p>Orders are confirmed only after payment verification. We accept UPI, bank transfer, and cash on delivery (select areas). Order cancellations must be made within 1 hour of placement.</p>
          <h2 className="font-display text-xl font-bold text-foreground">4. Delivery</h2>
          <p>Delivery timelines are estimates and may vary based on weather, logistics, and fresh catch availability. We are not liable for delays caused by circumstances beyond our control.</p>
          <h2 className="font-display text-xl font-bold text-foreground">5. Limitation of Liability</h2>
          <p>Vijaya Godavari Foods' liability is limited to the value of the order placed. We are not responsible for allergic reactions — please check ingredient lists before ordering.</p>
          <h2 className="font-display text-xl font-bold text-foreground">6. Governing Law</h2>
          <p>These terms are governed by the laws of India. Disputes shall be subject to the jurisdiction of courts in Amalapuram, Andhra Pradesh.</p>
        </div>
      </div>
    </div>
  )
}
