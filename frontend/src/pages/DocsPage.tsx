import {
  AlertTriangle,
  BookOpen,
  Bot,
  Check,
  Copy,
  Database,
  FileCode2,
  Lock,
  Search,
  Server,
  ShieldCheck,
  Sparkles,
  Terminal,
  Users,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { API_BASE } from '../lib/api'

type DocTab = 'overview' | 'api' | 'schema' | 'workflows' | 'deploy'

interface EndpointDoc {
  module: string
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  path: string
  auth: string
  summary: string
}

const API_ENDPOINTS: EndpointDoc[] = [
  // Auth
  { module: 'Auth', method: 'POST', path: '/api/v1/auth/register', auth: 'Public', summary: 'Create user in PostgreSQL. Sends 6-digit OTP if HTTPS email API/SMTP works; otherwise registers cleanly.' },
  { module: 'Auth', method: 'POST', path: '/api/v1/auth/verify-email', auth: 'Public', summary: 'Verify 6-digit OTP and issue HttpOnly access + refresh cookies.' },
  { module: 'Auth', method: 'POST', path: '/api/v1/auth/resend-otp', auth: 'Public', summary: 'Generate and resend a fresh 6-digit OTP (rate-limited).' },
  { module: 'Auth', method: 'POST', path: '/api/v1/auth/login', auth: 'Public', summary: 'Authenticate email + password, set HttpOnly JWT cookies, return tokens + user.' },
  { module: 'Auth', method: 'POST', path: '/api/v1/auth/logout', auth: 'User / Admin', summary: 'Clear HttpOnly cookies & mark user offline.' },
  { module: 'Auth', method: 'GET', path: '/api/v1/auth/me', auth: 'User / Admin', summary: 'Restore live profile, strikes, and recent reviews.' },
  { module: 'Auth', method: 'POST', path: '/api/v1/auth/refresh-token', auth: 'Public', summary: 'Rotate access & refresh tokens using cookie or body refresh token.' },

  // Users
  { module: 'Users', method: 'GET', path: '/api/v1/users/search?q=', auth: 'Public', summary: 'Search verified & public user profiles by ID, @username, or name.' },
  { module: 'Users', method: 'GET', path: '/api/v1/users/:idOrUsername', auth: 'Public', summary: 'Fetch single public profile, reliability metrics, and reviews.' },
  { module: 'Users', method: 'GET', path: '/api/v1/users', auth: 'Admin', summary: 'Full user directory with unmasked NID and strike logs.' },

  // Verifications
  { module: 'e-KYC', method: 'POST', path: '/api/v1/verifications/submit', auth: 'User / Admin', summary: 'Submit live-camera NID front/back + 3 face shots (BD Gov check runs behind the scenes).' },
  { module: 'e-KYC', method: 'GET', path: '/api/v1/verifications/me', auth: 'User / Admin', summary: 'Check logged-in user’s own e-KYC status (Gov API fields hidden).' },
  { module: 'e-KYC', method: 'GET', path: '/api/v1/verifications', auth: 'Admin', summary: 'Full KYC review queue with BD Gov API status & captured photos.' },
  { module: 'e-KYC', method: 'POST', path: '/api/v1/verifications/:id/gov-check', auth: 'Admin', summary: 'Re-run simulated BD Gov NID verification check.' },
  { module: 'e-KYC', method: 'PATCH', path: '/api/v1/verifications/:id/decision', auth: 'Admin', summary: 'Approve verified badge (requires MATCHED) or reject with note.' },

  // Rooms
  { module: 'Rooms', method: 'POST', path: '/api/v1/rooms', auth: 'Verified User', summary: 'Create private Deal Room with proposal fields, checklist & seller selfie.' },
  { module: 'Rooms', method: 'GET', path: '/api/v1/rooms/open', auth: 'Public', summary: 'List open PROPOSAL_DRAFT rooms without leaking private contents.' },
  { module: 'Rooms', method: 'GET', path: '/api/v1/rooms/mine', auth: 'User / Admin', summary: 'Permanent deal room history for logged-in user (or all for Admin).' },
  { module: 'Rooms', method: 'GET', path: '/api/v1/rooms/:codeOrId', auth: 'Verified User', summary: 'Load room enforcing privacy lock, 6h auto-close, selfie redaction & delivery sealing.' },
  { module: 'Rooms', method: 'POST', path: '/api/v1/rooms/:id/entry-selfie', auth: 'Verified User', summary: 'Record private buyer entry selfie before viewing room terms.' },
  { module: 'Rooms', method: 'PATCH', path: '/api/v1/rooms/:id/lock', auth: 'Buyer', summary: 'Lock deal proposal permanently to Buyer & Seller only.' },
  { module: 'Rooms', method: 'POST', path: '/api/v1/rooms/:id/pay', auth: 'Buyer', summary: 'Save TrustPay escrow funding reference (bKash / SSLCommerz).' },
  { module: 'Rooms', method: 'POST', path: '/api/v1/rooms/:id/deliver', auth: 'Seller', summary: 'Submit sealed delivery note & proof (hidden until Buyer clicks Reveal).' },
  { module: 'Rooms', method: 'POST', path: '/api/v1/rooms/:id/reveal', auth: 'Buyer', summary: 'Unseal delivery and start immutable 6-hour countdown timer.' },
  { module: 'Rooms', method: 'POST', path: '/api/v1/rooms/:id/expire', auth: 'User / Admin', summary: 'Trigger server-enforced 6h auto-release & permanent closure.' },
  { module: 'Rooms', method: 'PATCH', path: '/api/v1/rooms/:id/checklist/:itemId', auth: 'Buyer', summary: 'Toggle buyer verification checklist item.' },
  { module: 'Rooms', method: 'POST', path: '/api/v1/rooms/:id/confirm', auth: 'Buyer', summary: 'Confirm OK, release payment to Seller, save review & update score.' },
  { module: 'Rooms', method: 'GET', path: '/api/v1/rooms/:id/messages', auth: 'Participant', summary: 'Read private room chat messages.' },
  { module: 'Rooms', method: 'POST', path: '/api/v1/rooms/:id/messages', auth: 'Participant', summary: 'Post chat message with optional attachment.' },
  { module: 'Rooms', method: 'DELETE', path: '/api/v1/rooms/:id', auth: 'Admin', summary: 'Delete only PROPOSAL_DRAFT room (active/completed deals are immutable).' },

  // Notifications
  { module: 'Notifications', method: 'POST', path: '/api/v1/notifications/invite', auth: 'Verified Seller', summary: 'Send Deal Room invite by user ID or @username.' },
  { module: 'Notifications', method: 'GET', path: '/api/v1/notifications/mine', auth: 'User / Admin', summary: 'Fetch logged-in user’s invites & warnings.' },
  { module: 'Notifications', method: 'PATCH', path: '/api/v1/notifications/:id/read', auth: 'User / Admin', summary: 'Mark a notification as read.' },

  // Disputes
  { module: 'Disputes', method: 'POST', path: '/api/v1/disputes', auth: 'Participant', summary: 'File complaint with evidence (blocked if 6h auto-released or duration expired).' },
  { module: 'Disputes', method: 'GET', path: '/api/v1/disputes/mine', auth: 'User / Admin', summary: 'Fetch logged-in user’s private disputes only.' },
  { module: 'Disputes', method: 'GET', path: '/api/v1/disputes', auth: 'Admin', summary: 'View all disputes with dual-party evidence & room selfies.' },
  { module: 'Disputes', method: 'POST', path: '/api/v1/disputes/:id/evidence', auth: 'Participant', summary: 'Attach additional buyer/seller supporting evidence.' },
  { module: 'Disputes', method: 'PATCH', path: '/api/v1/disputes/:id/resolve', auth: 'Admin', summary: 'Resolve case: updates room status, issues strikes, freezes account & writes audit log.' },

  // Admin
  { module: 'Admin', method: 'GET', path: '/api/v1/admin/overview', auth: 'Admin', summary: 'Platform KPI counts (users, online, pending KYC, open disputes, flagged).' },
  { module: 'Admin', method: 'POST', path: '/api/v1/admin/users/:id/strike', auth: 'Admin', summary: 'Issue progressive strike (1=Yellow, 2=Orange, 3=Deep Red / Ban Rec.).' },
  { module: 'Admin', method: 'POST', path: '/api/v1/admin/users/:id/freeze', auth: 'Admin', summary: 'Freeze account permanently & hold all active deal rooms.' },
  { module: 'Admin', method: 'POST', path: '/api/v1/admin/users/:id/unfreeze', auth: 'Admin', summary: 'Lift suspension and optionally reset strikes to 0.' },
  { module: 'Admin', method: 'GET', path: '/api/v1/admin/disputes/:id/legal-report', auth: 'Admin', summary: 'Return unmasked Police / Cyber Crime PDF dossier data.' },
  { module: 'Admin', method: 'GET', path: '/api/v1/admin/audit-logs', auth: 'Admin', summary: 'Read latest 100 security & transaction audit records.' },

  // Health
  { module: 'System', method: 'GET', path: '/api/v1/health', auth: 'Public', summary: 'Live DB connectivity, CORS allowlist & emailProvider status.' },
]

const DB_MODELS = [
  { name: 'User', purpose: 'Unified Buyer/Seller/Admin profile, email OTP, unmasked/masked NID, strike count, accountState & Reliability Score.' },
  { name: 'StrikeLog', purpose: 'Immutable history of Admin-issued strikes (1=Yellow, 2=Orange, 3=Deep Red).' },
  { name: 'VerificationSubmission', purpose: 'NID front/back, 3 live face shots, liveness checks & hidden BD Gov API status.' },
  { name: 'DealRoom', purpose: 'Private transaction room code (TM-*), category, price, duration, selfies, TrustPay ref & 6h reveal timestamp.' },
  { name: 'ProposalField', purpose: 'Category-specific key/value terms (masked until room is locked).' },
  { name: 'ChecklistItem', purpose: 'Buyer inspection checklist toggled before releasing payment.' },
  { name: 'ChatMessage', purpose: 'Permanent buyer/seller/system conversation log inside each room.' },
  { name: 'DisputeRecord', purpose: 'Dual-party complaint record, status, resolution & admin note.' },
  { name: 'EvidenceItem', purpose: 'Screenshots, receipts, or PDFs attached by buyer or seller.' },
  { name: 'Notification', purpose: 'Room invites, strike warnings & KYC approval alerts.' },
  { name: 'Review', purpose: 'Verified 1–5 star post-deal rating linked uniquely to a DealRoom.' },
  { name: 'AuditLog', purpose: 'Chronological ledger of auth, escrow, KYC, dispute & security actions.' },
]

const SEED_ACCOUNTS = [
  { email: 'admin@trustmarket.bd', pass: 'admin123', role: 'ADMIN', notes: 'Owner console, KYC, Disputes, Strikes, Freeze/Unfreeze, Police PDF' },
  { email: 'rafiq@trustmarket.bd', pass: 'user123', role: 'VERIFIED (0)', notes: 'Clean seller/buyer · Score 96 · 4.9★' },
  { email: 'sadia@trustmarket.bd', pass: 'user123', role: 'VERIFIED (0)', notes: 'Active seller/buyer · Score 94 · 4.8★' },
  { email: 'mehedi@trustmarket.bd', pass: 'user123', role: '1 STRIKE', notes: 'Yellow warning banner state' },
  { email: 'quickkeys@example.bd', pass: 'user123', role: '2 STRIKES', notes: 'Orange serious warning state' },
  { email: 'fraudwatch@example.bd', pass: 'user123', role: '3 STRIKES', notes: 'Deep Red — test Admin Freeze' },
  { email: 'banned@example.bd', pass: 'user123', role: 'FROZEN', notes: 'Blocked account — test Admin Unfreeze / Reset' },
  { email: 'new@trustmarket.bd', pass: 'user123', role: 'UNVERIFIED', notes: 'Cannot create/join rooms until e-KYC' },
  { email: 'anika.t@example.bd', pass: 'user123', role: 'PENDING KYC', notes: 'BD Gov API MATCHED — test Admin Approve' },
]

export function DocsPage() {
  const [tab, setTab] = useState<DocTab>('overview')
  const [query, setQuery] = useState('')
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  const filteredEndpoints = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return API_ENDPOINTS
    return API_ENDPOINTS.filter(
      (e) =>
        e.path.toLowerCase().includes(q) ||
        e.module.toLowerCase().includes(q) ||
        e.summary.toLowerCase().includes(q) ||
        e.method.toLowerCase().includes(q),
    )
  }, [query])

  const copyText = (key: string, value: string) => {
    void navigator.clipboard?.writeText(value).catch(() => undefined)
    setCopiedKey(key)
    window.setTimeout(() => setCopiedKey(null), 1500)
  }

  const tabs: { id: DocTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Overview', icon: <BookOpen size={15} /> },
    { id: 'api', label: `REST API (${API_ENDPOINTS.length})`, icon: <Server size={15} /> },
    { id: 'schema', label: 'Database (12)', icon: <Database size={15} /> },
    { id: 'workflows', label: 'Workflows', icon: <ShieldCheck size={15} /> },
    { id: 'deploy', label: 'Deploy & Test', icon: <FileCode2 size={15} /> },
  ]

  return (
    <section className="section" style={{ paddingTop: 38 }}>
      <div className="container" style={{ maxWidth: 1120 }}>
        <div className="docs-hero card card-pad">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
            <div>
              <span className="eyebrow"><BookOpen size={14} /> TrustMarket Technical Documentation</span>
              <h1 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.35rem)', marginBottom: 8 }}>
                /docs — System, API &amp; Architecture Guide
              </h1>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.94rem', maxWidth: 680 }}>
                Complete reference for TrustMarket’s 100% database-backed platform: REST API v1 endpoints, Prisma PostgreSQL schema, zero-<code className="mono">localStorage</code> JWT cookie security, workflows, and Render/Netlify deployment.
              </p>
            </div>
            <div className="docs-base-pill">
              <span style={{ fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', fontWeight: 700 }}>
                Production API Base URL
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <code className="mono" style={{ fontSize: '0.78rem', color: 'var(--green-800)', fontWeight: 700 }}>{API_BASE}</code>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ padding: '4px 8px' }}
                  onClick={() => copyText('base', API_BASE)}
                >
                  {copiedKey === 'base' ? <Check size={13} color="#059669" /> : <Copy size={13} />}
                </button>
              </div>
            </div>
          </div>

          <div className="tabs" style={{ marginTop: 20, flexWrap: 'wrap' }}>
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`tab-btn ${tab === t.id ? 'active' : ''}`}
                onClick={() => setTab(t.id)}
              >
                {t.icon} {t.label}
              </button>
            ))}
          </div>
        </div>

        {tab === 'overview' && (
          <div className="grid-2" style={{ gap: 18, marginTop: 20 }}>
            {/* Team ZeroLoss + UN SDG 8 Target 8.3 + Problem Statement */}
            <div className="card card-pad" style={{ gridColumn: '1 / -1', display: 'grid', gap: 12, background: 'linear-gradient(135deg, #ecfdf5 0%, #ffffff 70%)', borderColor: 'var(--green-200)' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                <span className="pill pill-green" style={{ fontWeight: 800 }}>Team ZeroLoss</span>
                <span className="pill pill-gold" style={{ fontWeight: 700 }}>UN SDG 8 — Target 8.3</span>
                <span className="pill pill-neutral">SEU Hackathon 26</span>
              </div>
              <h2 style={{ fontSize: '1.18rem', color: 'var(--green-950)' }}>Problem Statement</h2>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.65, margin: 0 }}>
                In Bangladesh, thousands of peer-to-peer deals for non-returnable digital goods—event/transport tickets, hotel bookings, software licenses, and SaaS seats—fail every day because buyers and sellers cannot verify each other’s identity or trust advance payments. Traditional marketplaces lack pre-transaction identity accountability, sealed verification windows, and structured evidence trails, causing fraud losses and discouraging small digital entrepreneurs. Alignment with <strong>UN SDG 8 — Target 8.3</strong> promotes productive entrepreneurship, safe digital trade, and trustworthy economic participation through verified identities before every transaction.
              </p>
            </div>

            <div className="card card-pad" style={{ display: 'grid', gap: 10 }}>
              <h2 style={{ fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Sparkles size={18} color="var(--green-700)" /> Core Principle: Trust Before Transaction
              </h2>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.65 }}>
                TrustMarket is <strong>not</strong> an e-commerce store or bank. It is a verified transaction layer for non-returnable digital deals:
                <strong> Tickets &amp; Reservations</strong> and <strong>Digital Subscriptions &amp; Licenses</strong>.
              </p>
              <ul className="docs-list">
                <li><strong>Single unified account:</strong> Any verified user can act as Seller or Buyer in separate deals.</li>
                <li><strong>Strict role separation:</strong> Inside a Deal Room, the Seller cannot perform Buyer actions and vice versa.</li>
                <li><strong>Zero localStorage:</strong> All users, rooms, chat messages, KYC submissions, disputes, and audit logs live strictly in PostgreSQL.</li>
                <li><strong>Bilingual UI:</strong> English &amp; বাংলা (<code className="mono">Tiro Bangla</code>) toggle across primary flows.</li>
              </ul>
            </div>

            <div className="card card-pad" style={{ display: 'grid', gap: 10 }}>
              <h2 style={{ fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Lock size={18} color="var(--green-700)" /> Security &amp; Auth Architecture
              </h2>
              <ul className="docs-list">
                <li><strong>Auth Cookies:</strong> Backend issues <code className="mono">HttpOnly</code>, <code className="mono">Secure</code>, <code className="mono">SameSite=None</code> JWT access &amp; refresh cookies.</li>
                <li><strong>In-memory Fallback:</strong> Cross-origin browsers keep tokens only in JS RAM (never <code className="mono">localStorage</code> or <code className="mono">sessionStorage</code>).</li>
                <li><strong>Rate Limiting &amp; Helmet:</strong> Protected with <code className="mono">helmet</code>, <code className="mono">express-rate-limit</code>, and strict Netlify/localhost CORS allowlist.</li>
                <li><strong>Privacy Gates:</strong> Deal-time selfies &amp; BD Gov API match fields are redacted from non-Admin API responses.</li>
              </ul>
            </div>

            <div className="card card-pad" style={{ gridColumn: '1 / -1' }}>
              <h2 style={{ fontSize: '1.1rem', marginBottom: 10 }}>Tech Stack</h2>
              <div className="grid-4" style={{ gap: 12 }}>
                <div className="docs-mini-card"><strong>Frontend</strong><span>React 19 · Vite 8 · TypeScript · Sonner · Lucide</span></div>
                <div className="docs-mini-card"><strong>Backend</strong><span>Express 5 · Node.js · TypeScript · Helmet · JWT</span></div>
                <div className="docs-mini-card"><strong>Database</strong><span>PostgreSQL (Prisma 7 ORM · 12 Tables)</span></div>
                <div className="docs-mini-card"><strong>Hosting &amp; Mail</strong><span>Netlify · Render · Brevo / Resend HTTPS API</span></div>
              </div>
            </div>

            {/* AI Disclosure + Team Work Breakdown */}
            <div className="card card-pad" style={{ gridColumn: '1 / -1', display: 'grid', gap: 14 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <h2 style={{ fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Bot size={18} color="var(--green-700)" /> AI Disclosure — Team ZeroLoss vs AI Assistance
                </h2>
                <span className="pill pill-neutral" style={{ fontSize: '0.7rem' }}>Transparent Hackathon Attribution</span>
              </div>

              <div className="grid-3" style={{ gap: 12 }}>
                <div className="docs-mini-card" style={{ gap: 6 }}>
                  <strong style={{ color: 'var(--green-800)' }}>Member 1 — UI Design &amp; Frontend UX</strong>
                  <ul className="docs-list" style={{ fontSize: '0.79rem', paddingLeft: 16, gap: 4 }}>
                    <li>Defined the emerald-green &amp; white TrustMarket brand theme, typography &amp; <code className="mono">Tiro Bangla</code> bilingual UI direction.</li>
                    <li>Designed the minimal Google Meet–style Deal Room layout, role-separated Buyer/Seller screens, and card hierarchy.</li>
                    <li>Shaped hero &amp; explainer animations (How Verification Works, How Disputes Work, sealed delivery blur &amp; 6h countdown).</li>
                    <li>Designed progressive 3-strike visual warning colors (Yellow → Orange → Deep Red / Frozen) &amp; TrustPay demo modal screens.</li>
                    <li>Owned layout choices for Live Camera NID frame, 3-angle face capture UI, Admin/User left sidebars, and Quick Demo Auto-Fill cards.</li>
                  </ul>
                </div>

                <div className="docs-mini-card" style={{ gap: 6 }}>
                  <strong style={{ color: 'var(--green-800)' }}>Member 2 — API Design &amp; Backend</strong>
                  <ul className="docs-list" style={{ fontSize: '0.79rem', paddingLeft: 16, gap: 4 }}>
                    <li>Specified the 7 REST API v1 modules (<code className="mono">/auth</code>, <code className="mono">/users</code>, <code className="mono">/verifications</code>, <code className="mono">/rooms</code>, <code className="mono">/notifications</code>, <code className="mono">/disputes</code>, <code className="mono">/admin</code>).</li>
                    <li>Designed the 12-table PostgreSQL Prisma schema, foreign keys, permanent deal history &amp; audit trail rules.</li>
                    <li>Defined business logic: privacy lock after deal acceptance, buyer/seller action isolation, 6h auto-close, and duration expiry claim blocking.</li>
                    <li>Owned auth/security requirements: <code className="mono">HttpOnly</code> JWT cookies, refresh rotation, rate limiting, CORS allowlist &amp; deployment setup on Render/Netlify.</li>
                  </ul>
                </div>

                <div className="docs-mini-card" style={{ gap: 6 }}>
                  <strong style={{ color: 'var(--green-800)' }}>Member 3 — QA, Testing &amp; Verification</strong>
                  <ul className="docs-list" style={{ fontSize: '0.79rem', paddingLeft: 16, gap: 4 }}>
                    <li>Defined all end-to-end test scenarios across 9 seeded accounts, 10 deal rooms, strike states, and disputes.</li>
                    <li>Manually tested register/login/logout, email OTP behavior, demo auto-fill, camera/selfie capture, and Police PDF export.</li>
                    <li>Identified real blocking bugs: buyer selfie loop, Render SMTP port 587 timeout, logout cookie reset, missing spinners, and mobile layout overflows.</li>
                    <li>Verified fixes on live Render API &amp; Netlify deployment across desktop (<code className="mono">1280px</code>) and mobile (<code className="mono">390×844</code>) viewports.</li>
                  </ul>
                </div>
              </div>

              <div style={{ padding: 12, borderRadius: 12, background: '#f8fafc', border: '1px solid var(--border)', display: 'grid', gap: 6 }}>
                <strong style={{ fontSize: '0.86rem', color: 'var(--green-950)' }}>AI Tools Used &amp; Scope of AI Assistance (Google Antigravity Coding Agent)</strong>
                <ul className="docs-list" style={{ fontSize: '0.81rem', gap: 4 }}>
                  <li><strong>Code Scaffolding &amp; Refactoring:</strong> Generated boilerplate React/TypeScript components, Express route handlers, Prisma schema/seed scripts, and CSS styling guided by Team ZeroLoss specifications.</li>
                  <li><strong>Debugging &amp; Integration:</strong> Assisted diagnosing ESM startup on Render, CORS/cookie headers, <code className="mono">localStorage</code> removal, <code className="mono">hasBuyerSelfie</code> privacy flag fix, and HTTPS Brevo/Resend email fallback.</li>
                  <li><strong>Documentation &amp; Automated QA Support:</strong> Drafted <code className="mono">/docs</code> API/schema tables, <code className="mono">docs/README.md</code>, and assisted with lint/build checks and browser viewport verification.</li>
                </ul>
              </div>
            </div>

            {/* Simulated Features & Limitations */}
            <div className="card card-pad" style={{ gridColumn: '1 / -1', display: 'grid', gap: 10, borderColor: '#fde68a', background: '#fffbeb' }}>
              <h2 style={{ fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: 8, color: '#92400e' }}>
                <AlertTriangle size={18} color="#d97706" /> Simulated Features &amp; Known Limitations
              </h2>
              <ul className="docs-list" style={{ fontSize: '0.84rem', color: '#78350f' }}>
                <li><strong>TrustPay Escrow (bKash / SSLCommerz):</strong> Payment modals and transaction refs (<code className="mono">BKS-*</code>, <code className="mono">SSL-*</code>) are <em>simulated demo states</em>. No real money is collected or transferred.</li>
                <li><strong>BD Gov NID API Match (<code className="mono">98.4%</code>):</strong> National ID lookup and face match percentage are <em>simulated</em> behind the scenes (no live government API integration).</li>
                <li><strong>Live Camera &amp; Deal Selfies:</strong> Uses real <code className="mono">getUserMedia</code> when permitted; automatically falls back to a labeled demo canvas snapshot when no webcam/permission is available.</li>
                <li><strong>Police / Cyber Crime PDF Report:</strong> Generates an unmasked printable dossier PDF for demonstration of legal escalation workflows (not connected to law enforcement systems).</li>
                <li><strong>Synthetic Seeded Data:</strong> All 9 demo accounts, 10 rooms, 2 disputes, reviews, and strike logs in the database are synthetic test records created by <code className="mono">backend/prisma/seed.ts</code>.</li>
                <li><strong>Render Free-Tier Cold Start &amp; SMTP:</strong> Free-tier backend may take 30–50 seconds to wake after idling, and outbound SMTP ports (<code className="mono">25/465/587</code>) are blocked on Render Free Tier (real email OTP requires an HTTPS provider like Brevo/Resend or local SMTP).</li>
              </ul>
            </div>
          </div>
        )}

        {tab === 'api' && (
          <div className="card card-pad" style={{ marginTop: 20, display: 'grid', gap: 14 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <h2 style={{ fontSize: '1.15rem' }}>REST API v1 Endpoint Reference</h2>
              <div style={{ position: 'relative', minWidth: 260, flex: '0 1 320px' }}>
                <Search size={15} color="var(--text-muted)" style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  className="input"
                  style={{ paddingLeft: 34, fontSize: '0.84rem' }}
                  placeholder="Filter by path, module, or method..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
            </div>

            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Module</th>
                    <th>Method</th>
                    <th>Endpoint</th>
                    <th>Access</th>
                    <th>Description</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredEndpoints.map((ep, idx) => (
                    <tr key={`${ep.method}-${ep.path}-${idx}`}>
                      <td><strong>{ep.module}</strong></td>
                      <td>
                        <span className={`method-badge method-${ep.method.toLowerCase()}`}>{ep.method}</span>
                      </td>
                      <td className="mono" style={{ fontSize: '0.78rem', whiteSpace: 'nowrap' }}>{ep.path}</td>
                      <td><span className="pill pill-green" style={{ fontSize: '0.68rem' }}>{ep.auth}</span></td>
                      <td style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{ep.summary}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'schema' && (
          <div className="grid-2" style={{ gap: 14, marginTop: 20 }}>
            {DB_MODELS.map((m) => (
              <div key={m.name} className="card card-pad" style={{ display: 'grid', gap: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Database size={16} color="var(--green-700)" />
                  <strong className="mono" style={{ fontSize: '0.96rem', color: 'var(--green-950)' }}>{m.name}</strong>
                </div>
                <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', margin: 0 }}>{m.purpose}</p>
              </div>
            ))}
          </div>
        )}

        {tab === 'workflows' && (
          <div className="grid-2" style={{ gap: 18, marginTop: 20 }}>
            <div className="card card-pad" style={{ display: 'grid', gap: 10 }}>
              <h3 style={{ fontSize: '1.08rem' }}>1. Live-Camera e-KYC Verification</h3>
              <ol className="docs-steps">
                <li>New users can browse only — cannot create or join Deal Rooms.</li>
                <li>Inside Dashboard → Identity e-KYC, live camera captures NID Front, NID Back, and 3 face angles (Center, Left, Right).</li>
                <li>Behind the scenes, BD Gov NID API verifies match status (hidden from user, visible only to Admin).</li>
                <li>Admin inspects images &amp; approves Verified Badge (24–48h SLA).</li>
              </ol>
            </div>

            <div className="card card-pad" style={{ display: 'grid', gap: 10 }}>
              <h3 style={{ fontSize: '1.08rem' }}>2. Deal Room &amp; 6-Hour Auto-Close</h3>
              <ol className="docs-steps">
                <li>Seller creates room (captures private seller selfie) and shares Room ID or invites via <code className="mono">@username</code>.</li>
                <li>Buyer must capture private entry selfie before seeing terms.</li>
                <li>Buyer locks deal (room becomes private) → pays TrustPay (<code className="mono">bKash</code> / <code className="mono">SSLCommerz</code>).</li>
                <li>Seller sends sealed delivery; Buyer clicks <strong>Reveal</strong> to start an immutable <strong>6-hour timer</strong>.</li>
                <li>If 6h expires with no complaint, payment auto-releases &amp; room closes permanently.</li>
              </ol>
            </div>

            <div className="card card-pad" style={{ display: 'grid', gap: 10 }}>
              <h3 style={{ fontSize: '1.08rem' }}>3. Progressive 3-Strike System</h3>
              <ul className="docs-list">
                <li><strong style={{ color: '#a16207' }}>Strike 1 — Yellow:</strong> First confirmed warning; reliability score decreases.</li>
                <li><strong style={{ color: '#c2410c' }}>Strike 2 — Orange:</strong> Serious warning; visible on public profile cards.</li>
                <li><strong style={{ color: '#991b1b' }}>Strike 3 — Deep Crimson Red:</strong> Recommended for permanent ban.</li>
                <li><strong>Freeze &amp; Unfreeze:</strong> Admin can freeze account (holds active rooms) or unfreeze/reset strikes anytime.</li>
              </ul>
            </div>

            <div className="card card-pad" style={{ display: 'grid', gap: 10 }}>
              <h3 style={{ fontSize: '1.08rem' }}>4. Police / Cyber Crime PDF Report</h3>
              <ul className="docs-list">
                <li>Available strictly inside Admin Dashboard → Disputes.</li>
                <li>Includes <strong>unmasked</strong> NID numbers, contact details, private entry selfies, chat transcript, TrustPay ref, and dual-party evidence.</li>
              </ul>
            </div>
          </div>
        )}

        {tab === 'deploy' && (
          <div style={{ display: 'grid', gap: 18, marginTop: 20 }}>
            {/* Local Setup Commands */}
            <div className="card card-pad" style={{ display: 'grid', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <h2 style={{ fontSize: '1.12rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Terminal size={17} color="var(--green-700)" /> Local Setup &amp; Build Commands
                </h2>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() =>
                    copyText(
                      'local-setup',
                      `git clone https://github.com/fahadmoaj-official/TrustMarket.git\ncd TrustMarket\n\n# 1. Backend setup (runs on port 5050)\ncd backend && npm install\nnpx prisma generate && npx prisma migrate deploy\nnpm run seed\nnpm run dev\n\n# 2. Frontend setup (new terminal)\ncd frontend && npm install\nnpm run dev\n\n# 3. Production builds\nnpm --prefix backend run build\nnpm --prefix frontend run build`,
                    )
                  }
                >
                  {copiedKey === 'local-setup' ? <Check size={13} color="#059669" /> : <Copy size={13} />}
                  {copiedKey === 'local-setup' ? 'Copied' : 'Copy All'}
                </button>
              </div>
              <pre className="docs-code">{`git clone https://github.com/fahadmoaj-official/TrustMarket.git
cd TrustMarket

# 1. Backend (PostgreSQL + Prisma 7, port 5050)
cd backend && npm install
npx prisma generate && npx prisma migrate deploy
npm run seed
npm run dev

# 2. Frontend (React 19 + Vite 8, new terminal)
cd frontend && npm install
npm run dev

# 3. Production Builds & Lint
npm --prefix frontend run lint
npm --prefix frontend run build
npm --prefix backend run build`}</pre>
            </div>

            <div className="card card-pad" style={{ display: 'grid', gap: 12 }}>
              <h2 style={{ fontSize: '1.12rem' }}>Environment Variables</h2>
              <div className="grid-2" style={{ gap: 14 }}>
                <div>
                  <strong style={{ fontSize: '0.86rem', display: 'block', marginBottom: 6 }}>Frontend (Netlify)</strong>
                  <pre className="docs-code">{`VITE_API_URL=https://trustmarket-oppt.onrender.com/api/v1`}</pre>
                </div>
                <div>
                  <strong style={{ fontSize: '0.86rem', display: 'block', marginBottom: 6 }}>Backend (Render)</strong>
                  <pre className="docs-code">{`NODE_ENV=production
DATABASE_URL=<postgres-connection-url>
FRONTEND_URL=https://trustmarketbd.netlify.app
JWT_ACCESS_SECRET=<random-secret>
JWT_REFRESH_SECRET=<random-secret>
# Free HTTPS Email OTP (Render blocks SMTP 587):
BREVO_API_KEY=<xkeysib-...>
EMAIL_FROM=TrustMarket <moajfahad@gmail.com>`}</pre>
                </div>
              </div>
            </div>

            <div className="card card-pad" style={{ display: 'grid', gap: 10 }}>
              <h2 style={{ fontSize: '1.12rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Users size={17} color="var(--green-700)" /> Seeded Database Test Accounts
              </h2>
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Email</th>
                      <th>Password</th>
                      <th>State</th>
                      <th>Purpose</th>
                    </tr>
                  </thead>
                  <tbody>
                    {SEED_ACCOUNTS.map((a) => (
                      <tr key={a.email}>
                        <td className="mono" style={{ fontSize: '0.8rem' }}>{a.email}</td>
                        <td className="mono" style={{ fontSize: '0.8rem' }}>{a.pass}</td>
                        <td><span className="pill pill-green" style={{ fontSize: '0.68rem' }}>{a.role}</span></td>
                        <td style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{a.notes}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
