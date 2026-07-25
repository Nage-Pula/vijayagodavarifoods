import { useState } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { apiPost } from '@/lib/api'
import { toast } from 'sonner'

export default function ResetPasswordPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const token = params.get('token') ?? ''

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  if (!token) {
    return (
      <div className="container max-w-sm py-20 text-center">
        <h1 className="font-display text-2xl font-bold mb-3">Invalid Link</h1>
        <p className="text-muted-foreground mb-6">This reset link is missing or malformed. Contact the admin for a new link.</p>
        <Button onClick={() => navigate('/auth')}>Go to Login</Button>
      </div>
    )
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (newPassword.length < 8) {
      toast.error('Password must be at least 8 characters')
      return
    }
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match')
      return
    }
    setLoading(true)
    try {
      await apiPost('/auth/reset-password', { token, newPassword })
      setDone(true)
      toast.success('Password reset successfully!')
    } catch (err: any) {
      toast.error(err.message ?? 'Reset failed')
    } finally {
      setLoading(false)
    }
  }

  if (done) {
    return (
      <div className="container max-w-sm py-20 text-center">
        <h1 className="font-display text-2xl font-bold mb-3">Password Updated</h1>
        <p className="text-muted-foreground mb-6">Your password has been changed. You can now log in with your new password.</p>
        <Button onClick={() => navigate('/auth')}>Go to Login</Button>
      </div>
    )
  }

  return (
    <div className="container max-w-sm py-20">
      <h1 className="font-display text-2xl font-bold mb-2">Set new password</h1>
      <p className="text-muted-foreground mb-6 text-sm">This link expires in 24 hours.</p>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          type="password"
          placeholder="New password (min 8 chars)"
          value={newPassword}
          onChange={e => setNewPassword(e.target.value)}
          required
        />
        <Input
          type="password"
          placeholder="Confirm new password"
          value={confirmPassword}
          onChange={e => setConfirmPassword(e.target.value)}
          required
        />
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? 'Saving…' : 'Set password'}
        </Button>
      </form>
    </div>
  )
}
