import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { trackPageView, trackEvent } from '@/lib/analytics'

const SCROLL_MILESTONES = [25, 50, 75, 100]

export function AnalyticsProvider({ children }: { children: React.ReactNode }) {
  const location = useLocation()
  const prevPathRef = useRef<string | null>(null)
  const entryTimeRef = useRef(Date.now())

  useEffect(() => {
    const path = location.pathname + location.search
    const now = Date.now()

    // Send exit event with dwell time for the previous page
    if (prevPathRef.current && prevPathRef.current !== path) {
      trackPageView(prevPathRef.current, document.title, document.referrer, now - entryTimeRef.current)
    }

    prevPathRef.current = path
    entryTimeRef.current = now

    // Track the new page view
    trackPageView(path, document.title, document.referrer)
  }, [location.pathname, location.search])

  // Scroll depth tracking per route
  useEffect(() => {
    const fired = new Set<number>()

    function onScroll() {
      try {
        const scrolled = window.scrollY + window.innerHeight
        const total = Math.max(document.body.scrollHeight, 1)
        const pct = Math.round((scrolled / total) * 100)
        for (const m of SCROLL_MILESTONES) {
          if (pct >= m && !fired.has(m)) {
            fired.add(m)
            trackEvent('scroll_depth', { depth: m, page: location.pathname })
          }
        }
      } catch {}
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [location.pathname])

  return <>{children}</>
}
