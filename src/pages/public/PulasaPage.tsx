import { Helmet } from 'react-helmet-async'
import { Link } from 'react-router-dom'
import { ShoppingBag, Fish, Waves, Clock, MapPin, ChevronDown, AlertCircle } from 'lucide-react'
import { JsonLd } from '@/components/seo/JsonLd'
import { useState, useMemo } from 'react'
import { useSettings } from '@/hooks/useSettings'

const WA_PATH =
  'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z'

function WhatsAppIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d={WA_PATH} />
    </svg>
  )
}

// Hardcoded WHATSAPP_NUMBER and WHATSAPP_URL removed — now read from useSettings().
// const WHATSAPP_NUMBER = '+919676666354'
// const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER.replace('+', '')}?text=Hi%2C%20I%20want%20to%20order%20Godavari%20Pulasa%20fish.`

const BREADCRUMB_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://vijayagodavarifoods.com/' },
    { '@type': 'ListItem', position: 2, name: 'Pulasa Fish', item: 'https://vijayagodavarifoods.com/pulasa' },
  ],
}

const FAQS = [
  {
    q: 'When is Godavari pulasa available?',
    a: 'Godavari pulasa is available during the monsoon season, July to September. The fish migrates upriver from the Bay of Bengal when the Godavari floods, typically beginning in late June or early July. Outside this window, fresh Godavari pulasa is not available.',
  },
  {
    q: 'What is the price of pulasa per kg?',
    // PLACEHOLDER: update this answer with actual seasonal price range
    a: 'Pulasa prices vary each season based on catch availability and size of the fish. Prices typically range from Rs 800 to Rs 2000 per kg. Contact us via WhatsApp for the current season price.',
  },
  {
    q: 'Do you deliver pulasa to Hyderabad?',
    // PLACEHOLDER: update with actual delivery areas and charges
    a: 'Yes, we deliver Godavari pulasa to Hyderabad. Contact us via WhatsApp or the contact page to place your order. We also deliver across the Godavari belt and other areas, please ask for details.',
  },
  {
    q: 'What is the difference between Godavari pulasa and sea-caught hilsa?',
    a: 'Godavari pulasa is the monsoon hilsa (Tenualosa ilisha) that migrates upriver from the Bay of Bengal into the Godavari during the rains. The brackish-to-freshwater transition during this journey changes the fish\'s fat profile, making it richer and more flavourful than sea-caught hilsa. The flesh is softer, more oily, and has a distinctive taste that sea hilsa does not match. This is why Godavari pulasa commands a premium and is considered a seasonal delicacy across Andhra Pradesh and Telangana.',
  },
  {
    q: 'Can I order pulasa online?',
    a: 'Yes. You can order original Godavari pulasa online through this website or by messaging us on WhatsApp. We accept orders during the season, July to September.',
  },
  {
    q: 'Is Godavari pulasa the same as ilish or hilsa?',
    a: 'Yes. Pulasa, hilsa, and ilish are all names for the same species, Tenualosa ilisha. In Telugu it is called pulasa (పులస) or pulsa. In Bengali it is called ilish. In other parts of India it is called hilsa. The Godavari variety is specifically prized in Andhra Pradesh and Telangana.',
  },
  {
    q: 'How do I cook pulasa pulusu?',
    a: 'Pulasa pulusu is a traditional tamarind-based gravy. Clean and cut the fish into pieces. Heat gingelly oil in a clay pot, add chopped onions, green chillies, garlic, and cook until soft. Add tamarind pulp, turmeric, red chilli powder, and salt. Add the fish pieces, add water, and simmer on low heat for 20 to 25 minutes. The fat from the fish blends into the gravy and gives pulasa pulusu its distinctive richness.',
  },
]

const FAQ_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQS.map(({ q, a }) => ({
    '@type': 'Question',
    name: q,
    acceptedAnswer: { '@type': 'Answer', text: a },
  })),
}

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="border-b border-border last:border-0">
      <button
        className="flex w-full items-center justify-between gap-4 py-4 text-left text-sm font-semibold md:text-base"
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
      >
        <span>{q}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open && (
        <p className="pb-4 text-sm leading-relaxed text-muted-foreground md:text-base">{a}</p>
      )}
    </div>
  )
}

export default function PulasaPage() {
  const { settings } = useSettings()

  const whatsappUrl = `https://wa.me/${settings.whatsapp_number.replace(/\D/g, '')}?text=Hi%2C%20I%20want%20to%20order%20Godavari%20Pulasa%20fish.`
  const priceText = settings.pulasa_price_per_kg?.trim()
    ? `Rs ${settings.pulasa_price_per_kg} per kg`
    : 'Contact for current price'
  const isAvailable = settings.pulasa_available !== 'false'
  const deliveryAreas = settings.pulasa_delivery_areas || 'Hyderabad and across the Godavari belt'
  const sourcingNote = settings.pulasa_sourcing_town
    ? ` — from ${settings.pulasa_sourcing_town}`
    : ''

  const productSchema = useMemo(() => ({
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: 'Original Godavari Pulasa Fish',
    image: [settings.pulasa_hero_image || 'https://vijayagodavarifoods.com/vgp.png'],
    description:
      'Wild caught Godavari pulasa (hilsa, పులస), monsoon season July to September. Sourced directly from the Godavari river, Andhra Pradesh. Delivered fresh in Hyderabad and across the Godavari belt.',
    brand: { '@type': 'Brand', name: 'Vijaya Godavari Foods' },
    keywords: 'pulasa, pulasa fish, Godavari pulasa, hilsa, ilish, పులస, buy pulasa online',
    offers: {
      '@type': 'Offer',
      priceCurrency: 'INR',
      price: settings.pulasa_price_per_kg || '0',
      priceValidUntil: '2026-09-30',
      availability: isAvailable
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
      url: 'https://vijayagodavarifoods.com/pulasa',
      seller: { '@type': 'Organization', name: 'Vijaya Godavari Foods' },
    },
  }), [settings.pulasa_hero_image, settings.pulasa_price_per_kg, isAvailable])

  return (
    <>
      <Helmet>
        <title>Buy Original Godavari Pulasa Fish Online | Vijaya Godavari Foods</title>
        <meta
          name="description"
          content="Fresh, wild caught Godavari pulasa (hilsa, పులస) delivered in Hyderabad and across the Godavari belt. Seasonal July to September. Order pulasa fish online."
        />
        <link rel="canonical" href="https://vijayagodavarifoods.com/pulasa" />
        <meta name="keywords" content="buy pulasa fish online, order pulasa online, pulasa fish delivery, pulasa fish price, pulasa price per kg, pulasa price Hyderabad, original Godavari pulasa, Godavari pulasa fish, authentic pulasa, pulasa fish Hyderabad, pulasa delivery Hyderabad, pulasa near me, pulasa season, when is pulasa available, pulasa fish 2026, pulasa pulusu, how to cook pulasa, పులస" />
        <meta property="og:type" content="product" />
        <meta property="og:url" content="https://vijayagodavarifoods.com/pulasa" />
        <meta property="og:site_name" content="Vijaya Godavari Foods" />
        <meta property="og:title" content="Buy Original Godavari Pulasa Fish Online | Vijaya Godavari Foods" />
        <meta
          property="og:description"
          content="Wild caught Godavari pulasa (hilsa) delivered in Hyderabad. Seasonal, July to September. Order online."
        />
        <meta property="og:image" content="https://vijayagodavarifoods.com/vgp.png" />
        <meta property="og:image:alt" content="Vijaya Godavari Foods — Original Godavari Pulasa Fish" />
        <meta property="og:locale" content="en_IN" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Buy Original Godavari Pulasa Fish Online" />
        <meta
          name="twitter:description"
          content="Wild caught Godavari pulasa (hilsa, పులస) delivered in Hyderabad. Seasonal, July to September."
        />
        <meta name="twitter:image" content="https://vijayagodavarifoods.com/vgp.png" />
      </Helmet>

      <JsonLd schema={BREADCRUMB_SCHEMA} id="pulasa-breadcrumb" />
      <JsonLd schema={productSchema} id="pulasa-product" />
      <JsonLd schema={FAQ_SCHEMA} id="pulasa-faq" />

      {/* Out of season notice — shown when admin sets pulasa_available to false */}
      {!isAvailable && (
        <div className="bg-amber-50 border-b border-amber-200 py-3 px-4 text-center text-sm text-amber-800 dark:bg-amber-950/30 dark:border-amber-800 dark:text-amber-200">
          <AlertCircle className="inline h-4 w-4 mr-1.5 align-text-bottom" />
          Godavari pulasa is currently out of season. The season runs July to September. Contact us to be notified when it is available.
        </div>
      )}

      {/* Hero */}
      <section className="bg-gradient-to-b from-amber-950 to-amber-900 py-16 text-white md:py-24">
        <div className="container mx-auto max-w-4xl px-4 text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-amber-800/60 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-amber-200">
            <Waves className="h-3.5 w-3.5" />
            Monsoon Season: July to September
          </div>
          <h1 className="font-display mb-4 text-3xl font-bold leading-tight md:text-5xl">
            Buy Original Godavari Pulasa Fish Online
          </h1>
          <p className="mx-auto mb-3 max-w-2xl text-base text-amber-100 md:text-xl">
            Wild caught from the Godavari river during monsoon. Fresh, authentic, and delivered in {deliveryAreas}.
          </p>
          <p className="mx-auto mb-8 max-w-xl text-sm text-amber-300">
            Godavari pulasa (పులస) also known as pulsa, hilsa, ilish. Available July to September only.
          </p>
          <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-green-600 px-6 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-green-500"
            >
              <WhatsAppIcon />
              Order via WhatsApp
            </a>
            <Link
              to="/products"
              className="inline-flex items-center gap-2 rounded-xl bg-amber-800 px-6 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-amber-700"
            >
              <ShoppingBag className="h-4 w-4" />
              View All Products
            </Link>
          </div>
        </div>
      </section>

      {/* What is Pulasa */}
      <section className="py-16 md:py-20">
        <div className="container mx-auto max-w-4xl px-4">
          <div className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-amber-700">
            <Fish className="h-4 w-4" />
            The Fish
          </div>
          <h2 className="font-display mb-6 text-2xl font-bold md:text-3xl">
            What is Godavari Pulasa?
          </h2>
          <div className="grid gap-8 md:grid-cols-2">
            <div className="space-y-4 text-muted-foreground">
              <p>
                Pulasa (పులస) is the monsoon hilsa, or Tenualosa ilisha, a migratory fish that spends most of its life
                in the Bay of Bengal and enters the Godavari river when the monsoon floods arrive, typically July. In
                Telugu households it is also called pulsa. Elsewhere in India it is known as hilsa; in Bengal it is
                ilish.
              </p>
              <p>
                What makes Godavari pulasa different from ordinary sea-caught hilsa is the journey itself. As the fish
                moves from salt water into the freshwater Godavari during the monsoon, its body fat increases
                dramatically. The flesh becomes softer, richer, and more oily than sea hilsa. This fat gives the fish
                its distinctive flavour and is why a Godavari pulasa always costs more than hilsa caught at sea.
              </p>
              <p>
                The fish can only be caught during this upstream migration, which lasts from July to September. Once
                the monsoon recedes the migration ends. This makes Godavari pulasa a true seasonal delicacy: fresh,
                authentic pulasa is simply not available outside this window.
              </p>
            </div>
            <div className="space-y-4">
              <div className="rounded-xl bg-amber-50 p-5 dark:bg-amber-950/30">
                <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-amber-800">Quick facts</h3>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li className="flex gap-2"><span className="font-semibold text-foreground">Species:</span> Tenualosa ilisha</li>
                  <li className="flex gap-2"><span className="font-semibold text-foreground">Telugu name:</span> పులస (Pulasa)</li>
                  <li className="flex gap-2"><span className="font-semibold text-foreground">Also called:</span> Pulsa, hilsa, ilish</li>
                  <li className="flex gap-2"><span className="font-semibold text-foreground">Season:</span> July to September</li>
                  <li className="flex gap-2"><span className="font-semibold text-foreground">Source:</span> Godavari river, Andhra Pradesh</li>
                  <li className="flex gap-2"><span className="font-semibold text-foreground">Why prized:</span> High fat, rich flavour from river migration</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Season */}
      <section className="bg-secondary/50 py-16 md:py-20">
        <div className="container mx-auto max-w-4xl px-4">
          <div className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-amber-700">
            <Clock className="h-4 w-4" />
            Availability
          </div>
          <h2 className="font-display mb-6 text-2xl font-bold md:text-3xl">
            Pulasa Season: When Is It Available?
          </h2>
          <p className="mb-8 max-w-2xl text-muted-foreground">
            Godavari pulasa is available only during the monsoon months. The season typically begins when the Godavari
            floods in late June or early July and runs through September. Peak availability is August, when the catch
            is highest and the fish are at their fattiest.
          </p>
          <div className="grid grid-cols-3 gap-4 md:grid-cols-6">
            {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((month, i) => {
              const inSeason = i >= 6 && i <= 8
              const peakSeason = i === 7
              return (
                <div
                  key={month}
                  className={`rounded-lg py-3 text-center text-xs font-semibold ${
                    peakSeason
                      ? 'bg-amber-700 text-white'
                      : inSeason
                      ? 'bg-amber-200 text-amber-900 dark:bg-amber-800/40 dark:text-amber-200'
                      : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {month}
                  {peakSeason && <div className="mt-0.5 text-[0.55rem] font-bold uppercase tracking-wide">Peak</div>}
                  {inSeason && !peakSeason && <div className="mt-0.5 text-[0.55rem] uppercase tracking-wide">Season</div>}
                </div>
              )
            })}
          </div>
          <p className="mt-6 text-sm text-muted-foreground">
            Outside July to September, fresh Godavari pulasa is not available. We do not sell frozen or off-season
            fish in the name of pulasa.
          </p>
        </div>
      </section>

      {/* Price and Sizes */}
      <section className="py-16 md:py-20">
        <div className="container mx-auto max-w-4xl px-4">
          <div className="mb-4 text-xs font-semibold uppercase tracking-widest text-amber-700">
            Pricing
          </div>
          <h2 className="font-display mb-6 text-2xl font-bold md:text-3xl">
            Pulasa Fish Price and Sizes
          </h2>
          <p className="mb-6 max-w-2xl text-muted-foreground">
            Pulasa prices vary each season based on the catch and river conditions. Larger fish (above 1 kg) are
            rarer and command a higher price per kg. Prices are confirmed each season.
          </p>
          <div className="overflow-hidden rounded-xl border border-border">
            <table className="w-full text-sm">
              <thead className="bg-muted">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold">Size</th>
                  <th className="px-4 py-3 text-left font-semibold">Weight</th>
                  <th className="px-4 py-3 text-left font-semibold">Price (per kg)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                <tr>
                  <td className="px-4 py-3">Small</td>
                  <td className="px-4 py-3 text-muted-foreground">Around 400 to 600 g</td>
                  <td className="px-4 py-3 text-muted-foreground">{priceText}</td>
                </tr>
                <tr>
                  <td className="px-4 py-3">Medium</td>
                  <td className="px-4 py-3 text-muted-foreground">Around 600 g to 1 kg</td>
                  <td className="px-4 py-3 text-muted-foreground">{priceText}</td>
                </tr>
                <tr>
                  <td className="px-4 py-3">Large</td>
                  <td className="px-4 py-3 text-muted-foreground">Above 1 kg</td>
                  <td className="px-4 py-3 text-muted-foreground">{priceText}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            Prices are seasonal and subject to availability. Message us on WhatsApp for this season's price.
          </p>
          <div className="mt-6">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-green-600 px-5 py-2.5 text-sm font-bold text-white shadow transition hover:bg-green-500"
            >
              <WhatsAppIcon />
              Ask for current price on WhatsApp
            </a>
          </div>
        </div>
      </section>

      {/* How to Order */}
      <section className="bg-secondary/50 py-16 md:py-20">
        <div className="container mx-auto max-w-4xl px-4">
          <div className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-amber-700">
            <MapPin className="h-4 w-4" />
            Ordering and Delivery
          </div>
          <h2 className="font-display mb-6 text-2xl font-bold md:text-3xl">
            How to Order Pulasa Online
          </h2>
          <p className="mb-8 max-w-2xl text-muted-foreground">
            We source Godavari pulasa directly from the river during the season{sourcingNote} and deliver it fresh in {deliveryAreas}.
          </p>
          <div className="grid gap-6 md:grid-cols-3">
            <div className="rounded-xl bg-background p-5 shadow-sm">
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 text-lg font-bold text-amber-800 dark:bg-amber-900/40">
                1
              </div>
              <h3 className="mb-2 font-semibold">Contact us</h3>
              <p className="text-sm text-muted-foreground">
                Message us on WhatsApp or use the Contact page to confirm availability and current price.
              </p>
            </div>
            <div className="rounded-xl bg-background p-5 shadow-sm">
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 text-lg font-bold text-amber-800 dark:bg-amber-900/40">
                2
              </div>
              <h3 className="mb-2 font-semibold">Place your order</h3>
              <p className="text-sm text-muted-foreground">
                Order via this website or WhatsApp. We accept UPI and other payment methods.
              </p>
            </div>
            <div className="rounded-xl bg-background p-5 shadow-sm">
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 text-lg font-bold text-amber-800 dark:bg-amber-900/40">
                3
              </div>
              <h3 className="mb-2 font-semibold">Receive delivery</h3>
              <p className="text-sm text-muted-foreground">
                {settings.pulasa_min_order ? `${settings.pulasa_min_order}. ` : ''}
                We deliver in {deliveryAreas}. Ask us about your area.
              </p>
            </div>
          </div>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-green-600 px-5 py-2.5 text-sm font-bold text-white shadow transition hover:bg-green-500"
            >
              <WhatsAppIcon />
              Order on WhatsApp
            </a>
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 rounded-xl border border-border px-5 py-2.5 text-sm font-semibold transition hover:bg-secondary"
            >
              Contact us
            </Link>
          </div>
        </div>
      </section>

      {/* Recipe */}
      <section className="py-16 md:py-20">
        <div className="container mx-auto max-w-4xl px-4">
          <div className="mb-4 text-xs font-semibold uppercase tracking-widest text-amber-700">
            Traditional Recipe
          </div>
          <h2 className="font-display mb-6 text-2xl font-bold md:text-3xl">
            Pulasa Pulusu: A Classic Recipe
          </h2>
          <p className="mb-8 max-w-2xl text-muted-foreground">
            Pulasa pulusu is the traditional Andhra tamarind gravy made with pulasa. The fat of the fish blends into
            the tamarind broth, creating a flavour that no other fish can replicate. Cooking in a clay pot (muddi
            chettu) is traditional and recommended.
          </p>
          <div className="grid gap-8 md:grid-cols-2">
            <div>
              <h3 className="mb-4 text-base font-bold">Ingredients</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>500 g to 1 kg pulasa, cleaned and cut into pieces</li>
                <li>3 tablespoons gingelly oil (nuvvula nune, sesame oil)</li>
                <li>2 medium onions, finely chopped</li>
                <li>4 to 5 green chillies (pachimirchi), slit</li>
                <li>4 to 5 garlic cloves, crushed</li>
                <li>Tamarind (chintapandu), lemon-sized ball, soaked and pulp extracted</li>
                <li>1/2 teaspoon turmeric (pasupu)</li>
                <li>1 to 2 teaspoons red chilli powder</li>
                <li>Salt to taste</li>
                <li>Fresh coriander leaves for finishing</li>
              </ul>
            </div>
            <div>
              <h3 className="mb-4 text-base font-bold">Method</h3>
              <ol className="space-y-3 text-sm text-muted-foreground">
                <li className="flex gap-3"><span className="font-bold text-amber-700">1.</span> Heat gingelly oil in a clay pot or heavy pan.</li>
                <li className="flex gap-3"><span className="font-bold text-amber-700">2.</span> Add onions, green chillies, and garlic. Cook on medium heat until soft and lightly golden.</li>
                <li className="flex gap-3"><span className="font-bold text-amber-700">3.</span> Add tamarind pulp, turmeric, red chilli powder, and salt. Stir and cook for 3 to 4 minutes.</li>
                <li className="flex gap-3"><span className="font-bold text-amber-700">4.</span> Add 1.5 cups water and bring to a gentle simmer.</li>
                <li className="flex gap-3"><span className="font-bold text-amber-700">5.</span> Add the pulasa pieces carefully. Do not stir vigorously; the fish breaks easily.</li>
                <li className="flex gap-3"><span className="font-bold text-amber-700">6.</span> Simmer on low heat for 20 to 25 minutes. The fish fat will release into the gravy.</li>
                <li className="flex gap-3"><span className="font-bold text-amber-700">7.</span> Finish with fresh coriander. Serve hot with steamed rice.</li>
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="bg-secondary/50 py-16 md:py-20">
        <div className="container mx-auto max-w-4xl px-4">
          <h2 className="font-display mb-8 text-2xl font-bold md:text-3xl">
            Frequently Asked Questions
          </h2>
          <div className="rounded-xl bg-background p-4 shadow-sm md:p-6">
            {FAQS.map(({ q, a }) => (
              <FaqItem key={q} q={q} a={a} />
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="bg-gradient-to-b from-amber-900 to-amber-950 py-16 text-white md:py-20">
        <div className="container mx-auto max-w-2xl px-4 text-center">
          <Waves className="mx-auto mb-4 h-8 w-8 text-amber-400" />
          <h2 className="font-display mb-4 text-2xl font-bold md:text-3xl">
            Order Godavari Pulasa This Season
          </h2>
          <p className="mb-8 text-amber-200">
            Authentic, wild caught, seasonal. Delivered fresh in {deliveryAreas}.
            Do not miss the monsoon window.
          </p>
          <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-green-600 px-6 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-green-500"
            >
              <WhatsAppIcon />
              Order on WhatsApp
            </a>
            <Link
              to="/products"
              className="inline-flex items-center gap-2 rounded-xl bg-amber-800 px-6 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-amber-700"
            >
              <ShoppingBag className="h-4 w-4" />
              See All Products
            </Link>
          </div>
          <p className="mt-6 text-xs text-amber-400">
            Also see our full product range including Prawn Masala, Crab Curry, and other Andhra seafood.
          </p>
        </div>
      </section>
    </>
  )
}
