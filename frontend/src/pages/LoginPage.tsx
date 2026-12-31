import {
  AlertTriangle,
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
  Zap,
} from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { useApp } from '../context/useApp'
import { API_BASE } from '../lib/api'

interface DemoPreset {
  label: string
  role: string
  email: string
  password: string
  accent: 'dark' | 'green' | 'gold' | 'yellow' | 'orange' | 'red' | 'frozen' | 'neutral' | 'pending'
}

const DEMO_PRESETS: DemoPreset[] = [
  { label: 'Nadia (Admin)', role: 'Owner · KYC & Disputes', email: 'admin@trustmarket.bd', password: 'admin123', accent: 'dark' },
  { label: 'Rafiq (Verified)', role: '0 Strikes · Score 96', email: 'rafiq@trustmarket.bd', password: 'user123', accent: 'gold' },
  { label: 'Sadia (Verified)', role: '0 Strikes · Score 94', email: 'sadia@trustmarket.bd', password: 'user123', accent: 'green' },
  { label: 'Mehedi (1 Strike)', role: 'Yellow Warning', email: 'mehedi@trustmarket.bd', password: 'user123', accent: 'yellow' },
  { label: 'QuickKeys (2 Strikes)', role: 'Orange Warning', email: 'quickkeys@example.bd', password: 'user123', accent: 'orange' },
  { label: 'Kamal (3 Strikes)', role: 'Deep Red · Test Freeze', email: 'fraudwatch@example.bd', password: 'user123', accent: 'red' },
  { label: 'FakePass (Frozen)', role: 'Blocked · Test Unfreeze', email: 'banned@example.bd', password: 'user123', accent: 'frozen' },
  { label: 'Tahmid (New)', role: 'Unverified Account', email: 'new@trustmarket.bd', password: 'user123', accent: 'neutral' },
  { label: 'Anika (Pending)', role: 'KYC Pending · Gov OK', email: 'anika.t@example.bd', password: 'user123', accent: 'pending' },
]

export function LoginPage() {
  const { login, registerAccount, lang } = useApp()
  const isBn = lang === 'bn'

  const [mode, setMode] = useState<'login' | 'register' | 'otp'>('login')
  const [email, setEmail] = useState('rafiq@trustmarket.bd')
  const [password, setPassword] = useState('user123')
  const [showPass, setShowPass] = useState(false)
  const [error, setError] = useState('')
  const [flash, setFlash] = useState(false)
  const [loading, setLoading] = useState(false)
  const [autoLoginOnFill, setAutoLoginOnFill] = useState(true)

  // Register fields
  const [regName, setRegName] = useState('')
  const [regPhone, setRegPhone] = useState('')
  const [regCity, setRegCity] = useState('Dhaka')

  // 6-digit Email OTP verification state
  const [otpInput, setOtpInput] = useState('')
  const [pendingOtp, setPendingOtp] = useState<string | null>(null)
  const [otpHint, setOtpHint] = useState('')
  const [otpWarning, setOtpWarning] = useState('')
  const [emailSentOk, setEmailSentOk] = useState(false)

  const applyPreset = (p: DemoPreset) => {
    setMode('login')
    setEmail(p.email)
    setPassword(p.password)
    setError('')
    setFlash(true)
    window.setTimeout(() => setFlash(false), 700)

    if (autoLoginOnFill) {
      const res = login(p.email, p.password)
      if (!res.ok) {
        const msg = res.error ?? 'Could not sign in.'
        setError(msg)
      }
    } else {
      toast.info(`Auto-filled ${p.label} (${p.email})`)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (mode === 'login') {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        const msg = isBn ? 'সঠিক ইমেইল অ্যাড্রেস দিন।' : 'Please enter a valid email address.'
        setError(msg)
        toast.error(msg)
        return
      }
      if (password.trim().length < 4) {
        const msg = isBn ? 'আপনার পাসওয়ার্ড দিন।' : 'Please enter your password.'
        setError(msg)
        toast.error(msg)
        return
      }
      const res = login(email, password)
      if (!res.ok) {
        setError(res.error ?? 'Could not sign in.')
      }
      return
    }

    if (mode === 'register') {
      const phoneDigits = regPhone.replace(/\D/g, '')
      if (regName.trim().length < 2) {
        const msg = isBn ? 'পূর্ণ নাম লিখুন (কমপক্ষে ২ অক্ষর)।' : 'Full name is required (at least 2 characters).'
        setError(msg)
        toast.error(msg)
        return
      }
      if (!regCity.trim()) {
        const msg = isBn ? 'আপনার শহরের নাম লিখুন।' : 'Please enter your city.'
        setError(msg)
        toast.error(msg)
        return
      }
      if (phoneDigits.length < 10 || phoneDigits.length > 15) {
        const msg = isBn
          ? 'সঠিক ফোন নম্বর দিন (যেমন: 01711223344)।'
          : 'Please enter a valid phone number (e.g., 01711223344 — 10 to 15 digits).'
        setError(msg)
        toast.error(msg)
        return
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        const msg = isBn ? 'সঠিক ইমেইল অ্যাড্রেস দিন।' : 'Please enter a valid email address.'
        setError(msg)
        toast.error(msg)
        return
      }
      if (password.length < 6) {
        const msg = isBn ? 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' : 'Password must be at least 6 characters long.'
        setError(msg)
        toast.error(msg)
        return
      }

      setLoading(true)
      setOtpWarning('')
      setOtpHint('')
      setPendingOtp(null)
      setOtpInput('')
      setEmailSentOk(false)

      try {
        const resp = await fetch(`${API_BASE}/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: regName.trim(),
            email: email.trim().toLowerCase(),
            phone: regPhone.trim(),
            city: regCity.trim(),
            password,
          }),
        })
        const json = await resp.json()
        if (!resp.ok) {
          const msg = json.message || 'Could not register.'
          setError(msg)
          toast.error(msg)
          return
        }

        const delivered = Boolean(json.data?.emailSent)
        setEmailSentOk(delivered)
        setPendingOtp(json.data?.devOtp ?? null)

        if (delivered) {
          const msg = isBn
            ? `${email.trim()} এ ৬ ডিজিটের ওটিপি পাঠানো হয়েছে!`
            : `A 6-digit OTP was sent to ${email.trim()}.`
          setOtpHint(msg)
          toast.success(msg)
        } else {
          const reason =
            json.data?.emailError ||
            'Server could not send the OTP email (check RESEND_API_KEY / BREVO_API_KEY or SMTP settings).'
          setOtpWarning(reason)
          if (json.data?.devOtp) {
            setOtpHint(`Dev OTP: ${json.data.devOtp}`)
          }
          toast.warning(reason, { duration: 7000 })
        }

        // Move straight to the OTP verification screen
        setMode('otp')
      } catch {
        const demoCode = String(Math.floor(100000 + Math.random() * 900000))
        setPendingOtp(demoCode)
        setOtpWarning('Backend server unreachable. Showing offline preview OTP for UI testing.')
        setOtpHint(`Offline Demo OTP: ${demoCode}`)
        setMode('otp')
        toast.warning('Server offline — generated preview OTP for testing.')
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
      const msg = isBn ? 'সঠিক ৬ ডিজিটের সংখ্যা দিন।' : 'Enter the exact 6-digit numeric OTP code.'
      setError(msg)
      toast.error(msg)
      return
    }
    setLoading(true)
    try {
      const resp = await fetch(`${API_BASE}/auth/verify-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase(), otp: code }),
      })
      const json = await resp.json()
      if (!resp.ok) {
        const msg = json.message || 'Incorrect or expired OTP.'
        setError(msg)
        toast.error(msg)
        return
      }
      if (json.data?.accessToken) {
        localStorage.setItem('trustmarket_access_token', json.data.accessToken)
        if (json.data?.refreshToken) {
          localStorage.setItem('trustmarket_refresh_token', json.data.refreshToken)
        }
      }
      toast.success(isBn ? 'ইমেইল ভেরিফাইড! স্বাগতম।' : 'Email verified! Welcome to TrustMarket.')
      registerAccount({ name: regName, email, phone: regPhone, city: regCity, password })
    } catch {
      if (pendingOtp && code !== pendingOtp) {
        const msg = isBn ? 'ভুল ওটিপি কোড!' : 'Incorrect 6-digit OTP code.'
        setError(msg)
        toast.error(msg)
        return
      }
      toast.success(isBn ? 'ইমেইল ভেরিফাইড!' : 'Email verified!')
      registerAccount({ name: regName, email, phone: regPhone, city: regCity, password })
    } finally {
      setLoading(false)
    }
  }

  const handleResendOtp = async () => {
    setError('')
    setOtpWarning('')
    setLoading(true)
    try {
      const resp = await fetch(`${API_BASE}/auth/resend-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      })
      const json = await resp.json()
      if (!resp.ok) {
        const msg = json.message || 'Could not resend OTP.'
        setError(msg)
        toast.error(msg)
        return
      }
      if (json.data?.alreadyVerified) {
        toast.info('Email is already verified! You can sign in now.')
        setMode('login')
        return
      }
      if (json.data?.emailSent) {
        setEmailSentOk(true)
        setOtpHint(`A fresh 6-digit OTP was sent to ${email.trim()}.`)
        toast.success('Fresh 6-digit OTP sent to your email!')
      } else {
        setEmailSentOk(false)
        const reason = json.data?.emailError || 'Server could not deliver OTP email.'
        setOtpWarning(reason)
        if (json.data?.devOtp) {
          setPendingOtp(json.data.devOtp)
          setOtpHint(`New Dev OTP: ${json.data.devOtp}`)
        }
        toast.warning(reason, { duration: 7000 })
      }
    } catch {
      const demoCode = String(Math.floor(100000 + Math.random() * 900000))
      setPendingOtp(demoCode)
      setOtpHint(`New Offline OTP: ${demoCode}`)
      toast.warning('Server offline — new preview OTP generated.')
    } finally {
      setLoading(false)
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
                Every new email is verified with a 6-digit OTP before entering the platform.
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
                  <h1 style={{ fontSize: '1.45rem', marginBottom: 4 }}>
                    {isBn ? 'ইমেইল ওটিপি যাচাই করুন' : 'Enter 6-Digit OTP'}
                  </h1>
                  <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                    {isBn ? (
                      <>
                        আপনার ইমেইল <strong>{email}</strong>-এ পাঠানো ৬ ডিজিটের কোডটি নিচের বক্সে লিখুন।
                      </>
                    ) : (
                      <>
                        Enter the 6-digit verification code for <strong>{email}</strong> below to activate your account.
                      </>
                    )}
                  </p>
                </div>

                {emailSentOk && otpHint && (
                  <div className="pill pill-green" style={{ borderRadius: 10, padding: '9px 12px', whiteSpace: 'normal' }}>
                    <CheckCircle2 size={14} style={{ flexShrink: 0 }} /> {otpHint}
                  </div>
                )}

                {otpWarning && (
                  <div className="otp-warn-box">
                    <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
                    <div>
                      <strong>{isBn ? 'ইমেইল পাঠানো যায়নি' : 'OTP Email Not Delivered'}</strong>
                      <p>{otpWarning}</p>
                    </div>
                  </div>
                )}

                {!emailSentOk && otpHint && (
                  <div className="pill pill-gold" style={{ borderRadius: 10, padding: '8px 12px', whiteSpace: 'normal' }}>
                    {otpHint}
                  </div>
                )}

                <div className="field">
                  <label htmlFor="otp-code">{isBn ? '৬ ডিজিটের ওটিপি কোড' : '6-Digit OTP Code'}</label>
                  <input
                    id="otp-code"
                    className="input mono"
                    maxLength={6}
                    inputMode="numeric"
                    autoFocus
                    placeholder="• • • • • •"
                    style={{ fontSize: '1.45rem', letterSpacing: '0.4em', textAlign: 'center', fontWeight: 700, padding: '13px 12px' }}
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
                  <CheckCircle2 size={17} /> {loading ? 'Verifying...' : isBn ? 'ওটিপি যাচাই ও প্রবেশ করুন' : 'Verify & Enter Account'}
                </button>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setMode('register'); setError('') }}>
                    ← {isBn ? 'ফিরে যান' : 'Back'}
                  </button>
                  <button type="button" className="btn btn-secondary btn-sm" disabled={loading} onClick={handleResendOtp}>
                    <RefreshCcw size={14} /> {isBn ? 'পুনরায় পাঠান' : 'Resend OTP'}
                  </button>
                </div>
              </form>
            ) : (
              <>
                <h1 style={{ fontSize: '1.5rem', marginBottom: 4 }}>
                  {mode === 'login'
                    ? isBn ? 'TrustMarket-এ লগইন করুন' : 'Sign in to TrustMarket'
                    : isBn ? 'নতুন অ্যাকাউন্ট তৈরি করুন' : 'Create Unified Account'}
                </h1>
                <p style={{ fontSize: '0.83rem', color: 'var(--text-muted)', marginBottom: 16 }}>
                  {mode === 'login'
                    ? isBn ? 'একই অ্যাকাউন্ট দিয়ে ডিল রুম তৈরি ও জয়েন করুন।' : 'Use the same account to create rooms or join deals.'
                    : isBn ? 'রেজিস্টার বাটনে ক্লিক করলে আপনার ইমেইলে ৬ ডিজিটের ওটিপি চলে যাবে।' : 'Clicking Register sends a 6-digit OTP to your email.'}
                </p>

                <div className="tabs" style={{ marginBottom: 16, width: '100%' }}>
                  <button type="button" className={`tab-btn ${mode === 'login' ? 'active' : ''}`} style={{ flex: 1, justifyContent: 'center' }} onClick={() => { setMode('login'); setError('') }}>
                    <KeyRound size={14} /> {isBn ? 'লগইন' : 'Login'}
                  </button>
                  <button type="button" className={`tab-btn ${mode === 'register' ? 'active' : ''}`} style={{ flex: 1, justifyContent: 'center' }} onClick={() => { setMode('register'); setError('') }}>
                    <UserPlus size={14} /> {isBn ? 'রেজিস্টার' : 'Register'}
                  </button>
                </div>

                <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 12 }}>
                  {mode === 'register' && (
                    <>
                      <div className="field">
                        <label htmlFor="r-name">{isBn ? 'পূর্ণ নাম *' : 'Full Name *'}</label>
                        <input id="r-name" className="input" placeholder="e.g., Fahim Rahman" value={regName} onChange={(e) => setRegName(e.target.value)} minLength={2} required />
                      </div>
                      <div className="grid-2" style={{ gap: 10 }}>
                        <div className="field">
                          <label htmlFor="r-phone">{isBn ? 'ফোন নম্বর *' : 'Phone Number *'}</label>
                          <input id="r-phone" type="tel" className="input" placeholder="01711223344" value={regPhone} onChange={(e) => setRegPhone(e.target.value)} required />
                        </div>
                        <div className="field">
                          <label htmlFor="r-city">{isBn ? 'শহর *' : 'City *'}</label>
                          <input id="r-city" className="input" placeholder="Dhaka" value={regCity} onChange={(e) => setRegCity(e.target.value)} required />
                        </div>
                      </div>
                    </>
                  )}

                  <div className="field">
                    <label htmlFor="l-email">{isBn ? 'ইমেইল' : 'Email'}</label>
                    <input id="l-email" type="email" className={`input ${flash ? 'input-flash' : ''}`} value={email} onChange={(e) => setEmail(e.target.value)} required />
                  </div>

                  <div className="field">
                    <label htmlFor="l-pass">{isBn ? 'পাসওয়ার্ড' : 'Password'}</label>
                    <div style={{ position: 'relative' }}>
                      <input id="l-pass" type={showPass ? 'text' : 'password'} className={`input ${flash ? 'input-flash' : ''}`} value={password} onChange={(e) => setPassword(e.target.value)} required />
                      <button type="button" onClick={() => setShowPass((s) => !s)} aria-label="Toggle password visibility" style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-muted)' }}>
                        {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  {error && <div className="pill pill-danger" style={{ borderRadius: 10, padding: '8px 12px', whiteSpace: 'normal' }}>{error}</div>}

                  <button type="submit" className="btn btn-primary btn-lg" disabled={loading} style={{ width: '100%' }}>
                    {loading
                      ? isBn ? 'অপেক্ষা করুন...' : 'Please wait...'
                      : mode === 'login'
                        ? isBn ? 'লগইন করুন →' : 'Sign In →'
                        : isBn ? 'রেজিস্টার' : 'Register'}
                  </button>
                </form>

                <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid var(--border)' }}>
                  <div className="demo-header-row">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                      <Users size={13} /> Quick Demo Auto-Fill ({DEMO_PRESETS.length})
                    </div>
                    <button
                      type="button"
                      className={`demo-auto-toggle ${autoLoginOnFill ? 'active' : ''}`}
                      onClick={() => setAutoLoginOnFill((v) => !v)}
                      title="Toggle 1-click instant login"
                    >
                      <Zap size={11} /> {autoLoginOnFill ? '1-Click Login ON' : 'Fill Only'}
                    </button>
                  </div>
                  <div className="demo-grid demo-grid-scroll">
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
