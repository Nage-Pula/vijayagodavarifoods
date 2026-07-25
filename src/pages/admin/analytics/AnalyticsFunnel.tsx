import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { apiGet } from '@/lib/api'
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import { Loader2, TrendingDown } from 'lucide-react'
import { Input } from '@/components/ui/input'

const COLORS = ['#6366f1', '#22c55e', '#f59e0b', '#ef4444', '#3b82f6', '#ec4899']
const FUNNEL_STEPS = [
  { key: 'product_view', label: 'Product Views', color: '#6366f1' },
  { key: 'order_click', label: 'Order Clicks', color: '#22c55e' },
  { key: 'place_order', label: 'Orders Placed', color: '#f59e0b' },
]

function today() { return new Date().toISOString().slice(0, 10) }
function daysAgo(n: number) {
  const d = new Date(); d.setDate(d.getDate() - n)
  return d.toISOString().slice(0, 10)
}
function formatDate(d: string) {
  return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
}

interface FunnelRow { date: string; step: string; count: number }
interface ProductRow { product_name: string; clicks: number }

interface FunnelData {
  funnel: FunnelRow[]
  topProducts: ProductRow[]
}

export default function AnalyticsFunnel() {
  const [from, setFrom] = useState(daysAgo(7))
  const [to, setTo] = useState(today())

  const { data, isLoading } = useQuery<FunnelData>({
    queryKey: ['analytics-funnel', from, to],
    queryFn: () => apiGet(`/analytics/funnel?from=${from}&to=${to}`),
  })

  const rows = data?.funnel ?? []
  const topProducts = data?.topProducts ?? []

  // Aggregate totals by step
  const stepTotals = useMemo(() => {
    const m: Record<string, number> = {}
    for (const r of rows) {
      m[r.step] = (m[r.step] || 0) + Number(r.count)
    }
    return m
  }, [rows])

  // Daily order click trend
  const orderTrend = useMemo(() => {
    const m: Record<string, { date: string; count: number }> = {}
    for (const r of rows) {
      if (r.step === 'order_click') {
        if (!m[r.date]) m[r.date] = { date: r.date, count: 0 }
        m[r.date].count += Number(r.count)
      }
    }
    return Object.values(m).sort((a, b) => a.date.localeCompare(b.date))
  }, [rows])

  // Conversion rate trend (order_click / product_view per day)
  const convTrend = useMemo(() => {
    const byDate: Record<string, Record<string, number>> = {}
    for (const r of rows) {
      if (!byDate[r.date]) byDate[r.date] = {}
      byDate[r.date][r.step] = (byDate[r.date][r.step] || 0) + Number(r.count)
    }
    return Object.entries(byDate)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, steps]) => ({
        date,
        rate: steps.product_view > 0
          ? Math.round((steps.order_click || 0) / steps.product_view * 10000) / 100
          : 0,
      }))
  }, [rows])

  const productPie = topProducts.map(p => ({ name: p.product_name || 'Unknown', value: Number(p.clicks) }))

  const topStep = stepTotals[FUNNEL_STEPS[0].key] || 1

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <TrendingDown className="h-5 w-5 text-primary" />
        <div>
          <h2 className="font-display text-xl font-bold">Conversion Funnel</h2>
          <p className="text-sm text-muted-foreground">Product view to order click to order placed.</p>
        </div>
      </div>

      {/* Date range */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">From</span>
        <Input type="date" value={from} onChange={e => setFrom(e.target.value)} className="w-36 h-8 text-sm" />
        <span className="text-xs text-muted-foreground">to</span>
        <Input type="date" value={to} onChange={e => setTo(e.target.value)} className="w-36 h-8 text-sm" />
        {[7, 14, 30].map(d => (
          <button key={d} onClick={() => { setFrom(daysAgo(d)); setTo(today()) }}
            className="rounded-full border px-3 py-1 text-xs font-medium hover:border-primary/50 transition-colors">
            Last {d}d
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : (
        <>
          {/* Funnel visualization */}
          <div className="rounded-xl border bg-card p-6 space-y-3">
            <h3 className="font-semibold text-sm mb-2">Funnel Steps</h3>
            {FUNNEL_STEPS.map((step, i) => {
              const count = stepTotals[step.key] || 0
              const pct = topStep > 0 ? (count / topStep) * 100 : 0
              const dropPct = i > 0
                ? stepTotals[FUNNEL_STEPS[i - 1].key] > 0
                  ? (1 - count / stepTotals[FUNNEL_STEPS[i - 1].key]) * 100
                  : 0
                : 0
              return (
                <div key={step.key}>
                  {i > 0 && dropPct > 0 && (
                    <div className="flex items-center gap-2 my-1 pl-2">
                      <div className="h-4 w-px bg-border" />
                      <span className="text-xs text-destructive font-medium">-{dropPct.toFixed(1)}% drop-off</span>
                    </div>
                  )}
                  <div className="flex items-center gap-3">
                    <div className="w-32 text-right text-xs font-medium text-muted-foreground shrink-0">{step.label}</div>
                    <div className="flex-1 rounded-full bg-muted h-8 overflow-hidden relative">
                      <div
                        className="h-full rounded-full transition-all duration-500 flex items-center justify-end pr-3"
                        style={{ width: `${Math.max(pct, 2)}%`, background: step.color }}
                      >
                        {pct > 15 && <span className="text-white text-xs font-bold">{count.toLocaleString()}</span>}
                      </div>
                      {pct <= 15 && (
                        <span className="absolute left-[calc(2%+8px)] top-1/2 -translate-y-1/2 text-xs font-bold" style={{ color: step.color }}>
                          {count.toLocaleString()}
                        </span>
                      )}
                    </div>
                    <div className="w-16 text-xs text-muted-foreground shrink-0">{pct.toFixed(1)}%</div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Daily order click trend */}
          {orderTrend.length > 0 && (
            <div className="rounded-xl border bg-card p-5">
              <h3 className="font-semibold text-sm mb-4">Daily Order Clicks</h3>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={orderTrend} margin={{ left: -10, right: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="date" tickFormatter={formatDate} tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip labelFormatter={(d: unknown) => formatDate(String(d))} formatter={(v: unknown) => Number(v).toLocaleString()} />
                  <Bar dataKey="count" name="Order Clicks" radius={[4, 4, 0, 0]}>
                    {orderTrend.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Top products + conversion rate */}
          <div className="grid md:grid-cols-2 gap-4">
            <div className="rounded-xl border bg-card p-5">
              <h3 className="font-semibold text-sm mb-4">Top Products by Order Clicks</h3>
              {productPie.length > 0 ? (
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie
                      data={productPie}
                      cx="50%" cy="50%"
                      innerRadius={50} outerRadius={80}
                      dataKey="value"
                      label={({ name, percent }) => `${(name as string).slice(0, 16)} ${((percent ?? 0) * 100).toFixed(0)}%`}
                      labelLine={false}
                    >
                      {productPie.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v: unknown) => Number(v).toLocaleString() + ' clicks'} />
                  </PieChart>
                </ResponsiveContainer>
              ) : <p className="text-sm text-muted-foreground py-8 text-center">No product data yet</p>}
            </div>

            <div className="rounded-xl border bg-card p-5">
              <h3 className="font-semibold text-sm mb-4">Conversion Rate Over Time</h3>
              {convTrend.length > 0 ? (
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={convTrend} margin={{ left: -10, right: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="date" tickFormatter={formatDate} tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} tickFormatter={v => v + '%'} />
                    <Tooltip labelFormatter={(d: unknown) => formatDate(String(d))} formatter={(v: unknown) => Number(v).toFixed(2) + '%'} />
                    <Line type="monotone" dataKey="rate" name="Conv. Rate" stroke="#f59e0b" strokeWidth={2} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              ) : <p className="text-sm text-muted-foreground py-8 text-center">No conversion data yet</p>}
            </div>
          </div>

          {rows.length === 0 && (
            <div className="py-16 text-center text-sm text-muted-foreground">
              <TrendingDown className="mx-auto h-10 w-10 opacity-30 mb-3" />
              <p>No funnel data for this period.</p>
              <p className="text-xs mt-1">Data populates after the first nightly rollup runs. Order click counts come from the existing order_clicks table immediately.</p>
            </div>
          )}
        </>
      )}
    </div>
  )
}
