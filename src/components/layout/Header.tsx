import { Link, useLocation } from 'react-router-dom'
import { User, Shield } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useUserRole } from '@/hooks/useUserRole'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import { Button } from '@/components/ui/button'

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/pulasa', label: 'Pulasa Fish' },
  { to: '/products', label: 'Products' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
  { to: '/faqs', label: 'FAQs' },
] as const

export default function Header() {
  const { user, signOut } = useAuth()
  const { isAdmin } = useUserRole()
  const location = useLocation()

  const isActive = (path: string) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path)

  return (
    <header className="sticky top-0 z-50 border-b bg-background/85 backdrop-blur-lg">
      <div className="container flex h-16 items-center justify-between md:h-18">

        {/* ── Logo ──────────────────────────────────────────── */}
        <Link to="/" className="group flex items-center gap-2" aria-label="Home">
          <img
            src="/vgp.png"
            alt="Vijaya Godavari Foods logo"
            className="h-10 w-10 object-contain md:h-11 md:w-11"
          />
          <div className="flex flex-col leading-none">
            <span className="font-display text-lg font-bold tracking-tight text-primary transition-smooth group-hover:text-accent md:text-2xl">
              Vijaya Godavari
            </span>
            <span className="text-[0.5rem] font-semibold uppercase tracking-[0.25em] text-muted-foreground md:text-[0.625rem]">
              Authentic Foods
            </span>
          </div>
        </Link>

        {/* ── Desktop navigation ──────────────────────────── */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
          {NAV_LINKS.map(({ to, label }) => (
            <Link
              key={to}
              to={to}
              className={`relative rounded-md px-3 py-2 text-sm font-medium transition-smooth
                ${isActive(to) ? 'text-primary' : 'text-muted-foreground hover:text-foreground'}`}
            >
              {label}
              {isActive(to) && (
                <span className="absolute inset-x-3 -bottom-[1.125rem] h-0.5 rounded-full bg-primary" />
              )}
            </Link>
          ))}
        </nav>

        {/* ── Right actions ─────────────────────────────── */}
        <div className="flex items-center gap-1">
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="User menu">
                  <User className="h-5 w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <div className="px-2 py-1.5">
                  <p className="text-xs text-muted-foreground">Signed in as</p>
                  <p className="truncate text-sm font-medium">{user.email}</p>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/account" className="flex w-full items-center gap-2">
                    <User className="h-4 w-4" />
                    My account
                  </Link>
                </DropdownMenuItem>
                {isAdmin && (
                  <DropdownMenuItem asChild>
                    <Link to="/admin" className="flex w-full items-center gap-2">
                      <Shield className="h-4 w-4" />
                      Admin panel
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => signOut()}
                  className="text-destructive focus:text-destructive"
                >
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button variant="ghost" size="icon" asChild aria-label="Sign in">
              <Link to="/auth">
                <User className="h-5 w-5" />
              </Link>
            </Button>
          )}
        </div>

      </div>
    </header>
  )
}
