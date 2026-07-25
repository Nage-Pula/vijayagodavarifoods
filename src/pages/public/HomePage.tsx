import { Link } from 'react-router-dom'
import { Fish, Flame, Truck, MapPin } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useProducts } from '@/hooks/useProducts'
// import { useCart } from '@/hooks/useCart'
import { useSettings } from '@/hooks/useSettings'
import { useAuth } from '@/hooks/useAuth'
import { apiPost } from '@/lib/api'
import { formatCurrency } from '@/lib/utils'
// import { toast } from 'sonner'
import type { Product } from '@/types'
import { usePageMeta } from '@/hooks/usePageMeta'
import { JsonLd } from '@/components/seo/JsonLd'

function buildWhatsAppUrl(phone: string, product: Product): string {
  const h = new Date().getHours()
  // Emoji stripped from wa.me pre-filled text — WhatsApp's URL handler drops supplementary-plane
  // characters (U+10000+) on macOS regardless of encoding method. Warm text is used instead.
  const greeting =
    h >= 5  && h < 12 ? "Great morning! Hope you're having a beautiful start to your day!" :
    h >= 12 && h < 14 ? "Hope you're enjoying a lovely lunch hour!" :
    h >= 14 && h < 17 ? "Warm afternoon! Hope your day is going wonderfully!" :
    h >= 17 && h < 21 ? "Good evening! Hope you had a fantastic day by the Godavari!" :
                        "Hope you're having a peaceful night! A little late-night craving?"

  const price = `₹${product.price.toLocaleString('en-IN')}${product.unit ? ` / ${product.unit}` : ''}`
  const msg = [
    greeting,
    '',
    `I'd like to order *${product.name}*`,
    `Price: ${price}`,
    product.description ? `About: ${product.description}` : null,
    '',
    "Could you please confirm availability and delivery details? Thank you!",
  ].filter(Boolean).join('\n')
  return `https://wa.me/${phone.replace(/\D/g, '')}?text=${encodeURIComponent(msg)}`
}

function ProductCard({ product }: { product: Product }) {
  // const { addItem } = useCart()
  const { settings } = useSettings()
  const { user } = useAuth()

  // const handleAdd = () => {
  //   addItem(product)
  //   toast.success(`${product.name} added to cart`)
  // }

  const handleOrder = () => {
    apiPost('/whatsapp', {
      product_name: product.name,
      product_price: product.price,
      product_unit: product.unit || '',
      product_description: product.description || '',
      referrer: document.referrer,
      user_id: user?.id ?? null,
      user_name: user?.name ?? null,
      user_email: user?.email ?? null,
      user_phone: user?.phone ?? null,
    }).catch(() => {})
    window.open(buildWhatsAppUrl(settings.whatsapp_number, product), '_blank')
  }

  return (
    <div className="group relative overflow-hidden rounded-xl bg-card shadow-sm border transition-all duration-300 hover:shadow-lg hover:-translate-y-1 animate-fade-up">
      {!product.in_stock && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/50 rounded-xl">
          <Badge variant="secondary" className="text-base px-4 py-1">Out of Stock</Badge>
        </div>
      )}
      <div className="aspect-[4/3] w-full overflow-hidden">
        {product.image_url ? (
          <img src={product.image_url} alt={`${product.name} — Vijaya Godavari Foods`} className="h-full w-full object-contain" loading="lazy" />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-amber-100 via-amber-50 to-orange-100 flex items-center justify-center">
            <Fish className="h-16 w-16 text-amber-300" />
          </div>
        )}
      </div>
      <div className="p-5">
        <div className="flex items-center gap-2 mb-2">
          <Badge variant="outline" className="text-[10px] uppercase tracking-wider">{product.category}</Badge>
          {product.seasonal && <Badge variant="warning" className="text-[10px]">Seasonal</Badge>}
          {product.is_hero && <Badge className="text-[10px] bg-amber-600">Signature</Badge>}
        </div>
        <h3 className="font-display text-lg font-bold text-foreground">{product.name}</h3>
        {product.telugu_name && (
          <p className="text-sm text-muted-foreground italic mb-1">{product.telugu_name}</p>
        )}
        <p className="text-sm text-muted-foreground line-clamp-2 mb-3">{product.description}</p>
        <div className="flex items-end justify-between">
          <div>
            <span className="text-xl font-bold text-primary">{formatCurrency(product.price)}</span>
            {product.unit && <span className="text-xs text-muted-foreground block">{product.unit}</span>}
          </div>
          {/* <Button size="sm" onClick={handleAdd} disabled={!product.in_stock}>Add</Button> */}
          <Button
            size="sm"
            className="bg-green-600 hover:bg-green-700 text-white"
            onClick={handleOrder}
            disabled={!product.in_stock}
          >
            Order
          </Button>
        </div>
      </div>
    </div>
  )
}

const HOME_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://vijayagodavarifoods.com/' },
  ],
}

export default function HomePage() {
  const { data: products = [], isLoading } = useProducts()
  const { settings } = useSettings()

  usePageMeta(
    'Authentic Pulasa Fish Curry — Order Online',
    'Order wild-caught Pulasa fish curry and traditional Andhra seafood from Ubalanka, Konaseema. Monsoon catch, family recipes, home delivery and RTC Cargo across India.',
  )

  return (
    <div>
      <JsonLd schema={HOME_SCHEMA} id="home-breadcrumb" />
      {/* Hero Section */}
      <section className="relative min-h-[90vh] flex items-center bg-gradient-to-br from-amber-950 via-amber-900 to-stone-900 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-hero" />
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSA2MCAwIEwgMCAwIDAgNjAiIGZpbGw9Im5vbmUiIHN0cm9rZT0icmdiYSgyNTUsMjU1LDI1NSwwLjAzKSIgc3Ryb2tlLXdpZHRoPSIxIi8+PC9wYXR0ZXJuPjwvZGVmcz48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSJ1cmwoI2dyaWQpIi8+PC9zdmc+')] opacity-40" />
        <div className="container relative z-10 py-20">
          <div className="max-w-2xl animate-fade-up">
            <div className="inline-flex items-center gap-2 rounded-full bg-amber-500/20 border border-amber-500/30 px-4 py-1.5 mb-6">
              <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
              <span className="text-sm font-medium text-amber-200 tracking-wide">{settings.hero_badge}</span>
            </div>
            <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-bold text-white leading-tight mb-6">
              {settings.hero_title}
            </h1>
            <p className="text-lg text-amber-100/80 mb-8 max-w-lg">
              {settings.hero_subtitle}
            </p>
            <div className="flex flex-wrap gap-4 mb-12">
              <Button size="lg" asChild className="bg-amber-600 hover:bg-amber-700 text-white">
                <Link to="/products">Order Pulasa Now</Link>
              </Button>
              <Button size="lg" variant="outline" asChild className="border-white/30 text-white bg-transparent hover:bg-white/10">
                <Link to="/about">Our Story</Link>
              </Button>
            </div>
            <div className="flex flex-wrap gap-6">
              {[
                { icon: Fish, label: 'Wild Godavari Catch', sub: 'Sourced directly from local fishermen' },
                { icon: Flame, label: 'Traditional Recipes', sub: 'Slow-cooked in clay pots, the old way' },
                { icon: Truck, label: 'Pan-India Delivery', sub: 'Home delivery & RTC Cargo pickup' },
              ].map(f => (
                <div key={f.label} className="flex items-start gap-3">
                  <div className="rounded-lg bg-amber-500/20 p-2">
                    <f.icon className="h-5 w-5 text-amber-300" />
                  </div>
                  <div>
                    <h3 className="font-display text-sm font-semibold text-white">{f.label}</h3>
                    <p className="text-xs text-amber-200/60">{f.sub}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Pulasa Story Section */}
      <section className="py-20 bg-secondary/50">
        <div className="container">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div className="aspect-[4/3] rounded-2xl overflow-hidden shadow-lg">
              {settings.hero_dish_image ? (
                <img
                  src={settings.hero_dish_image}
                  alt="Pulasa Fish Curry — Vijaya Godavari Foods signature dish from Konaseema"
                  className="h-full w-full object-contain"
                  loading="lazy"
                />
              ) : (
                // Gradient placeholder shown when no hero dish image is set in admin settings
                <div className="h-full w-full bg-gradient-to-br from-amber-200 via-amber-100 to-orange-100 flex items-center justify-center">
                  <div className="text-center">
                    <span className="text-xs font-semibold tracking-[0.2em] text-amber-600 uppercase">Hero Dish</span>
                    <h3 className="font-display text-3xl font-bold text-amber-900 mt-1">Pulasa Curry</h3>
                  </div>
                </div>
              )}
            </div>
            <div>
              <span className="text-xs font-semibold tracking-[0.2em] text-primary uppercase">The Legend</span>
              <h2 className="font-display text-3xl md:text-4xl font-bold mt-2 mb-6">
                {settings.story_quote}
              </h2>
              <p className="text-muted-foreground mb-4">{settings.story_para1}</p>
              <p className="text-muted-foreground mb-6">{settings.story_para2}</p>
              <Button asChild>
                <Link to="/products">Reserve Yours</Link>
              </Button>
              <p className="text-xs text-muted-foreground mt-3">Limited monsoon availability</p>
            </div>
          </div>
        </div>
      </section>

      {/* Products Section */}
      <section className="py-20">
        <div className="container">
          <div className="text-center mb-12">
            <span className="text-xs font-semibold tracking-[0.2em] text-primary uppercase">Our Menu</span>
            <h2 className="font-display text-3xl md:text-4xl font-bold mt-2">Taste the Godavari</h2>
          </div>
          {isLoading ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="rounded-xl bg-card border animate-pulse">
                  <div className="aspect-[4/3] bg-muted rounded-t-xl" />
                  <div className="p-5 space-y-3">
                    <div className="h-4 bg-muted rounded w-1/3" />
                    <div className="h-5 bg-muted rounded w-2/3" />
                    <div className="h-3 bg-muted rounded w-full" />
                    <div className="h-3 bg-muted rounded w-4/5" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {products.map(product => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Origin Section */}
      <section className="py-20 bg-amber-950 text-white">
        <div className="container text-center max-w-2xl">
          <span className="text-xs font-semibold tracking-[0.2em] text-amber-400 uppercase">From Konaseema</span>
          <h2 className="font-display text-3xl md:text-4xl font-bold mt-4 mb-6">
            {settings.origin_title}
          </h2>
          <p className="text-amber-100/70 mb-8">{settings.origin_text}</p>
          <div className="flex items-center justify-center gap-2 text-amber-300">
            <MapPin className="h-4 w-4" />
            <span className="text-sm">{settings.origin_location}</span>
          </div>
        </div>
      </section>
    </div>
  )
}
