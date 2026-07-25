import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { apiGet } from '@/lib/api'
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell,
} from 'recharts'
import { Loader2, FileText } from 'lucide-react'
import { Input } from '@/components/ui/input'

const COLORS = ['#6366f1', '#22c55e', '#f59e0b', '#ef4444', '#3b82f6', '#ec4899', '#14b8a6', '#f97316', '#8b5cf6', '#06b6d4']

function today() { return new Date().toISOString().slice(0, 10) }
function daysAgo(n: number) {
  const d = new Date(); d.setDate(d.getDate() - n)
  return d.toISOString().slice(0, 10)
}
function fmtMs(ms: number) {
  if (!ms) return '—'
  const s = Math.round(ms / 1000)
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`
}
function formatDate(d: string) {
  return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
}

interface PageRow { date: string; page_path: string; views: number; unique_visitors: number; avg_duration_ms: number }

export default function AnalyticsPages() {
  const [from, setFrom] = useState(daysAgo(7))
  const [to, setTo] = useState(today())
  const [selected, setSelected] = useState<string | null>(null)

  const { data = [], isLoading } = useQuery<PageRow[]>({
    queryKey: ['analytics-pages', from, to],
    queryFn: () => apiGet(`/analytics/pages?from=${from}&to=${to}`),
  })

  // Aggregate by page_path for the summary table
  const summary = useMemo(() => {
    const map: Record<string, { page_path: string; views: number; unique_visitors: number; duration_sum: number; days: number }> = {}
    for (const r of data) {
      if (!map[r.page_path]) map[r.page_path] = { page_path: r.page_path, views: 0, unique_visitors: 0, duration_sum: 0, days: 0 }
      map[r.page_path].views += Number(r.views)
      map[r.page_path].unique_visitors = Math.max(map[r.page_path].unique_visitors, Number(r.unique_visitors))
      map[r.page_path].duration_sum += Number(r.avg_duration_ms)
      map[r.page_path].days++
    }
    return Object.values(map).map(p => ({
      ...p,
      avg_duration_ms: p.days > 0 ? Math.round(p.duration_sum / p.days) : 0,
    })).sort((a, b) => b.views - a.views)
  }, [data])

  // Daily trend for the selected page
  const trend = useMemo(() => {
    if (!selected) return []
    return data.filter(r => r.page_path === selected).sort((a, b) => a.date.localeCompare(b.date))
  }, [data, selected])

  const topPages = summary.slice(0, 10)

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <FileText className="h-5 w-5 text-primary" />
        <div>
          <h2 className="font-display text-xl font-bold">Page Analytics</h2>
          <p className="text-sm text-muted-foreground">Views and engagement per page. Click a row to see the daily trend.</p>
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
          {/* Top pages bar chart */}
          {topPages.length > 0 && (
            <div className="rounded-xl border bg-card p-5">
              <h3 className="font-semibold text-sm mb-4">Top Pages by Views</h3>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={topPages} layout="vertical" margin={{ left: 0, right: 24 }}>
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis type="category" dataKey="page_path" width={100} tick={{ fontSize: 10 }} />
                  <Tooltip formatter={(v: unknown) => Number(v).toLocaleString()} />
                  <Bar dataKey="views" name="Views" radius={[0, 4, 4, 0]}>
                    {topPages.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Selected page trend */}
          {selected && trend.length > 0 && (
            <div className="rounded-xl border bg-card p-5">
              <h3 className="font-semibold text-sm mb-1">Daily Trend: <span className="text-primary">{selected}</span></h3>
              <p className="text-xs text-muted-foreground mb-4">Click another row to change.</p>
              <ResponsiveContainer width="100%" height={180}>
                <LineChart data={trend} margin={{ left: -10, right: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="date" tickFormatter={formatDate} tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip labelFormatter={(d: unknown) => formatDate(String(d))} formatter={(v: unknown) => Number(v).toLocaleString()} />
                  <Line type="monotone" dataKey="views" name="Views" stroke="#6366f1" strokeWidth={2} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="unique_visitors" name="Unique Visitors" stroke="#22c55e" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Summary table */}
          {summary.length > 0 ? (
            <div className="overflow-x-auto rounded-xl border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Page</th>
                    <th className="px-4 py-3 text-right font-semibold text-muted-foreground">Views</th>
                    <th className="px-4 py-3 text-right font-semibold text-muted-foreground">Unique Visitors</th>
                    <th className="px-4 py-3 text-right font-semibold text-muted-foreground">Avg Time</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.map((row, i) => (
                    <tr
                      key={row.page_path}
                      onClick={() => setSelected(row.page_path === selected ? null : row.page_path)}
                      className={`border-b cursor-pointer transition-colors hover:bg-muted/40
                        ${row.page_path === selected ? 'bg-primary/5 border-l-2 border-l-primary' : i % 2 === 0 ? '' : 'bg-muted/10'}`}
                    >
                      <td className="px-4 py-3 font-mono text-xs">{row.page_path}</td>
                      <td className="px-4 py-3 text-right font-semibold">{row.views.toLocaleString()}</td>
                      <td className="px-4 py-3 text-right text-muted-foreground">{row.unique_visitors.toLocaleString()}</td>
                      <td className="px-4 py-3 text-right text-muted-foreground">{fmtMs(row.avg_duration_ms)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="py-16 text-center text-muted-foreground">
              <FileText className="mx-auto h-10 w-10 opacity-30 mb-3" />
              <p>No page data yet.</p>
              <p className="text-xs mt-1">Data appears after the first nightly rollup job runs.</p>
            </div>
          )}
        </>
      )}
    </div>
  )
}
