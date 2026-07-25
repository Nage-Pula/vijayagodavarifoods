import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { ClipboardList, IndianRupee, Clock, Globe, MessageCircle, Phone } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import type { Order } from '@/types'
import { apiGet } from '@/lib/api'

function getISTMidnight() {
  const now = new Date()
  const ist = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }))
  ist.setHours(0, 0, 0, 0)
  return new Date(ist.getTime() - (330 * 60 * 1000)).toISOString()
}

export default function AdminDashboard() {
  const todayISO = getISTMidnight()

  const { data: todayOrders = [] } = useQuery({
    queryKey: ['admin-today-orders', todayISO],
    queryFn: async () => {
      const data = await apiGet<Pick<Order, 'id' | 'total_amount' | 'status' | 'source' | 'created_at'>[]>('/orders?date=today')
      return data
    },
    refetchInterval: 30000,
  })

  const { data: pendingCount = 0 } = useQuery({
    queryKey: ['admin-pending-count'],
    queryFn: async () => {
      const data = await apiGet<Order[]>('/orders?status=pending')
      return data.length
    },
    refetchInterval: 30000,
  })

  const todayRevenue = todayOrders.reduce((s: number, o: any) => s + Number(o.total_amount), 0)
  const bySource = { website: 0, whatsapp: 0, call_center: 0 }
  todayOrders.forEach((o: any) => { if (o.source in bySource) bySource[o.source as keyof typeof bySource]++ })

  const cards = [
    { icon: ClipboardList, label: "Today's Orders", value: todayOrders.length, color: 'text-blue-600 bg-blue-50' },
    { icon: IndianRupee, label: "Today's Revenue", value: formatCurrency(todayRevenue), color: 'text-green-600 bg-green-50' },
    { icon: Clock, label: 'Pending Orders', value: pendingCount, color: 'text-amber-600 bg-amber-50', link: '/admin/orders?status=pending' },
    { icon: Globe, label: 'Today by Source', value: todayOrders.length, color: 'text-purple-600 bg-purple-50' },
  ]

  return (
    <div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {cards.map(c => {
          const content = (
            <>
              <div className="flex items-center gap-3 mb-3">
                <div className={`rounded-lg p-2 ${c.color}`}><c.icon className="h-5 w-5" /></div>
              </div>
              <p className="text-sm text-muted-foreground">{c.label}</p>
              <p className="text-2xl font-bold mt-1">{c.value}</p>
            </>
          )
          return c.link ? (
            <Link key={c.label} to={c.link} className="rounded-xl bg-card border p-5 hover:shadow-md transition-smooth block">
              {content}
            </Link>
          ) : (
            <div key={c.label} className="rounded-xl bg-card border p-5 hover:shadow-md transition-smooth">
              {content}
            </div>
          )
        })}
      </div>

      <div className="rounded-xl bg-card border p-6">
        <h3 className="font-display text-lg font-bold mb-4">Today by Source</h3>
        <div className="grid grid-cols-3 gap-4">
          {[
            { icon: Globe, label: 'Website', count: bySource.website, link: '/admin/orders?source=website' },
            { icon: MessageCircle, label: 'WhatsApp', count: bySource.whatsapp, link: '/admin/orders?source=whatsapp' },
            { icon: Phone, label: 'Call Center', count: bySource.call_center, link: '/admin/orders?source=call_center' },
          ].map(s => (
            <Link key={s.label} to={s.link} className="flex items-center gap-3 rounded-lg border p-4 hover:bg-secondary/50 transition-smooth">
              <div className="rounded-lg bg-secondary p-2"><s.icon className="h-4 w-4 text-muted-foreground" /></div>
              <div>
                <p className="text-sm text-muted-foreground">{s.label}</p>
                <p className="text-xl font-bold">{s.count}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
