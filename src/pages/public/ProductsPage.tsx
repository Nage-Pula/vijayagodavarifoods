import { useState, useMemo } from 'react'
import { Fish, Search, X, SlidersHorizontal, ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import { useProducts } from '@/hooks/useProducts'
// import { useCart } from '@/hooks/useCart'
import { useSettings } from '@/hooks/useSettings'
import { useAuth } from '@/hooks/useAuth'
import { apiPost } from '@/lib/api'
import { formatCurrency } from '@/lib/utils'
import { trackClick } from '@/lib/track'
// import { toast } from 'sonner'
import type { Product } from '@/types'
import { usePageMeta } from '@/hooks/usePageMeta'
import { JsonLd } from '@/components/seo/JsonLd'

type SortKey = 'default' | 'price_asc' | 'price_desc' | 'name_az'
type CategoryFilter = 'all' | 'specialty' | 'curry' | 'fry'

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
    // Fire-and-forget tracking — never blocks WhatsApp from opening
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
    <div className="group relative overflow-hidden rounded-xl bg-card shadow-sm border transition-all duration-300 hover:shadow-lg hover:-translate-y-1">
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
        </div>
        <h3 className="font-display text-lg font-bold">{product.name}</h3>
        {product.telugu_name && <p className="text-sm text-muted-foreground italic mb-1">{product.telugu_name}</p>}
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
            data-track="order-click"
            data-track-id={product.id}
          >
            Order
          </Button>
        </div>
      </div>
    </div>
  )
}

function buildItemListSchema(products: Product[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Vijaya Godavari Foods — Andhra Seafood Products',
    url: 'https://vijayagodavarifoods.com/products',
    numberOfItems: products.length,
    itemListElement: products.map((p, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      item: {
        '@type': 'Product',
        name: p.name,
        description: p.description,
        image: p.image_url || undefined,
        offers: {
          '@type': 'Offer',
          price: p.price.toFixed(2),
          priceCurrency: 'INR',
          availability: p.in_stock
            ? 'https://schema.org/InStock'
            : 'https://schema.org/OutOfStock',
          seller: {
            '@type': 'Organization',
            name: 'Vijaya Godavari Foods',
          },
        },
      },
    })),
  }
}

const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: 'default',    label: 'Featured'   },
  { key: 'price_asc',  label: 'Price: Low' },
  { key: 'price_desc', label: 'Price: High'},
  { key: 'name_az',    label: 'A - Z'      },
]

const CATEGORY_OPTIONS: { key: CategoryFilter; label: string }[] = [
  { key: 'all',       label: 'All'       },
  { key: 'specialty', label: 'Specialty' },
  { key: 'curry',     label: 'Curry'     },
  { key: 'fry',       label: 'Fry'       },
]

export default function ProductsPage() {
  const { data: products = [], isLoading } = useProducts()

  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState<SortKey>('default')
  const [category, setCategory] = useState<CategoryFilter>('all')
  const [inStockOnly, setInStockOnly] = useState(false)
  const [seasonalOnly, setSeasonalOnly] = useState(false)

  const displayed = useMemo(() => {
    let list = [...products]

    // Text search
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter(p =>
        p.name.toLowerCase().includes(q) ||
        (p.telugu_name?.toLowerCase() ?? '').includes(q) ||
        (p.description?.toLowerCase() ?? '').includes(q)
      )
    }

    // Category
    if (category !== 'all') {
      list = list.filter(p => p.category === category)
    }

    // Availability
    if (inStockOnly) list = list.filter(p => p.in_stock)
    if (seasonalOnly) list = list.filter(p => p.seasonal)

    // Sort
    if (sortBy === 'price_asc')  list.sort((a, b) => a.price - b.price)
    if (sortBy === 'price_desc') list.sort((a, b) => b.price - a.price)
    if (sortBy === 'name_az')    list.sort((a, b) => a.name.localeCompare(b.name))

    return list
  }, [products, search, sortBy, category, inStockOnly, seasonalOnly])

  const activeFilterCount =
    (category !== 'all' ? 1 : 0) +
    (inStockOnly ? 1 : 0) +
    (seasonalOnly ? 1 : 0)

  function clearAll() {
    setSearch('')
    setSortBy('default')
    setCategory('all')
    setInStockOnly(false)
    setSeasonalOnly(false)
  }

  usePageMeta(
    'Andhra Seafood Products — Pulasa, Prawn & More',
    'Browse authentic Andhra seafood: Pulasa Fish Curry, Prawn Masala, Crab Curry, Fish Fry and more. Wild-caught from the Godavari. Order via WhatsApp for home delivery or RTC Cargo.',
  )

  return (
    <div className="py-16">
      {products.length > 0 && (
        <JsonLd schema={buildItemListSchema(products)} id="products-list" />
      )}
      <div className="container">
        <div className="text-center mb-10">
          <span className="text-xs font-semibold tracking-[0.2em] text-primary uppercase">Browse</span>
          <h1 className="font-display text-4xl font-bold mt-2">Our Products</h1>
          <p className="text-muted-foreground mt-3 max-w-lg mx-auto">
            Authentic Andhra seafood, prepared with traditional recipes from the Godavari delta.
          </p>
        </div>

        {/* Filter bar — search + compact filter dropdown */}
        <div className="mb-8 space-y-2">
          <div className="flex items-center gap-2">
            {/* Search */}
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
              <Input
                className="pl-9 pr-8"
                placeholder="Search products…"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
              {search && (
                <button
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  onClick={() => setSearch('')}
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Filters dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="relative flex items-center gap-1.5 rounded-lg border bg-background px-3 py-2 text-sm font-medium transition-colors hover:bg-muted">
                  <SlidersHorizontal className="h-4 w-4" />
                  <span>Filters</span>
                  <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                  {(activeFilterCount > 0 || sortBy !== 'default') && (
                    <span className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                      {activeFilterCount + (sortBy !== 'default' ? 1 : 0)}
                    </span>
                  )}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-72 p-3" align="start">
                {/* Sort section */}
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">Sort</p>
                <div className="flex flex-wrap gap-1.5">
                  {SORT_OPTIONS.map(o => (
                    <button
                      key={o.key}
                      onMouseDown={e => e.preventDefault()}
                      onClick={() => {
                        setSortBy(o.key)
                        trackClick('filter_sort', 'products', o.key)
                      }}
                      className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors
                        ${sortBy === o.key
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border bg-background hover:border-primary/50'}`}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>

                <DropdownMenuSeparator className="my-3" />

                {/* Category section */}
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">Category</p>
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORY_OPTIONS.map(o => (
                    <button
                      key={o.key}
                      onMouseDown={e => e.preventDefault()}
                      onClick={() => {
                        setCategory(o.key)
                        trackClick('filter_category', 'products', o.key)
                      }}
                      className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors
                        ${category === o.key
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border bg-background hover:border-primary/50'}`}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>

                <DropdownMenuSeparator className="my-3" />

                {/* Toggles */}
                <div className="flex gap-2">
                  <button
                    onMouseDown={e => e.preventDefault()}
                    onClick={() => {
                      setInStockOnly(v => !v)
                      trackClick('filter_stock', 'products', String(!inStockOnly))
                    }}
                    className={`flex-1 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors
                      ${inStockOnly
                        ? 'border-green-600 bg-green-600 text-white'
                        : 'border-border bg-background hover:border-green-600/50'}`}
                  >
                    In Stock only
                  </button>
                  <button
                    onMouseDown={e => e.preventDefault()}
                    onClick={() => {
                      setSeasonalOnly(v => !v)
                      trackClick('filter_seasonal', 'products', String(!seasonalOnly))
                    }}
                    className={`flex-1 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors
                      ${seasonalOnly
                        ? 'border-amber-500 bg-amber-500 text-white'
                        : 'border-border bg-background hover:border-amber-500/50'}`}
                  >
                    Seasonal only
                  </button>
                </div>

                {(activeFilterCount > 0 || sortBy !== 'default') && (
                  <>
                    <DropdownMenuSeparator className="my-3" />
                    <button
                      onMouseDown={e => e.preventDefault()}
                      onClick={clearAll}
                      className="w-full flex items-center justify-center gap-1 rounded-lg border border-destructive/40 px-3 py-1.5 text-xs font-medium text-destructive hover:bg-destructive/10 transition-colors"
                    >
                      <X className="h-3 w-3" />
                      Clear all filters
                    </button>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Inline clear — visible when any filter active */}
            {(activeFilterCount > 0 || search || sortBy !== 'default') && (
              <button
                onClick={clearAll}
                className="flex items-center gap-1 rounded-lg border border-destructive/40 px-2.5 py-2 text-xs font-medium text-destructive hover:bg-destructive/10 transition-colors"
                title="Clear all filters"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Active filter pills — compact summary */}
          {(activeFilterCount > 0 || sortBy !== 'default') && (
            <div className="flex flex-wrap gap-1.5">
              {sortBy !== 'default' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary">
                  {SORT_OPTIONS.find(o => o.key === sortBy)?.label}
                  <button onClick={() => setSortBy('default')} className="hover:text-primary/60"><X className="h-3 w-3" /></button>
                </span>
              )}
              {category !== 'all' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary">
                  {CATEGORY_OPTIONS.find(o => o.key === category)?.label}
                  <button onClick={() => setCategory('all')} className="hover:text-primary/60"><X className="h-3 w-3" /></button>
                </span>
              )}
              {inStockOnly && (
                <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-0.5 text-[11px] font-medium text-green-700">
                  In Stock
                  <button onClick={() => setInStockOnly(false)} className="hover:text-green-500"><X className="h-3 w-3" /></button>
                </span>
              )}
              {seasonalOnly && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-medium text-amber-700">
                  Seasonal
                  <button onClick={() => setSeasonalOnly(false)} className="hover:text-amber-500"><X className="h-3 w-3" /></button>
                </span>
              )}
            </div>
          )}

          {/* Result count */}
          {!isLoading && (search || activeFilterCount > 0) && (
            <p className="text-sm text-muted-foreground">
              {displayed.length === 0
                ? 'No products match your filters.'
                : `${displayed.length} product${displayed.length !== 1 ? 's' : ''} found`}
            </p>
          )}
        </div>

        {isLoading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="rounded-xl bg-card border animate-pulse">
                <div className="aspect-[4/3] bg-muted rounded-t-xl" />
                <div className="p-5 space-y-3">
                  <div className="h-4 bg-muted rounded w-1/3" />
                  <div className="h-5 bg-muted rounded w-2/3" />
                  <div className="h-3 bg-muted rounded w-full" />
                </div>
              </div>
            ))}
          </div>
        ) : displayed.length === 0 && !search && activeFilterCount === 0 ? (
          <p className="text-center text-muted-foreground py-12">No products available right now.</p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {displayed.map(p => <ProductCard key={p.id} product={p} />)}
          </div>
        )}
      </div>
    </div>
  )
}
