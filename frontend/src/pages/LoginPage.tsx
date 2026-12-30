import {
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
  Sparkles,
  Store,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react'
import { useState } from 'react'
import { VerifiedBadge } from '../components/VerifiedBadge'
import { useApp } from '../context/useApp'

interface DemoPreset {
  label: string
  role: string
  email: string
  password: string
  accent: 'green' | 'gold' | 'dark' | 'neutral'
}

const DEMO_PRESETS: DemoPreset[] = [
  {
    label: 'Demo Admin',
    role: 'Owner Console',
    email: 'admin@trustmarket.bd',
    password: 'admin123',
    accent: 'dark',
  },
  {
    label: 'Demo Seller',
    role: 'Verified Shop',
    email: 'seller@trustmarket.bd',
    password: 'seller123',
    accent: 'gold',
  },
  {
    label: 'Demo Buyer',
    role: 'Verified Buyer',
    email: 'buyer@trustmarket.bd',
    password: 'buyer123',
    accent: 'green',
  },
  {
    label: 'Demo Client',
    role: 'Unverified New',
    email: 'client@trustmarket.bd',
    password: 'client123',
    accent: 'neutral',
  },
]

export function LoginPage() {
  const { login, registerAccount } = useApp()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('buyer@trustmarket.bd')
  const [password, setPassword] = useState('buyer123')
  const [showPass, setShowPass] = useState(false)
  const [error, setError] = useState('')
  const [highlighted, setHighlighted] = useState<string>('')

  // Register fields
  const [regName, setRegName] = useState('')
  const [regPhone, setRegPhone] = useState('+880 17')
  const [regCity, setRegCity] = useState('Dhaka')
  const [regRole, setRegRole] = useState<'client' | 'buyer' | 'seller'>('client')

  const handleAutofill = (preset: DemoPreset) => {
    setMode('login')
    setEmail(preset.email)
    setPassword(preset.password)
    setError('')
    setHighlighted(preset.email)
    window.setTimeout(() => setHighlighted(''), 900)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (mode === 'login') {
      const res = login(email, password)
      if (!res.ok) setError(res.error ?? 'Could not sign in.')
    } else {
      if (!regName.trim() || !email.trim() || password.length < 4) {
        setError('Please enter your name, email, and a password (min 4 characters).')
        return
      }
      const res = registerAccount({
        name: regName,
        email,
        phone: regPhone,
        city: regCity,
        password,
        role: regRole,
      })
      if (!res.ok) setError(res.error ?? 'Could not register account.')
    }
  }

  return (
    <section className="auth-screen">
      <div className="container" style={{ display: 'flex', justifyContent: 'center' }}>
        <div className="auth-card">
          {/* LEFT: Animated Emerald Brand Visual Panel */}
          <div className="auth-visual">
            <div className="auth-visual-grid" aria-hidden="true" />
            <div style={{ position: 'relative', zIndex: 2 }}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 7,
                  padding: '6px 12px',
                  borderRadius: 99,
                  background: 'rgba(255,255,255,0.12)',
                  border: '1px solid rgba(167,243,208,0.35)',
                  color: '#D1FAE5',
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  marginBottom: 20,
                }}
              >
                <Sparkles size={13} /> Trust Before Transaction
              </span>

              <h2 style={{ color: '#fff', fontSize: 'clamp(1.55rem, 2.5vw, 2.05rem)', marginBottom: 12, lineHeight: 1.15 }}>
                One Portal for Verified Buyers, Sellers &amp; Platform Admins.
              </h2>
              <p style={{ color: 'rgba(209,250,229,0.84)', fontSize: '0.9rem', lineHeight: 1.6, marginBottom: 26 }}>
                Sign in securely to access your personal escrow dashboard, live identity verification, seller storefront tools, or owner oversight console.
              </p>

              {/* Floating Mini Trust Ecosystem Animation */}
              <div className="auth-float-stack">
                <div className="auth-float-card">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div className="auth-float-icon"><UserCheck size={18} /></div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.86rem', color: '#fff', display: 'flex', alignItems: 'center', gap: 5 }}>
                        Verified Buyer <VerifiedBadge size={14} variant="buyer" />
                      </div>
                      <div style={{ fontSize: '0.73rem', color: 'rgba(209,250,229,0.75)' }}>48h inspection slot before release</div>
                    </div>
                  </div>
                </div>

                <div className="auth-float-card delay-1">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div className="auth-float-icon gold"><Store size={18} /></div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.86rem', color: '#fff', display: 'flex', alignItems: 'center', gap: 5 }}>
                        Verified Seller <VerifiedBadge size={14} variant="seller" />
                      </div>
                      <div style={{ fontSize: '0.73rem', color: 'rgba(209,250,229,0.75)' }}>Extra shop step &amp; guaranteed payout</div>
                    </div>
                  </div>
                </div>

                <div className="auth-float-card delay-2">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div className="auth-float-icon"><ShieldCheck size={18} /></div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.86rem', color: '#fff' }}>
                        Owner / Admin Oversight
                      </div>
                      <div style={{ fontSize: '0.73rem', color: 'rgba(209,250,229,0.75)' }}>Live active users, KYC &amp; dispute desk</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div style={{ position: 'relative', zIndex: 2, fontSize: '0.76rem', color: 'rgba(209,250,229,0.68)', display: 'flex', alignItems: 'center', gap: 6, marginTop: 24 }}>
              <Lock size={13} /> AES-256 encrypted identity vault · UN SDG 8 aligned
            </div>
          </div>

          {/* RIGHT: Clean Login / Register Form */}
          <div className="auth-form-pane">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
              <div>
                <h1 style={{ fontSize: '1.55rem', marginBottom: 4 }}>
                  {mode === 'login' ? 'Sign in to TrustMarket' : 'Create Your Account'}
                </h1>
                <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  {mode === 'login'
                    ? 'Enter your credentials or click a demo account below.'
                    : 'Register as a Client, Buyer, or Seller to get started.'}
                </p>
              </div>
            </div>

            <div className="tabs" style={{ marginBottom: 18, width: '100%' }}>
              <button
                type="button"
                className={`tab-btn ${mode === 'login' ? 'active' : ''}`}
                style={{ flex: 1, justifyContent: 'center' }}
                onClick={() => {
                  setMode('login')
                  setError('')
                }}
              >
                <KeyRound size={14} /> Login
              </button>
              <button
                type="button"
                className={`tab-btn ${mode === 'register' ? 'active' : ''}`}
                style={{ flex: 1, justifyContent: 'center' }}
                onClick={() => {
                  setMode('register')
                  setError('')
                }}
              >
                <UserPlus size={14} /> Register
              </button>
            </div>

            <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 13 }}>
              {mode === 'register' && (
                <>
                  <div className="field">
                    <label htmlFor="auth-name">Full Name</label>
                    <input
                      id="auth-name"
                      className="input"
                      placeholder="e.g., Fahim Rahman"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="grid-2" style={{ gap: 10 }}>
                    <div className="field">
                      <label htmlFor="auth-phone">Phone</label>
                      <input
                        id="auth-phone"
                        className="input"
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="auth-city">City</label>
                      <select
                        id="auth-city"
                        className="select"
                        value={regCity}
                        onChange={(e) => setRegCity(e.target.value)}
                      >
                        {['Dhaka', 'Chattogram', 'Sylhet', 'Rajshahi', 'Khulna', 'Barishal', 'Rangpur'].map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="field">
                    <label htmlFor="auth-role">Account Intent</label>
                    <select
                      id="auth-role"
                      className="select"
                      value={regRole}
                      onChange={(e) => setRegRole(e.target.value as 'client' | 'buyer' | 'seller')}
                    >
                      <option value="client">Client (Browse &amp; Verify Later)</option>
                      <option value="buyer">Buyer (Escrow Purchasing)</option>
                      <option value="seller">Seller (Requires Extra Shop Verification)</option>
                    </select>
                  </div>
                </>
              )}

              <div className="field">
                <label htmlFor="auth-email">Email Address</label>
                <input
                  id="auth-email"
                  type="email"
                  className={`input ${highlighted ? 'input-flash' : ''}`}
                  placeholder="you@trustmarket.bd"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="auth-pass">Password</label>
                <div style={{ position: 'relative' }}>
                  <input
                    id="auth-pass"
                    type={showPass ? 'text' : 'password'}
                    className={`input ${highlighted ? 'input-flash' : ''}`}
                    style={{ paddingRight: 42 }}
                    placeholder="Enter password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    aria-label={showPass ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPass((s) => !s)}
                    style={{
                      position: 'absolute',
                      right: 10,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      color: 'var(--text-muted)',
                      display: 'grid',
                      placeItems: 'center',
                    }}
                  >
                    {showPass ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="pill pill-danger" style={{ borderRadius: 10, padding: '8px 12px', whiteSpace: 'normal' }}>
                  {error}
                </div>
              )}

              <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%', marginTop: 4 }}>
                {mode === 'login' ? 'Sign In securely →' : 'Create Account & Continue →'}
              </button>
            </form>

            {/* Quick Dev / Hackathon Demo Auto-Fill */}
            <div style={{ marginTop: 22, paddingTop: 18, borderTop: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 10 }}>
                <Users size={13} /> Quick Demo Auto-Fill (Dev Mode)
              </div>
              <div className="demo-grid">
                {DEMO_PRESETS.map((preset) => (
                  <button
                    key={preset.email}
                    type="button"
                    className={`demo-fill-btn demo-${preset.accent}`}
                    onClick={() => handleAutofill(preset)}
                  >
                    <strong>{preset.label}</strong>
                    <span>{preset.role}</span>
                  </button>
                ))}
              </div>
              <p style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginTop: 8 }}>
                Clicking any demo button autofills its email &amp; password above so you can test each portal quickly.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
