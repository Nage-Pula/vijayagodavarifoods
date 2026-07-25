import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { apiGet, apiPost } from '@/lib/api'
import { useAuth } from '@/hooks/useAuth'
import { formatCurrency } from '@/lib/utils'
import { toast } from 'sonner'
import { Plus, Trash2 } from 'lucide-react'
import type { Product } from '@/types'

interface LineItem { productId: string; name: string; price: number; quantity: number }

export default function AdminNewOrder() {
  const { user } = useAuth()
  const [form, setForm] = useState({ full_name: '', phone: '', address: '', pin_code: '', city: '', state: 'Andhra Pradesh', notes: '' })
  const [lineItems, setLineItems] = useState<LineItem[]>([{ productId: '', name: '', price: 0, quantity: 1 }])
  const [submitting, setSubmitting] = useState(false)

  const { data: products = [] } = useQuery({
    queryKey: ['products-slim'],
    queryFn: async () => {
      const data = await apiGet<Product[]>('/products')
      return data || []
    },
  })

  const total = lineItems.reduce((s, l) => s + l.price * l.quantity, 0)

  const updateLine = (idx: number, productId: string) => {
    const p = products.find(pr => pr.id === productId)
    if (!p) return
    setLineItems(prev => prev.map((l, i) => i === idx ? { productId: p.id, name: p.name, price: p.price, quantity: l.quantity } : l))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await apiPost('/orders', {
        items: lineItems.filter(l => l.productId).map(l => ({
          product_name: l.name,
          quantity: l.quantity,
          price: l.price,
        })),
        ship_full_name: form.full_name,
        ship_phone: form.phone,
        ship_address_line: form.address,
        ship_pin_code: form.pin_code,
        ship_city: form.city,
        ship_state: form.state,
        delivery_type: 'home',
        notes: form.notes || null,
        source: 'call_center',
      })

      toast.success('Order created!')
      setForm({ full_name: '', phone: '', address: '', pin_code: '', city: '', state: 'Andhra Pradesh', notes: '' })
      setLineItems([{ productId: '', name: '', price: 0, quantity: 1 }])
    } catch (err: any) {
      toast.error(err.message || 'Error creating order')
    } finally {
      setSubmitting(false)
    }
  }

  const valid = form.full_name && form.phone.length >= 10 && form.address && form.pin_code && form.city && lineItems.some(l => l.productId)

  return (
    <div>
      <h2 className="font-display text-xl font-bold mb-1">Create Order (Call Center)</h2>
      <p className="text-sm text-muted-foreground mb-6">Enter customer details from the call. Order will be saved with source = Call Center.</p>

      <form onSubmit={handleSubmit} className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-xl border bg-card p-5">
            <h3 className="font-display font-bold mb-4">Customer</h3>
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div><label className="text-sm font-medium mb-1 block">Full name</label><Input required value={form.full_name} onChange={e => setForm(p => ({ ...p, full_name: e.target.value }))} /></div>
              <div><label className="text-sm font-medium mb-1 block">Phone (10 digits)</label><Input required value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} /></div>
            </div>
            <div className="mb-3"><label className="text-sm font-medium mb-1 block">Address</label><Textarea required value={form.address} onChange={e => setForm(p => ({ ...p, address: e.target.value }))} /></div>
            <div className="grid grid-cols-3 gap-3 mb-3">
              <div><label className="text-sm font-medium mb-1 block">PIN code</label><Input required value={form.pin_code} onChange={e => setForm(p => ({ ...p, pin_code: e.target.value }))} /></div>
              <div><label className="text-sm font-medium mb-1 block">City</label><Input required value={form.city} onChange={e => setForm(p => ({ ...p, city: e.target.value }))} /></div>
              <div><label className="text-sm font-medium mb-1 block">State</label><Input value={form.state} onChange={e => setForm(p => ({ ...p, state: e.target.value }))} /></div>
            </div>
            <div><label className="text-sm font-medium mb-1 block">Internal notes (optional)</label><Textarea placeholder="e.g. preferred delivery time" value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} /></div>
          </div>

          <div className="rounded-xl border bg-card p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-bold">Items</h3>
              <Button type="button" size="sm" variant="outline" onClick={() => setLineItems(p => [...p, { productId: '', name: '', price: 0, quantity: 1 }])}><Plus className="h-3 w-3 mr-1" />Add item</Button>
            </div>
            <div className="space-y-3">
              {lineItems.map((l, i) => (
                <div key={i} className="grid grid-cols-12 gap-3 items-end">
                  <div className="col-span-5">
                    <label className="text-sm font-medium mb-1 block">Product</label>
                    <Select value={l.productId} onValueChange={v => updateLine(i, v)}>
                      <SelectTrigger><SelectValue placeholder="Select product" /></SelectTrigger>
                      <SelectContent>{products.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="col-span-2">
                    <label className="text-sm font-medium mb-1 block">Qty</label>
                    <Input type="number" min={1} max={99} value={l.quantity} onChange={e => setLineItems(p => p.map((ll, ii) => ii === i ? { ...ll, quantity: +e.target.value } : ll))} />
                  </div>
                  <div className="col-span-3">
                    <label className="text-sm font-medium mb-1 block">Subtotal</label>
                    <p className="h-10 flex items-center font-medium">{formatCurrency(l.price * l.quantity)}</p>
                  </div>
                  <div className="col-span-2">
                    <Button type="button" variant="ghost" size="icon" disabled={lineItems.length === 1} onClick={() => setLineItems(p => p.filter((_, ii) => ii !== i))}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div>
          <div className="rounded-xl border bg-card p-6 sticky top-24">
            <h3 className="font-display font-bold mb-4">Summary</h3>
            <div className="flex justify-between text-lg font-bold mb-4"><span>Total</span><span className="text-primary">{formatCurrency(total)}</span></div>
            <Button type="submit" className="w-full" disabled={!valid || submitting}>{submitting ? 'Creating...' : 'Create Order'}</Button>
            <p className="text-xs text-muted-foreground text-center mt-3">Status will be set to <strong>pending</strong>. Confirm payment after speaking to the customer.</p>
          </div>
        </div>
      </form>
    </div>
  )
}
