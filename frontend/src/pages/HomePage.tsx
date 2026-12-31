import {
  ArrowRight,
  Award,
  KeyRound,
  Loader2,
  Lock,
  Plus,
  Scale,
  ShieldCheck,
  Ticket,
} from 'lucide-react'
import { useState } from 'react'
import { HowVerifyWorks } from '../components/HowVerifyWorks'
import { VerifiedBadge } from '../components/VerifiedBadge'
import { useApp } from '../context/useApp'
import { COPY } from '../data/i18n'
import { CATEGORY_TEMPLATES } from '../data/seed'
import { useActionBusy } from '../hooks/useActionBusy'

export function HomePage() {
  const { navigate, joinRoomByCode, openRoom, isAuthenticated, lang } = useApp()
  const t = COPY[lang]
  const [code, setCode] = useState('')
  const [joinError, setJoinError] = useState('')
  const { isBusy, run } = useActionBusy()

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!code.trim()) {
      setJoinError('Enter a Deal Room ID (e.g., TM-TKT-204).')
      return
    }
    await run('join', async () => {
      const res = await joinRoomByCode(code)
      if (!res.ok) setJoinError(res.error ?? 'Room not found.')
    })
  }

  return (
    <div>
      {/* Minimal, Airy Trusted Transaction Layer Hero (Google Meet–style!) */}
      <section className="minimal-hero">
        <div className="container minimal-hero-inner">
          <div className="hero-eyebrow-clean">
            <ShieldCheck size={14} />
            {t.heroEyebrow}
          </div>

          <h1 className="minimal-hero-title">
            {t.heroTitlePre}{' '}
            <span className="accent-green">{t.heroTitleGreen}</span>{' '}
            {t.heroTitlePost}
          </h1>

          <p className="minimal-hero-sub">{t.heroSub}</p>

          {/* Google Meet–style Create / Join Bar */}
          <div className="meet-bar">
            <button
              type="button"
              className="btn btn-primary btn-lg"
              onClick={() => navigate(isAuthenticated ? 'rooms' : 'login')}
            >
              <Plus size={18} />
              {t.createRoom}
            </button>

            <form onSubmit={handleJoin} className="meet-join-form">
              <input
                className="input mono meet-join-input"
                placeholder={t.enterCodePlaceholder}
                value={code}
                onChange={(e) => {
                  setCode(e.target.value)
                  setJoinError('')
                }}
              />
              <button type="submit" className="btn btn-secondary btn-lg" disabled={isBusy('join')}>
                {isBusy('join') && <Loader2 size={16} className="spin-icon" />}
                {isBusy('join') ? 'Joining...' : t.join}
              </button>
            </form>
          </div>

          {joinError && (
            <div className="pill pill-danger" style={{ marginTop: 10 }}>
              {joinError}
            </div>
          )}

          {/* Quick Demo Room Shortcuts */}
          <div className="quick-rooms-row">
            <span>Quick demo rooms:</span>
            <button type="button" className="quick-room-chip mono" onClick={() => openRoom('TM-TKT-309')}>
              TM-TKT-309 · Open Ticket
            </button>
            <button type="button" className="quick-room-chip mono" onClick={() => navigate('login')}>
              Login as Rafiq/Mehedi for Locked Rooms
            </button>
          </div>

          {/* Ultra-Clean 4-Step Transaction Strip */}
          <div className="minimal-flow-strip">
            {[
              { n: '1', t: 'Create Room & Proposal', d: 'Seller shares unique Room ID' },
              { n: '2', t: 'Accept & Lock Terms', d: 'Both sides lock checklist' },
              { n: '3', t: 'Protected Escrow', d: 'Authorized provider holds ৳' },
              { n: '4', t: 'Verify & Release', d: 'Check items, rate or dispute' },
            ].map((item) => (
              <div key={item.n} className="minimal-flow-item">
                <span className="minimal-flow-num">{item.n}</span>
                <div>
                  <strong>{item.t}</strong>
                  <span>{item.d}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Seamless Built-In Auto-Playing "How Identity Verification Works" Animation */}
      <HowVerifyWorks />

      {/* The 3 Core Features (A, B, C) */}
      <section className="section">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">Core Platform Pillars</span>
            <h2 className="section-title">Three Features That Eliminate Digital Fraud</h2>
            <p className="section-desc">
              A minimal transaction layer between verified buyers and sellers — built specifically for high-risk, non-returnable digital handovers.
            </p>
          </div>

          <div className="grid-3">
            <div className="card card-pad">
              <div className="icon-box">
                <Lock size={21} />
              </div>
              <span className="pill pill-green" style={{ marginBottom: 10 }}>A · Digital Escrow</span>
              <h3 style={{ fontSize: '1.15rem', marginBottom: 8 }}>Protected Payment Layer</h3>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                Buyer pays → <strong>Authorized Payment Provider</strong> holds funds safely → digital ticket or license is verified → Seller receives payout. We are a trust layer, not a bank.
              </p>
            </div>

            <div className="card card-pad">
              <div className="icon-box gold">
                <Scale size={21} />
              </div>
              <span className="pill pill-gold" style={{ marginBottom: 10 }}>B · Evidence-Based Dispute</span>
              <h3 style={{ fontSize: '1.15rem', marginBottom: 8 }}>Dual-Party Proof Review</h3>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                If the buyer reports a missing or invalid item, they attach screenshots or video proof — and the <strong>seller also submits delivery proof</strong> for fair admin resolution.
              </p>
            </div>

            <div className="card card-pad">
              <div className="icon-box">
                <Award size={21} />
              </div>
              <span className="pill pill-green" style={{ marginBottom: 10 }}>C · Reliability Score</span>
              <h3 style={{ fontSize: '1.15rem', marginBottom: 8 }}>Transparent User Reputation</h3>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                Every unified account displays <strong>Successful Sales &amp; Purchases</strong>, Dispute Rate, Refund Rate, Verified Reviews, and Account Age before you lock a deal.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Supported Non-Returnable Categories */}
      <section className="section section-soft">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">Focused Categories</span>
            <h2 className="section-title">Built for Deals That Cannot Be Returned</h2>
            <p className="section-desc">
              No generic e-commerce clutter. Each category comes with a preset proposal template and verification checklist.
            </p>
          </div>

          <div className="grid-2" style={{ maxWidth: 920, margin: '0 auto' }}>
            {(['tickets', 'subscriptions'] as const).map((catKey, i) => {
              const cat = CATEGORY_TEMPLATES[catKey]
              const Icon = catKey === 'tickets' ? Ticket : KeyRound
              return (
                <div key={cat.id} className="card card-pad" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div className={`icon-box ${i === 1 ? 'gold' : ''}`} style={{ marginBottom: 0 }}>
                      <Icon size={22} />
                    </div>
                    <span className="pill pill-neutral">Preset Proposal</span>
                  </div>
                  <h3 style={{ fontSize: '1.28rem' }}>{i + 1}. {cat.name}</h3>
                  <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{cat.description}</p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {cat.examples.map((ex) => (
                      <span key={ex} className="pill pill-neutral" style={{ fontSize: '0.73rem' }}>{ex}</span>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ alignSelf: 'flex-start', marginTop: 'auto' }}
                    onClick={() => navigate('rooms')}
                  >
                    Create {cat.shortName} Deal Room <ArrowRight size={15} />
                  </button>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Clean Trust & SDG 8 Strip */}
      <section className="bd-spotlight" style={{ padding: '48px 0' }}>
        <div className="container bd-spotlight-inner">
          <div className="bd-rank-pill">
            <VerifiedBadge size={15} />
            Trust Before Transaction · UN SDG 8
          </div>
          <h2 className="bd-spotlight-title" style={{ fontSize: 'clamp(1.5rem, 2.8vw, 2.25rem)' }}>
            One Unified Verified Account for Buying &amp; Selling Safely.
          </h2>
          <p className="bd-spotlight-sub" style={{ marginBottom: 20 }}>
            Every account tracks both purchases and sales with live NID verification and reliability scoring.
          </p>
          <button
            type="button"
            className="btn btn-gold"
            onClick={() => navigate(isAuthenticated ? 'rooms' : 'login')}
          >
            {isAuthenticated ? 'Open Deal Rooms' : 'Sign In / Try Demo Accounts'} <ArrowRight size={16} />
          </button>
        </div>
      </section>
    </div>
  )
}
