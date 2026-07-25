import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { apiGet, apiPost, apiDelete } from '@/lib/api'
import { formatDate } from '@/lib/utils'
import { toast } from 'sonner'
import { Shield, UserCheck, Trash2, UserPlus } from 'lucide-react'
import type { StaffMember } from '@/types'

export default function AdminAgents() {
  const queryClient = useQueryClient()
  const [email, setEmail] = useState('')
  const [granting, setGranting] = useState(false)

  const { data: staff = [], isLoading } = useQuery({
    queryKey: ['admin-staff'],
    queryFn: async () => {
      const data = await apiGet<StaffMember[]>('/agents')
      return data || []
    },
  })

  const superAdmins = staff.filter(s => s.role === 'admin')
  const callAgents = staff.filter(s => s.role === 'call_agent')

  const grantAgent = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email) return
    setGranting(true)
    try {
      await apiPost('/agents/grant', { email, role: 'call_agent' })
      toast.success('Agent access granted!')
      queryClient.invalidateQueries({ queryKey: ['admin-staff'] })
      setEmail('')
    } catch (err: any) {
      toast.error(err.message || 'Error granting role')
    } finally {
      setGranting(false)
    }
  }

  const revokeRole = useMutation({
    mutationFn: async (userId: string) => {
      await apiDelete(`/agents/${userId}`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-staff'] })
      toast.success('Access revoked')
    },
  })

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h2 className="font-display text-2xl font-bold mb-2">Manage Agents</h2>
        <p className="text-sm text-muted-foreground">
          Invite team members as Call Agents. They must sign up at <code className="bg-secondary px-1.5 py-0.5 rounded text-foreground font-mono">/auth</code> first; then enter their email below to grant access.
        </p>
      </div>

      <form onSubmit={grantAgent} className="rounded-xl bg-card border p-5 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <label className="text-sm font-medium mb-1.5 block">Agent's email</label>
            <Input
              type="email"
              required
              placeholder="agent@vijayagodavarifoods.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="h-10"
            />
          </div>
          <div className="sm:self-end">
            <Button type="submit" disabled={granting} className="h-10 w-full sm:w-auto">
              <UserPlus className="h-4 w-4 mr-2" />
              {granting ? 'Granting...' : 'Grant Call Agent'}
            </Button>
          </div>
        </div>
        <p className="text-xs text-muted-foreground pt-1 border-t">
          Call Agents can view all orders, create new call-center orders, and update status / payment on call-center orders only. They cannot manage products, PINs, or other agents.
        </p>
      </form>

      {isLoading ? (
        <p className="text-center text-muted-foreground py-8">Loading team members...</p>
      ) : (
        <div className="space-y-8">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <Shield className="h-5 w-5 text-primary" />
              <h3 className="font-display text-lg font-bold">Super Admins ({superAdmins.length})</h3>
            </div>
            <div className="rounded-xl border bg-card divide-y overflow-hidden">
              {superAdmins.length === 0 ? (
                <p className="p-4 text-sm text-muted-foreground">No super admins found.</p>
              ) : (
                superAdmins.map(s => (
                  <div key={s.user_id} className="p-4 flex items-center justify-between gap-4 hover:bg-secondary/30 transition-smooth">
                    <div>
                      <p className="font-semibold text-foreground">{s.name || s.email?.split('@')[0] || 'Admin'}</p>
                      <p className="text-sm text-muted-foreground">{s.email}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">Granted {formatDate(s.granted_at)}</p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => revokeRole.mutate(s.user_id)}
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5 mr-1" />
                      Revoke
                    </Button>
                  </div>
                ))
              )}
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2 mb-4">
              <UserCheck className="h-5 w-5 text-blue-600" />
              <h3 className="font-display text-lg font-bold">Call Agents ({callAgents.length})</h3>
            </div>
            <div className="rounded-xl border bg-card divide-y overflow-hidden">
              {callAgents.length === 0 ? (
                <p className="p-6 text-sm text-muted-foreground text-center">No call agents assigned yet.</p>
              ) : (
                callAgents.map(s => (
                  <div key={s.user_id} className="p-4 flex items-center justify-between gap-4 hover:bg-secondary/30 transition-smooth">
                    <div>
                      <p className="font-semibold text-foreground">{s.name || s.email?.split('@')[0] || 'Agent'}</p>
                      <p className="text-sm text-muted-foreground">{s.email}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">Granted {formatDate(s.granted_at)}</p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => revokeRole.mutate(s.user_id)}
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5 mr-1" />
                      Revoke
                    </Button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
