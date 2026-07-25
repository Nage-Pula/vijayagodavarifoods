import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { apiGet, apiPost, apiPatch, setToken } from '@/lib/api'
import { formatDate } from '@/lib/utils'
import { Search, KeyRound, Link2, LogIn, X } from 'lucide-react'
import { toast } from 'sonner'

interface AdminUser {
  id: string
  email: string
  name: string | null
  phone: string | null
  created_at: string
  roles: string[]
}

function roleBadgeVariant(role: string): 'destructive' | 'default' | 'secondary' {
  if (role === 'admin') return 'destructive'
  if (role === 'call_agent') return 'default'
  return 'secondary'
}

interface PasswordModalProps {
  userName: string
  onClose: () => void
  onSave: (pwd: string) => void
  isPending: boolean
}

function PasswordModal({ userName, onClose, onSave, isPending }: PasswordModalProps) {
  const [pwd, setPwd] = useState('')
  const [confirm, setConfirm] = useState('')

  function handleSave() {
    if (pwd.length < 8) { toast.error('Password must be at least 8 characters'); return }
    if (pwd !== confirm) { toast.error('Passwords do not match'); return }
    onSave(pwd)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div className="bg-background rounded-xl shadow-xl w-full max-w-sm mx-4 p-6" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display text-lg font-bold">Set password for {userName}</h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="space-y-3 mb-5">
          <Input
            type="password"
            placeholder="New password (min 8 chars)"
            value={pwd}
            onChange={e => setPwd(e.target.value)}
          />
          <Input
            type="password"
            placeholder="Confirm password"
            value={confirm}
            onChange={e => setConfirm(e.target.value)}
          />
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave} disabled={isPending}>
            {isPending ? 'Saving…' : 'Save password'}
          </Button>
        </div>
      </div>
    </div>
  )
}

export default function AdminUsers() {
  const [search, setSearch] = useState('')
  const [modalUser, setModalUser] = useState<{ id: string; label: string } | null>(null)

  const { data: users = [], isLoading } = useQuery({
    queryKey: ['admin-users'],
    queryFn: () => apiGet<AdminUser[]>('/admin/users'),
  })

  const filtered = users.filter(u =>
    u.email.toLowerCase().includes(search.toLowerCase()) ||
    (u.name ?? '').toLowerCase().includes(search.toLowerCase()) ||
    (u.phone ?? '').includes(search)
  )

  const setPasswordMutation = useMutation({
    mutationFn: ({ userId, newPassword }: { userId: string; newPassword: string }) =>
      apiPatch(`/admin/users/${userId}/password`, { newPassword }),
    onSuccess: () => { toast.success('Password updated'); setModalUser(null) },
    onError: (err: Error) => toast.error(err.message),
  })

  const resetLinkMutation = useMutation({
    mutationFn: (userId: string) => apiPost<{ link: string }>(`/admin/users/${userId}/reset-link`),
    onSuccess: (data) => {
      navigator.clipboard.writeText(data.link).catch(() => {})
      toast.success('Reset link copied — share with user via WhatsApp')
    },
    onError: (err: Error) => toast.error(err.message),
  })

  const impersonateMutation = useMutation({
    mutationFn: (userId: string) =>
      apiPost<{ token: string; user: AdminUser }>(`/admin/users/${userId}/impersonate`),
    onSuccess: (data) => {
      setToken(data.token)
      toast.success(`Logging in as ${data.user.email}…`)
      window.location.href = '/'
    },
    onError: (err: Error) => toast.error(err.message),
  })

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="font-display text-xl font-bold">Users</h2>
        <div className="relative w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search email, name or phone..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {isLoading ? (
        <p className="text-muted-foreground">Loading...</p>
      ) : (
        <div className="rounded-xl border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-secondary/50">
              <tr>
                <th className="text-left p-3 font-medium">Email</th>
                <th className="text-left p-3 font-medium">Name</th>
                <th className="text-left p-3 font-medium">Phone</th>
                <th className="text-left p-3 font-medium">Role</th>
                <th className="text-left p-3 font-medium">Joined</th>
                <th className="text-right p-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(u => (
                <tr key={u.id} className="border-t hover:bg-secondary/30 transition-smooth">
                  <td className="p-3 font-medium">{u.email}</td>
                  <td className="p-3 text-muted-foreground">{u.name ?? '—'}</td>
                  <td className="p-3 text-muted-foreground">{u.phone ?? '—'}</td>
                  <td className="p-3">
                    <div className="flex gap-1 flex-wrap">
                      {u.roles.map(r => (
                        <Badge key={r} variant={roleBadgeVariant(r)} className="text-[10px] uppercase tracking-wider">
                          {r}
                        </Badge>
                      ))}
                    </div>
                  </td>
                  <td className="p-3 text-muted-foreground">{formatDate(u.created_at)}</td>
                  <td className="p-3">
                    <div className="flex justify-end gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        title="Set password"
                        onClick={() => setModalUser({ id: u.id, label: u.name ?? u.email })}
                      >
                        <KeyRound className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        title="Copy password reset link"
                        disabled={resetLinkMutation.isPending}
                        onClick={() => resetLinkMutation.mutate(u.id)}
                      >
                        <Link2 className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        title="Login as this user"
                        disabled={impersonateMutation.isPending}
                        onClick={() => impersonateMutation.mutate(u.id)}
                      >
                        <LogIn className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <p className="text-center text-muted-foreground py-8">No users found.</p>
          )}
        </div>
      )}

      {modalUser && (
        <PasswordModal
          userName={modalUser.label}
          onClose={() => setModalUser(null)}
          onSave={pwd => setPasswordMutation.mutate({ userId: modalUser.id, newPassword: pwd })}
          isPending={setPasswordMutation.isPending}
        />
      )}
    </div>
  )
}
