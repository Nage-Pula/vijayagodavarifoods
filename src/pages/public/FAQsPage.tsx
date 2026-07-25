import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@/components/ui/accordion'
import { usePageMeta } from '@/hooks/usePageMeta'
import { JsonLd } from '@/components/seo/JsonLd'

const faqs = [
  { q: 'What is Pulasa fish?', a: 'Pulasa (Hilsa/Ilish) is a prized monsoon delicacy found in the Godavari river between July and September. When the river floods, Pulasa swims upstream from the Bay of Bengal, absorbing the river\'s silt and nutrients, making it incredibly rich and flavourful. It is considered one of the finest freshwater fish in India.' },
  { q: 'How do you deliver fresh fish across India?', a: 'We prepare and pack our dishes in insulated, food-grade containers. For nearby areas (Konaseema, Kakinada, Rajahmundry), we offer same-day home delivery. For cities like Hyderabad, Vijayawada, and Visakhapatnam, we use overnight cold-chain delivery. For other cities, we ship via RTC Cargo for next-day pickup at your nearest bus station.' },
  { q: 'What is RTC Cargo delivery?', a: 'RTC Cargo is a delivery service operated by APSRTC (Andhra Pradesh State Road Transport Corporation). We hand over your package at the local RTC bus station, and it travels on a scheduled bus to your nearest station. You pick it up from the cargo counter. It\'s reliable, fast, and cost-effective for intercity delivery of perishable goods.' },
  { q: 'Is the food ready to eat?', a: 'Yes! All our dishes are fully cooked and ready to eat. Simply warm them on a stove or in a microwave before serving. Our Pulasa curry actually tastes even better the next day, so we recommend letting the flavours settle overnight.' },
  { q: 'How long does the food stay fresh?', a: 'Our dishes stay fresh for 2-3 days when refrigerated. For the best taste, we recommend consuming within 24 hours of delivery. Do not freeze Pulasa curry — the delicate texture is best enjoyed fresh.' },
  { q: 'Do you deliver to all PIN codes?', a: 'We currently deliver to select PIN codes in Andhra Pradesh, Telangana, and Karnataka. You can check if your area is serviceable by entering your PIN code during checkout. We\'re constantly expanding our delivery network.' },
  { q: 'What payment methods do you accept?', a: 'We accept UPI (GPay, PhonePe, Paytm), bank transfers, and cash on delivery for select areas. Payment details are shared after order confirmation.' },
  { q: 'Can I order during the off-season (October to June)?', a: 'Pulasa is only available during monsoon season (July–September). However, our other dishes — Prawn Masala, Fish Fry, and Crab Curry — are available year-round, subject to fresh catch availability.' },
  { q: 'How do I track my order?', a: 'After placing your order, you\'ll receive updates via WhatsApp. You can also check your order status in the "My Account" section of our website. For urgent queries, call us at +91 9676666354.' },
  { q: 'What is your refund policy?', a: 'Since we deal with perishable food items, we cannot accept returns. However, if there\'s an issue with your order (damaged packaging, quality concerns), please contact us within 2 hours of delivery with photos, and we\'ll arrange a replacement or refund.' },
]

const FAQ_BREADCRUMB = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://vijayagodavarifoods.com/' },
    { '@type': 'ListItem', position: 2, name: 'FAQs', item: 'https://vijayagodavarifoods.com/faqs' },
  ],
}

const FAQ_PAGE_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqs.map(f => ({
    '@type': 'Question',
    name: f.q,
    acceptedAnswer: {
      '@type': 'Answer',
      text: f.a,
    },
  })),
}

export default function FAQsPage() {
  usePageMeta(
    'FAQs — Pulasa Fish, Delivery & Ordering',
    'Answers to common questions about Pulasa fish, monsoon availability, RTC Cargo delivery, payment methods, and ordering from Vijaya Godavari Foods.',
  )

  return (
    <div className="py-16">
      <JsonLd schema={FAQ_BREADCRUMB} id="faq-breadcrumb" />
      <JsonLd schema={FAQ_PAGE_SCHEMA} id="faq-page" />
      <div className="container max-w-3xl">
        <div className="text-center mb-12">
          <span className="text-xs font-semibold tracking-[0.2em] text-primary uppercase">Support</span>
          <h1 className="font-display text-4xl font-bold mt-2">Frequently Asked Questions</h1>
          <p className="text-muted-foreground mt-3">Everything you need to know about ordering from Vijaya Godavari Foods.</p>
        </div>
        <Accordion type="single" collapsible className="space-y-2">
          {faqs.map((faq, i) => (
            <AccordionItem key={i} value={`faq-${i}`} className="rounded-lg border bg-card px-4">
              <AccordionTrigger className="text-left font-display">{faq.q}</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">{faq.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </div>
  )
}
