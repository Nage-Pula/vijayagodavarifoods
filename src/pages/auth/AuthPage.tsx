import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/hooks/useAuth'
import { apiPost } from '@/lib/api'
import { toast } from 'sonner'
import { Mail, ArrowLeft, Fish } from 'lucide-react'

type Tab = 'login' | 'signup'
type SignupStep = 'form' | 'otp'

// ── OTP box component ──────────────────────────────────────────────────────────
function OtpInput({
  value,
  onChange,
  onKeyDown,
  onPaste,
  inputRef,
}: {
  value: string
  onChange: (v: string) => void
  onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void
  onPaste: (e: React.ClipboardEvent<HTMLInputElement>) => void
  inputRef: (el: HTMLInputElement | null) => void
}) {
  return (
    <input
      ref={inputRef}
      type="text"
      inputMode="numeric"
      maxLength={1}
      value={value}
      onChange={e => onChange(e.target.value.replace(/\D/g, '').slice(-1))}
      onKeyDown={onKeyDown}
      onPaste={onPaste}
      className="h-16 w-14 rounded-xl border-2 border-border bg-card text-center text-3xl font-bold text-foreground shadow-sm transition-all duration-150 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 md:h-20 md:w-16"
      autoComplete="one-time-code"
    />
  )
}

export default function AuthPage() {
  const [tab, setTab] = useState<Tab>('login')
  const [step, setStep] = useState<SignupStep>('form')

  // Login fields
  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')

  // Signup fields
  const [name, setName] = useState('')
  const [signupEmail, setSignupEmail] = useState('')
  const [mobile, setMobile] = useState('')
  const [signupPassword, setSignupPassword] = useState('')

  // OTP state
  const [otp, setOtp] = useState(['', '', '', ''])
  const [pendingEmail, setPendingEmail] = useState('')
  const [resendCooldown, setResendCooldown] = useState(0)

  const [loading, setLoading] = useState(false)
  const otpRefs = useRef<(HTMLInputElement | null)[]>([])
  const { user, signIn, loginWithToken } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (user) navigate('/account')
  }, [user, navigate])

  // Cooldown timer for resend
  useEffect(() => {
    if (resendCooldown <= 0) return
    const t = setTimeout(() => setResendCooldown(c => c - 1), 1000)
    return () => clearTimeout(t)
  }, [resendCooldown])

  // Auto-focus first OTP box when step changes to otp
  useEffect(() => {
    if (step === 'otp') {
      setTimeout(() => otpRefs.current[0]?.focus(), 80)
    }
  }, [step])

  // ── Login handler ────────────────────────────────────────────────────────────
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    const { error } = await signIn(loginEmail, loginPassword)
    if (error) {
      toast.error(error.message)
      setLoading(false)
      return
    }
    toast.success('Welcome back!')
    navigate('/')
    setLoading(false)
  }

  // ── Signup step 1: send OTP ──────────────────────────────────────────────────
  const handleSendOtp = async (e?: React.FormEvent) => {
    e?.preventDefault()
    if (resendCooldown > 0) return
    setLoading(true)
    try {
      await apiPost('/auth/send-otp', {
        name: name.trim(),
        email: signupEmail.trim(),
        mobile: mobile.trim(),
        password: signupPassword,
      })
      setPendingEmail(signupEmail.trim().toLowerCase())
      setOtp(['', '', '', ''])
      setStep('otp')
      setResendCooldown(60)
      toast.success('Verification code sent! Check your inbox.')
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to send code'
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  // ── Signup step 2: verify OTP ────────────────────────────────────────────────
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    const code = otp.join('')
    if (code.length < 4) {
      toast.error('Please enter all 4 digits.')
      return
    }
    setLoading(true)
    try {
      const res = await apiPost('/auth/verify-otp', { email: pendingEmail, otp: code })
      loginWithToken(res.token, res.user)
      toast.success('Account created! Welcome to Vijaya Godavari Foods.')
      navigate('/')
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Verification failed'
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  // ── OTP input handlers ───────────────────────────────────────────────────────
  const handleOtpChange = (value: string, index: number) => {
    const newOtp = [...otp]
    newOtp[index] = value
    setOtp(newOtp)
    if (value && index < 3) {
      otpRefs.current[index + 1]?.focus()
    }
    // Auto-submit when all 4 digits are filled
    if (value && index === 3) {
      const code = [...newOtp.slice(0, 3), value].join('')
      if (code.length === 4) {
        const syntheticSubmit = new Event('submit')
        // Trigger verify with the complete code
        setTimeout(async () => {
          if ([...newOtp.slice(0, 3), value].every(d => d !== '')) {
            setLoading(true)
            try {
              const res = await apiPost('/auth/verify-otp', {
                email: pendingEmail,
                otp: [...newOtp.slice(0, 3), value].join(''),
              })
              loginWithToken(res.token, res.user)
              toast.success('Account created! Welcome to Vijaya Godavari Foods.')
              navigate('/')
            } catch (err: unknown) {
              const msg = err instanceof Error ? err.message : 'Verification failed'
              toast.error(msg)
            } finally {
              setLoading(false)
            }
          }
        }, 0)
      }
    }
  }

  const handleOtpKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus()
    }
  }

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault()
    const text = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 4)
    if (text.length === 4) {
      setOtp(text.split(''))
      otpRefs.current[3]?.focus()
    }
  }

  const switchTab = (t: Tab) => {
    setTab(t)
    setStep('form')
    setOtp(['', '', '', ''])
  }

  return (
    <div className="py-16 md:py-24">
      <div className="container max-w-md">

        {/* Logo mark */}
        <div className="mb-8 flex flex-col items-center gap-2">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl overflow-hidden">
            <img src="/vgp.png" alt="Vijaya Godavari Foods" className="h-full w-full object-contain" />
          </div>
          <h1 className="font-display text-2xl font-bold text-foreground">
            {tab === 'login' ? 'Welcome Back' : step === 'otp' ? 'Verify Email' : 'Create Account'}
          </h1>
          <p className="text-sm text-muted-foreground">
            {tab === 'login'
              ? 'Sign in to your Vijaya Godavari Foods account'
              : step === 'otp'
              ? `We sent a code to ${pendingEmail}`
              : 'Join Vijaya Godavari Foods'}
          </p>
        </div>

        {/* Tab switcher — hidden during OTP step */}
        {step !== 'otp' && (
          <div className="mb-6 flex rounded-lg border bg-secondary/50 p-1">
            <button
              onClick={() => switchTab('login')}
              className={`flex-1 rounded-md py-2 text-sm font-medium transition-all duration-150 ${
                tab === 'login' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => switchTab('signup')}
              className={`flex-1 rounded-md py-2 text-sm font-medium transition-all duration-150 ${
                tab === 'signup' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Sign Up
            </button>
          </div>
        )}

        {/* ── LOGIN FORM ─────────────────────────────────────────────────────── */}
        {tab === 'login' && (
          <form onSubmit={handleLogin} className="space-y-4 rounded-2xl border bg-card p-6 shadow-sm">
            <div>
              <label className="mb-1.5 block text-sm font-medium">Email Address</label>
              <Input
                type="email"
                required
                autoComplete="email"
                value={loginEmail}
                onChange={e => setLoginEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Password</label>
              <Input
                type="password"
                required
                autoComplete="current-password"
                minLength={6}
                value={loginPassword}
                onChange={e => setLoginPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>
        )}

        {/* ── SIGNUP FORM (step 1) ───────────────────────────────────────────── */}
        {tab === 'signup' && step === 'form' && (
          <form onSubmit={handleSendOtp} className="space-y-4 rounded-2xl border bg-card p-6 shadow-sm">
            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Full Name <span className="text-destructive">*</span>
              </label>
              <Input
                required
                autoComplete="name"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Ravi Kumar"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Email Address <span className="text-destructive">*</span>
              </label>
              <Input
                type="email"
                required
                autoComplete="email"
                value={signupEmail}
                onChange={e => setSignupEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Mobile Number <span className="text-destructive">*</span>
              </label>
              <Input
                type="tel"
                required
                autoComplete="tel"
                value={mobile}
                onChange={e => setMobile(e.target.value)}
                placeholder="+91 98765 43210"
                minLength={10}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Password <span className="text-destructive">*</span>
              </label>
              <Input
                type="password"
                required
                autoComplete="new-password"
                minLength={6}
                value={signupPassword}
                onChange={e => setSignupPassword(e.target.value)}
                placeholder="At least 6 characters"
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Sending code...' : 'Send Verification Code'}
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              A 4-digit code will be sent to your email address.
            </p>
          </form>
        )}

        {/* ── OTP VERIFICATION (step 2) ──────────────────────────────────────── */}
        {tab === 'signup' && step === 'otp' && (
          <form onSubmit={handleVerifyOtp} className="rounded-2xl border bg-card p-6 shadow-sm">
            {/* Email indicator */}
            <div className="mb-8 flex items-center justify-center gap-3 rounded-xl bg-amber-50 px-4 py-3">
              <Mail className="h-4 w-4 shrink-0 text-amber-700" />
              <span className="break-all text-sm font-medium text-amber-900">{pendingEmail}</span>
            </div>

            {/* OTP boxes */}
            <div className="mb-6 flex justify-center gap-3">
              {otp.map((digit, i) => (
                <OtpInput
                  key={i}
                  value={digit}
                  onChange={v => handleOtpChange(v, i)}
                  onKeyDown={e => handleOtpKeyDown(e, i)}
                  onPaste={handleOtpPaste}
                  inputRef={el => { otpRefs.current[i] = el }}
                />
              ))}
            </div>

            <Button
              type="submit"
              className="w-full"
              disabled={loading || otp.join('').length < 4}
            >
              {loading ? 'Verifying...' : 'Verify & Create Account'}
            </Button>

            {/* Resend + back */}
            <div className="mt-5 flex flex-col items-center gap-3">
              <p className="text-sm text-muted-foreground">
                Didn&apos;t receive the code?{' '}
                <button
                  type="button"
                  onClick={() => handleSendOtp()}
                  disabled={resendCooldown > 0 || loading}
                  className="font-semibold text-primary disabled:cursor-not-allowed disabled:opacity-50 hover:underline"
                >
                  {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend'}
                </button>
              </p>
              <button
                type="button"
                onClick={() => setStep('form')}
                className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to form
              </button>
            </div>
          </form>
        )}

      </div>
    </div>
  )
}
