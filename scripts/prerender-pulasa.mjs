// Post-build script: generates dist/pulasa.html for crawler visibility.
// Fetches live settings from production API (falls back to defaults if unreachable).
// Run after `vite build`. Reads dist/index.html, injects pulasa-specific
// head tags and static body content, writes dist/pulasa.html.
// Also copies the result to deploy/public/pulasa.html.

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')

const SITE_URL = 'https://vijayagodavarifoods.com'
const PRODUCTION_API = `${SITE_URL}/api/settings`
const TODAY = new Date().toISOString().slice(0, 10)

// Defaults used if the production API is unreachable at build time
const SETTING_DEFAULTS = {
  whatsapp_number: '919676666354',
  pulasa_price_per_kg: '',
  pulasa_available: 'true',
  pulasa_delivery_areas: 'Hyderabad and across the Godavari belt',
  pulasa_min_order: '500 g minimum order',
  pulasa_sourcing_town: 'Rajamahendravaram and Dowleswaram on the Godavari',
}

async function fetchSettings() {
  try {
    const res = await fetch(PRODUCTION_API, { signal: AbortSignal.timeout(5000) })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = await res.json()
    console.log('Fetched settings from production API')
    return { ...SETTING_DEFAULTS, ...data }
  } catch (e) {
    console.warn(`Could not fetch production settings (${e.message}), using defaults`)
    return SETTING_DEFAULTS
  }
}

// ── Head content for /pulasa ──────────────────────────────────────────────────

function buildPulasaHead(settings) {
  const waNum = (settings.whatsapp_number || '919676666354').replace(/\D/g, '')
  const whatsappUrl = `https://wa.me/${waNum}?text=Hi%2C%20I%20want%20to%20order%20Godavari%20Pulasa%20fish.`
  const price = settings.pulasa_price_per_kg?.trim() || '0'
  const availability = settings.pulasa_available === 'false'
    ? 'https://schema.org/OutOfStock'
    : 'https://schema.org/InStock'
  const deliveryAreas = settings.pulasa_delivery_areas || 'Hyderabad and across the Godavari belt'

  return `
    <title>Buy Original Godavari Pulasa Fish Online | Vijaya Godavari Foods</title>
    <meta name="description" content="Fresh, wild caught Godavari pulasa (hilsa, పులస) delivered in ${deliveryAreas}. Seasonal July to September. Order pulasa fish online." />
    <meta name="author" content="Vijaya Godavari Foods" />
    <meta name="keywords" content="buy pulasa fish online, order pulasa online, pulasa fish delivery, pulasa fish price, pulasa price per kg, pulasa price Hyderabad, original Godavari pulasa, Godavari pulasa fish, authentic pulasa, pulasa fish Hyderabad, pulasa delivery Hyderabad, pulasa near me, pulasa season, when is pulasa available, pulasa fish 2026, pulasa pulusu, how to cook pulasa, పులస" />
    <meta name="robots" content="index, follow" />
    <link rel="canonical" href="${SITE_URL}/pulasa" />

    <meta property="og:type" content="product" />
    <meta property="og:url" content="${SITE_URL}/pulasa" />
    <meta property="og:site_name" content="Vijaya Godavari Foods" />
    <meta property="og:title" content="Buy Original Godavari Pulasa Fish Online | Vijaya Godavari Foods" />
    <meta property="og:description" content="Wild caught Godavari pulasa (hilsa) delivered in ${deliveryAreas}. Seasonal, July to September. Order online." />
    <meta property="og:image" content="${SITE_URL}/vgp.png" />
    <meta property="og:image:alt" content="Vijaya Godavari Foods — Original Godavari Pulasa Fish" />
    <meta property="og:locale" content="en_IN" />

    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="Buy Original Godavari Pulasa Fish Online" />
    <meta name="twitter:description" content="Wild caught Godavari pulasa (hilsa, పులస) delivered in ${deliveryAreas}. Seasonal, July to September." />
    <meta name="twitter:image" content="${SITE_URL}/vgp.png" />

    <meta name="theme-color" content="#92400e" />
    <link rel="apple-touch-icon" href="/vgp.png" />
    <link rel="manifest" href="/site.webmanifest" />
    <link rel="icon" type="image/png" href="/vgp.png" />

    <script type="application/ld+json">
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "${SITE_URL}/" },
        { "@type": "ListItem", "position": 2, "name": "Pulasa Fish", "item": "${SITE_URL}/pulasa" }
      ]
    }
    </script>
    <script type="application/ld+json">
    {
      "@context": "https://schema.org",
      "@type": "Product",
      "name": "Original Godavari Pulasa Fish",
      "image": ["${SITE_URL}/vgp.png"],
      "description": "Wild caught Godavari pulasa (hilsa, పులస), monsoon season July to September. Sourced directly from the Godavari river, Andhra Pradesh. Delivered fresh in ${deliveryAreas}.",
      "brand": { "@type": "Brand", "name": "Vijaya Godavari Foods" },
      "offers": {
        "@type": "Offer",
        "priceCurrency": "INR",
        "price": "${price}",
        "priceValidUntil": "2026-09-30",
        "availability": "${availability}",
        "url": "${SITE_URL}/pulasa",
        "seller": { "@type": "Organization", "name": "Vijaya Godavari Foods" }
      }
    }
    </script>
    <script type="application/ld+json">
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "mainEntity": [
        {
          "@type": "Question",
          "name": "When is Godavari pulasa available?",
          "acceptedAnswer": { "@type": "Answer", "text": "Godavari pulasa is available during the monsoon season, July to September. The fish migrates upriver from the Bay of Bengal when the Godavari floods, typically beginning in late June or early July. Outside this window, fresh Godavari pulasa is not available." }
        },
        {
          "@type": "Question",
          "name": "What is the price of pulasa per kg?",
          "acceptedAnswer": { "@type": "Answer", "text": "Pulasa prices vary each season based on catch availability and size of the fish. Contact us via WhatsApp for the current season price." }
        },
        {
          "@type": "Question",
          "name": "Do you deliver pulasa to Hyderabad?",
          "acceptedAnswer": { "@type": "Answer", "text": "Yes, we deliver Godavari pulasa to Hyderabad. Contact us via WhatsApp or the contact page to place your order. We also deliver across the Godavari belt." }
        },
        {
          "@type": "Question",
          "name": "What is the difference between Godavari pulasa and sea-caught hilsa?",
          "acceptedAnswer": { "@type": "Answer", "text": "Godavari pulasa is the monsoon hilsa that migrates upriver from the Bay of Bengal. The brackish-to-freshwater transition increases the fish fat dramatically, making it richer and more flavourful than sea-caught hilsa." }
        },
        {
          "@type": "Question",
          "name": "Can I order pulasa online?",
          "acceptedAnswer": { "@type": "Answer", "text": "Yes. You can order original Godavari pulasa online through vijayagodavarifoods.com or by messaging on WhatsApp. We accept orders during the season, July to September." }
        },
        {
          "@type": "Question",
          "name": "Is Godavari pulasa the same as ilish or hilsa?",
          "acceptedAnswer": { "@type": "Answer", "text": "Yes. Pulasa, hilsa, and ilish are all names for the same species, Tenualosa ilisha. In Telugu it is called pulasa (పులస) or pulsa. In Bengali it is called ilish. The Godavari variety is prized in Andhra Pradesh and Telangana." }
        },
        {
          "@type": "Question",
          "name": "How do I cook pulasa pulusu?",
          "acceptedAnswer": { "@type": "Answer", "text": "Pulasa pulusu is a traditional tamarind-based gravy. Heat gingelly oil, add onions, green chillies, garlic, and cook until soft. Add tamarind pulp, turmeric, red chilli powder, and salt. Add fish pieces and simmer on low heat for 20 to 25 minutes. Serve with steamed rice." }
        }
      ]
    }
    </script>
`
}

// ── Static body HTML for /pulasa ─────────────────────────────────────────────
// Semantic HTML matching PulasaPage.tsx content. Crawlers see this immediately.
// React SPA replaces it on load (same content, styled with Tailwind).

function buildPulasaBody(settings) {
  const waNum = (settings.whatsapp_number || '919676666354').replace(/\D/g, '')
  const whatsappUrl = `https://wa.me/${waNum}?text=Hi%2C%20I%20want%20to%20order%20Godavari%20Pulasa%20fish.`
  const priceText = settings.pulasa_price_per_kg?.trim()
    ? `Rs ${settings.pulasa_price_per_kg} per kg`
    : 'Contact for current price'
  const deliveryAreas = settings.pulasa_delivery_areas || 'Hyderabad and across the Godavari belt'
  const sourcingNote = settings.pulasa_sourcing_town
    ? ` — from ${settings.pulasa_sourcing_town}`
    : ''
  const minOrder = settings.pulasa_min_order ? `${settings.pulasa_min_order}. ` : ''

  return `
<div id="root" data-prerendered="pulasa">
<header>
  <nav aria-label="Main navigation">
    <a href="/">Vijaya Godavari Foods</a>
    <a href="/pulasa" aria-current="page">Pulasa Fish</a>
    <a href="/products">Products</a>
    <a href="/about">About</a>
    <a href="/contact">Contact</a>
    <a href="/faqs">FAQs</a>
  </nav>
</header>

<main>
  <section aria-label="Hero">
    <h1>Buy Original Godavari Pulasa Fish Online</h1>
    <p>Wild caught from the Godavari river during monsoon. Fresh, authentic, and delivered in ${deliveryAreas}.</p>
    <p>Godavari pulasa (పులస) also known as pulsa, hilsa, ilish. Available July to September only.</p>
    <a href="${whatsappUrl}" rel="noopener noreferrer">Order via WhatsApp</a>
    <a href="/products">View All Products</a>
  </section>

  <section aria-labelledby="what-is-pulasa">
    <h2 id="what-is-pulasa">What is Godavari Pulasa?</h2>
    <p>Pulasa (పులస) is the monsoon hilsa, or Tenualosa ilisha, a migratory fish that spends most of its life in the Bay of Bengal and enters the Godavari river when the monsoon floods arrive, typically July. In Telugu households it is also called pulsa. Elsewhere in India it is known as hilsa; in Bengal it is ilish.</p>
    <p>What makes Godavari pulasa different from ordinary sea-caught hilsa is the journey itself. As the fish moves from salt water into the freshwater Godavari during the monsoon, its body fat increases dramatically. The flesh becomes softer, richer, and more oily than sea hilsa. This fat gives the fish its distinctive flavour and is why a Godavari pulasa always costs more than hilsa caught at sea.</p>
    <p>The fish can only be caught during this upstream migration, which lasts from July to September. Once the monsoon recedes the migration ends. This makes Godavari pulasa a true seasonal delicacy: fresh, authentic pulasa is simply not available outside this window.</p>
    <dl>
      <dt>Species:</dt><dd>Tenualosa ilisha</dd>
      <dt>Telugu name:</dt><dd>పులస (Pulasa)</dd>
      <dt>Also called:</dt><dd>Pulsa, hilsa, ilish</dd>
      <dt>Season:</dt><dd>July to September</dd>
      <dt>Source:</dt><dd>Godavari river, Andhra Pradesh</dd>
      <dt>Why prized:</dt><dd>High fat, rich flavour from river migration</dd>
    </dl>
  </section>

  <section aria-labelledby="pulasa-season">
    <h2 id="pulasa-season">Pulasa Season: When Is It Available?</h2>
    <p>Godavari pulasa is available only during the monsoon months. The season typically begins when the Godavari floods in late June or early July and runs through September. Peak availability is August, when the catch is highest and the fish are at their fattiest.</p>
    <p>Outside July to September, fresh Godavari pulasa is not available. We do not sell frozen or off-season fish in the name of pulasa.</p>
    <ul>
      <li>July: Season starts as the Godavari floods</li>
      <li>August: Peak season, highest availability</li>
      <li>September: Season tapers as monsoon recedes</li>
    </ul>
  </section>

  <section aria-labelledby="pulasa-price">
    <h2 id="pulasa-price">Pulasa Fish Price and Sizes</h2>
    <p>Pulasa prices vary each season based on the catch and river conditions. Larger fish (above 1 kg) are rarer and command a higher price per kg.</p>
    <table>
      <thead><tr><th>Size</th><th>Weight</th><th>Price (per kg)</th></tr></thead>
      <tbody>
        <tr><td>Small</td><td>Around 400 to 600 g</td><td>${priceText}</td></tr>
        <tr><td>Medium</td><td>Around 600 g to 1 kg</td><td>${priceText}</td></tr>
        <tr><td>Large</td><td>Above 1 kg</td><td>${priceText}</td></tr>
      </tbody>
    </table>
    <a href="${whatsappUrl}" rel="noopener noreferrer">Ask for current price on WhatsApp</a>
  </section>

  <section aria-labelledby="how-to-order">
    <h2 id="how-to-order">How to Order Pulasa Online</h2>
    <p>We source Godavari pulasa directly from the river during the season${sourcingNote} and deliver it fresh in ${deliveryAreas}.</p>
    <ol>
      <li>Contact us on WhatsApp or the contact page to confirm availability and current price.</li>
      <li>Place your order via this website or WhatsApp. We accept UPI and other payment methods.</li>
      <li>${minOrder}We deliver in ${deliveryAreas}. Ask us about your area.</li>
    </ol>
    <a href="${whatsappUrl}" rel="noopener noreferrer">Order on WhatsApp</a>
    <a href="/contact">Contact us</a>
  </section>

  <section aria-labelledby="pulasa-recipe">
    <h2 id="pulasa-recipe">Pulasa Pulusu: A Classic Recipe</h2>
    <p>Pulasa pulusu is the traditional Andhra tamarind gravy made with pulasa. The fat of the fish blends into the tamarind broth, creating a flavour that no other fish can replicate. Cooking in a clay pot (muddi chettu) is traditional and recommended.</p>
    <h3>Ingredients</h3>
    <ul>
      <li>500 g to 1 kg pulasa, cleaned and cut into pieces</li>
      <li>3 tablespoons gingelly oil (nuvvula nune, sesame oil)</li>
      <li>2 medium onions, finely chopped</li>
      <li>4 to 5 green chillies (pachimirchi), slit</li>
      <li>4 to 5 garlic cloves, crushed</li>
      <li>Tamarind (chintapandu), lemon-sized ball, soaked and pulp extracted</li>
      <li>Half teaspoon turmeric (pasupu)</li>
      <li>1 to 2 teaspoons red chilli powder</li>
      <li>Salt to taste</li>
      <li>Fresh coriander leaves for finishing</li>
    </ul>
    <h3>Method</h3>
    <ol>
      <li>Heat gingelly oil in a clay pot or heavy pan.</li>
      <li>Add onions, green chillies, and garlic. Cook on medium heat until soft and lightly golden.</li>
      <li>Add tamarind pulp, turmeric, red chilli powder, and salt. Stir and cook for 3 to 4 minutes.</li>
      <li>Add 1.5 cups water and bring to a gentle simmer.</li>
      <li>Add the pulasa pieces carefully. Do not stir vigorously; the fish breaks easily.</li>
      <li>Simmer on low heat for 20 to 25 minutes. The fish fat will release into the gravy.</li>
      <li>Finish with fresh coriander. Serve hot with steamed rice.</li>
    </ol>
  </section>

  <section aria-labelledby="faq">
    <h2 id="faq">Frequently Asked Questions</h2>
    <dl>
      <dt>When is Godavari pulasa available?</dt>
      <dd>Godavari pulasa is available during the monsoon season, July to September. The fish migrates upriver from the Bay of Bengal when the Godavari floods, typically beginning in late June or early July. Outside this window, fresh Godavari pulasa is not available.</dd>

      <dt>What is the price of pulasa per kg?</dt>
      <dd>Pulasa prices vary each season based on catch availability and size of the fish. Contact us via WhatsApp for the current season price.</dd>

      <dt>Do you deliver pulasa to Hyderabad?</dt>
      <dd>Yes, we deliver Godavari pulasa to Hyderabad. Contact us via WhatsApp or the contact page to place your order. We also deliver across the Godavari belt.</dd>

      <dt>What is the difference between Godavari pulasa and sea-caught hilsa?</dt>
      <dd>Godavari pulasa is the monsoon hilsa that migrates upriver from the Bay of Bengal. The brackish-to-freshwater transition increases the fish fat dramatically, making it richer and more flavourful than sea-caught hilsa. The flesh is softer, more oily, and has a distinctive taste that sea hilsa does not match.</dd>

      <dt>Can I order pulasa online?</dt>
      <dd>Yes. You can order original Godavari pulasa online through vijayagodavarifoods.com or by messaging on WhatsApp. We accept orders during the season, July to September.</dd>

      <dt>Is Godavari pulasa the same as ilish or hilsa?</dt>
      <dd>Yes. Pulasa, hilsa, and ilish are all names for the same species, Tenualosa ilisha. In Telugu it is called pulasa (పులస) or pulsa. In Bengali it is called ilish. The Godavari variety is prized in Andhra Pradesh and Telangana.</dd>

      <dt>How do I cook pulasa pulusu?</dt>
      <dd>Heat gingelly oil, add onions, green chillies, garlic, and cook until soft. Add tamarind pulp, turmeric, red chilli powder, and salt. Add fish pieces and simmer on low heat for 20 to 25 minutes. Serve with steamed rice.</dd>
    </dl>
  </section>

  <section aria-label="Call to action">
    <h2>Order Godavari Pulasa This Season</h2>
    <p>Authentic, wild caught, seasonal. Delivered fresh in ${deliveryAreas}. Do not miss the monsoon window.</p>
    <a href="${whatsappUrl}" rel="noopener noreferrer">Order on WhatsApp</a>
    <a href="/products">See All Products</a>
  </section>
</main>

<footer>
  <p>Vijaya Godavari Foods - Authentic Godavari Pulasa Fish, Andhra Seafood</p>
  <nav aria-label="Footer navigation">
    <a href="/">Home</a>
    <a href="/pulasa">Pulasa Fish</a>
    <a href="/products">Products</a>
    <a href="/about">About</a>
    <a href="/contact">Contact</a>
    <a href="/faqs">FAQs</a>
  </nav>
</footer>
</div>
`
}

// ── Build the final HTML ──────────────────────────────────────────────────────

function buildPulasaHtml(indexHtml, settings) {
  const scriptMatch = indexHtml.match(/<script type="module"[^>]*src="\/assets\/[^"]+\.js"[^>]*><\/script>/)
  const cssMatch = indexHtml.match(/<link rel="stylesheet"[^>]*href="\/assets\/[^"]+\.css"[^>]*>/)

  const scriptTag = scriptMatch ? scriptMatch[0] : ''
  const cssTag = cssMatch ? cssMatch[0] : ''

  const head = buildPulasaHead(settings)
  const body = buildPulasaBody(settings)

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    ${head.trim()}
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@500;600;700;800;900&family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
    ${cssTag}
  </head>
  <body>
    ${body.trim()}
    ${scriptTag}
  </body>
</html>`
}

// ── Run ───────────────────────────────────────────────────────────────────────

const distDir = path.join(root, 'dist')
const deployDir = path.join(root, 'deploy', 'public')

async function main() {
  const indexPath = path.join(distDir, 'index.html')
  if (!fs.existsSync(indexPath)) {
    console.error('dist/index.html not found. Run vite build first.')
    process.exit(1)
  }

  const settings = await fetchSettings()
  const indexHtml = fs.readFileSync(indexPath, 'utf-8')
  const pulasaHtml = buildPulasaHtml(indexHtml, settings)

  // Write to dist/
  const distOut = path.join(distDir, 'pulasa.html')
  fs.writeFileSync(distOut, pulasaHtml, 'utf-8')
  console.log('Written:', distOut)

  // Copy to deploy/public/ if it exists
  if (fs.existsSync(deployDir)) {
    const deployOut = path.join(deployDir, 'pulasa.html')
    fs.copyFileSync(distOut, deployOut)
    console.log('Copied: ', deployOut)
  }

  console.log(`Prerender complete [${TODAY}]`)
}

main()
