import { Link } from 'react-router-dom'
import { Heart, Fish, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useSettings } from '@/hooks/useSettings'
import { usePageMeta } from '@/hooks/usePageMeta'
import { JsonLd } from '@/components/seo/JsonLd'

const ABOUT_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://vijayagodavarifoods.com/' },
    { '@type': 'ListItem', position: 2, name: 'About Us', item: 'https://vijayagodavarifoods.com/about' },
  ],
}

export default function AboutPage() {
  const { settings } = useSettings()

  usePageMeta(
    'Our Story — From Ubalanka, Konaseema',
    'Vijaya Godavari Foods brings wild-caught fish and family recipes from the banks of the Godavari to homes across India. Sourced directly from local fishermen in Ubalanka, Konaseema.',
  )

  return (
    <div>
      <JsonLd schema={ABOUT_SCHEMA} id="about-breadcrumb" />
      <section className="py-20 bg-gradient-to-br from-amber-950 via-amber-900 to-stone-900 text-white">
        <div className="container text-center max-w-2xl">
          <span className="text-xs font-semibold tracking-[0.2em] text-amber-400 uppercase">Our Story</span>
          <h1 className="font-display text-4xl md:text-5xl font-bold mt-4 mb-6">About Vijaya Godavari Foods</h1>
          <p className="text-amber-100/70">From the banks of the Godavari to your dining table — we bring the authentic flavours of Konaseema to homes across India.</p>
        </div>
      </section>

      <section className="py-20">
        <div className="container max-w-3xl">
          <h2 className="font-display text-3xl font-bold mb-6">From Ubalanka, With Love</h2>
          <div className="space-y-4 text-muted-foreground">
            <p>{settings.about_para1}</p>
            <p>{settings.about_para2}</p>
            <p>{settings.about_para3}</p>
          </div>
        </div>
      </section>

      <section className="py-20 bg-secondary/50">
        <div className="container">
          <div className="text-center mb-12">
            <span className="text-xs font-semibold tracking-[0.2em] text-primary uppercase">What We Stand For</span>
            <h2 className="font-display text-3xl font-bold mt-2">Our Promise</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            {[
              { icon: Fish, title: 'Fresh Catch', desc: 'We source directly from local fishermen on the Godavari. No middlemen, no cold storage — just the freshest catch, prepared the same day.' },
              { icon: Heart, title: 'Family Recipes', desc: 'Every dish follows recipes passed down through generations. Slow-cooked in clay pots with gingelly oil, tamarind, and hand-ground spices.' },
              { icon: Users, title: 'Community First', desc: 'We support the fishing communities of Konaseema. Every order helps sustain traditional livelihoods along the Godavari.' },
            ].map(v => (
              <div key={v.title} className="text-center p-6 rounded-xl bg-card border">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 mb-4">
                  <v.icon className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-display text-xl font-bold mb-2">{v.title}</h3>
                <p className="text-sm text-muted-foreground">{v.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 text-center">
        <div className="container max-w-lg">
          <h2 className="font-display text-3xl font-bold mb-4">Ready to Taste the Godavari?</h2>
          <p className="text-muted-foreground mb-6">Browse our seasonal and year-round delicacies.</p>
          <Button size="lg" asChild><Link to="/products">View Our Products</Link></Button>
        </div>
      </section>
    </div>
  )
}
