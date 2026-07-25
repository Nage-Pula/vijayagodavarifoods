import { useState, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { formatCurrency, formatDate } from '@/lib/utils'
import { toast } from 'sonner'
import { Search, Globe, MessageCircle, Phone, Layers } from 'lucide-react'
import type { Order } from '@/types'
import { apiGet, apiPatch } from '@/lib/api'

const statusColor: Record<string, 'warning' | 'default' | 'secondary' | 'success' | 'destructive'> = {
  pending: 'warning', confirmed: 'default', preparing: 'secondary', dispatched: 'default', delivered: 'success', cancelled: 'destructive'
}
const statusFlow = ['pending', 'confirmed', 'preparing', 'dispatched', 'delivered', 'cancelled']

export default function AdminOrders() {
  const [searchParams, setSearchParams] = useSearchParams()
  const queryClient = useQueryClient()
  
  const [dateFilter, setDateFilter] = useState<'today' | 'yesterday' | '7days' | '30days' | 'all'>('all')
  const [pinFilter, setPinFilter] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const sourceFilter = searchParams.get('source') || 'all'
  const statusFilter = searchParams.get('status') || 'all'

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['admin-orders', dateFilter, sourceFilter, statusFilter, pinFilter, searchQuery],
    queryFn: async () => {
      let url = `/orders?date=${dateFilter === 'all' ? '' : dateFilter}`
      if (statusFilter !== 'all') url += `&status=${statusFilter}`
      if (sourceFilter !== 'all') url += `&source=${sourceFilter}`
      if (pinFilter) url += `&pin=${encodeURIComponent(pinFilter)}`
      if (searchQuery) url += `&search=${encodeURIComponent(searchQuery)}`
      const data = await apiGet<Order[]>(url)
      return data
    },
  })

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      await apiPatch(`/orders/${id}/status`, { status })
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin-orders'] }); toast.success('Status updated') },
  })

  const handleSourceTab = (s: string) => {
    const next = new URLSearchParams(searchParams)
    if (s === 'all') next.delete('source')
    else next.set('source', s)
    setSearchParams(next)
  }

  const handleStatusFilter = (s: string) => {
    const next = new URLSearchParams(searchParams)
    if (s === 'all') next.delete('status')
    else next.set('status', s)
    setSearchParams(next)
  }

  const counts = useMemo(() => {
    const c = { all: orders.length, website: 0, whatsapp: 0, call_center: 0 }
    orders.forEach((o: any) => {
      if (o.source in c) c[o.source as keyof typeof c]++
    })
    return c
  }, [orders])

  const filteredOrders = useMemo(() => {
    return orders.filter((o: any) => {
      if (sourceFilter !== 'all' && o.source !== sourceFilter) return false
      if (statusFilter !== 'all' && o.status !== statusFilter) return false
      if (pinFilter && !o.ship_pin_code.includes(pinFilter)) return false
      if (searchQuery) {
        const q = searchQuery.toLowerCase()
        const matchId = o.id.toLowerCase().includes(q)
        const matchName = o.ship_full_name?.toLowerCase().includes(q)
        const matchPhone = o.ship_phone?.includes(q)
        if (!matchId && !matchName && !matchPhone) return false
      }
      return true
    })
  }, [orders, sourceFilter, statusFilter, pinFilter, searchQuery])

  const sourceTabs = [
    { id: 'all', label: `All (${counts.all})`, icon: Layers },
    { id: 'website', label: `Website (${counts.website})`, icon: Globe },
    { id: 'whatsapp', label: `WhatsApp (${counts.whatsapp})`, icon: MessageCircle },
    { id: 'call_center', label: `Call (${counts.call_center})`, icon: Phone },
  ]

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="font-display text-xl font-bold">Orders</h2>
      </div>

      <div className="border-b mb-6 flex gap-2 overflow-x-auto pb-1">
        {sourceTabs.map(tab => {
          const Icon = tab.icon
          const isActive = sourceFilter === tab.id
          return (
            <button
              key={tab.id}
              onClick={() => handleSourceTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-medium border-b-2 transition-smooth whitespace-nowrap ${
                isActive ? 'border-primary text-primary font-bold' : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          )
        })}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-6 bg-card border p-4 rounded-xl">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search name, phone, order ID"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="pl-9 h-9 text-sm"
          />
        </div>

        <Select value={dateFilter} onValueChange={(v: any) => setDateFilter(v)}>
          <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Date range" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="today">Today</SelectItem>
            <SelectItem value="yesterday">Yesterday</SelectItem>
            <SelectItem value="last7">Last 7 days</SelectItem>
            <SelectItem value="last30">Last 30 days</SelectItem>
            <SelectItem value="all">All time</SelectItem>
          </SelectContent>
        </Select>

        <Select value={statusFilter} onValueChange={handleStatusFilter}>
          <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="pending">pending</SelectItem>
            <SelectItem value="confirmed">confirmed</SelectItem>
            <SelectItem value="preparing">preparing</SelectItem>
            <SelectItem value="dispatched">dispatched</SelectItem>
            <SelectItem value="delivered">delivered</SelectItem>
            <SelectItem value="cancelled">cancelled</SelectItem>
          </SelectContent>
        </Select>

        <Input
          placeholder="PIN code"
          value={pinFilter}
          onChange={e => setPinFilter(e.target.value)}
          className="h-9 text-sm"
        />
      </div>

      <div className="flex items-center justify-between mb-4 text-sm text-muted-foreground">
        <span>{filteredOrders.length} {filteredOrders.length === 1 ? 'order' : 'orders'}</span>
      </div>

      {isLoading ? <p className="text-muted-foreground py-8 text-center">Loading orders...</p> : filteredOrders.length === 0 ? (
        <div className="text-center py-12 rounded-xl border bg-card">
          <p className="text-muted-foreground">No orders match these filters.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((o: any) => (
            <div key={o.id} className="rounded-xl bg-card border p-4 hover:shadow-sm transition-smooth">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-sm">#{o.id.slice(0, 8)}</span>
                    <Badge variant="outline" className="text-[11px] font-normal capitalize">
                      {o.source === 'website' && <Globe className="h-3 w-3 mr-1 inline" />}
                      {o.source === 'whatsapp' && <MessageCircle className="h-3 w-3 mr-1 inline text-green-600" />}
                      {o.source === 'call_center' && <Phone className="h-3 w-3 mr-1 inline text-blue-600" />}
                      {o.source}
                    </Badge>
                  </div>
                  <p className="font-semibold text-foreground">{o.ship_full_name} · <a href={`tel:${o.ship_phone}`} className="hover:underline text-muted-foreground font-normal">{o.ship_phone}</a></p>
                  <p className="text-sm text-muted-foreground">{o.ship_address_line}, {o.ship_city} - <span className="font-mono">{o.ship_pin_code}</span></p>
                  <p className="text-xs text-muted-foreground">{formatDate(o.created_at)} · Delivery: <strong className="uppercase text-foreground">{o.delivery_type}</strong></p>
                </div>
                <div className="flex flex-col sm:flex-row items-end sm:items-center gap-3 shrink-0">
                  <span className="font-bold text-lg text-primary">{formatCurrency(o.total_amount)}</span>
                  <Badge variant={statusColor[o.status] || 'default'} className="capitalize">{o.status}</Badge>
                  <Select value={o.status} onValueChange={status => updateStatus.mutate({ id: o.id, status })}>
                    <SelectTrigger className="w-32 h-8 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {statusFlow.map(s => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
