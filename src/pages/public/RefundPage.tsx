import { usePageMeta } from '@/hooks/usePageMeta'

export default function RefundPage() {
  usePageMeta(
    'Refund Policy',
    'Refund and replacement policy of Vijaya Godavari Foods for perishable food orders.',
  )

  return (
    <div className="py-16">
      <div className="container max-w-3xl">
        <h1 className="font-display text-4xl font-bold mb-8">Refund Policy</h1>
        <p className="text-muted-foreground text-sm mb-8">Last updated: January 2026</p>
        <div className="space-y-6 text-muted-foreground">
          <p>Since Vijaya Godavari Foods deals exclusively in perishable food items, our refund policy is designed to balance freshness guarantees with practical constraints.</p>
          <h2 className="font-display text-xl font-bold text-foreground">Refund Eligibility</h2>
          <ul className="list-disc pl-6 space-y-2">
            <li>Quality issues (spoilage, contamination) reported within 2 hours of delivery with photographic evidence</li>
            <li>Incorrect items delivered</li>
            <li>Missing items from your order</li>
            <li>Packaging damaged during transit affecting food quality</li>
          </ul>
          <h2 className="font-display text-xl font-bold text-foreground">Non-Refundable Cases</h2>
          <ul className="list-disc pl-6 space-y-2">
            <li>Change of mind after order confirmation</li>
            <li>Delay in pickup for RTC Cargo orders (food must be collected within 4 hours)</li>
            <li>Taste preference differences (our recipes are traditional and authentic)</li>
          </ul>
          <h2 className="font-display text-xl font-bold text-foreground">How to Request a Refund</h2>
          <p>Contact us via WhatsApp at +91 9676666354 or email hello@vijayagodavarifoods.com with your order ID and photos. Approved refunds are processed within 5-7 business days.</p>
        </div>
      </div>
    </div>
  )
}
