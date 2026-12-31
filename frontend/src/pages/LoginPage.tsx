import {
  Award,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Scale,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react'
import { useState } from 'react'
import { useApp } from '../context/useApp'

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
  { label: 'Mehedi (Verified)', role: 'Score 94 · 19 Bought', email: 'mehedi@trustmarket.bd', password: 'user123', accent: 'green' },
  { label: 'Tahmid (New)', role: 'Unverified Account', email: 'new@trustmarket.bd', password: 'user123', accent: 'neutral' },
]

export function LoginPage() {
  const { login, registerAccount } = useApp()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('rafiq@trustmarket.bd')
  const [password, setPassword] = useState('user123')
  const [showPass, setShowPass] = useState(false)
  const [error, setError] = useState('')
  const [flash, setFlash] = useState(false)
  const [regName, setRegName] = useState('')
  const [regPhone, setRegPhone] = useState('+880 17')
  const [regCity, setRegCity] = useState('Dhaka')

  const applyPreset = (p: DemoPreset) => {
    setMode('login')
    setEmail(p.email)
    setPassword(p.password)
    setError('')
    setFlash(true)
    window.setTimeout(() => setFlash(false), 750)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (mode === 'login') {
      const res = login(email, password)
      if (!res.ok) setError(res.error ?? 'Could not sign in.')
    } else {
      const res = registerAccount({ name: regName, email, phone: regPhone, city: regCity, password })
      if (!res.ok) setError(res.error ?? 'Could not register.')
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
                Create or join private Deal Rooms for Tickets &amp; Digital Licenses with protected escrow, evidence disputes, and transparent reliability scores.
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
            <h1 style={{ fontSize: '1.5rem', marginBottom: 4 }}>
              {mode === 'login' ? 'Sign in to TrustMarket' : 'Create Unified Account'}
            </h1>
            <p style={{ fontSize: '0.83rem', color: 'var(--text-muted)', marginBottom: 16 }}>
              Use the same account to create rooms or join deals.
            </p>

            <div className="tabs" style={{ marginBottom: 16, width: '100%' }}>
              <button type="button" className={`tab-btn ${mode === 'login' ? 'active' : ''}`} style={{ flex: 1, justifyContent: 'center' }} onClick={() => setMode('login')}>
                <KeyRound size={14} /> Login
              </button>
              <button type="button" className={`tab-btn ${mode === 'register' ? 'active' : ''}`} style={{ flex: 1, justifyContent: 'center' }} onClick={() => setMode('register')}>
                <UserPlus size={14} /> Register
              </button>
            </div>

            <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 12 }}>
              {mode === 'register' && (
                <>
                  <div className="field">
                    <label htmlFor="r-name">Full Name</label>
                    <input id="r-name" className="input" value={regName} onChange={(e) => setRegName(e.target.value)} required />
                  </div>
                  <div className="grid-2" style={{ gap: 10 }}>
                    <div className="field">
                      <label htmlFor="r-phone">Phone</label>
                      <input id="r-phone" className="input" value={regPhone} onChange={(e) => setRegPhone(e.target.value)} />
                    </div>
                    <div className="field">
                      <label htmlFor="r-city">City</label>
                      <input id="r-city" className="input" value={regCity} onChange={(e) => setRegCity(e.target.value)} />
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

              <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%' }}>
                {mode === 'login' ? 'Sign In →' : 'Create Account →'}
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
          </div>
        </div>
      </div>
    </section>
  )
}
