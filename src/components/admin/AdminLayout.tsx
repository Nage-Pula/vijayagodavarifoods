import { useEffect } from 'react'
import { Outlet, NavLink, Link, useNavigate } from 'react-router-dom'
import { LayoutDashboard, ClipboardList, Truck, Users, PlusCircle, Package, MapPin, UserCog, ArrowLeft, Shield, Settings, MousePointerClick, BarChart2, FileText, Route, TrendingDown } from 'lucide-react'
import { useUserRole } from '@/hooks/useUserRole'
import { useAuth } from '@/hooks/useAuth'
import { cn } from '@/lib/utils'

const opsItems = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/orders', label: 'Orders', icon: ClipboardList },
  { to: '/admin/delivery', label: 'Delivery', icon: Truck },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/new-order', label: 'Create Order', icon: PlusCircle },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/pins', label: 'PIN Codes', icon: MapPin },
  { to: '/admin/agents', label: 'Manage Agents', icon: UserCog },
  { to: '/admin/users', label: 'Users', icon: Shield },
  { to: '/admin/clicks', label: 'Order Clicks', icon: MousePointerClick },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
]

const analyticsItems = [
  { to: '/admin/analytics', label: 'Overview', icon: BarChart2, end: true },
  { to: '/admin/analytics/pages', label: 'Pages', icon: FileText },
  { to: '/admin/analytics/journeys', label: 'Journeys', icon: Route },
  { to: '/admin/analytics/funnel', label: 'Funnel', icon: TrendingDown },
]

export default function AdminLayout() {
  const { isAdmin, isLoading } = useUserRole()
  const { loading: authLoading } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (!authLoading && !isLoading && !isAdmin) navigate('/')
  }, [isAdmin, isLoading, authLoading, navigate])

  if (isLoading || authLoading) return <div className="py-20 text-center text-muted-foreground">Loading...</div>
  if (!isAdmin) return null

  return (
    <div>
      <div className="container py-6">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-3">
            <h1 className="font-display text-2xl font-bold">Admin Panel</h1>
            <div className="flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1">
              <Shield className="h-3.5 w-3.5 text-primary" />
              <span className="text-xs font-semibold text-primary">Super Admin</span>
            </div>
          </div>
          <Link to="/" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-smooth">
            <ArrowLeft className="h-4 w-4" />Back to store
          </Link>
        </div>
      </div>

      <div className="container pb-12">
        <div className="flex flex-col lg:flex-row gap-8">
          <nav className="lg:w-56 shrink-0">
            <div className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0">
              {opsItems.map(item => (
                <NavLink key={item.to} to={item.to} end={'end' in item ? item.end : undefined}
                  className={({ isActive }) => cn(
                    'flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-smooth whitespace-nowrap',
                    isActive ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                  )}>
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </NavLink>
              ))}
              <div className="hidden lg:block px-3 pt-3 pb-1">
                <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/60">Analytics</p>
              </div>
              {analyticsItems.map(item => (
                <NavLink key={item.to} to={item.to} end={'end' in item ? item.end : undefined}
                  className={({ isActive }) => cn(
                    'flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-smooth whitespace-nowrap',
                    isActive ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                  )}>
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </NavLink>
              ))}
            </div>
          </nav>
          <div className="flex-1 min-w-0">
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  )
}
