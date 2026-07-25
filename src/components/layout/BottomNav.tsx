import { Link, useLocation } from 'react-router-dom'
import { Home, Fish, Waves, Phone, HelpCircle } from 'lucide-react'

const NAV_ITEMS = [
  { to: '/',         label: 'Home',     Icon: Home        },
  { to: '/pulasa',   label: 'Pulasa',   Icon: Waves       },
  { to: '/products', label: 'Products', Icon: Fish        },
  { to: '/contact',  label: 'Contact',  Icon: Phone       },
  { to: '/faqs',     label: 'FAQs',     Icon: HelpCircle  },
] as const

export default function BottomNav() {
  const { pathname } = useLocation()

  const isActive = (path: string) =>
    path === '/' ? pathname === '/' : pathname.startsWith(path)

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 flex border-t bg-background/95 backdrop-blur-md md:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      aria-label="Mobile navigation"
    >
      {NAV_ITEMS.map(({ to, label, Icon }) => {
        const active = isActive(to)
        return (
          <Link
            key={to}
            to={to}
            className="flex flex-1 flex-col items-center justify-center gap-0.5 py-2 transition-colors"
            aria-current={active ? 'page' : undefined}
          >
            <Icon
              className={`h-5 w-5 transition-colors ${active ? 'text-primary' : 'text-muted-foreground'}`}
              strokeWidth={active ? 2.2 : 1.6}
            />
            <span
              className={`text-[0.6rem] font-semibold leading-none tracking-wide transition-colors ${
                active ? 'text-primary' : 'text-muted-foreground'
              }`}
            >
              {label}
            </span>
            {active && (
              <span className="absolute top-0 left-1/2 h-0.5 w-6 -translate-x-1/2 rounded-full bg-primary" />
            )}
          </Link>
        )
      })}
    </nav>
  )
}
