import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { apiGet } from '@/lib/api'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Loader2, Search, MapPin, Monitor, Smartphone, ChevronDown, ChevronRight, Copy, Check } from 'lucide-react'

interface Session {
  id: string
  anonymous_id: string
  user_id: string | null
  ip: string | null
  device_type: string | null
  browser: string | null
  os: string | null
  country: string | null
  city: string | null
  landing_page: string | null
  exit_page: string | null
  referrer_category: string | null
  started_at: string
  ended_at: string | null
  page_view_count: number
  event_count: number
  is_bounce: number
  is_returning: number
}

interface Event {
  id: number
  session_id: string
  event_type: string
  event_name: string
  page_path: string | null
  page_title: string | null
  target_selector: string | null
  target_text: string | null
  duration_ms: number | null
  scroll_depth: number | null
  created_at: string
}

const EVENT_COLORS: Record<string, string> = {
  page_view: '#6366f1',
  click: '#22c55e',
  'order-click': '#f59e0b',
  'order_click': '#f59e0b',
  'whatsapp-fab': '#25d366',
  'whatsapp_fab': '#25d366',
  contact_form: '#ec4899',
  scroll_depth: '#94a3b8',
  custom: '#3b82f6',
}

function eventColor(name: string) {
  return EVENT_COLORS[name] || EVENT_COLORS[name.split('_')[0]] || '#94a3b8'
}

function formatIST(dt: string) {
  try {
    return new Date(dt).toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit', month: 'short',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
    })
  } catch { return dt }
}

function fmsDiff(a: string, b: string) {
  const ms = new Date(b).getTime() - new Date(a).getTime()
  if (ms < 0) return ''
  const s = Math.round(ms / 1000)
  if (s < 60) return `+${s}s`
  return `+${Math.floor(s / 60)}m ${s % 60}s`
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  function copy() {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    })
  }
  return (
    <button
      onClick={copy}
      title="Copy anonymous ID"
      className="ml-1 rounded p-0.5 text-muted-foreground hover:text-foreground transition-colors"
    >
      {copied ? <Check className="h-3 w-3 text-green-600" /> : <Copy className="h-3 w-3" />}
    </button>
  )
}

function SessionCard({ session, events }: { session: Session; events: Event[] }) {
  const [open, setOpen] = useState(false)
  const location = [session.city, session.country].filter(Boolean).join(', ')
  const DevIcon = session.device_type === 'Mobile' ? Smartphone : Monitor

  return (
    <div className="rounded-xl border bg-card overflow-hidden">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-start gap-3 p-4 text-left hover:bg-muted/30 transition-colors"
      >
        {open ? <ChevronDown className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" /> : <ChevronRight className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />}
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-xs text-muted-foreground">{formatIST(session.started_at)}</span>
            <span className="flex items-center gap-0.5 font-mono text-[10px] text-muted-foreground/70 bg-muted px-1.5 py-0.5 rounded">
              {session.anonymous_id.slice(0, 12)}…<CopyButton text={session.anonymous_id} />
            </span>
            {session.is_bounce ? <Badge variant="outline" className="text-[10px] text-amber-600 border-amber-300">Bounce</Badge> : null}
            {session.is_returning ? <Badge variant="outline" className="text-[10px]">Returning</Badge> : null}
            {session.referrer_category && (
              <Badge variant="outline" className="text-[10px] capitalize">{session.referrer_category}</Badge>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1"><DevIcon className="h-3.5 w-3.5" />{session.device_type} / {session.browser} / {session.os}</span>
            {location && <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{location}</span>}
            <span>{session.page_view_count} page views, {session.event_count} events</span>
            {session.landing_page && <span>Landed: <span className="font-mono">{session.landing_page}</span></span>}
          </div>
        </div>
        <span className="text-xs text-muted-foreground font-mono shrink-0">{session.ip || '—'}</span>
      </button>

      {open && (
        <div className="border-t bg-muted/10 px-4 pb-4 pt-3">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground mb-3">Event Timeline</p>
          <div className="space-y-2">
            {events.map((ev, i) => (
              <div key={ev.id} className="flex items-start gap-3">
                <div className="flex flex-col items-center">
                  <div className="h-3 w-3 rounded-full mt-0.5 shrink-0" style={{ background: eventColor(ev.event_name) }} />
                  {i < events.length - 1 && <div className="w-px flex-1 bg-border mt-1" style={{ minHeight: 16 }} />}
                </div>
                <div className="flex-1 min-w-0 pb-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-medium" style={{ color: eventColor(ev.event_name) }}>{ev.event_name}</span>
                    {ev.page_path && <span className="font-mono text-[11px] text-muted-foreground">{ev.page_path}</span>}
                    {ev.target_selector && <span className="text-[11px] text-muted-foreground/70">[{ev.target_selector}]</span>}
                    {ev.scroll_depth != null && <span className="text-[11px] text-muted-foreground">{ev.scroll_depth}%</span>}
                    {ev.duration_ms != null && <span className="text-[11px] text-muted-foreground">{(ev.duration_ms / 1000).toFixed(1)}s dwell</span>}
                  </div>
                  <div className="text-[10px] text-muted-foreground/60 mt-0.5">
                    {formatIST(ev.created_at)}
                    {i > 0 && events[i - 1] && (
                      <span className="ml-2 text-muted-foreground/40">{fmsDiff(events[i - 1].created_at, ev.created_at)}</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
            {events.length === 0 && <p className="text-xs text-muted-foreground">No events recorded for this session.</p>}
          </div>
        </div>
      )}
    </div>
  )
}

export default function AnalyticsJourneys() {
  const [q, setQ] = useState('')
  const [submitted, setSubmitted] = useState('')

  const { data, isLoading } = useQuery<{ sessions: Session[]; events: Event[] }>({
    queryKey: ['analytics-journey', submitted],
    queryFn: () => apiGet(`/analytics/journey?q=${encodeURIComponent(submitted)}`),
  })

  const sessions = data?.sessions ?? []
  const events = data?.events ?? []

  function getSessionEvents(sessionId: string) {
    return events.filter(e => e.session_id === sessionId)
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold">Visitor Journeys</h2>
        <p className="text-sm text-muted-foreground">Shows 50 most recent sessions by default. Filter by anonymous ID (copy from each card), user ID, or IP address.</p>
      </div>

      <form onSubmit={e => { e.preventDefault(); setSubmitted(q.trim()) }} className="flex gap-2 max-w-lg">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <Input
            className="pl-9 h-9 text-sm"
            placeholder="Filter by anonymous ID, user ID, or IP… (leave blank for all)"
            value={q}
            onChange={e => setQ(e.target.value)}
          />
        </div>
        <button type="submit" className="rounded-lg border bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors">
          Filter
        </button>
        {submitted && (
          <button type="button" onClick={() => { setQ(''); setSubmitted('') }}
            className="rounded-lg border px-4 py-2 text-sm font-medium hover:bg-muted/50 transition-colors">
            Clear
          </button>
        )}
      </form>

      {isLoading && (
        <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      )}

      {!isLoading && sessions.length === 0 && (
        <div className="py-12 text-center text-sm text-muted-foreground">
          {submitted ? <>No sessions found for <span className="font-mono">{submitted}</span>.</> : 'No sessions recorded yet.'}
        </div>
      )}

      {sessions.length > 0 && (
        <div className="space-y-3">
          <p className="text-xs text-muted-foreground">
            {submitted
              ? <>{sessions.length} session{sessions.length > 1 ? 's' : ''} matching <span className="font-mono">{submitted}</span></>
              : <>{sessions.length} most recent sessions. Click a card to expand the event timeline.</>}
          </p>
          {sessions.map(s => (
            <SessionCard key={s.id} session={s} events={getSessionEvents(s.id)} />
          ))}
        </div>
      )}
    </div>
  )
}
