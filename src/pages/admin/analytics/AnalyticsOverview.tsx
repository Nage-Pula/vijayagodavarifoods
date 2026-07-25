import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { apiGet } from '@/lib/api'
import {
  AreaChart, Area, BarChart, Bar, ComposedChart, Line,
  PieChart, Pie, Cell, Tooltip, XAxis, YAxis, CartesianGrid,
  Legend, ResponsiveContainer,
} from 'recharts'
import { Loader2, Users, MousePointerClick, Activity, TrendingUp, Radio, CalendarDays } from 'lucide-react'

const COLORS = ['#6366f1', '#22c55e', '#f59e0b', '#ef4444', '#3b82f6', '#ec4899', '#14b8a6', '#f97316']

const REF_CAT_LABELS: Record<string, string> = {
  direct: 'Direct',
  search: 'Search',
  social: 'Social',
  referral: 'Referral',
}

function formatDate(d: string) {
  return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
}
function fmtMs(ms: number) {
  if (!ms) return '0s'
  const s = Math.round(ms / 1000)
  if (s < 60) return `${s}s`
  return `${Math.floor(s / 60)}m ${s % 60}s`
}
function fmtBps(bps: number) {
  return (bps / 100).toFixed(1) + '%'
}
function timeAgo(dt: string) {
  const diff = Math.round((Date.now() - new Date(dt).getTime()) / 1000)
  if (diff < 60) return `${diff}s ago`
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  return `${Math.floor(diff / 3600)}h ago`
}
function formatIST(dt: string) {
  try {
    return new Date(dt).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' })
  } catch { return dt }
}

interface DauRow { date: string; dau: number; sessions: number; avg_session_ms: number; bounce_rate_bps: number }
interface PageRow { page_path: string; views: number; unique_visitors: number; avg_duration_ms: number }
interface DeviceRow { device_type: string; sessions: number }
interface SourceRow { referrer_category: string; sessions: number }
interface CityRow { city: string; sessions: number }
interface TrendRow { date: string; event_name: string; count: number }
interface OverviewData {
  dau: DauRow[]; pages: PageRow[]; devices: DeviceRow[]
  sources: SourceRow[]; cities: CityRow[]; eventTrend: TrendRow[]
}

interface TodaySummary {
  total_sessions: number; unique_visitors: number; bounces: number
  avg_duration_s: number; mobile: number; desktop: number; tablet: number
}
interface TodayData {
  summary: TodaySummary
  topPages: { page_path: string; views: number; unique_visitors: number }[]
  eventBreakdown: { event_name: string; count: number }[]
  recentSessions: LiveSession[]
}

interface LiveSession {
  id: string; anonymous_id: string; device_type: string | null
  browser: string | null; os: string | null
  city: string | null; country: string | null
  landing_page: string | null; exit_page: string | null
  referrer_category: string | null
  started_at: string; last_activity_at: string
  page_view_count: number; event_count: number
}

function StatCard({ label, value, sub, icon: Icon, color }: {
  label: string; value: string | number; sub?: string
  icon: React.ElementType; color: string
}) {
  return (
    <div className="rounded-xl border bg-card p-5 flex items-start gap-4">
      <div className="rounded-lg p-2.5" style={{ background: color + '20' }}>
        <Icon className="h-5 w-5" style={{ color }} />
      </div>
      <div>
        <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">{label}</p>
        <p className="text-2xl font-bold mt-0.5">{value}</p>
        {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
      </div>
    </div>
  )
}

function mergeEventTrend(rows: TrendRow[]): Record<string, unknown>[] {
  const map: Record<string, Record<string, unknown>> = {}
  for (const r of rows) {
    if (!map[r.date]) map[r.date] = { date: r.date }
    map[r.date][r.event_name] = (Number(map[r.date][r.event_name] || 0)) + Number(r.count)
  }
  return Object.values(map).sort((a, b) => String(a.date).localeCompare(String(b.date)))
}

function SessionRow({ s }: { s: LiveSession }) {
  const loc = [s.city, s.country].filter(Boolean).join(', ') || '—'
  return (
    <tr className="border-b hover:bg-muted/30 transition-colors">
      <td className="px-3 py-2.5 text-xs text-muted-foreground whitespace-nowrap">{timeAgo(s.last_activity_at)}</td>
      <td className="px-3 py-2.5">
        <div className="text-xs font-mono text-muted-foreground truncate max-w-[130px]" title={s.anonymous_id}>
          {s.anonymous_id.slice(0, 8)}…
        </div>
      </td>
      <td className="px-3 py-2.5 text-xs whitespace-nowrap">
        <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium
          ${s.device_type === 'Mobile' ? 'bg-blue-100 text-blue-700' :
            s.device_type === 'Tablet' ? 'bg-purple-100 text-purple-700' :
            'bg-slate-100 text-slate-700'}`}>
          {s.device_type || '?'}
        </span>
      </td>
      <td className="px-3 py-2.5 text-xs text-muted-foreground whitespace-nowrap">{loc}</td>
      <td className="px-3 py-2.5 text-xs font-mono text-muted-foreground truncate max-w-[140px]">
        {s.exit_page || s.landing_page || '—'}
      </td>
      <td className="px-3 py-2.5 text-xs text-muted-foreground text-right whitespace-nowrap">
        {formatIST(s.started_at)}
      </td>
    </tr>
  )
}

type Mode = number | 'today' | 'live'

export default function AnalyticsOverview() {
  const [mode, setMode] = useState<Mode>(30)

  const { data, isLoading } = useQuery<OverviewData>({
    queryKey: ['analytics-overview', mode],
    queryFn: () => apiGet(`/analytics/overview?days=${mode}`),
    enabled: typeof mode === 'number',
    refetchInterval: typeof mode === 'number' ? 60_000 : false,
  })

  const { data: todayData, isLoading: todayLoading } = useQuery<TodayData>({
    queryKey: ['analytics-today'],
    queryFn: () => apiGet('/analytics/today'),
    enabled: mode === 'today',
    refetchInterval: mode === 'today' ? 60_000 : false,
  })

  const { data: liveData = [], isLoading: liveLoading } = useQuery<LiveSession[]>({
    queryKey: ['analytics-live'],
    queryFn: () => apiGet('/analytics/live'),
    enabled: mode === 'live',
    refetchInterval: mode === 'live' ? 30_000 : false,
  })

  const loading = (typeof mode === 'number' && isLoading) ||
                  (mode === 'today' && todayLoading) ||
                  (mode === 'live' && liveLoading)

  const dau = data?.dau ?? []
  const pages = data?.pages ?? []
  const devices = data?.devices ?? []
  const sources = data?.sources ?? []
  const cities = data?.cities ?? []
  const eventTrend = mergeEventTrend(data?.eventTrend ?? [])

  const todaySum = todayData?.summary
  const bouncePct = todaySum && todaySum.total_sessions > 0
    ? Math.round((todaySum.bounces / todaySum.total_sessions) * 100)
    : 0
  const avgDurationToday = todaySum ? fmtMs((todaySum.avg_duration_s || 0) * 1000) : '0s'

  const totalSessions = dau.reduce((s, r) => s + Number(r.sessions), 0)
  const totalVisitors = dau.reduce((s, r) => s + Number(r.dau), 0)
  const avgBounce = dau.length > 0
    ? Math.round(dau.reduce((s, r) => s + Number(r.bounce_rate_bps), 0) / dau.length) : 0
  const todayRow = dau[dau.length - 1]

  const devicePie = devices.map(d => ({ name: d.device_type || 'Unknown', value: Number(d.sessions) }))
  const sourcePie = sources.map(s => ({ name: REF_CAT_LABELS[s.referrer_category] || s.referrer_category, value: Number(s.sessions) }))

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="font-display text-xl font-bold">Analytics Overview</h2>
          <p className="text-sm text-muted-foreground">First-party visitor analytics. All times in IST.</p>
        </div>
        <div className="flex gap-1.5 flex-wrap">
          <button
            onClick={() => setMode('live')}
            className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors
              ${mode === 'live' ? 'border-red-500 bg-red-500 text-white' : 'border-border bg-background hover:border-red-400 hover:text-red-600'}`}
          >
            <Radio className="h-3 w-3" />Live
          </button>
          <button
            onClick={() => setMode('today')}
            className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors
              ${mode === 'today' ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background hover:border-primary/50'}`}
          >
            <CalendarDays className="h-3 w-3" />Today
          </button>
          {[7, 14, 30, 90].map(d => (
            <button
              key={d}
              onClick={() => setMode(d)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors
                ${mode === d ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background hover:border-primary/50'}`}
            >
              {d}d
            </button>
          ))}
        </div>
      </div>

      {loading && (
        <div className="flex justify-center py-16 text-muted-foreground">
          <Loader2 className="h-7 w-7 animate-spin" />
        </div>
      )}

      {/* ── LIVE MODE ─────────────────────────────────────────── */}
      {mode === 'live' && !liveLoading && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
            <p className="text-sm font-semibold">{liveData.length} active session{liveData.length !== 1 ? 's' : ''} in last 5 minutes</p>
            <span className="text-xs text-muted-foreground">(auto-refreshes every 30s)</span>
          </div>
          {liveData.length === 0 ? (
            <div className="rounded-xl border bg-card p-8 text-center text-sm text-muted-foreground">
              No active sessions right now. Someone needs to be browsing the site.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border bg-card">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/40">
                    <th className="px-3 py-2.5 text-left text-xs font-semibold text-muted-foreground whitespace-nowrap">Last seen</th>
                    <th className="px-3 py-2.5 text-left text-xs font-semibold text-muted-foreground">Anon ID</th>
                    <th className="px-3 py-2.5 text-left text-xs font-semibold text-muted-foreground">Device</th>
                    <th className="px-3 py-2.5 text-left text-xs font-semibold text-muted-foreground">Location</th>
                    <th className="px-3 py-2.5 text-left text-xs font-semibold text-muted-foreground">Current/last page</th>
                    <th className="px-3 py-2.5 text-right text-xs font-semibold text-muted-foreground whitespace-nowrap">Started</th>
                  </tr>
                </thead>
                <tbody>
                  {liveData.map(s => <SessionRow key={s.id} s={s} />)}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── TODAY MODE ────────────────────────────────────────── */}
      {mode === 'today' && !todayLoading && todayData && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Today's Sessions" value={Number(todaySum?.total_sessions ?? 0).toLocaleString()} icon={Activity} color="#6366f1" />
            <StatCard label="Today's Visitors" value={Number(todaySum?.unique_visitors ?? 0).toLocaleString()} sub="unique devices" icon={Users} color="#22c55e" />
            <StatCard label="Bounce Rate" value={bouncePct + '%'} sub="today" icon={MousePointerClick} color="#ef4444" />
            <StatCard label="Avg Session" value={avgDurationToday} sub="today" icon={TrendingUp} color="#f59e0b" />
          </div>

          {/* Device breakdown today */}
          {todaySum && (todaySum.mobile + todaySum.desktop + todaySum.tablet) > 0 && (
            <div className="grid md:grid-cols-2 gap-4">
              <div className="rounded-xl border bg-card p-5">
                <h3 className="font-semibold text-sm mb-4">Device Split (Today)</h3>
                <ResponsiveContainer width="100%" height={180}>
                  <PieChart>
                    <Pie
                      data={[
                        { name: 'Mobile', value: Number(todaySum.mobile) },
                        { name: 'Desktop', value: Number(todaySum.desktop) },
                        { name: 'Tablet', value: Number(todaySum.tablet) },
                      ].filter(d => d.value > 0)}
                      cx="50%" cy="50%" innerRadius={50} outerRadius={75}
                      dataKey="value"
                      label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
                      labelLine={false}
                    >
                      {['#6366f1', '#22c55e', '#f59e0b'].map((c, i) => <Cell key={i} fill={c} />)}
                    </Pie>
                    <Tooltip formatter={(v: unknown) => Number(v).toLocaleString() + ' sessions'} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {todayData.eventBreakdown.length > 0 && (
                <div className="rounded-xl border bg-card p-5">
                  <h3 className="font-semibold text-sm mb-4">Events Today</h3>
                  <ResponsiveContainer width="100%" height={180}>
                    <BarChart data={todayData.eventBreakdown} layout="vertical" margin={{ left: 0, right: 24 }}>
                      <XAxis type="number" tick={{ fontSize: 11 }} />
                      <YAxis type="category" dataKey="event_name" width={110} tick={{ fontSize: 10 }} />
                      <Tooltip formatter={(v: unknown) => Number(v).toLocaleString()} />
                      <Bar dataKey="count" name="Count" radius={[0, 4, 4, 0]}>
                        {todayData.eventBreakdown.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          )}

          {todayData.topPages.length > 0 && (
            <div className="rounded-xl border bg-card p-5">
              <h3 className="font-semibold text-sm mb-4">Top Pages Today</h3>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={todayData.topPages} layout="vertical" margin={{ left: 0, right: 24 }}>
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis type="category" dataKey="page_path" width={100} tick={{ fontSize: 10 }} />
                  <Tooltip formatter={(v: unknown) => Number(v).toLocaleString()} />
                  <Bar dataKey="views" name="Views" radius={[0, 4, 4, 0]}>
                    {todayData.topPages.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {todayData.recentSessions.length > 0 && (
            <div className="rounded-xl border bg-card overflow-hidden">
              <div className="px-5 py-3 border-b bg-muted/30">
                <h3 className="font-semibold text-sm">Today's Sessions</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/20">
                      <th className="px-3 py-2.5 text-left text-xs font-semibold text-muted-foreground">Started</th>
                      <th className="px-3 py-2.5 text-left text-xs font-semibold text-muted-foreground">Anon ID</th>
                      <th className="px-3 py-2.5 text-left text-xs font-semibold text-muted-foreground">Device</th>
                      <th className="px-3 py-2.5 text-left text-xs font-semibold text-muted-foreground">Location</th>
                      <th className="px-3 py-2.5 text-left text-xs font-semibold text-muted-foreground">Landing</th>
                      <th className="px-3 py-2.5 text-right text-xs font-semibold text-muted-foreground">Pages</th>
                    </tr>
                  </thead>
                  <tbody>
                    {todayData.recentSessions.map(s => (
                      <SessionRow key={s.id} s={s} />
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {todayData.recentSessions.length === 0 && todayData.topPages.length === 0 && (
            <div className="rounded-xl border bg-card p-10 text-center text-sm text-muted-foreground">
              No activity recorded yet today. Activity will appear here as visitors browse the site.
            </div>
          )}
        </div>
      )}

      {/* ── HISTORICAL MODE (7/14/30/90d) ─────────────────────── */}
      {typeof mode === 'number' && !isLoading && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Today's Visitors" value={todayRow?.dau ?? 0} sub="unique devices" icon={Users} color="#6366f1" />
            <StatCard label={`${mode}d Sessions`} value={totalSessions.toLocaleString()} icon={Activity} color="#22c55e" />
            <StatCard label={`${mode}d Visitors`} value={totalVisitors.toLocaleString()} icon={TrendingUp} color="#f59e0b" />
            <StatCard label="Avg Bounce Rate" value={fmtBps(avgBounce)} sub={`last ${mode} days`} icon={MousePointerClick} color="#ef4444" />
          </div>

          {dau.length === 0 && (
            <div className="rounded-xl border bg-card p-10 text-center text-sm text-muted-foreground">
              <p className="font-medium mb-1">No historical data yet</p>
              <p className="text-xs">Historical charts populate after the nightly rollup cron job runs.<br />Use <strong>Today</strong> or <strong>Live</strong> to see current activity immediately.</p>
            </div>
          )}

          {dau.length > 0 && (
            <>
              <div className="rounded-xl border bg-card p-5">
                <h3 className="font-semibold text-sm mb-4">Sessions and Visitors Over Time</h3>
                <ResponsiveContainer width="100%" height={220}>
                  <ComposedChart data={dau} margin={{ left: -10, right: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="date" tickFormatter={formatDate} tick={{ fontSize: 11 }} />
                    <YAxis yAxisId="left" tick={{ fontSize: 11 }} />
                    <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v: unknown) => Number(v).toLocaleString()} labelFormatter={(d: unknown) => formatDate(String(d))} />
                    <Legend />
                    <Area yAxisId="left" type="monotone" dataKey="sessions" name="Sessions" fill="#6366f120" stroke="#6366f1" strokeWidth={2} />
                    <Line yAxisId="right" type="monotone" dataKey="dau" name="Visitors (DAU)" stroke="#22c55e" strokeWidth={2} dot={false} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="rounded-xl border bg-card p-5">
                  <h3 className="font-semibold text-sm mb-4">Device Split</h3>
                  {devicePie.length > 0 ? (
                    <ResponsiveContainer width="100%" height={200}>
                      <PieChart>
                        <Pie data={devicePie} cx="50%" cy="50%" innerRadius={55} outerRadius={85} dataKey="value" label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`} labelLine={false}>
                          {devicePie.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Pie>
                        <Tooltip formatter={(v: unknown) => Number(v).toLocaleString() + ' sessions'} />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : <p className="text-sm text-muted-foreground py-8 text-center">No data</p>}
                </div>

                <div className="rounded-xl border bg-card p-5">
                  <h3 className="font-semibold text-sm mb-4">Traffic Sources</h3>
                  {sourcePie.length > 0 ? (
                    <ResponsiveContainer width="100%" height={200}>
                      <PieChart>
                        <Pie data={sourcePie} cx="50%" cy="50%" innerRadius={55} outerRadius={85} dataKey="value" label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`} labelLine={false}>
                          {sourcePie.map((_, i) => <Cell key={i} fill={COLORS[(i + 2) % COLORS.length]} />)}
                        </Pie>
                        <Tooltip formatter={(v: unknown) => Number(v).toLocaleString() + ' sessions'} />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : <p className="text-sm text-muted-foreground py-8 text-center">No data</p>}
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="rounded-xl border bg-card p-5">
                  <h3 className="font-semibold text-sm mb-4">Top Pages</h3>
                  {pages.length > 0 ? (
                    <ResponsiveContainer width="100%" height={220}>
                      <BarChart data={pages.slice(0, 10)} layout="vertical" margin={{ left: 0, right: 16 }}>
                        <XAxis type="number" tick={{ fontSize: 11 }} />
                        <YAxis type="category" dataKey="page_path" width={90} tick={{ fontSize: 10 }} />
                        <Tooltip formatter={(v: unknown) => Number(v).toLocaleString() + ' views'} />
                        <Bar dataKey="views" name="Views" radius={[0, 4, 4, 0]}>
                          {pages.slice(0, 10).map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  ) : <p className="text-sm text-muted-foreground py-8 text-center">No page data yet</p>}
                </div>

                <div className="rounded-xl border bg-card p-5">
                  <h3 className="font-semibold text-sm mb-4">Top Cities</h3>
                  {cities.length > 0 ? (
                    <ResponsiveContainer width="100%" height={220}>
                      <BarChart data={cities} layout="vertical" margin={{ left: 0, right: 16 }}>
                        <XAxis type="number" tick={{ fontSize: 11 }} />
                        <YAxis type="category" dataKey="city" width={110} tick={{ fontSize: 10 }} />
                        <Tooltip formatter={(v: unknown) => Number(v).toLocaleString() + ' sessions'} />
                        <Bar dataKey="sessions" name="Sessions" radius={[0, 4, 4, 0]}>
                          {cities.map((_, i) => <Cell key={i} fill={COLORS[(i + 4) % COLORS.length]} />)}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  ) : <p className="text-sm text-muted-foreground py-8 text-center">No city data yet</p>}
                </div>
              </div>

              {eventTrend.length > 0 && (
                <div className="rounded-xl border bg-card p-5">
                  <h3 className="font-semibold text-sm mb-4">Event Activity by Day</h3>
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={eventTrend} margin={{ left: -10, right: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="date" tickFormatter={formatDate} tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip labelFormatter={(d: unknown) => formatDate(String(d))} />
                      <Legend />
                      <Bar dataKey="page_view" name="Page Views" stackId="a" fill="#6366f1" />
                      <Bar dataKey="order-click" name="Order Clicks" stackId="a" fill="#22c55e" />
                      <Bar dataKey="whatsapp-fab" name="WhatsApp FAB" stackId="a" fill="#25d366" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}

              <div className="rounded-xl border bg-card p-5">
                <h3 className="font-semibold text-sm mb-4">Average Session Length</h3>
                <ResponsiveContainer width="100%" height={160}>
                  <AreaChart data={dau} margin={{ left: -10, right: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="date" tickFormatter={formatDate} tick={{ fontSize: 11 }} />
                    <YAxis tickFormatter={v => fmtMs(v)} tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v: unknown) => fmtMs(Number(v))} labelFormatter={(d: unknown) => formatDate(String(d))} />
                    <Area type="monotone" dataKey="avg_session_ms" name="Avg Session" stroke="#f59e0b" fill="#f59e0b20" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
