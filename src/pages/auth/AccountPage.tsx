import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { useAuth } from '@/hooks/useAuth'
import { formatCurrency, formatDate } from '@/lib/utils'
import { toast } from 'sonner'
import { User, MapPin, Package, Plus, Trash2, Star } from 'lucide-react'
import type { Profile, Address, Order } from '@/types'
import { apiGet, apiPost, apiPatch, apiDelete } from '@/lib/api'

const statusColor: Record<string, 'default' | 'warning' | 'success' | 'secondary'> = {
  pending: 'warning', confirmed: 'default', preparing: 'secondary', dispatched: 'default', delivered: 'success',
}

export default function AccountPage() {
  const { user, loading: authLoading, signOut } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState<'profile' | 'addresses' | 'orders'>('profile')
  const [editName, setEditName] = useState('')
  const [editPhone, setEditPhone] = useState('')
  const [showAddForm, setShowAddForm] = useState(false)
  const [newAddr, setNewAddr] = useState({ full_name: '', phone: '', address_line: '', pin_code: '', city: '', state: 'Andhra Pradesh' })

  useEffect(() => { if (!authLoading && !user) navigate('/auth') }, [user, authLoading, navigate])

  const { data: profile } = useQuery({
    queryKey: ['profile', user?.id],
    queryFn: async () => {
      const { user: u } = await apiGet('/auth/me')
      return u as Profile
    },
    enabled: !!user,
  })

  useEffect(() => {
    if (profile) { setEditName(profile.name || ''); setEditPhone(profile.phone || '') }
    else if (user) { setEditName(user.name || ''); setEditPhone(user.phone || '') }
  }, [profile, user])

  const { data: addresses = [] } = useQuery({
    queryKey: ['addresses', user?.id],
    queryFn: async () => {
      const data = await apiGet<Address[]>('/auth/addresses')
      return data
    },
    enabled: !!user,
  })

  const { data: orders = [] } = useQuery({
    queryKey: ['orders', user?.id],
    queryFn: async () => {
      const data = await apiGet<Order[]>('/orders/my-orders')
      return data
    },
    enabled: !!user,
  })

  const updateProfile = useMutation({
    mutationFn: async () => {
      await apiPatch('/auth/profile', { name: editName, phone: editPhone })
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['profile'] }); toast.success('Profile updated') },
  })

  const addAddress = useMutation({
    mutationFn: async () => {
      await apiPost('/auth/addresses', { ...newAddr, is_primary: addresses.length === 0 })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['addresses'] })
      setShowAddForm(false)
      setNewAddr({ full_name: '', phone: '', address_line: '', pin_code: '', city: '', state: 'Andhra Pradesh' })
      toast.success('Address added')
    },
  })

  const deleteAddress = useMutation({
    mutationFn: async (id: string) => { await apiDelete(`/auth/addresses/${id}`) },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['addresses'] }); toast.success('Address deleted') },
  })

  if (authLoading) return <div className="py-20 text-center text-muted-foreground">Loading...</div>
  if (!user) return null

  const tabs = [
    { key: 'profile' as const, label: 'Profile', icon: User },
    { key: 'addresses' as const, label: 'Addresses', icon: MapPin },
    { key: 'orders' as const, label: 'Orders', icon: Package },
  ]

  return (
    <div className="py-16">
      <div className="container max-w-3xl">
        <h1 className="font-display text-3xl font-bold mb-8">My Account</h1>
        <div className="flex gap-2 mb-8 border-b">
          {tabs.map(t => (
            <button key={t.key} onClick={() => setActiveTab(t.key)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-smooth ${activeTab === t.key ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}>
              <t.icon className="h-4 w-4" />{t.label}
            </button>
          ))}
        </div>

        {activeTab === 'profile' && (
          <div className="rounded-xl bg-card border p-6 space-y-4">
            <p className="text-sm text-muted-foreground">Email: {user.email}</p>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Name</label>
              <Input value={editName} onChange={e => setEditName(e.target.value)} />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Phone</label>
              <Input value={editPhone} onChange={e => setEditPhone(e.target.value)} placeholder="10-digit phone" />
            </div>
            <Button onClick={() => updateProfile.mutate()} disabled={updateProfile.isPending}>
              {updateProfile.isPending ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        )}

        {activeTab === 'addresses' && (
          <div className="space-y-4">
            {addresses.map((a: any) => (
              <div key={a.id} className="rounded-xl bg-card border p-4 flex justify-between items-start">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium">{a.full_name}</span>
                    {a.is_primary && <Badge variant="outline" className="text-[10px]"><Star className="h-3 w-3 mr-1" />Primary</Badge>}
                  </div>
                  <p className="text-sm text-muted-foreground">{a.address_line}</p>
                  <p className="text-sm text-muted-foreground">{a.city}, {a.state} - {a.pin_code}</p>
                  <p className="text-sm text-muted-foreground">{a.phone}</p>
                </div>
                <button onClick={() => deleteAddress.mutate(a.id)} className="text-muted-foreground hover:text-destructive p-1"><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
            {showAddForm ? (
              <div className="rounded-xl bg-card border p-6 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <Input placeholder="Full name" value={newAddr.full_name} onChange={e => setNewAddr(p => ({ ...p, full_name: e.target.value }))} />
                  <Input placeholder="Phone" value={newAddr.phone} onChange={e => setNewAddr(p => ({ ...p, phone: e.target.value }))} />
                </div>
                <Input placeholder="Address line" value={newAddr.address_line} onChange={e => setNewAddr(p => ({ ...p, address_line: e.target.value }))} />
                <div className="grid grid-cols-3 gap-3">
                  <Input placeholder="PIN code" value={newAddr.pin_code} onChange={e => setNewAddr(p => ({ ...p, pin_code: e.target.value }))} />
                  <Input placeholder="City" value={newAddr.city} onChange={e => setNewAddr(p => ({ ...p, city: e.target.value }))} />
                  <Input placeholder="State" value={newAddr.state} onChange={e => setNewAddr(p => ({ ...p, state: e.target.value }))} />
                </div>
                <div className="flex gap-2">
                  <Button onClick={() => addAddress.mutate()} disabled={addAddress.isPending}>Save Address</Button>
                  <Button variant="outline" onClick={() => setShowAddForm(false)}>Cancel</Button>
                </div>
              </div>
            ) : (
              <Button variant="outline" onClick={() => setShowAddForm(true)}><Plus className="h-4 w-4 mr-2" />Add Address</Button>
            )}
          </div>
        )}

        {activeTab === 'orders' && (
          <div className="space-y-4">
            {orders.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">No orders yet.</p>
            ) : orders.map((o: any) => (
              <div key={o.id} className="rounded-xl bg-card border p-4">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <p className="font-medium text-sm">Order #{o.id.slice(0, 8)}</p>
                    <p className="text-xs text-muted-foreground">{formatDate(o.created_at)}</p>
                  </div>
                  <div className="text-right">
                    <Badge variant={statusColor[o.status] || 'default'}>{o.status}</Badge>
                    <p className="text-sm font-bold text-primary mt-1">{formatCurrency(o.total_amount)}</p>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">{o.ship_address_line}, {o.ship_city} - {o.ship_pin_code}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
