import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { formatDate } from '@/lib/utils'
import { toast } from 'sonner'
import { ArrowRight, MapPin } from 'lucide-react'
import type { Order, OrderItem } from '@/types'
import { apiGet, apiPatch } from '@/lib/api'

const nextStatus: Record<string, string> = { confirmed: 'preparing', preparing: 'dispatched', dispatched: 'delivered' }
const statusColor: Record<string, 'warning' | 'default' | 'secondary' | 'success'> = {
  confirmed: 'default', preparing: 'warning', dispatched: 'secondary', delivered: 'success',
}

export default function AdminDelivery() {
  const queryClient = useQueryClient()
  const [pipelineTab, setPipelineTab] = useState<'today' | 'ready' | 'dispatched' | 'delivered'>('today')
  const [pinFilter, setPinFilter] = useState('')
  const [cityFilter, setCityFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [groupBy, setGroupBy] = useState<'pin' | 'city' | 'none'>('pin')

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['admin-delivery', pipelineTab],
    queryFn: async () => {
      const data = await apiGet<Order[]>(`/delivery/pipeline?tab=${pipelineTab}`)
      return data || []
    },
  })

  const orderItems = useMemo(() => {
    return orders.flatMap(o => (o as any).items || []).map((i: any) => ({ order_id: i.order_id, product_name: i.product_name, quantity: i.quantity }))
  }, [orders])

  const advance = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      await apiPatch(`/orders/${id}/status`, { status })
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin-delivery'] }); toast.success('Status advanced') },
  })

  const filteredOrders = useMemo(() => {
    return orders.filter(o => {
      if (pinFilter && !o.ship_pin_code.includes(pinFilter)) return false
      if (cityFilter && !o.ship_city?.toLowerCase().includes(cityFilter.toLowerCase())) return false
      if (statusFilter !== 'all' && o.status !== statusFilter) return false
      return true
    })
  }, [orders, pinFilter, cityFilter, statusFilter])

  const grouped = useMemo(() => {
    if (groupBy === 'none') return { 'All Orders': filteredOrders }
    const map: Record<string, Order[]> = {}
    filteredOrders.forEach(o => {
      let key = 'Other'
      if (groupBy === 'pin') key = `${o.ship_pin_code} • ${o.ship_city || 'Unknown Area'}`
      if (groupBy === 'city') key = o.ship_city || 'Unknown City'
      if (!map[key]) map[key] = []
      map[key].push(o)
    })
    return map
  }, [filteredOrders, groupBy])

  const groupKeys = Object.keys(grouped)

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="font-display text-xl font-bold">Delivery Pipeline</h2>
      </div>

      <div className="border-b mb-6 flex gap-2 overflow-x-auto pb-1">
        {[
          { id: 'today', label: 'Today' },
          { id: 'ready', label: 'Ready (confirmed/preparing)' },
          { id: 'dispatched', label: 'Dispatched' },
          { id: 'delivered', label: 'Delivered' },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setPipelineTab(tab.id as any)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-smooth whitespace-nowrap ${
              pipelineTab === tab.id ? 'border-primary text-primary font-bold' : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-6 bg-card border p-4 rounded-xl">
        <Input
          placeholder="PIN code"
          value={pinFilter}
          onChange={e => setPinFilter(e.target.value)}
          className="h-9 text-sm"
        />
        <Input
          placeholder="City / Area"
          value={cityFilter}
          onChange={e => setCityFilter(e.target.value)}
          className="h-9 text-sm"
        />
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="All statuses" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="confirmed">confirmed</SelectItem>
            <SelectItem value="preparing">preparing</SelectItem>
            <SelectItem value="dispatched">dispatched</SelectItem>
            <SelectItem value="delivered">delivered</SelectItem>
          </SelectContent>
        </Select>
        <Select value={groupBy} onValueChange={(v: any) => setGroupBy(v)}>
          <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Group by" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="pin">Group by PIN</SelectItem>
            <SelectItem value="city">Group by City</SelectItem>
            <SelectItem value="none">No grouping</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center justify-between mb-6 text-sm text-muted-foreground">
        <span>{filteredOrders.length} {filteredOrders.length === 1 ? 'order' : 'orders'} • {groupKeys.length} {groupBy === 'pin' ? 'PIN' : groupBy === 'city' ? 'City' : ''} {groupKeys.length === 1 ? 'group' : 'groups'}</span>
      </div>

      {isLoading ? (
        <p className="text-center text-muted-foreground py-8">Loading delivery pipeline...</p>
      ) : filteredOrders.length === 0 ? (
        <div className="text-center py-12 rounded-xl border bg-card">
          <p className="text-muted-foreground">No active deliveries match these filters.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {groupKeys.map(key => (
            <div key={key} className="space-y-3">
              {groupBy !== 'none' && (
                <div className="flex items-center gap-2 text-base font-bold text-foreground pb-1 border-b">
                  <MapPin className="h-4 w-4 text-primary" />
                  <span>{key} ({grouped[key].length})</span>
                </div>
              )}
              <div className="space-y-3">
                {grouped[key].map(o => {
                  const items = orderItems.filter(i => i.order_id === o.id)
                  const next = nextStatus[o.status]
                  return (
                    <div key={o.id} className="rounded-xl bg-card border p-4 hover:shadow-sm transition-smooth">
                      <div className="flex flex-wrap justify-between items-start gap-3 mb-3">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-mono font-bold text-sm">#{o.id.slice(0, 8)}</span>
                            <span className="font-semibold">{o.ship_full_name}</span>
                            <span className="text-muted-foreground">· {o.ship_phone}</span>
                          </div>
                          <p className="text-sm text-muted-foreground">{o.ship_address_line}, {o.ship_city} - <span className="font-mono font-medium">{o.ship_pin_code}</span></p>
                          <p className="text-xs text-muted-foreground mt-1">{formatDate(o.created_at)} · Delivery: <strong className="uppercase">{o.delivery_type}</strong></p>
                        </div>
                        <Badge variant={statusColor[o.status] || 'default'} className="capitalize">{o.status}</Badge>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t">
                        <div className="text-sm text-muted-foreground">
                          {items.length > 0 ? items.map(i => `${i.product_name} ×${i.quantity}`).join(', ') : 'Loading items...'}
                        </div>
                        {next && (
                          <Button size="sm" onClick={() => advance.mutate({ id: o.id, status: next })}>
                            Move to {next} <ArrowRight className="h-3 w-3 ml-1" />
                          </Button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
