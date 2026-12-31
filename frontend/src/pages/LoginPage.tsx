import {
  Award,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  MailCheck,
  RefreshCcw,
  Scale,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react'
import { useState } from 'react'
import { useApp } from '../context/useApp'
import { API_BASE } from '../lib/api'

interface DemoPreset {
  label: string
  role: string
  email: string
  password: string
  accent: 'dark' | 'green' | 'gold' | 'neutral'
}

const DEMO_PRESETS: DemoPreset[] = [
  { label: 'Demo Admin', role: 'Owner Oversight', email: 'admin@trustmarket.bd', password: 'admin123', accent: 'dark' },
  { label: 'Rafiq (Verified)', role: 'Score 96 · 38 Sold', email: 'rafiq@trustmarket.bd', password: 'user123', accent: 'gold' },
  { label: 'Mehedi (Verified)', role: '1st Strike · Yellow', email: 'mehedi@trustmarket.bd', password: 'user123', accent: 'green' },
  { label: 'Tahmid (New)', role: 'Unverified Account', email: 'new@trustmarket.bd', password: 'user123', accent: 'neutral' },
]

export function LoginPage() {
  const { login, registerAccount, showToast } = useApp()
  const [mode, setMode] = useState<'login' | 'register' | 'otp'>('login')
  const [email, setEmail] = useState('rafiq@trustmarket.bd')
  const [password, setPassword] = useState('user123')
  const [showPass, setShowPass] = useState(false)
  const [error, setError] = useState('')
  const [flash, setFlash] = useState(false)
  const [loading, setLoading] = useState(false)

  // Register fields
  const [regName, setRegName] = useState('')
  const [regPhone, setRegPhone] = useState('+880 17')
  const [regCity, setRegCity] = useState('Dhaka')

  // 6-digit Email OTP verification state
  const [otpInput, setOtpInput] = useState('')
  const [pendingOtp, setPendingOtp] = useState<string | null>(null)
  const [otpHint, setOtpHint] = useState('')

  const applyPreset = (p: DemoPreset) => {
    setMode('login')
    setEmail(p.email)
    setPassword(p.password)
    setError('')
    setFlash(true)
    window.setTimeout(() => setFlash(false), 750)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (mode === 'login') {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        setError('Please enter a valid email address.')
        return
      }
      if (password.trim().length < 4) {
        setError('Please enter your password.')
        return
      }
      const res = login(email, password)
      if (!res.ok) setError(res.error ?? 'Could not sign in.')
      return
    }

    if (mode === 'register') {
      const phoneDigits = regPhone.replace(/\D/g, '')
      if (regName.trim().length < 2) {
        setError('Full name is required (at least 2 characters).')
        return
      }
      if (!regCity.trim()) {
        setError('Please enter your city.')
        return
      }
      if (phoneDigits.length < 10 || phoneDigits.length > 15) {
        setError('Please enter a valid phone number (e.g., 01711223344 — 10 to 15 digits).')
        return
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        setError('Please enter a valid email address.')
        return
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters long.')
        return
      }
      setLoading(true)
      try {
        const resp = await fetch(`${API_BASE}/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: regName.trim(),
            email: email.trim(),
            phone: regPhone.trim(),
            city: regCity,
            password,
          }),
        })
        const json = await resp.json()
        if (!resp.ok) {
          setError(json.message || 'Could not register.')
          setLoading(false)
          return
        }
        setPendingOtp(json.data?.devOtp ?? null)
        setOtpHint(
          json.data?.emailSent
            ? `A real 6-digit OTP was sent to ${email}.`
            : `Dev SMTP preview: 6-digit OTP generated (${json.data?.devOtp ?? 'check server console'}).`,
        )
        setMode('otp')
        showToast('6-digit OTP sent to your email!')
      } catch {
        // Offline demo fallback still enforces 6-digit OTP verification!
        const demoCode = String(Math.floor(100000 + Math.random() * 900000))
        setPendingOtp(demoCode)
        setOtpHint(`Demo preview OTP: ${demoCode} (start backend SMTP to email directly).`)
        setMode('otp')
        showToast('6-digit OTP generated — verify to enter account.')
      } finally {
        setLoading(false)
      }
    }
  }

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    const code = otpInput.trim()
    if (!/^\d{6}$/.test(code)) {
      setError('Enter the exact 6-digit numeric OTP code.')
      return
    }
    setLoading(true)
    try {
      const resp = await fetch(`${API_BASE}/auth/verify-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), otp: code }),
      })
      const json = await resp.json()
      if (!resp.ok) {
        setError(json.message || 'Incorrect or expired OTP.')
        setLoading(false)
        return
      }
      if (json.data?.accessToken) {
        localStorage.setItem('trustmarket_jwt', json.data.accessToken)
      }
      registerAccount({ name: regName, email, phone: regPhone, city: regCity, password })
    } catch {
      if (pendingOtp && code !== pendingOtp) {
        setError('Incorrect 6-digit OTP code.')
        setLoading(false)
        return
      }
      registerAccount({ name: regName, email, phone: regPhone, city: regCity, password })
    } finally {
      setLoading(false)
    }
  }

  const handleResendOtp = async () => {
    setError('')
    try {
      const resp = await fetch(`${API_BASE}/auth/resend-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      })
      const json = await resp.json()
      if (json.data?.devOtp) {
        setPendingOtp(json.data.devOtp)
        setOtpHint(`New Dev OTP: ${json.data.devOtp}`)
      }
      showToast('A fresh 6-digit OTP was sent!')
    } catch {
      const demoCode = String(Math.floor(100000 + Math.random() * 900000))
      setPendingOtp(demoCode)
      setOtpHint(`New Demo OTP: ${demoCode}`)
      showToast('New OTP generated.')
    }
  }

  return (
    <section className="auth-screen">
      <div className="container" style={{ display: 'flex', justifyContent: 'center' }}>
        <div className="auth-card">
          <div className="auth-visual">
            <div className="auth-visual-grid" aria-hidden="true" />
            <div style={{ position: 'relative', zIndex: 2 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 12px', borderRadius: 99, background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(167,243,208,0.3)', color: '#D1FAE5', fontSize: '0.75rem', fontWeight: 700, marginBottom: 18 }}>
                <ShieldCheck size={13} /> Trusted Transaction Layer
              </span>
              <h2 style={{ color: '#fff', fontSize: 'clamp(1.5rem, 2.3vw, 1.95rem)', marginBottom: 12 }}>
                One Unified Account to Buy &amp; Sell Digital Deals Safely.
              </h2>
              <p style={{ color: 'rgba(209,250,229,0.82)', fontSize: '0.88rem', lineHeight: 1.6, marginBottom: 24 }}>
                Every new email is verified with a 6-digit Nodemailer OTP before entering the platform.
              </p>
              <div className="auth-float-stack">
                <div className="auth-float-card">
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center', color: '#fff', fontSize: '0.84rem', fontWeight: 600 }}>
                    <Lock size={16} color="#6EE7B7" /> A · Authorized Digital Escrow
                  </div>
                </div>
                <div className="auth-float-card delay-1">
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center', color: '#fff', fontSize: '0.84rem', fontWeight: 600 }}>
                    <Scale size={16} color="#FDE68A" /> B · Dual-Party Evidence Disputes
                  </div>
                </div>
                <div className="auth-float-card delay-2">
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center', color: '#fff', fontSize: '0.84rem', fontWeight: 600 }}>
                    <Award size={16} color="#6EE7B7" /> C · Seller Reliability Score
                  </div>
                </div>
              </div>
            </div>
            <div style={{ position: 'relative', zIndex: 2, fontSize: '0.74rem', color: 'rgba(209,250,229,0.68)', marginTop: 22 }}>
              Not a financial company · Powered by authorized payment partner
            </div>
          </div>

          <div className="auth-form-pane">
            {mode === 'otp' ? (
              <form onSubmit={handleVerifyOtp} style={{ display: 'grid', gap: 14 }}>
                <div className="icon-box" style={{ marginBottom: 0 }}>
                  <MailCheck size={22} />
                </div>
                <div>
                  <h1 style={{ fontSize: '1.45rem', marginBottom: 4 }}>Verify Your Email</h1>
                  <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                    Enter the 6-digit OTP code sent to <strong>{email}</strong>. You cannot enter your profile until verified.
                  </p>
                </div>

                {otpHint && (
                  <div className="pill pill-gold" style={{ borderRadius: 10, padding: '8px 12px', whiteSpace: 'normal' }}>
                    {otpHint}
                  </div>
                )}

                <div className="field">
                  <label htmlFor="otp-code">6-Digit OTP Code</label>
                  <input
                    id="otp-code"
                    className="input mono"
                    maxLength={6}
                    placeholder="123456"
                    style={{ fontSize: '1.35rem', letterSpacing: '0.35em', textAlign: 'center', fontWeight: 700 }}
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    required
                  />
                </div>

                {error && (
                  <div className="pill pill-danger" style={{ borderRadius: 10, padding: '8px 12px', whiteSpace: 'normal' }}>
                    {error}
                  </div>
                )}

                <button type="submit" className="btn btn-primary btn-lg" disabled={loading} style={{ width: '100%' }}>
                  <CheckCircle2 size={17} /> {loading ? 'Verifying...' : 'Verify & Enter Account'}
                </button>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setMode('register')}>
                    ← Back
                  </button>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={handleResendOtp}>
                    <RefreshCcw size={14} /> Resend OTP
                  </button>
                </div>
              </form>
            ) : (
              <>
                <h1 style={{ fontSize: '1.5rem', marginBottom: 4 }}>
                  {mode === 'login' ? 'Sign in to TrustMarket' : 'Create Unified Account'}
                </h1>
                <p style={{ fontSize: '0.83rem', color: 'var(--text-muted)', marginBottom: 16 }}>
                  {mode === 'login'
                    ? 'Use the same account to create rooms or join deals.'
                    : 'We will email a 6-digit OTP code to verify your account.'}
                </p>

                <div className="tabs" style={{ marginBottom: 16, width: '100%' }}>
                  <button type="button" className={`tab-btn ${mode === 'login' ? 'active' : ''}`} style={{ flex: 1, justifyContent: 'center' }} onClick={() => { setMode('login'); setError('') }}>
                    <KeyRound size={14} /> Login
                  </button>
                  <button type="button" className={`tab-btn ${mode === 'register' ? 'active' : ''}`} style={{ flex: 1, justifyContent: 'center' }} onClick={() => { setMode('register'); setError('') }}>
                    <UserPlus size={14} /> Register
                  </button>
                </div>

                <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 12 }}>
                  {mode === 'register' && (
                    <>
                      <div className="field">
                        <label htmlFor="r-name">Full Name *</label>
                        <input id="r-name" className="input" placeholder="e.g., Fahim Rahman" value={regName} onChange={(e) => setRegName(e.target.value)} minLength={2} required />
                      </div>
                      <div className="grid-2" style={{ gap: 10 }}>
                        <div className="field">
                          <label htmlFor="r-phone">Phone Number *</label>
                          <input id="r-phone" type="tel" className="input" placeholder="017XXXXXXXX" value={regPhone} onChange={(e) => setRegPhone(e.target.value)} required />
                        </div>
                        <div className="field">
                          <label htmlFor="r-city">City *</label>
                          <input id="r-city" className="input" placeholder="Dhaka" value={regCity} onChange={(e) => setRegCity(e.target.value)} required />
                        </div>
                      </div>
                    </>
                  )}

                  <div className="field">
                    <label htmlFor="l-email">Email</label>
                    <input id="l-email" type="email" className={`input ${flash ? 'input-flash' : ''}`} value={email} onChange={(e) => setEmail(e.target.value)} required />
                  </div>

                  <div className="field">
                    <label htmlFor="l-pass">Password</label>
                    <div style={{ position: 'relative' }}>
                      <input id="l-pass" type={showPass ? 'text' : 'password'} className={`input ${flash ? 'input-flash' : ''}`} value={password} onChange={(e) => setPassword(e.target.value)} required />
                      <button type="button" onClick={() => setShowPass((s) => !s)} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-muted)' }}>
                        {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  {error && <div className="pill pill-danger" style={{ borderRadius: 10, padding: '8px 12px', whiteSpace: 'normal' }}>{error}</div>}

                  <button type="submit" className="btn btn-primary btn-lg" disabled={loading} style={{ width: '100%' }}>
                    {loading ? 'Please wait...' : mode === 'login' ? 'Sign In →' : 'Send 6-Digit Email OTP →'}
                  </button>
                </form>

                <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.73rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>
                    <Users size={13} /> Quick Demo Auto-Fill
                  </div>
                  <div className="demo-grid">
                    {DEMO_PRESETS.map((p) => (
                      <button key={p.email} type="button" className={`demo-fill-btn demo-${p.accent}`} onClick={() => applyPreset(p)}>
                        <strong>{p.label}</strong>
                        <span>{p.role}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
