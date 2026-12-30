import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  Pause,
  Play,
  ShieldCheck,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useApp } from '../../context/useApp'

interface StoryPhase {
  id: number
  label: string
  caption: string
  subCaption: string
  truckX: number
  coinX: number
  coinY: number
  coinLabel: string
  coinColor: string
  vaultStatus: string
  buyerMood: string
  sellerMood: string
  tone: 'green' | 'gold' | 'danger'
}

const PHASES: StoryPhase[] = [
  {
    id: 0,
    label: '1. Buyer Pays Safe',
    caption: 'Buyer sends ৳4,950 to TrustMarket — NOT directly to the seller!',
    subCaption: 'Money locks safely inside the green escrow vault first.',
    truckX: 118,
    coinX: 590,
    coinY: 162,
    coinLabel: '৳ LOCKED',
    coinColor: '#D97706',
    vaultStatus: 'LOCKING ৳4,950',
    buyerMood: 'Paying Safe',
    sellerMood: 'Order Received!',
    tone: 'gold',
  },
  {
    id: 1,
    label: '2. Seller Dispatches',
    caption: 'TrustMarket notifies the verified seller & the delivery truck hits the road!',
    subCaption: 'Every seller shop has a verified NID & business badge.',
    truckX: 430,
    coinX: 600,
    coinY: 132,
    coinLabel: '৳ SAFE',
    coinColor: '#059669',
    vaultStatus: 'MONEY PROTECTED',
    buyerMood: 'Tracking Truck',
    sellerMood: 'Shipped Box',
    tone: 'green',
  },
  {
    id: 2,
    label: '3. Delivering To Door',
    caption: 'TrustMarket Express truck delivers the sealed parcel straight to the buyer.',
    subCaption: 'Money stays locked in the center vault the whole journey.',
    truckX: 830,
    coinX: 600,
    coinY: 132,
    coinLabel: '৳ HELD',
    coinColor: '#059669',
    vaultStatus: 'WAITING CHECK',
    buyerMood: 'Parcel Arrived!',
    sellerMood: 'In Escrow',
    tone: 'green',
  },
  {
    id: 3,
    label: '4. 48h Safe Check',
    caption: 'Buyer opens & checks the product inside a 48-hour inspection slot.',
    subCaption: 'Real product matches the listing? Approve it with one tap!',
    truckX: 860,
    coinX: 600,
    coinY: 132,
    coinLabel: '48h CHECK',
    coinColor: '#D97706',
    vaultStatus: 'INSPECTING...',
    buyerMood: 'Checking Box',
    sellerMood: 'Standing By',
    tone: 'gold',
  },
  {
    id: 4,
    label: '5. Released!',
    caption: 'Buyer approves — TrustMarket releases ৳4,950 straight to the verified seller!',
    subCaption: 'Zero scams. Happy buyer, guaranteed payout for honest sellers.',
    truckX: 860,
    coinX: 205,
    coinY: 162,
    coinLabel: '৳ PAID!',
    coinColor: '#059669',
    vaultStatus: 'DEAL COMPLETE ✓',
    buyerMood: 'Happy Buyer ✓',
    sellerMood: 'Got ৳4,950 ✓',
    tone: 'green',
  },
]

/**
 * HeroSectionTwo: Full-width visual storybook supply-chain & escrow animation.
 * Designed so anyone — even a child — immediately understands how TrustMarket
 * moves products from Verified Seller to Verified Buyer while protecting money.
 */
export function HeroSectionTwo() {
  const { navigate, isAuthenticated } = useApp()
  const [phaseIdx, setPhaseIdx] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [refundDemo, setRefundDemo] = useState(false)

  useEffect(() => {
    if (!playing || refundDemo) return
    const timer = window.setInterval(() => {
      setPhaseIdx((prev) => (prev + 1) % PHASES.length)
    }, 3400)
    return () => window.clearInterval(timer)
  }, [playing, refundDemo])

  const phase = PHASES[phaseIdx]
  const displayCoinX = refundDemo ? 1005 : phase.coinX
  const displayCoinY = refundDemo ? 162 : phase.coinY
  const displayCoinLabel = refundDemo ? '৳ REFUNDED' : phase.coinLabel
  const displayCoinColor = refundDemo ? '#DC2626' : phase.coinColor
  const displayCaption = refundDemo
    ? 'Fake or damaged product? TrustMarket freezes escrow & refunds the buyer!'
    : phase.caption
  const displaySub = refundDemo
    ? 'Admin reviews photo/video proof and protects the buyer’s taka every time.'
    : phase.subCaption

  return (
    <section className="hero2" aria-label="TrustMarket animated supply chain story">
      <div className="hero2-sky-glow" aria-hidden="true" />

      <div className="container hero2-top">
        <div className="hero2-pill">
          <ShieldCheck size={15} />
          Trust Before Transaction · Live Animated Flow
        </div>

        <h1 className="hero2-title">
          Buy &amp; Sell Online <span className="accent-green">Without Fear.</span>
        </h1>

        <p className="hero2-subtitle">
          Watch how <strong>TrustMarket</strong> stands between every buyer and seller — holding money safely until the real product arrives in your hands.
        </p>

        <div className="hero2-actions">
          <button
            type="button"
            className="btn btn-primary btn-lg"
            onClick={() => navigate(isAuthenticated ? 'dashboard' : 'login')}
          >
            {isAuthenticated ? 'Open My Dashboard' : 'Start Safe Trading'}
            <ArrowRight size={17} />
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-lg"
            onClick={() => navigate('marketplace')}
          >
            Explore Verified Shop
          </button>
        </div>
      </div>

      {/* Full-Width Interactive Supply-Chain Highway Animation */}
      <div className="hero2-stage-wrap">
        <div className="hero2-stage-card">
          <div className="hero2-hud">
            <div className="hero2-phase-badge" data-tone={refundDemo ? 'danger' : phase.tone}>
              {refundDemo ? <AlertTriangle size={14} /> : <CheckCircle2 size={14} />}
              {refundDemo ? 'Refund Protection Mode' : phase.label}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button
                type="button"
                className={`btn btn-sm ${refundDemo ? 'btn-danger' : 'btn-secondary'}`}
                onClick={() => {
                  setRefundDemo((r) => !r)
                  setPlaying(false)
                }}
              >
                <AlertTriangle size={14} />
                {refundDemo ? 'Back to Happy Flow' : 'What if Fraud?'}
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setRefundDemo(false)
                  setPlaying((p) => !p)
                }}
              >
                {playing && !refundDemo ? <Pause size={14} /> : <Play size={14} />}
                {playing && !refundDemo ? 'Pause' : 'Auto Play'}
              </button>
            </div>
          </div>

          {/* Crisp Full-Width Responsive SVG World */}
          <div className="hero2-canvas">
            <svg
              viewBox="0 0 1200 340"
              className="hero2-svg"
              role="img"
              aria-label="Animated diagram of Verified Seller, TrustMarket Escrow Vault, Delivery Truck, and Verified Buyer"
            >
              <defs>
                <linearGradient id="h2Sky" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#F0FDF4" />
                  <stop offset="100%" stopColor="#FFFFFF" />
                </linearGradient>
                <linearGradient id="h2Vault" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#022C22" />
                  <stop offset="100%" stopColor="#047857" />
                </linearGradient>
                <linearGradient id="h2Roof" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#D97706" />
                  <stop offset="100%" stopColor="#F59E0B" />
                </linearGradient>
                <filter id="h2Shadow" x="-15%" y="-15%" width="130%" height="140%">
                  <feDropShadow dx="0" dy="8" stdDeviation="8" floodColor="#064E3B" floodOpacity="0.14" />
                </filter>
              </defs>

              {/* Soft Background Sky + Rolling Hills */}
              <rect x="0" y="0" width="1200" height="340" fill="url(#h2Sky)" />
              <circle cx="1070" cy="64" r="32" fill="#FEF3C7" opacity="0.9" />
              <path d="M0 245 Q220 185 450 232 T920 226 T1200 240 L1200 340 L0 340 Z" fill="#DCFCE7" opacity="0.65" />
              <path d="M0 264 Q310 220 640 258 T1200 248 L1200 340 L0 340 Z" fill="#BBF7D0" opacity="0.45" />

              {/* Soft Floating Clouds */}
              <g className="h2-cloud-a" opacity="0.85">
                <ellipse cx="260" cy="66" rx="44" ry="16" fill="#FFFFFF" />
                <circle cx="246" cy="58" r="18" fill="#FFFFFF" />
                <circle cx="274" cy="56" r="14" fill="#FFFFFF" />
              </g>
              <g className="h2-cloud-b" opacity="0.85">
                <ellipse cx="880" cy="58" rx="48" ry="16" fill="#FFFFFF" />
                <circle cx="868" cy="48" r="19" fill="#FFFFFF" />
                <circle cx="896" cy="50" r="14" fill="#FFFFFF" />
              </g>

              {/* Money Arc Path Guide */}
              <path
                d="M195 168 Q600 42 1005 168"
                fill="none"
                stroke={refundDemo ? '#FCA5A5' : '#A7F3D0'}
                strokeWidth="3.5"
                strokeDasharray="10 10"
                className="h2-dash-flow"
              />

              {/* Highway Road */}
              <rect x="0" y="256" width="1200" height="58" fill="#1F2F29" />
              <rect x="0" y="254" width="1200" height="4" fill="#10B981" />
              <rect x="0" y="314" width="1200" height="26" fill="#ECFDF5" />
              <line
                x1="0"
                y1="285"
                x2="1200"
                y2="285"
                stroke="#FDE68A"
                strokeWidth="4"
                strokeDasharray="24 22"
                className={phaseIdx === 1 || phaseIdx === 2 ? 'h2-road-move' : ''}
              />

              {/* Small Trees for Warm Storybook Life */}
              {[330, 420, 780, 880].map((tx) => (
                <g key={tx}>
                  <rect x={tx - 4} y="232" width="8" height="24" rx="3" fill="#78350F" opacity="0.7" />
                  <circle cx={tx} cy="218" r="20" fill="#10B981" opacity="0.85" />
                  <circle cx={tx + 8} cy="224" r="14" fill="#059669" opacity="0.85" />
                </g>
              ))}

              {/* LEFT STATION: VERIFIED SELLER SHOP */}
              <g filter="url(#h2Shadow)">
                <rect x="76" y="138" width="176" height="118" rx="16" fill="#FFFFFF" stroke="#F59E0B" strokeWidth="3" />
                <path d="M64 148 L92 110 L236 110 L264 148 Z" fill="url(#h2Roof)" />
                {/* Awning stripes */}
                {[92, 128, 164, 200].map((sx) => (
                  <rect key={sx} x={sx} y="142" width="18" height="14" rx="5" fill="#FEF3C7" />
                ))}
                {/* Shop window */}
                <rect x="96" y="172" width="66" height="46" rx="8" fill="#ECFDF5" stroke="#A7F3D0" strokeWidth="2" />
                <rect x="176" y="172" width="56" height="84" rx="8" fill="#FFFBEB" stroke="#FDE68A" strokeWidth="2" />
                <circle cx="222" cy="214" r="4" fill="#B45309" />
                {/* Verified Seller Badge */}
                <circle cx="242" cy="116" r="18" fill="#059669" stroke="#F59E0B" strokeWidth="3" />
                <path d="M234 116 L240 122 L251 110" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
              </g>
              <text x="164" y="274" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
                VERIFIED SELLER
              </text>
              <rect x="98" y="317" width="132" height="20" rx="10" fill="#FEF3C7" />
              <text x="164" y="331" textAnchor="middle" fill="#92400E" fontSize="11" fontWeight="700">
                {refundDemo ? 'Review Hold' : phase.sellerMood}
              </text>

              {/* CENTER HUB: TRUSTMARKET ESCROW VAULT */}
              <g filter="url(#h2Shadow)">
                <circle
                  cx="600"
                  cy="168"
                  r="88"
                  fill={refundDemo ? '#FEE2E2' : '#D1FAE5'}
                  opacity="0.55"
                  className="h2-vault-pulse"
                />
                <path
                  d="M600 66 L682 96 V174 C682 222 644 248 600 264 C556 248 518 222 518 174 V96 Z"
                  fill="url(#h2Vault)"
                  stroke={refundDemo ? '#F87171' : '#34D399'}
                  strokeWidth="4"
                />
                <path
                  d="M600 84 L664 108 V170 C664 208 634 228 600 242 C566 228 536 208 536 170 V108 Z"
                  fill="rgba(255,255,255,0.08)"
                />
                {/* Lock icon inside shield */}
                <rect x="576" y="156" width="48" height="38" rx="8" fill="#FFFFFF" />
                <path d="M585 156 V142 A15 15 0 0 1 615 142 V156" fill="none" stroke="#FDE68A" strokeWidth="6" strokeLinecap="round" />
                <circle cx="600" cy="172" r="5" fill="#047857" />
                <rect x="598" y="175" width="4" height="10" rx="2" fill="#047857" />

                <text x="600" y="122" textAnchor="middle" fill="#D1FAE5" fontSize="13" fontWeight="800" letterSpacing="1.2">
                  TRUSTMARKET
                </text>
                <text x="600" y="216" textAnchor="middle" fill="#A7F3D0" fontSize="11" fontWeight="700">
                  {refundDemo ? 'FUNDS FROZEN' : phase.vaultStatus}
                </text>
              </g>
              <text x="600" y="278" textAnchor="middle" fill="#A7F3D0" fontSize="12" fontWeight="800" fontFamily="Plus Jakarta Sans, sans-serif">
                SAFE ESCROW VAULT
              </text>

              {/* RIGHT STATION: VERIFIED BUYER HOME */}
              <g filter="url(#h2Shadow)">
                <rect x="948" y="146" width="176" height="110" rx="16" fill="#FFFFFF" stroke="#10B981" strokeWidth="3" />
                <path d="M932 156 L1036 96 L1140 156 Z" fill="#065F46" />
                <rect x="972" y="178" width="54" height="78" rx="8" fill="#ECFDF5" stroke="#34D399" strokeWidth="2" />
                <rect x="1044" y="178" width="58" height="44" rx="8" fill="#D1FAE5" stroke="#6EE7B7" strokeWidth="2" />
                {/* Heart/Smile window glow */}
                <circle cx="1073" cy="200" r="9" fill="#059669" />
                {/* Verified Buyer Badge */}
                <circle cx="1116" cy="116" r="18" fill="#059669" stroke="#FFFFFF" strokeWidth="3" />
                <path d="M1108 116 L1114 122 L1125 110" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
              </g>
              <text x="1036" y="274" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
                VERIFIED BUYER
              </text>
              <rect x="970" y="317" width="132" height="20" rx="10" fill={refundDemo ? '#FEE2E2' : '#D1FAE5'} />
              <text x="1036" y="331" textAnchor="middle" fill={refundDemo ? '#991B1B' : '#065F46'} fontSize="11" fontWeight="700">
                {refundDemo ? '৳ Refunded ✓' : phase.buyerMood}
              </text>

              {/* MOVING DELIVERY TRUCK (Smooth CSS Transform!) */}
              <g
                className="h2-truck"
                style={{ transform: `translateX(${phase.truckX}px)` }}
                filter="url(#h2Shadow)"
              >
                {/* Parcel box peeking slightly on top badge */}
                <rect x="12" y="206" width="84" height="50" rx="8" fill="#059669" stroke="#FFFFFF" strokeWidth="2.5" />
                <rect x="26" y="218" width="56" height="24" rx="5" fill="#FFFFFF" />
                <text x="54" y="234" textAnchor="middle" fill="#065F46" fontSize="9.5" fontWeight="800">
                  VERIFIED
                </text>
                {/* Cab */}
                <path d="M96 220 H126 Q134 220 137 229 L142 246 V256 H96 Z" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="2" />
                <path d="M104 226 H123 L130 241 H104 Z" fill="#ECFDF5" />
                {/* Wheels */}
                <g className={phaseIdx === 1 || phaseIdx === 2 ? 'h2-wheel-spin' : ''} style={{ transformOrigin: '34px 260px' }}>
                  <circle cx="34" cy="260" r="13" fill="#0F172A" />
                  <circle cx="34" cy="260" r="5" fill="#D1FAE5" />
                </g>
                <g className={phaseIdx === 1 || phaseIdx === 2 ? 'h2-wheel-spin' : ''} style={{ transformOrigin: '118px 260px' }}>
                  <circle cx="118" cy="260" r="13" fill="#0F172A" />
                  <circle cx="118" cy="260" r="5" fill="#D1FAE5" />
                </g>
              </g>

              {/* FLYING TAKA COIN (৳) */}
              <g
                className="h2-coin"
                style={{ transform: `translate(${displayCoinX}px, ${displayCoinY}px)` }}
                filter="url(#h2Shadow)"
              >
                <rect x="-56" y="-22" width="112" height="38" rx="19" fill={displayCoinColor} stroke="#FFFFFF" strokeWidth="3" />
                <text x="0" y="2" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="800">
                  {displayCoinLabel}
                </text>
              </g>
            </svg>
          </div>

          {/* Crystal-Clear Story Caption Bar */}
          <div className="hero2-caption-bar" data-tone={refundDemo ? 'danger' : phase.tone}>
            <div>
              <h3>{displayCaption}</h3>
              <p>{displaySub}</p>
            </div>
            <div className="hero2-step-pills" role="tablist" aria-label="Story steps">
              {PHASES.map((p, idx) => (
                <button
                  key={p.id}
                  type="button"
                  role="tab"
                  aria-selected={!refundDemo && phaseIdx === idx}
                  className={`hero2-step-chip ${!refundDemo && phaseIdx === idx ? 'active' : ''}`}
                  onClick={() => {
                    setRefundDemo(false)
                    setPhaseIdx(idx)
                    setPlaying(false)
                  }}
                >
                  {p.id + 1}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Scroll Cue into the #1 Bangladesh Fraud-Free Banner */}
        <a href="#bd-first" className="hero2-scroll-cue">
          <span>Scroll to discover Bangladesh&apos;s #1 Fraud-Free Marketplace</span>
          <ArrowDown size={16} />
        </a>
      </div>
    </section>
  )
}
