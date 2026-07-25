import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { apiGet, apiPost, apiPatch, apiDelete } from '@/lib/api'
import { toast } from 'sonner'
import { Plus, Trash2 } from 'lucide-react'
import type { PinCode } from '@/types'

export default function AdminPins() {
  const queryClient = useQueryClient()
  const [showAdd, setShowAdd] = useState(false)
  const [newPin, setNewPin] = useState<{ pin: string; city: string; state: string; delivery_type: 'home' | 'rtc' }>({ pin: '', city: '', state: 'Andhra Pradesh', delivery_type: 'home' })

  const { data: pins = [], isLoading } = useQuery({
    queryKey: ['admin-pins'],
    queryFn: async () => {
      const data = await apiGet<PinCode[]>('/pins')
      return data || []
    },
  })

  const addPin = useMutation({
    mutationFn: async () => { await apiPost('/pins', newPin) },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-pins'] })
      setShowAdd(false)
      setNewPin({ pin: '', city: '', state: 'Andhra Pradesh', delivery_type: 'home' })
      toast.success('PIN code added')
    },
    onError: (e: any) => toast.error(e.message),
  })

  const toggleActive = useMutation({
    mutationFn: async ({ id, active }: { id: string; active: boolean }) => {
      await apiPatch(`/pins/${id}`, { active })
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin-pins'] }); toast.success('Updated') },
  })

  const deletePin = useMutation({
    mutationFn: async (id: string) => { await apiDelete(`/pins/${id}`) },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin-pins'] }); toast.success('Deleted') },
  })

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="font-display text-xl font-bold">PIN Codes</h2>
        <Button size="sm" onClick={() => setShowAdd(true)}><Plus className="h-3 w-3 mr-1" />Add PIN</Button>
      </div>

      {showAdd && (
        <div className="rounded-xl border bg-card p-4 mb-6 grid grid-cols-5 gap-3 items-end">
          <div><label className="text-sm font-medium mb-1 block">PIN</label><Input value={newPin.pin} onChange={e => setNewPin(p => ({ ...p, pin: e.target.value }))} /></div>
          <div><label className="text-sm font-medium mb-1 block">City</label><Input value={newPin.city} onChange={e => setNewPin(p => ({ ...p, city: e.target.value }))} /></div>
          <div><label className="text-sm font-medium mb-1 block">State</label><Input value={newPin.state} onChange={e => setNewPin(p => ({ ...p, state: e.target.value }))} /></div>
          <div>
            <label className="text-sm font-medium mb-1 block">Delivery</label>
            <Select value={newPin.delivery_type} onValueChange={(v: 'home' | 'rtc') => setNewPin(p => ({ ...p, delivery_type: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="home">Home</SelectItem><SelectItem value="rtc">RTC</SelectItem></SelectContent>
            </Select>
          </div>
          <div className="flex gap-2">
            <Button size="sm" onClick={() => addPin.mutate()}>Save</Button>
            <Button size="sm" variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
          </div>
        </div>
      )}

      {isLoading ? <p className="text-muted-foreground">Loading...</p> : (
        <div className="rounded-xl border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-secondary/50">
              <tr>
                <th className="text-left p-3 font-medium">PIN</th>
                <th className="text-left p-3 font-medium">City</th>
                <th className="text-left p-3 font-medium">State</th>
                <th className="text-left p-3 font-medium">Delivery</th>
                <th className="text-center p-3 font-medium">Active</th>
                <th className="text-right p-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {pins.map(p => (
                <tr key={p.id} className="border-t hover:bg-secondary/30 transition-smooth">
                  <td className="p-3 font-mono font-medium">{p.pin}</td>
                  <td className="p-3 text-muted-foreground">{p.city}</td>
                  <td className="p-3 text-muted-foreground">{p.state}</td>
                  <td className="p-3"><Badge variant={p.delivery_type === 'home' ? 'success' : 'secondary'}>{p.delivery_type}</Badge></td>
                  <td className="p-3 text-center">
                    <Button size="sm" variant={p.active ? 'default' : 'outline'} onClick={() => toggleActive.mutate({ id: p.id, active: !p.active })}>
                      {p.active ? 'Active' : 'Inactive'}
                    </Button>
                  </td>
                  <td className="p-3 text-right">
                    <button onClick={() => deletePin.mutate(p.id)} className="text-muted-foreground hover:text-destructive p-1"><Trash2 className="h-4 w-4" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
