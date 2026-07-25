import { Link } from 'react-router-dom'
import { MapPin, Phone, Mail } from 'lucide-react'
import { useSettings } from '@/hooks/useSettings'
import { trackClick } from '@/lib/track'

const EXPLORE_LINKS = [
  { to: '/products', label: 'Products' },
  { to: '/about', label: 'About Us' },
  { to: '/contact', label: 'Contact' },
  { to: '/faqs', label: 'FAQs' },
] as const

const POLICY_LINKS = [
  { to: '/privacy', label: 'Privacy Policy' },
  { to: '/refund', label: 'Refund Policy' },
  { to: '/terms', label: 'Terms & Conditions' },
] as const

export default function Footer() {
  const { settings } = useSettings()
  const addressLines = settings.address.split('\n')

  return (
    <footer className="border-t bg-secondary/60">
      {/* ── Main grid ─────────────────────────────────────── */}
      <div className="container py-12 md:py-16">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand column */}
          <div className="sm:col-span-2 lg:col-span-1">
            <Link to="/" className="group inline-block">
              <h3 className="font-display text-xl font-bold text-primary transition-smooth group-hover:text-accent">
                Vijaya Godavari Foods
              </h3>
              <p className="mt-0.5 text-[0.6rem] font-semibold uppercase tracking-[0.25em] text-muted-foreground">
                Authentic Godavari Flavours
              </p>
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground">
              Bringing the rich, authentic flavours of the Godavari delta to your
              doorstep. Wild-caught fish, time-honoured family recipes, and
              handcrafted Andhra delicacies from Ubalanka, Konaseema.
            </p>

            {/* Social links — dynamic from settings */}
            {(() => {
              const socials = [
                {
                  url: settings.social_instagram, label: 'Instagram',
                  icon: <><rect width="20" height="20" x="2" y="2" rx="5" ry="5" /><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" /><line x1="17.5" x2="17.51" y1="6.5" y2="6.5" /></>,
                },
                {
                  url: settings.social_facebook, label: 'Facebook',
                  icon: <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />,
                },
                {
                  url: settings.social_youtube, label: 'YouTube',
                  icon: <><path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" /><path d="m10 15 5-3-5-3z" /></>,
                },
                {
                  url: settings.social_twitter, label: 'Twitter / X',
                  icon: <path d="M4 4l16 16M4 20 20 4" />,
                },
              ].filter(s => s.url)

              if (socials.length === 0) return null
              return (
                <div className="mt-6 flex gap-3">
                  {socials.map(s => (
                    <a
                      key={s.label}
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={s.label}
                      onClick={() => trackClick(`social_${s.label.toLowerCase()}`, 'footer', s.label)}
                      className="flex h-9 w-9 items-center justify-center rounded-full border bg-background text-muted-foreground transition-smooth hover:border-primary hover:text-primary"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        {s.icon}
                      </svg>
                    </a>
                  ))}
                </div>
              )
            })()}
          </div>

          {/* Explore column */}
          <div>
            <h4 className="font-display text-sm font-semibold uppercase tracking-wider text-foreground">
              Explore
            </h4>
            <ul className="mt-4 space-y-2.5">
              {EXPLORE_LINKS.map(({ to, label }) => (
                <li key={to}>
                  <Link
                    to={to}
                    className="text-sm text-muted-foreground transition-smooth hover:text-primary"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Policies column */}
          <div>
            <h4 className="font-display text-sm font-semibold uppercase tracking-wider text-foreground">
              Policies
            </h4>
            <ul className="mt-4 space-y-2.5">
              {POLICY_LINKS.map(({ to, label }) => (
                <li key={to}>
                  <Link
                    to={to}
                    className="text-sm text-muted-foreground transition-smooth hover:text-primary"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Reach Us column */}
          <div>
            <h4 className="font-display text-sm font-semibold uppercase tracking-wider text-foreground">
              Reach Us
            </h4>
            <ul className="mt-4 space-y-4">
              <li className="flex gap-3 text-sm text-muted-foreground">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <span>
                  {addressLines.map((line, i) => (
                    <span key={i}>{line}{i < addressLines.length - 1 && <br />}</span>
                  ))}
                </span>
              </li>
              <li>
                <a
                  href={`tel:${settings.phone1.replace(/\s/g, '')}`}
                  onClick={() => trackClick('phone', 'footer', settings.phone1)}
                  className="flex items-center gap-3 text-sm text-muted-foreground transition-smooth hover:text-primary"
                >
                  <Phone className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                  {settings.phone1}
                </a>
              </li>
              {settings.phone2 && (
                <li>
                  <a
                    href={`tel:${settings.phone2.replace(/\s/g, '')}`}
                    onClick={() => trackClick('phone', 'footer', settings.phone2)}
                    className="flex items-center gap-3 text-sm text-muted-foreground transition-smooth hover:text-primary"
                  >
                    <Phone className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    {settings.phone2}
                  </a>
                </li>
              )}
              <li>
                <a
                  href={`mailto:${settings.email}`}
                  onClick={() => trackClick('email', 'footer', settings.email)}
                  className="flex items-center gap-3 text-sm text-muted-foreground transition-smooth hover:text-primary"
                >
                  <Mail className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                  {settings.email}
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* ── Bottom bar ────────────────────────────────────── */}
      <div className="border-t">
        <div className="container flex flex-col items-center justify-between gap-2 pt-6 pb-20 md:py-6 text-center text-xs text-muted-foreground sm:flex-row sm:text-left">
          <p>&copy; 2026 Vijaya Godavari Foods. All rights reserved.</p>
          <p className="flex items-center gap-1">
            Designed &amp; built by&nbsp;
            <a href="https://www.crawlup.in" target="_blank" rel="noopener noreferrer" className="font-semibold hover:underline">
              <span style={{ color: '#3A83F1' }}>Crawl</span><span style={{ color: '#F1863A' }}>UP</span>
            </a>
          </p>
        </div>
      </div>
    </footer>
  )
}
