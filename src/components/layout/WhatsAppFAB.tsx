import { useRef, useState, useCallback } from 'react'
import { useLocation } from 'react-router-dom'
import { useSettings } from '@/hooks/useSettings'
import { useAuth } from '@/hooks/useAuth'
import { trackClick } from '@/lib/track'

// Lucide-style detailed fish SVG (same design the user approved)
function FishSvg({
  size = 16,
  stroke = 'currentColor',
  strokeWidth = 1.5,
  style,
}: {
  size?: number
  stroke?: string
  strokeWidth?: number
  style?: React.CSSProperties
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={stroke}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={style}
    >
      <path d="M6.5 12c.94-3.46 4.94-6 8.5-6 3.56 0 6.06 2.54 7 6-.94 3.47-3.44 6-7 6s-7.56-2.53-8.5-6Z" />
      <path d="M18 12v.5" />
      <path d="M16 17.93a9.77 9.77 0 0 1 0-11.86" />
      <path d="M7 10.67C7 8 5.58 5.97 2.73 5.5c-1 1.5-1 5 .23 6.5-1.24 1.5-1.24 5-.23 6.5C5.58 18.03 7 16 7 13.33" />
      <path d="M10.46 7.26C10.2 5.88 9.17 4.24 8 3h5.8a2 2 0 0 1 1.98 1.67l.23 1.4" />
      <path d="m16.01 17.93-.23 1.4A2 2 0 0 1 13.8 21H9.5a5.96 5.96 0 0 0 1.49-3.98" />
    </svg>
  )
}

// Each fish: stroke color, size, orbit radius from button center, orbit duration, orbit start offset,
// whether counter-clockwise, and which swim keyframe to apply
const FISH = [
  {
    stroke: '#f97316',  // vibrant orange
    size: 18,
    radius: 40,
    orbitDur: '5s',
    orbitDelay: '0s',
    reverse: false,
    swimAnim: 'fish-swim 0.75s ease-in-out infinite',
    flip: false,
  },
  {
    stroke: '#22d3ee',  // cyan
    size: 14,
    radius: 45,
    orbitDur: '7.5s',
    orbitDelay: '-3.75s',
    reverse: true,
    swimAnim: 'fish-swim 0.95s ease-in-out -0.35s infinite',
    flip: true,
  },
  {
    stroke: '#f472b6',  // hot pink — this one jumps
    size: 16,
    radius: 37,
    orbitDur: '4.2s',
    orbitDelay: '-1.4s',
    reverse: false,
    swimAnim: 'fish-jump 3.8s ease-in-out 0.6s infinite',
    flip: false,
  },
  {
    stroke: '#a3e635',  // lime green
    size: 13,
    radius: 48,
    orbitDur: '9s',
    orbitDelay: '-6s',
    reverse: true,
    swimAnim: 'fish-swim 1.1s ease-in-out -0.2s infinite',
    flip: true,
  },
] as const

const WA_PATH =
  'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z'

export default function WhatsAppFAB() {
  const { settings } = useSettings()
  const { user } = useAuth()
  const { pathname } = useLocation()
  const num = settings.whatsapp_number.replace(/\D/g, '')
  const href = `https://wa.me/${num}?text=Hello%20Vijaya%20Godavari%20Foods%2C%20I%27d%20like%20to%20order.`

  const [pos, setPos] = useState<{ x: number; y: number } | null>(null)
  const drag = useRef<{
    startX: number
    startY: number
    elemX: number
    elemY: number
    moved: boolean
  } | null>(null)

  const onPointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    const rect = e.currentTarget.getBoundingClientRect()
    drag.current = {
      startX: e.clientX,
      startY: e.clientY,
      elemX: rect.left,
      elemY: rect.top,
      moved: false,
    }
  }, [])

  const onPointerMove = useCallback((e: React.PointerEvent) => {
    if (!drag.current) return
    const dx = e.clientX - drag.current.startX
    const dy = e.clientY - drag.current.startY
    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) drag.current.moved = true
    if (!drag.current.moved) return
    const S = 56
    setPos({
      x: Math.max(8, Math.min(window.innerWidth - S - 8, drag.current.elemX + dx)),
      y: Math.max(8, Math.min(window.innerHeight - S - 8, drag.current.elemY + dy)),
    })
  }, [])

  const onPointerUp = useCallback(() => {
    if (!drag.current?.moved) {
      trackClick('whatsapp_fab', pathname.replace('/', '') || 'home', undefined, user)
      window.open(href, '_blank', 'noopener,noreferrer')
    }
    drag.current = null
  }, [href, pathname, user])

  const wrapStyle: React.CSSProperties = pos
    ? { position: 'fixed', left: pos.x, top: pos.y }
    : { position: 'fixed', bottom: 32, right: 24 }

  return (
    <>
      <style>{`
        @keyframes wafab-ripple {
          0%   { transform: scale(0.85); opacity: 0.50; }
          100% { transform: scale(3.0); opacity: 0; }
        }
        @keyframes wafab-bob {
          0%, 100% { transform: translateY(0px) scale(1); }
          50%       { transform: translateY(-5px) scale(1.05); }
        }
        @keyframes wafab-orbit {
          from { transform: rotate(0deg); }
          to   { transform: rotate(360deg); }
        }
        @keyframes fish-swim {
          0%, 100% { transform: translateY(0px); }
          25%       { transform: translateY(-2.5px); }
          75%       { transform: translateY(2.5px); }
        }
        @keyframes fish-jump {
          0%, 50%, 100% { transform: translateY(0px) scale(1); }
          68%           { transform: translateY(-22px) scale(1.2); }
          82%           { transform: translateY(-8px) scale(1.05); }
        }
      `}</style>

      <div
        style={{
          ...wrapStyle,
          zIndex: 9999,
          touchAction: 'none',
          userSelect: 'none',
          width: 56,
          height: 56,
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        role="button"
        tabIndex={0}
        aria-label="Chat on WhatsApp"
        data-track="whatsapp-fab"
        onKeyDown={e => {
          if (e.key === 'Enter' || e.key === ' ') {
            trackClick('whatsapp_fab', pathname.replace('/', '') || 'home', undefined, user)
            window.open(href, '_blank', 'noopener,noreferrer')
          }
        }}
      >
        {/* Ripple rings */}
        {([0, 0.9, 1.8] as const).map(delay => (
          <div
            key={delay}
            className="pointer-events-none absolute inset-0 rounded-full bg-green-400"
            style={{ animation: `wafab-ripple 2.7s ease-out ${delay}s infinite` }}
          />
        ))}

        {/* Colourful orbiting fish */}
        {FISH.map((f, i) => (
          <div
            key={i}
            className="pointer-events-none absolute"
            style={{
              top: 28,
              left: 28,
              width: 0,
              height: 0,
              animation: `wafab-orbit ${f.orbitDur} linear ${f.orbitDelay} infinite ${f.reverse ? 'reverse' : 'normal'}`,
            }}
          >
            <div
              style={{
                position: 'absolute',
                left: f.radius,
                top: -(f.size / 2),
                // flip counter-clockwise fish so they face their direction of travel
                transform: f.flip ? 'scaleX(-1)' : undefined,
              }}
            >
              <div style={{ animation: f.swimAnim }}>
                <FishSvg size={f.size} stroke={f.stroke} strokeWidth={1.8} />
              </div>
            </div>
          </div>
        ))}

        {/* Main WhatsApp button */}
        <div
          className="absolute inset-0 flex cursor-grab items-center justify-center rounded-full bg-green-500 text-white shadow-xl active:cursor-grabbing"
          style={{ animation: 'wafab-bob 3s ease-in-out infinite' }}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="currentColor"
            className="h-7 w-7"
            aria-hidden="true"
          >
            <path d={WA_PATH} />
          </svg>
        </div>
      </div>
    </>
  )
}
