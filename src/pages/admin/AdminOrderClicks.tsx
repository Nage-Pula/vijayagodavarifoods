import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { apiGet } from '@/lib/api'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'
import { MousePointerClick, Loader2, Search, X, SlidersHorizontal, ChevronDown } from 'lucide-react'

interface ClickRow {
  id: string
  click_type: string
  source_page: string | null
  event_label: string | null
  product_name: string | null
  product_price: number | null
  product_unit: string | null
  product_description: string | null
  ip_address: string | null
  device_type: string | null
  browser: string | null
  os_name: string | null
  country: string | null
  city: string | null
  region: string | null
  latitude: number | null
  longitude: number | null
  referrer: string | null
  user_id: string | null
  user_name: string | null
  user_email: string | null
  user_phone: string | null
  is_logged_in: number
  clicked_at: string
}

function formatIST(dt: string) {
  try {
    return new Date(dt).toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    })
  } catch { return dt }
}

function formatINR(paise: number) {
  return '₹' + Number(paise).toLocaleString('en-IN')
}

// Color-coded badge for click_type
function EventBadge({ type }: { type: string }) {
  const cfg: Record<string, { label: string; cls: string }> = {
    order:            { label: 'Order',        cls: 'bg-green-600 hover:bg-green-600' },
    whatsapp_fab:     { label: 'WhatsApp FAB', cls: 'bg-emerald-500 hover:bg-emerald-500' },
    contact_whatsapp: { label: 'WA Contact',  cls: 'bg-emerald-400 hover:bg-emerald-400' },
    phone:            { label: 'Phone',        cls: 'bg-blue-600 hover:bg-blue-600' },
    email:            { label: 'Email',        cls: 'bg-violet-600 hover:bg-violet-600' },
    social_instagram: { label: 'Instagram',   cls: 'bg-pink-600 hover:bg-pink-600' },
    social_facebook:  { label: 'Facebook',    cls: 'bg-blue-700 hover:bg-blue-700' },
    social_youtube:   { label: 'YouTube',     cls: 'bg-red-600 hover:bg-red-600' },
    social_twitter:   { label: 'Twitter/X',   cls: 'bg-slate-700 hover:bg-slate-700' },
    contact_form:     { label: 'Contact Form', cls: 'bg-orange-500 hover:bg-orange-500' },
    filter_sort:      { label: 'Sort Filter',  cls: 'bg-slate-500 hover:bg-slate-500' },
    filter_category:  { label: 'Category',    cls: 'bg-slate-500 hover:bg-slate-500' },
    filter_stock:     { label: 'Stock Filter', cls: 'bg-slate-500 hover:bg-slate-500' },
    filter_seasonal:  { label: 'Seasonal',    cls: 'bg-amber-500 hover:bg-amber-500' },
  }
  const c = cfg[type] ?? { label: type, cls: 'bg-gray-500 hover:bg-gray-500' }
  return <Badge className={`text-[10px] text-white ${c.cls}`}>{c.label}</Badge>
}

type TypeFilter = 'all' | 'order' | 'whatsapp' | 'phone_email' | 'social' | 'filter'
type DeviceFilter = 'all' | 'Mobile' | 'Desktop'
type LoginFilter = 'all' | 'loggedin' | 'guest'
type SortOrder = 'newest' | 'oldest' | 'type'

const TYPE_GROUPS: Record<TypeFilter, string[]> = {
  all: [],
  order: ['order'],
  whatsapp: ['whatsapp_fab', 'contact_whatsapp'],
  phone_email: ['phone', 'email'],
  social: ['social_instagram', 'social_facebook', 'social_youtube', 'social_twitter'],
  filter: ['filter_sort', 'filter_category', 'filter_stock', 'filter_seasonal'],
}

export default function AdminOrderClicks() {
  const { data: clicks = [], isLoading, error } = useQuery<ClickRow[]>({
    queryKey: ['order-clicks'],
    queryFn: () => apiGet('/whatsapp/clicks'),
    refetchInterval: 30_000,
  })

  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all')
  const [deviceFilter, setDeviceFilter] = useState<DeviceFilter>('all')
  const [loginFilter, setLoginFilter] = useState<LoginFilter>('all')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest')

  const displayed = useMemo(() => {
    let list = [...clicks]

    if (typeFilter !== 'all') {
      const allowed = TYPE_GROUPS[typeFilter]
      list = list.filter(r => allowed.includes(r.click_type))
    }
    if (deviceFilter !== 'all') {
      list = list.filter(r => r.device_type === deviceFilter)
    }
    if (loginFilter === 'loggedin') list = list.filter(r => r.is_logged_in)
    if (loginFilter === 'guest') list = list.filter(r => !r.is_logged_in)

    if (dateFrom) {
      const from = new Date(dateFrom).getTime()
      list = list.filter(r => new Date(r.clicked_at).getTime() >= from)
    }
    if (dateTo) {
      const to = new Date(dateTo + 'T23:59:59').getTime()
      list = list.filter(r => new Date(r.clicked_at).getTime() <= to)
    }

    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter(r =>
        r.product_name?.toLowerCase().includes(q) ||
        r.user_name?.toLowerCase().includes(q) ||
        r.user_email?.toLowerCase().includes(q) ||
        r.user_phone?.includes(q) ||
        r.city?.toLowerCase().includes(q) ||
        r.country?.toLowerCase().includes(q) ||
        r.ip_address?.includes(q) ||
        r.event_label?.toLowerCase().includes(q) ||
        r.source_page?.toLowerCase().includes(q) ||
        r.click_type?.toLowerCase().includes(q)
      )
    }

    if (sortOrder === 'oldest') list.sort((a, b) => new Date(a.clicked_at).getTime() - new Date(b.clicked_at).getTime())
    else if (sortOrder === 'type') list.sort((a, b) => a.click_type.localeCompare(b.click_type))
    // newest is default (already DESC from server)

    return list
  }, [clicks, typeFilter, deviceFilter, loginFilter, dateFrom, dateTo, search, sortOrder])

  const activeFilterCount =
    (typeFilter !== 'all' ? 1 : 0) +
    (deviceFilter !== 'all' ? 1 : 0) +
    (loginFilter !== 'all' ? 1 : 0) +
    (dateFrom ? 1 : 0) +
    (dateTo ? 1 : 0) +
    (sortOrder !== 'newest' ? 1 : 0)

  function clearAll() {
    setSearch('')
    setTypeFilter('all')
    setDeviceFilter('all')
    setLoginFilter('all')
    setDateFrom('')
    setDateTo('')
    setSortOrder('newest')
  }

  function chip(label: string, active: boolean, onClick: () => void, cls = '') {
    return (
      <button
        key={label}
        onMouseDown={e => e.preventDefault()}
        onClick={onClick}
        className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap
          ${active
            ? 'border-primary bg-primary text-primary-foreground'
            : `border-border bg-background hover:border-primary/50 ${cls}`}`}
      >
        {label}
      </button>
    )
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <MousePointerClick className="h-5 w-5 text-primary" />
        <div>
          <h2 className="font-display text-xl font-bold">Click Analytics</h2>
          <p className="text-sm text-muted-foreground">Every tracked interaction on the website.</p>
        </div>
        {clicks.length > 0 && (
          <Badge variant="outline" className="ml-auto">{clicks.length} total</Badge>
        )}
      </div>

      {/* Filter + Search bar */}
      {!isLoading && clicks.length > 0 && (
        <div className="mb-4">
          <div className="flex items-center gap-2">
            {/* Search — always visible */}
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
              <Input
                className="pl-9 pr-8 h-8 text-sm"
                placeholder="Search product, user, city, IP…"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
              {search && (
                <button className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground" onClick={() => setSearch('')}>
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Funnel dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="relative flex items-center gap-1.5 rounded-lg border bg-background px-3 h-8 text-sm font-medium hover:bg-muted/50 transition-colors">
                  <SlidersHorizontal className="h-4 w-4" />
                  Filters
                  <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                  {activeFilterCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                      {activeFilterCount}
                    </span>
                  )}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-80 p-4 space-y-4">

                {/* Event type */}
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground block mb-2">Event</span>
                  <div className="flex flex-wrap gap-1.5">
                    {chip('All', typeFilter === 'all', () => setTypeFilter('all'))}
                    {chip('Orders', typeFilter === 'order', () => setTypeFilter(v => v === 'order' ? 'all' : 'order'))}
                    {chip('WhatsApp', typeFilter === 'whatsapp', () => setTypeFilter(v => v === 'whatsapp' ? 'all' : 'whatsapp'))}
                    {chip('Phone / Email', typeFilter === 'phone_email', () => setTypeFilter(v => v === 'phone_email' ? 'all' : 'phone_email'))}
                    {chip('Social', typeFilter === 'social', () => setTypeFilter(v => v === 'social' ? 'all' : 'social'))}
                    {chip('Filters', typeFilter === 'filter', () => setTypeFilter(v => v === 'filter' ? 'all' : 'filter'))}
                  </div>
                </div>

                <DropdownMenuSeparator />

                {/* Device */}
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground block mb-2">Device</span>
                  <div className="flex flex-wrap gap-1.5">
                    {chip('All', deviceFilter === 'all', () => setDeviceFilter('all'))}
                    {chip('Mobile', deviceFilter === 'Mobile', () => setDeviceFilter(v => v === 'Mobile' ? 'all' : 'Mobile'))}
                    {chip('Desktop', deviceFilter === 'Desktop', () => setDeviceFilter(v => v === 'Desktop' ? 'all' : 'Desktop'))}
                  </div>
                </div>

                <DropdownMenuSeparator />

                {/* User */}
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground block mb-2">User</span>
                  <div className="flex flex-wrap gap-1.5">
                    {chip('All', loginFilter === 'all', () => setLoginFilter('all'))}
                    {chip('Logged in', loginFilter === 'loggedin', () => setLoginFilter(v => v === 'loggedin' ? 'all' : 'loggedin'))}
                    {chip('Guest', loginFilter === 'guest', () => setLoginFilter(v => v === 'guest' ? 'all' : 'guest'))}
                  </div>
                </div>

                <DropdownMenuSeparator />

                {/* Sort */}
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground block mb-2">Sort</span>
                  <div className="flex flex-wrap gap-1.5">
                    {chip('Newest', sortOrder === 'newest', () => setSortOrder('newest'))}
                    {chip('Oldest', sortOrder === 'oldest', () => setSortOrder(v => v === 'oldest' ? 'newest' : 'oldest'))}
                    {chip('By Type', sortOrder === 'type', () => setSortOrder(v => v === 'type' ? 'newest' : 'type'))}
                  </div>
                </div>

                <DropdownMenuSeparator />

                {/* Date range */}
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground block mb-2">Date Range</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="date"
                      value={dateFrom}
                      onChange={e => setDateFrom(e.target.value)}
                      className="flex-1 rounded-md border bg-background px-2 py-1 text-xs"
                    />
                    <span className="text-xs text-muted-foreground">to</span>
                    <input
                      type="date"
                      value={dateTo}
                      onChange={e => setDateTo(e.target.value)}
                      className="flex-1 rounded-md border bg-background px-2 py-1 text-xs"
                    />
                  </div>
                </div>

                {activeFilterCount > 0 && (
                  <>
                    <DropdownMenuSeparator />
                    <button
                      onMouseDown={e => e.preventDefault()}
                      onClick={clearAll}
                      className="w-full flex items-center justify-center gap-1.5 rounded-lg border border-destructive/40 px-3 py-1.5 text-xs font-medium text-destructive hover:bg-destructive/10 transition-colors"
                    >
                      <X className="h-3 w-3" /> Clear all filters
                    </button>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Quick-clear when filters are active */}
            {activeFilterCount > 0 && (
              <button onClick={clearAll} className="flex items-center gap-1 rounded-lg border border-destructive/40 px-2.5 py-1.5 text-xs font-medium text-destructive hover:bg-destructive/10 transition-colors">
                <X className="h-3 w-3" /> Clear
              </button>
            )}
          </div>

          {/* Result count */}
          <p className="text-xs text-muted-foreground mt-2">
            {displayed.length === clicks.length
              ? `${clicks.length} events total`
              : `${displayed.length} of ${clicks.length} events`}
          </p>
        </div>
      )}

      {isLoading && (
        <div className="flex justify-center py-16 text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          Failed to load click data.
        </div>
      )}

      {!isLoading && !error && clicks.length === 0 && (
        <div className="py-16 text-center text-muted-foreground">
          <MousePointerClick className="mx-auto h-10 w-10 opacity-30 mb-3" />
          <p>No events recorded yet.</p>
          <p className="text-xs mt-1">Clicks appear here within seconds of any tracked interaction.</p>
        </div>
      )}

      {displayed.length === 0 && clicks.length > 0 && !isLoading && (
        <p className="py-12 text-center text-sm text-muted-foreground">No events match your filters.</p>
      )}

      {displayed.length > 0 && (
        <div className="overflow-x-auto rounded-xl border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/50">
                <th className="px-4 py-3 text-left font-semibold text-muted-foreground whitespace-nowrap">Time (IST)</th>
                <th className="px-4 py-3 text-left font-semibold text-muted-foreground whitespace-nowrap">Event</th>
                <th className="px-4 py-3 text-left font-semibold text-muted-foreground whitespace-nowrap">Page / Label</th>
                <th className="px-4 py-3 text-left font-semibold text-muted-foreground whitespace-nowrap">Product</th>
                <th className="px-4 py-3 text-left font-semibold text-muted-foreground whitespace-nowrap">Device</th>
                <th className="px-4 py-3 text-left font-semibold text-muted-foreground whitespace-nowrap">Browser / OS</th>
                <th className="px-4 py-3 text-left font-semibold text-muted-foreground whitespace-nowrap">Location</th>
                <th className="px-4 py-3 text-left font-semibold text-muted-foreground whitespace-nowrap">IP</th>
                <th className="px-4 py-3 text-left font-semibold text-muted-foreground whitespace-nowrap">User & Mobile</th>
              </tr>
            </thead>
            <tbody>
              {displayed.map((row, i) => {
                const location = [row.city, row.region, row.country].filter(Boolean).join(', ') || '—'
                const device = row.device_type || '—'
                const browser = [row.browser, row.os_name].filter(Boolean).join(' / ') || '—'
                const isOrder = row.click_type === 'order'
                return (
                  <tr key={row.id} className={`border-b transition-colors hover:bg-muted/30 ${i % 2 === 0 ? '' : 'bg-muted/10'}`}>
                    <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground">
                      {formatIST(row.clicked_at)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <EventBadge type={row.click_type} />
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {row.source_page && <span className="block font-medium text-foreground">{row.source_page}</span>}
                      {row.event_label && <span className="block truncate max-w-[140px]">{row.event_label}</span>}
                      {!row.source_page && !row.event_label && '—'}
                    </td>
                    <td className="px-4 py-3 max-w-[180px]">
                      {isOrder && row.product_name ? (
                        <>
                          <span className="font-medium">{row.product_name}</span>
                          {(row.product_price ?? 0) > 0 && (
                            <span className="block text-xs text-muted-foreground">
                              {formatINR(row.product_price!)}{row.product_unit ? ` / ${row.product_unit}` : ''}
                            </span>
                          )}
                          {row.product_description && (
                            <span className="block text-[11px] text-muted-foreground/80 mt-0.5 line-clamp-2">
                              {row.product_description}
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <Badge variant={device === 'Mobile' ? 'default' : 'outline'} className="text-[10px]">
                        {device}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground">{browser}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">{location}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap font-mono">
                      {row.ip_address || '—'}
                    </td>
                    <td className="px-4 py-3 min-w-[160px]">
                      {row.is_logged_in ? (
                        <div className="space-y-0.5">
                          <Badge className="text-[10px] bg-green-600 hover:bg-green-600">Logged in</Badge>
                          {(row.user_name || row.user_email) && (
                            <span className="block text-xs font-medium">{row.user_name || row.user_email}</span>
                          )}
                          {row.user_email && row.user_name && (
                            <span className="block text-[11px] text-muted-foreground">{row.user_email}</span>
                          )}
                          {row.user_phone && (
                            <span className="block text-xs font-semibold text-primary">{row.user_phone}</span>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground italic">Guest</span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
