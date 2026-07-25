import { useState } from 'react'
import { MapPin, Phone, Mail } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import { useSettings } from '@/hooks/useSettings'
import { apiPost } from '@/lib/api'
import { usePageMeta } from '@/hooks/usePageMeta'
import { JsonLd } from '@/components/seo/JsonLd'
import { trackClick } from '@/lib/track'

const CONTACT_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://vijayagodavarifoods.com/' },
    { '@type': 'ListItem', position: 2, name: 'Contact', item: 'https://vijayagodavarifoods.com/contact' },
  ],
}

export default function ContactPage() {
  const { settings } = useSettings()
  const [form, setForm] = useState({ name: '', email: '', message: '' })
  const [sending, setSending] = useState(false)

  usePageMeta(
    'Contact Us — Vijaya Godavari Foods',
    'Get in touch with Vijaya Godavari Foods. Call, WhatsApp, or email us for orders, delivery queries, and bulk enquiries. Based in Ubalanka, Konaseema, Andhra Pradesh.',
  )

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSending(true)
    try {
      await apiPost('/contact', form)
      trackClick('contact_form', 'contact', form.email)
      toast.success('Message sent! We\'ll get back to you soon.')
      setForm({ name: '', email: '', message: '' })
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Something went wrong'
      toast.error(msg)
    } finally {
      setSending(false)
    }
  }

  const waNum = settings.whatsapp_number.replace(/\D/g, '')
  const addressLines = settings.address.split('\n')

  return (
    <div className="py-16">
      <JsonLd schema={CONTACT_SCHEMA} id="contact-breadcrumb" />
      <div className="container max-w-5xl">
        <div className="text-center mb-12">
          <span className="text-xs font-semibold tracking-[0.2em] text-primary uppercase">Reach Out</span>
          <h1 className="font-display text-4xl font-bold mt-2">Get in Touch</h1>
          <p className="text-muted-foreground mt-3">Have questions about our products or delivery? We'd love to hear from you.</p>
        </div>

        <div className="grid md:grid-cols-2 gap-12">
          <div className="space-y-8">
            <div>
              <h2 className="font-display text-xl font-bold mb-4">Contact Information</h2>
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
                    onClick={() => trackClick('phone', 'contact', settings.phone1)}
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
                      onClick={() => trackClick('phone', 'contact', settings.phone2)}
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
                    onClick={() => trackClick('email', 'contact', settings.email)}
                    className="flex items-center gap-3 text-sm text-muted-foreground transition-smooth hover:text-primary"
                  >
                    <Mail className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    {settings.email}
                  </a>
                </li>
                <li>
                  <a
                    href={`https://wa.me/${waNum}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackClick('contact_whatsapp', 'contact')}
                    className="flex items-center gap-3 text-sm text-muted-foreground transition-smooth hover:text-primary"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4 shrink-0 text-green-500" aria-hidden="true">
                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z"/>
                    </svg>
                    WhatsApp us
                  </a>
                </li>
              </ul>
            </div>
            <div className="rounded-xl bg-secondary/50 p-6 border">
              <h3 className="font-display text-lg font-bold mb-2">Business Hours</h3>
              {settings.hours_weekday && (
                <p className="text-sm text-muted-foreground">{settings.hours_weekday}</p>
              )}
              {settings.hours_weekend && (
                <p className="text-sm text-muted-foreground">{settings.hours_weekend}</p>
              )}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 rounded-xl bg-card border p-6">
            <div>
              <label className="text-sm font-medium mb-1.5 block">Name</label>
              <Input required value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="Your full name" />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Email</label>
              <Input type="email" required value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} placeholder="you@example.com" />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Message</label>
              <Textarea required rows={5} value={form.message} onChange={e => setForm(p => ({ ...p, message: e.target.value }))} placeholder="How can we help?" />
            </div>
            <Button type="submit" className="w-full" disabled={sending} data-track="contact-form-submit">
              {sending ? 'Sending...' : 'Send Message'}
            </Button>
          </form>
        </div>
      </div>
    </div>
  )
}
