const ANON_COOKIE = 'vgf_anon'
const ANON_LS_KEY = 'vgf_anon'
const SID_KEY = 'vgf_sid'
const SID_TS_KEY = 'vgf_sid_ts'
const GEO_CACHE_KEY = 'vgf_geo'
const SESSION_TIMEOUT_MS = 30 * 60 * 1000 // 30 minutes
const FLUSH_INTERVAL_MS = 10_000
const FLUSH_BATCH_SIZE = 20
const API_URL = (import.meta.env.VITE_API_URL || '/api') + '/ingest'

// GPS geolocation — requests browser permission once per session
let sessionGeo: { city: string; country: string; source: 'gps' } | null = null

function requestGeoOnce() {
  try {
    const cached = sessionStorage.getItem(GEO_CACHE_KEY)
    if (cached) { sessionGeo = JSON.parse(cached); return }
    if (!navigator.geolocation) return
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude: lat, longitude: lon } = pos.coords
          const r = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&zoom=14`,
            { headers: { 'Accept-Language': 'en' } }
          )
          const j = await r.json()
          const a = j.address || {}
          const city = a.suburb || a.city_district || a.town || a.city || a.county || ''
          const country = a.country || ''
          if (city || country) {
            sessionGeo = { city, country, source: 'gps' }
            try { sessionStorage.setItem(GEO_CACHE_KEY, JSON.stringify(sessionGeo)) } catch {}
          }
        } catch {}
      },
      () => {},
      { timeout: 8000, maximumAge: 300_000 }
    )
  } catch {}
}

try { requestGeoOnce() } catch {}

interface EventPayload {
  event_type: string
  event_name: string
  page_path?: string
  page_title?: string
  target_selector?: string
  target_text?: string
  metadata?: Record<string, unknown>
  referrer?: string
  duration_ms?: number
  scroll_depth?: number
  user_id?: string | null
  ts: number
}

interface UTMParams {
  source: string | null
  medium: string | null
  campaign: string | null
  term: string | null
  content: string | null
}

// ── Identity ────────────────────────────────────────────────────

function readCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp('(?:^|;)\\s*' + name + '=([^;]+)'))
  return match ? decodeURIComponent(match[1]) : null
}

function writeCookie(name: string, value: string, maxAgeSeconds: number) {
  document.cookie = `${name}=${encodeURIComponent(value)}; max-age=${maxAgeSeconds}; path=/; SameSite=Lax`
}

function newUUID(): string {
  try { return crypto.randomUUID() } catch { return Math.random().toString(36).slice(2) + Date.now().toString(36) }
}

function getOrCreateAnonymousId(): string {
  try {
    let id = readCookie(ANON_COOKIE) || localStorage.getItem(ANON_LS_KEY)
    if (!id) {
      id = newUUID()
      writeCookie(ANON_COOKIE, id, 2 * 365 * 24 * 3600)
      localStorage.setItem(ANON_LS_KEY, id)
    }
    return id
  } catch { return 'anon-' + Date.now() }
}

function getOrCreateSessionId(): string {
  try {
    const now = Date.now()
    const sid = sessionStorage.getItem(SID_KEY)
    const ts = parseInt(sessionStorage.getItem(SID_TS_KEY) || '0')
    const today = new Date().toISOString().slice(0, 10)
    const storedDay = new Date(ts).toISOString().slice(0, 10)

    const expired = !sid || (now - ts > SESSION_TIMEOUT_MS) || (storedDay !== today)
    if (expired) {
      const newSid = newUUID()
      sessionStorage.setItem(SID_KEY, newSid)
      sessionStorage.setItem(SID_TS_KEY, String(now))
      return newSid
    }
    sessionStorage.setItem(SID_TS_KEY, String(now))
    return sid
  } catch { return newUUID() }
}

function touchSession() {
  try { sessionStorage.setItem(SID_TS_KEY, String(Date.now())) } catch {}
}

function readUTM(): UTMParams {
  try {
    const p = new URLSearchParams(window.location.search)
    return {
      source: p.get('utm_source'),
      medium: p.get('utm_medium'),
      campaign: p.get('utm_campaign'),
      term: p.get('utm_term'),
      content: p.get('utm_content'),
    }
  } catch { return { source: null, medium: null, campaign: null, term: null, content: null } }
}

// ── Queue & Flush ────────────────────────────────────────────────

const queue: EventPayload[] = []
let flushTimer: ReturnType<typeof setTimeout> | null = null

function scheduleFlush() {
  if (!flushTimer) {
    flushTimer = setTimeout(() => { flushTimer = null; flush() }, FLUSH_INTERVAL_MS)
  }
}

function flush() {
  try {
    if (queue.length === 0) return
    const batch = queue.splice(0)
    const body = JSON.stringify({
      anonymous_id: getOrCreateAnonymousId(),
      session_id: getOrCreateSessionId(),
      utm: readUTM(),
      geo: sessionGeo,
      events: batch,
    })
    if (typeof navigator.sendBeacon === 'function') {
      navigator.sendBeacon(API_URL, new Blob([body], { type: 'application/json' }))
    } else {
      fetch(API_URL, {
        method: 'POST',
        body,
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
      }).catch(() => {})
    }
  } catch {}
}

function enqueue(event: EventPayload) {
  try {
    touchSession()
    queue.push(event)
    if (queue.length >= FLUSH_BATCH_SIZE) {
      if (flushTimer) { clearTimeout(flushTimer); flushTimer = null }
      flush()
    } else {
      scheduleFlush()
    }
  } catch {}
}

// Flush on page hide
try {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush()
  })
  window.addEventListener('pagehide', flush)
} catch {}

// ── Delegated click listener ──────────────────────────────────────

try {
  document.addEventListener('click', (e) => {
    try {
      const el = (e.target as Element).closest?.('[data-track]') as HTMLElement | null
      if (!el) return
      const selector = el.getAttribute('data-track') || ''
      const trackId = el.getAttribute('data-track-id') || undefined
      const rawMeta = el.getAttribute('data-track-meta')
      const meta = rawMeta ? JSON.parse(rawMeta) : undefined
      enqueue({
        event_type: 'click',
        event_name: selector,
        page_path: window.location.pathname,
        page_title: document.title,
        target_selector: selector,
        target_text: (el.textContent || '').trim().slice(0, 100),
        metadata: { id: trackId, ...meta },
        ts: Date.now(),
      })
    } catch {}
  }, true)
} catch {}

// ── Public API ────────────────────────────────────────────────────

export function trackPageView(path: string, title: string, referrer?: string, durationMs?: number) {
  try {
    enqueue({
      event_type: 'page_view',
      event_name: 'page_view',
      page_path: path,
      page_title: title,
      referrer: referrer || document.referrer || undefined,
      duration_ms: durationMs,
      ts: Date.now(),
    })
  } catch {}
}

export function trackEvent(
  name: string,
  props?: Record<string, unknown>,
  selector?: string,
  text?: string,
) {
  try {
    enqueue({
      event_type: 'custom',
      event_name: name,
      page_path: window.location.pathname,
      page_title: document.title,
      target_selector: selector,
      target_text: text,
      metadata: props,
      ts: Date.now(),
    })
  } catch {}
}

export { getOrCreateAnonymousId, getOrCreateSessionId }
