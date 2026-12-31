import { ArrowRight, Pause, Play, Scale, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useApp } from '../context/useApp'

const DISPUTE_ANIM_STEPS = [
  {
    id: 0,
    title: '1. Problem Reported',
    desc: 'Only the Buyer or Seller inside a private Deal Room can submit a complaint (within valid duration).',
    x: 200,
    badge: 'ISSUE FILED',
    color: '#DC2626',
  },
  {
    id: 1,
    title: '2. Both Sides Upload Proof',
    desc: 'Buyer attaches screenshots/videos and Seller attaches official delivery proof in private.',
    x: 500,
    badge: 'DUAL PROOF',
    color: '#D97706',
  },
  {
    id: 2,
    title: '3. Admin Reviews Everything',
    desc: 'Admin inspects chat logs, locked terms, deal-time selfies & proofs inside their Dashboard.',
    x: 800,
    badge: 'ADMIN REVIEW',
    color: '#047857',
  },
  {
    id: 3,
    title: '4. Fair Strike or Freeze',
    desc: '1st Strike (Yellow) → 2nd Strike (Red) → 3rd Strike recommends Permanent Account Freeze.',
    x: 1030,
    badge: 'DECISION ✓',
    color: '#064E3B',
  },
]

/**
 * Public "How Disputes Work" page.
 * Contains ZERO private user, deal, or complaint records — all real disputes
 * live strictly inside each user's private Dashboard and the Admin Dashboard.
 */
export function DisputesPage() {
  const { isAuthenticated, navigate } = useApp()
  const [idx, setIdx] = useState(0)
  const [playing, setPlaying] = useState(true)

  useEffect(() => {
    if (!playing) return
    const timer = window.setInterval(() => setIdx((p) => (p + 1) % DISPUTE_ANIM_STEPS.length), 3000)
    return () => window.clearInterval(timer)
  }, [playing])

  const step = DISPUTE_ANIM_STEPS[idx]

  return (
    <section className="section" style={{ paddingTop: 48 }}>
      <div className="container" style={{ maxWidth: 1040 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 14, marginBottom: 24 }}>
          <div>
            <span className="eyebrow"><Scale size={14} /> Private &amp; Fair Resolution</span>
            <h1 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.35rem)', marginBottom: 6 }}>How Disputes Work</h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.94rem', maxWidth: 640 }}>
              Real complaint details are strictly private and visible only inside the Buyer&apos;s, Seller&apos;s, and Admin&apos;s dashboards.
            </p>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setPlaying((p) => !p)}>
            {playing ? <Pause size={14} /> : <Play size={14} />}
            {playing ? 'Pause' : 'Auto Play'}
          </button>
        </div>

        <svg viewBox="0 0 1200 260" className="hvw-svg" role="img" aria-label="How disputes are resolved animation">
          <ellipse cx="600" cy="232" rx="560" ry="22" fill="#ECFDF5" />
          <line x1="180" y1="138" x2="1030" y2="138" stroke="#A7F3D0" strokeWidth="4" strokeDasharray="10 10" className="h2-dash-flow" />

          {[
            { x: 180, lbl: '1. Report' },
            { x: 465, lbl: '2. Dual Proof' },
            { x: 755, lbl: '3. Admin Check' },
            { x: 1030, lbl: '4. Action' },
          ].map((n, i) => (
            <g key={n.lbl} transform={`translate(${n.x}, 138)`}>
              <circle r="46" fill={idx === i ? '#D1FAE5' : '#FFFFFF'} stroke={idx === i ? step.color : '#10B981'} strokeWidth="3.5" />
              <text y="6" textAnchor="middle" fill="#064E3B" fontSize="18" fontWeight="800">{i + 1}</text>
              <text y="76" textAnchor="middle" fill="#064E3B" fontSize="13.5" fontWeight="800">{n.lbl}</text>
            </g>
          ))}

          <g style={{ transform: `translate(${step.x}px, 50px)`, transition: 'transform 0.85s cubic-bezier(0.22,1,0.36,1)' }}>
            <rect x="-72" y="-18" width="144" height="34" rx="17" fill={step.color} stroke="#FFFFFF" strokeWidth="2.5" />
            <text y="4" textAnchor="middle" fill="#FFFFFF" fontSize="11.5" fontWeight="800">{step.badge}</text>
          </g>
        </svg>

        <div className="hvw-steps" style={{ marginBottom: 28 }}>
          {DISPUTE_ANIM_STEPS.map((s, i) => (
            <button key={s.id} type="button" className={`hvw-step ${idx === i ? 'active' : ''}`} onClick={() => { setIdx(i); setPlaying(false) }}>
              <strong style={{ display: 'block', fontSize: '0.88rem', marginBottom: 4 }}>{s.title}</strong>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{s.desc}</p>
            </button>
          ))}
        </div>

        {/* 3-Strike Color Legend */}
        <div className="grid-3" style={{ marginBottom: 26 }}>
          <div className="card card-pad strike-card-yellow">
            <strong>1st Strike — Yellow Warning</strong>
            <p style={{ fontSize: '0.83rem', color: 'var(--text-secondary)', marginTop: 4 }}>
              Account turns yellow with a visible warning badge and lower reliability score.
            </p>
          </div>
          <div className="card card-pad strike-card-red">
            <strong>2nd Strike — Red Critical</strong>
            <p style={{ fontSize: '0.83rem', color: 'var(--text-secondary)', marginTop: 4 }}>
              Account turns red. Buyers are strongly warned before locking any deal.
            </p>
          </div>
          <div className="card card-pad" style={{ borderColor: '#0f172a', background: '#f8fafc' }}>
            <strong>3rd Strike — Freeze Recommended</strong>
            <p style={{ fontSize: '0.83rem', color: 'var(--text-secondary)', marginTop: 4 }}>
              Admin receives a recommendation to permanently freeze the account &amp; hold all deals.
            </p>
          </div>
        </div>

        <div className="card card-pad" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ShieldCheck size={22} color="var(--green-700)" />
            <span style={{ fontSize: '0.9rem' }}>
              To view your own disputes or submit evidence, open your private Dashboard.
            </span>
          </div>
          <button type="button" className="btn btn-primary" onClick={() => navigate(isAuthenticated ? 'dashboard' : 'login')}>
            {isAuthenticated ? 'Open My Dashboard' : 'Login to View My Disputes'} <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </section>
  )
}
