import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/hooks/useAuth'
import { useCart } from '@/hooks/useCart'
import { apiGet, apiPost } from '@/lib/api'
import { formatCurrency } from '@/lib/utils'
import { toast } from 'sonner'
import type { Address, PinCode } from '@/types'

export default function CheckoutPage() {
  const { user, loading: authLoading } = useAuth()
  const { items, total, clearCart } = useCart()
  const navigate = useNavigate()
  const [selectedAddr, setSelectedAddr] = useState<string>('')
  const [showNew, setShowNew] = useState(false)
  const [newAddr, setNewAddr] = useState({ full_name: '', phone: '', address_line: '', pin_code: '', city: '', state: 'Andhra Pradesh' })
  const [deliveryType, setDeliveryType] = useState<'home' | 'rtc'>('home')
  const [placing, setPlacing] = useState(false)

  useEffect(() => { if (!authLoading && !user) navigate('/auth') }, [user, authLoading, navigate])
  useEffect(() => { if (!authLoading && items.length === 0) navigate('/cart') }, [items, authLoading, navigate])

  const { data: addresses = [], refetch: refetchAddresses } = useQuery({
    queryKey: ['addresses', user?.id],
    queryFn: async () => {
      const data = await apiGet<Address[]>('/auth/addresses')
      return data
    },
    enabled: !!user,
  })

  const { data: pinCodes = [] } = useQuery({
    queryKey: ['pin-codes'],
    queryFn: async () => {
      const data = await apiGet<PinCode[]>('/pins')
      return data.filter(p => p.active)
    },
  })

  useEffect(() => {
    if (addresses.length > 0 && !selectedAddr) setSelectedAddr(addresses[0].id)
  }, [addresses, selectedAddr])

  const selectedAddress = addresses.find(a => a.id === selectedAddr)
  const matchedPin = selectedAddress ? pinCodes.find(p => p.pin === selectedAddress.pin_code) : null

  useEffect(() => {
    if (matchedPin) setDeliveryType(matchedPin.delivery_type)
  }, [matchedPin])

  const handlePlaceOrder = async () => {
    if (!user || !selectedAddress) return
    setPlacing(true)
    try {
      await apiPost('/orders', {
        items: items.map(i => ({
          product_name: i.product.name,
          quantity: i.quantity,
          price: i.product.price,
        })),
        ship_full_name: selectedAddress.full_name,
        ship_phone: selectedAddress.phone,
        ship_address_line: selectedAddress.address_line,
        ship_pin_code: selectedAddress.pin_code,
        ship_city: selectedAddress.city,
        ship_state: selectedAddress.state,
        delivery_type: deliveryType,
        source: 'website',
      })

      clearCart()
      toast.success('Order placed successfully!')
      navigate('/account')
    } catch (err: any) {
      toast.error(err.message || 'Failed to place order')
    } finally {
      setPlacing(false)
    }
  }

  const handleAddAddress = async () => {
    if (!user) return
    try {
      const data = await apiPost<Address>('/auth/addresses', { ...newAddr, is_primary: addresses.length === 0 })
      await refetchAddresses()
      setSelectedAddr(data.id)
      setShowNew(false)
      toast.success('Address added')
    } catch (err: any) {
      toast.error(err.message || 'Error adding address')
    }
  }

  if (authLoading || items.length === 0) return <div className="py-20 text-center text-muted-foreground">Loading...</div>

  return (
    <div className="py-16">
      <div className="container max-w-4xl">
        <h1 className="font-display text-3xl font-bold mb-8">Checkout</h1>
        <div className="grid lg:grid-cols-5 gap-8">
          <div className="lg:col-span-3 space-y-6">
            <div>
              <h2 className="font-display text-xl font-bold mb-4">Delivery Address</h2>
              <div className="space-y-3">
                {addresses.map(a => (
                  <label key={a.id} className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-smooth ${selectedAddr === a.id ? 'border-primary bg-primary/5' : 'bg-card'}`}>
                    <input type="radio" name="address" checked={selectedAddr === a.id} onChange={() => setSelectedAddr(a.id)} className="mt-1 accent-amber-700" />
                    <div>
                      <p className="font-medium">{a.full_name} · {a.phone}</p>
                      <p className="text-sm text-muted-foreground">{a.address_line}, {a.city}, {a.state} - {a.pin_code}</p>
                    </div>
                  </label>
                ))}
              </div>
              {showNew ? (
                <div className="mt-4 rounded-xl border p-4 space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <Input placeholder="Full name" value={newAddr.full_name} onChange={e => setNewAddr(p => ({ ...p, full_name: e.target.value }))} />
                    <Input placeholder="Phone" value={newAddr.phone} onChange={e => setNewAddr(p => ({ ...p, phone: e.target.value }))} />
                  </div>
                  <Input placeholder="Address" value={newAddr.address_line} onChange={e => setNewAddr(p => ({ ...p, address_line: e.target.value }))} />
                  <div className="grid grid-cols-3 gap-3">
                    <Input placeholder="PIN" value={newAddr.pin_code} onChange={e => setNewAddr(p => ({ ...p, pin_code: e.target.value }))} />
                    <Input placeholder="City" value={newAddr.city} onChange={e => setNewAddr(p => ({ ...p, city: e.target.value }))} />
                    <Input placeholder="State" value={newAddr.state} onChange={e => setNewAddr(p => ({ ...p, state: e.target.value }))} />
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" onClick={handleAddAddress}>Save</Button>
                    <Button size="sm" variant="outline" onClick={() => setShowNew(false)}>Cancel</Button>
                  </div>
                </div>
              ) : (
                <Button variant="outline" size="sm" className="mt-3" onClick={() => setShowNew(true)}>+ Add New Address</Button>
              )}
            </div>

            {matchedPin && (
              <div className="rounded-xl border bg-card p-4">
                <h3 className="font-medium mb-2">Delivery Type</h3>
                <p className="text-sm text-muted-foreground">
                  {matchedPin.delivery_type === 'home' ? '🏠 Home Delivery available for ' : '🚌 RTC Cargo Pickup for '}
                  {matchedPin.city}
                </p>
              </div>
            )}
            {selectedAddress && !matchedPin && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-4">
                <p className="text-sm text-amber-800">⚠️ PIN code {selectedAddress.pin_code} may not be serviceable. Please contact us to confirm delivery availability.</p>
              </div>
            )}
          </div>

          <div className="lg:col-span-2">
            <div className="rounded-xl bg-card border p-6 sticky top-24">
              <h3 className="font-display text-lg font-bold mb-4">Order Summary</h3>
              <div className="space-y-2 mb-4">
                {items.map(i => (
                  <div key={i.product.id} className="flex justify-between text-sm">
                    <span className="text-muted-foreground">{i.product.name} × {i.quantity}</span>
                    <span>{formatCurrency(i.product.price * i.quantity)}</span>
                  </div>
                ))}
              </div>
              <div className="border-t pt-4 flex justify-between font-bold text-lg mb-4">
                <span>Total</span>
                <span className="text-primary">{formatCurrency(total)}</span>
              </div>
              <Button className="w-full" size="lg" onClick={handlePlaceOrder} disabled={!selectedAddr || placing}>
                {placing ? 'Placing Order...' : 'Place Order'}
              </Button>
              <p className="text-xs text-muted-foreground text-center mt-3">Status will be set to <strong>pending</strong>. We'll confirm your order shortly.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
