import { usePageMeta } from '@/hooks/usePageMeta'

export default function PrivacyPage() {
  usePageMeta(
    'Privacy Policy',
    'Privacy policy of Vijaya Godavari Foods — how we collect, use, and protect your personal information.',
  )

  return (
    <div className="py-16">
      <div className="container max-w-3xl prose prose-stone">
        <h1 className="font-display text-4xl font-bold mb-8">Privacy Policy</h1>
        <p className="text-muted-foreground text-sm mb-8">Last updated: January 2026</p>
        <h2 className="font-display text-xl font-bold mt-8 mb-3">1. Information We Collect</h2>
        <p className="text-muted-foreground mb-4">We collect personal information you provide when creating an account, placing an order, or contacting us. This includes your name, email address, phone number, delivery address, and payment information.</p>
        <h2 className="font-display text-xl font-bold mt-8 mb-3">2. How We Use Your Information</h2>
        <p className="text-muted-foreground mb-4">We use your information to process orders, arrange delivery, communicate about your orders, and improve our services. We may send promotional messages with your consent.</p>
        <h2 className="font-display text-xl font-bold mt-8 mb-3">3. Data Security</h2>
        <p className="text-muted-foreground mb-4">We implement appropriate security measures to protect your personal data. Payment processing is handled by secure third-party providers.</p>
        <h2 className="font-display text-xl font-bold mt-8 mb-3">4. Data Sharing</h2>
        <p className="text-muted-foreground mb-4">We do not sell your personal information. We may share data with delivery partners and payment processors solely to fulfill your orders.</p>
        <h2 className="font-display text-xl font-bold mt-8 mb-3">5. Contact Us</h2>
        <p className="text-muted-foreground mb-4">For privacy-related queries, contact us at hello@vijayagodavarifoods.com or call +91 9676666354.</p>
      </div>
    </div>
  )
}
