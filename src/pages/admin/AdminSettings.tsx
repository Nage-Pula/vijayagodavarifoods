import { useState, useEffect, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { apiGet, apiPatch, getToken } from '@/lib/api'
import { toast } from 'sonner'
import { Upload, ImageIcon, X } from 'lucide-react'
import type { SiteSettings } from '@/hooks/useSettings'

const API_BASE = import.meta.env.VITE_API_URL || '/api'

async function uploadSettingsImage(file: File): Promise<string> {
  const token = getToken()
  const fd = new FormData()
  fd.append('image', file)
  const res = await fetch(`${API_BASE}/upload/product-image`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: fd,
  })
  if (!res.ok) throw new Error('Upload failed')
  const { url } = await res.json()
  return url as string
}

const EMPTY: SiteSettings = {
  whatsapp_number: '', phone1: '', phone2: '', email: '', address: '',
  social_instagram: '', social_facebook: '', social_youtube: '', social_twitter: '',
  hero_badge: '', hero_title: '', hero_subtitle: '',
  story_quote: '', story_para1: '', story_para2: '',
  origin_title: '', origin_text: '', origin_location: '',
  about_para1: '', about_para2: '', about_para3: '',
  hours_weekday: '', hours_weekend: '',
  hero_dish_image: '',
  pulasa_price_per_kg: '', pulasa_available: 'true', pulasa_delivery_areas: '',
  pulasa_min_order: '', pulasa_sourcing_town: '', pulasa_hero_image: '',
}

function Field({ label, hint, value, onChange, multiline = false }: {
  label: string; hint?: string; value: string
  onChange: (v: string) => void; multiline?: boolean
}) {
  return (
    <div>
      <label className="text-sm font-medium mb-1 block">{label}</label>
      {hint && <p className="text-xs text-muted-foreground mb-1.5">{hint}</p>}
      {multiline
        ? <Textarea rows={3} value={value} onChange={e => onChange(e.target.value)} />
        : <Input value={value} onChange={e => onChange(e.target.value)} />}
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-4">
      <h3 className="font-display text-base font-bold text-foreground border-b pb-2">{title}</h3>
      {children}
    </div>
  )
}

export default function AdminSettings() {
  const queryClient = useQueryClient()
  const { data: settings, isLoading } = useQuery({
    queryKey: ['site-settings'],
    queryFn: () => apiGet<SiteSettings>('/settings'),
  })

  const [form, setForm] = useState<SiteSettings>(EMPTY)
  const [uploading, setUploading] = useState(false)
  const [uploadingPulasa, setUploadingPulasa] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const pulasaFileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => { if (settings) setForm({ ...EMPTY, ...settings }) }, [settings])

  const set = (key: keyof SiteSettings) => (v: string) =>
    setForm(f => ({ ...f, [key]: v }))

  async function handleHeroDishUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const url = await uploadSettingsImage(file)
      setForm(f => ({ ...f, hero_dish_image: url }))
      toast.success('Image uploaded — click Save to apply')
    } catch {
      toast.error('Upload failed')
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  async function handlePulasaHeroUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingPulasa(true)
    try {
      const url = await uploadSettingsImage(file)
      setForm(f => ({ ...f, pulasa_hero_image: url }))
      toast.success('Image uploaded — click Save to apply')
    } catch {
      toast.error('Upload failed')
    } finally {
      setUploadingPulasa(false)
      if (pulasaFileInputRef.current) pulasaFileInputRef.current.value = ''
    }
  }

  const mutation = useMutation({
    mutationFn: (data: SiteSettings) => apiPatch('/settings', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['site-settings'] })
      toast.success('Settings saved — changes are live')
    },
    onError: (err: Error) => toast.error(err.message),
  })

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const num = form.whatsapp_number.replace(/\D/g, '')
    if (num.length < 10) { toast.error('WhatsApp number must be at least 10 digits'); return }
    mutation.mutate({ ...form, whatsapp_number: num })
  }

  if (isLoading) return <p className="text-muted-foreground">Loading…</p>

  return (
    <div>
      <div className="mb-6">
        <h2 className="font-display text-xl font-bold">Site Settings</h2>
        <p className="text-sm text-muted-foreground mt-1">
          All changes propagate live to the footer, contact page, WhatsApp button, homepage, about page, and pulasa page.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="max-w-xl space-y-8">

        <Section title="Contact Information">
          <Field label="WhatsApp Number (digits only)" hint="Used for the floating WhatsApp button and the pulasa page. E.g. 919676666354" value={form.whatsapp_number} onChange={set('whatsapp_number')} />
          <Field label="Phone 1" value={form.phone1} onChange={set('phone1')} />
          <Field label="Phone 2 (leave blank to hide)" value={form.phone2} onChange={set('phone2')} />
          <Field label="Email" value={form.email} onChange={set('email')} />
          <Field label="Address" hint="Use line breaks for multi-line display" value={form.address} onChange={set('address')} multiline />
        </Section>

        <Section title="Social Media Links">
          <p className="text-xs text-muted-foreground -mt-2">Leave blank to hide an icon from the footer.</p>
          <Field label="Instagram URL" value={form.social_instagram} onChange={set('social_instagram')} />
          <Field label="Facebook URL" value={form.social_facebook} onChange={set('social_facebook')} />
          <Field label="YouTube URL" value={form.social_youtube} onChange={set('social_youtube')} />
          <Field label="Twitter / X URL" value={form.social_twitter} onChange={set('social_twitter')} />
        </Section>

        <Section title="Homepage — Hero">
          <Field label="Season badge text" hint='Shown as the pulsing chip at the top. E.g. "PULASA SEASON • JULY – SEPTEMBER"' value={form.hero_badge} onChange={set('hero_badge')} />
          <Field label="Headline" value={form.hero_title} onChange={set('hero_title')} />
          <Field label="Subtitle" value={form.hero_subtitle} onChange={set('hero_subtitle')} multiline />
        </Section>

        <Section title="Homepage — Hero Dish Image">
          <p className="text-xs text-muted-foreground -mt-2">
            Shown in the Story section beside the Pulasa quote. Leave empty to show the default gradient placeholder.
          </p>
          <div className="flex items-start gap-4">
            <div className="h-28 w-36 rounded-lg overflow-hidden border bg-muted flex items-center justify-center flex-shrink-0">
              {form.hero_dish_image ? (
                <img src={form.hero_dish_image} alt="Hero dish" className="h-full w-full object-cover" />
              ) : (
                <ImageIcon className="h-8 w-8 text-muted-foreground/40" />
              )}
            </div>
            <div className="flex flex-col gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".jpg,.jpeg,.png,.svg"
                className="hidden"
                onChange={handleHeroDishUpload}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="h-4 w-4 mr-2" />
                {uploading ? 'Uploading…' : 'Upload Image'}
              </Button>
              {form.hero_dish_image && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:text-destructive"
                  onClick={() => setForm(f => ({ ...f, hero_dish_image: '' }))}
                >
                  <X className="h-4 w-4 mr-1" /> Remove image
                </Button>
              )}
              <p className="text-xs text-muted-foreground">Max 5 MB. PNG, JPG, JPEG, SVG.</p>
            </div>
          </div>
        </Section>

        <Section title="Homepage — Pulasa Story">
          <Field label="Telugu quote" value={form.story_quote} onChange={set('story_quote')} />
          <Field label="Paragraph 1" value={form.story_para1} onChange={set('story_para1')} multiline />
          <Field label="Paragraph 2" value={form.story_para2} onChange={set('story_para2')} multiline />
        </Section>

        <Section title="Homepage — Origin Section">
          <Field label="Heading" value={form.origin_title} onChange={set('origin_title')} />
          <Field label="Body text" value={form.origin_text} onChange={set('origin_text')} multiline />
          <Field label="Location label" hint="Shown with the map pin icon" value={form.origin_location} onChange={set('origin_location')} />
        </Section>

        <Section title="About Page">
          <Field label="Paragraph 1" value={form.about_para1} onChange={set('about_para1')} multiline />
          <Field label="Paragraph 2" value={form.about_para2} onChange={set('about_para2')} multiline />
          <Field label="Paragraph 3" value={form.about_para3} onChange={set('about_para3')} multiline />
        </Section>

        <Section title="Business Hours">
          <p className="text-xs text-muted-foreground -mt-2">Shown on the Contact page.</p>
          <Field label="Weekday hours" hint='E.g. "Monday – Saturday: 9:00 AM – 7:00 PM IST"' value={form.hours_weekday} onChange={set('hours_weekday')} />
          <Field label="Weekend hours" hint='E.g. "Sunday: 10:00 AM – 2:00 PM IST"' value={form.hours_weekend} onChange={set('hours_weekend')} />
        </Section>

        <Section title="Pulasa Landing Page (/pulasa)">
          <p className="text-xs text-muted-foreground -mt-2">
            Controls the /pulasa page. Changes show live to visitors. The WhatsApp number above is also used on this page.
          </p>

          <Field
            label="Price per kg"
            hint="Digits only, no Rs symbol. E.g. 1500 — leave blank to show 'Contact for current price' in the price table."
            value={form.pulasa_price_per_kg}
            onChange={set('pulasa_price_per_kg')}
          />

          <div>
            <label className="text-sm font-medium mb-1 block">Availability</label>
            <p className="text-xs text-muted-foreground mb-1.5">
              Set to Unavailable to show an out-of-season notice at the top of the pulasa page.
            </p>
            <select
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              value={form.pulasa_available}
              onChange={e => set('pulasa_available')(e.target.value)}
            >
              <option value="true">Available (in season)</option>
              <option value="false">Unavailable (out of season)</option>
            </select>
          </div>

          <Field
            label="Delivery areas"
            hint='Shown in the hero, ordering, and CTA sections. E.g. "Hyderabad and across the Godavari belt"'
            value={form.pulasa_delivery_areas}
            onChange={set('pulasa_delivery_areas')}
          />

          <Field
            label="Minimum order"
            hint='E.g. "500 g minimum order" — shown in the ordering steps. Leave blank to hide.'
            value={form.pulasa_min_order}
            onChange={set('pulasa_min_order')}
          />

          <Field
            label="Sourcing town"
            hint='E.g. "Rajamahendravaram and Dowleswaram on the Godavari" — shown in the ordering section. Leave blank to hide.'
            value={form.pulasa_sourcing_town}
            onChange={set('pulasa_sourcing_town')}
          />

          <div>
            <label className="text-sm font-medium mb-1 block">Pulasa page hero image (optional)</label>
            <p className="text-xs text-muted-foreground mb-1.5">
              Shown in the hero section of the /pulasa page. Leave empty to use the default gradient background.
            </p>
            <div className="flex items-start gap-4">
              <div className="h-28 w-36 rounded-lg overflow-hidden border bg-muted flex items-center justify-center flex-shrink-0">
                {form.pulasa_hero_image ? (
                  <img src={form.pulasa_hero_image} alt="Pulasa hero" className="h-full w-full object-cover" />
                ) : (
                  <ImageIcon className="h-8 w-8 text-muted-foreground/40" />
                )}
              </div>
              <div className="flex flex-col gap-2">
                <input
                  ref={pulasaFileInputRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,.svg"
                  className="hidden"
                  onChange={handlePulasaHeroUpload}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={uploadingPulasa}
                  onClick={() => pulasaFileInputRef.current?.click()}
                >
                  <Upload className="h-4 w-4 mr-2" />
                  {uploadingPulasa ? 'Uploading…' : 'Upload Image'}
                </Button>
                {form.pulasa_hero_image && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:text-destructive"
                    onClick={() => setForm(f => ({ ...f, pulasa_hero_image: '' }))}
                  >
                    <X className="h-4 w-4 mr-1" /> Remove image
                  </Button>
                )}
                <p className="text-xs text-muted-foreground">Max 5 MB. PNG, JPG, JPEG, SVG.</p>
              </div>
            </div>
          </div>
        </Section>

        <div className="flex items-center gap-3 pt-2">
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? 'Saving…' : 'Save all settings'}
          </Button>
          <Button type="button" variant="ghost" onClick={() => settings && setForm(settings)}>
            Reset
          </Button>
        </div>
      </form>

      {/* Live preview */}
      <div className="mt-8 rounded-xl border bg-secondary/30 p-5 max-w-xl">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Contact Preview</p>
        <p className="text-sm font-medium">WhatsApp button →</p>
        <p className="text-sm text-muted-foreground break-all mb-3">
          https://wa.me/{form.whatsapp_number.replace(/\D/g, '')}
        </p>
        <p className="text-sm text-muted-foreground whitespace-pre-line">{form.address}</p>
        <p className="text-sm text-muted-foreground">{form.phone1}{form.phone2 ? ` · ${form.phone2}` : ''}</p>
        <p className="text-sm text-muted-foreground">{form.email}</p>
      </div>
    </div>
  )
}
