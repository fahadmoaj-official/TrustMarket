import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  Pause,
  Play,
  Sparkles,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useApp } from '../../context/useApp'

interface SceneStep {
  id: number
  short: string
  headline: string
  detail: string
  buyerBubble: string
  hubBubble: string
  sellerBubble: string
  activeActor: 'buyer' | 'hub' | 'seller' | 'both'
  cashX: number
  cashY: number
  cashVisible: boolean
  cashTag: string
  truckX: number
  parcelVisible: boolean
  parcelX: number
  showInspectRing: boolean
  hubStatus: string
  tone: 'green' | 'gold' | 'danger'
}

const SCENE_STEPS: SceneStep[] = [
  {
    id: 0,
    short: 'Cash Paid',
    headline: 'Buyer pays ৳4,950 cash directly to TrustMarket',
    detail: 'Money never goes blindly to an unknown seller — TrustMarket holds it safely first.',
    buyerBubble: 'Paid ৳4,950 to TrustMarket!',
    hubBubble: 'Receiving cash safely...',
    sellerBubble: 'Waiting for payment confirm',
    activeActor: 'buyer',
    cashX: 430,
    cashY: 162,
    cashVisible: true,
    cashTag: '৳4,950 Cash',
    truckX: 760,
    parcelVisible: false,
    parcelX: 980,
    showInspectRing: false,
    hubStatus: 'RECEIVING CASH',
    tone: 'gold',
  },
  {
    id: 1,
    short: 'Payment Done',
    headline: 'TrustMarket confirms: “Payment Done — ship the product!”',
    detail: 'The verified escrow vault locks the cash and instantly tells the verified seller to dispatch.',
    buyerBubble: 'My cash is locked safely ✓',
    hubBubble: 'Payment Done! Ship product now →',
    sellerBubble: 'Got it! Packing now 📦',
    activeActor: 'hub',
    cashX: 600,
    cashY: 148,
    cashVisible: true,
    cashTag: '৳ LOCKED ✓',
    truckX: 760,
    parcelVisible: true,
    parcelX: 920,
    showInspectRing: false,
    hubStatus: 'PAYMENT DONE ✓',
    tone: 'green',
  },
  {
    id: 2,
    short: 'Shipping',
    headline: 'Verified Seller sends the sealed product via courier',
    detail: 'TrustMarket tracks the parcel all the way from the seller’s hands to the buyer’s door.',
    buyerBubble: 'Watching live tracking!',
    hubBubble: 'Cash stays locked during transit',
    sellerBubble: 'Verified parcel on the way!',
    activeActor: 'seller',
    cashX: 600,
    cashY: 148,
    cashVisible: true,
    cashTag: '৳ PROTECTED',
    truckX: 345,
    parcelVisible: false,
    parcelX: 420,
    showInspectRing: false,
    hubStatus: 'HOLDING SAFE',
    tone: 'green',
  },
  {
    id: 3,
    short: '48h Check',
    headline: 'Buyer checks the product inside a 48-hour safe slot',
    detail: 'Open the box, test the item, confirm it matches the listing — zero pressure.',
    buyerBubble: 'Checking quality (48h slot)...',
    hubBubble: 'Awaiting buyer approval',
    sellerBubble: 'Ready for payout!',
    activeActor: 'buyer',
    cashX: 600,
    cashY: 148,
    cashVisible: true,
    cashTag: '48h CHECK',
    truckX: 255,
    parcelVisible: true,
    parcelX: 235,
    showInspectRing: true,
    hubStatus: 'BUYER INSPECTING',
    tone: 'gold',
  },
  {
    id: 4,
    short: 'Seller Paid',
    headline: 'Approved! TrustMarket releases ৳4,950 to Seller',
    detail: 'Happy buyer keeps the authentic item, honest seller receives guaranteed payment instantly.',
    buyerBubble: 'Real item! Approved ✓',
    hubBubble: 'Released ৳4,950 to Seller ✓',
    sellerBubble: 'Payment received! Thank you!',
    activeActor: 'both',
    cashX: 830,
    cashY: 162,
    cashVisible: true,
    cashTag: '৳ PAID ✓',
    truckX: 255,
    parcelVisible: false,
    parcelX: 235,
    showInspectRing: false,
    hubStatus: 'COMPLETE ✓',
    tone: 'green',
  },
]

/**
 * HeroSectionThree (Default Active Hero):
 * Seamless, built-in editorial animation with expressive human Buyer & Seller characters,
 * explicit cash payment to TrustMarket, live "Payment Done — ship the product!" speech bubbles,
 * and smooth delivery truck / refund protection storytelling.
 *
 * Previous designs remain preserved in:
 * - HeroSectionOne.tsx (UI 1)
 * - HeroSectionTwo.tsx (UI 2)
 */
export function HeroSectionThree() {
  const { navigate, isAuthenticated } = useApp()
  const [stepIdx, setStepIdx] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [refundMode, setRefundMode] = useState(false)

  useEffect(() => {
    if (!playing || refundMode) return
    const timer = window.setInterval(() => {
      setStepIdx((prev) => (prev + 1) % SCENE_STEPS.length)
    }, 3800)
    return () => window.clearInterval(timer)
  }, [playing, refundMode])

  const step = SCENE_STEPS[stepIdx]

  const buyerBubble = refundMode ? 'Fake item! Reporting issue!' : step.buyerBubble
  const hubBubble = refundMode ? 'Frozen! Full refund to Buyer ✓' : step.hubBubble
  const sellerBubble = refundMode ? 'Payout held for review' : step.sellerBubble
  const cashX = refundMode ? 245 : step.cashX
  const cashY = refundMode ? 162 : step.cashY
  const cashTag = refundMode ? '৳ REFUNDED' : step.cashTag
  const cashFill = refundMode ? '#DC2626' : step.tone === 'gold' ? '#D97706' : '#059669'
  const headline = refundMode
    ? 'Issue reported? TrustMarket refunds the Buyer’s cash!'
    : step.headline
  const detail = refundMode
    ? 'If the product is fake or damaged, TrustMarket freezes the escrow vault and returns every taka after reviewing proof.'
    : step.detail

  return (
    <section className="h3-hero" aria-label="TrustMarket interactive human escrow story">
      <div className="h3-ambient-glow" aria-hidden="true" />

      <div className="container h3-top">
        <div className="h3-eyebrow-pill">
          <Sparkles size={13} />
          Trust Before Transaction · Safe Digital Escrow
        </div>

        <h1 className="h3-title">
          Real People. <span className="h3-green">Verified Trust.</span>{' '}
          <span className="h3-gold">Zero Fraud.</span>
        </h1>

        <p className="h3-sub">
          Pay cash safely to <strong>TrustMarket</strong> first — we confirm <em>“Payment Done”</em> to the verified seller, track your parcel, and only release money once you approve.
        </p>

        <div className="h3-cta-row">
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
            Browse Verified Shop
          </button>
        </div>
      </div>

      {/* Seamless Full-Width Built-In Animation Stage (No heavy card box!) */}
      <div className="h3-stage-band">
        <div className="h3-stage-inner">
          <svg
            viewBox="0 0 1200 390"
            className="h3-svg"
            role="img"
            aria-label="Verified Buyer pays cash to TrustMarket, TrustMarket tells Verified Seller Payment Done ship product, courier delivers, buyer inspects and confirms"
          >
            <defs>
              <linearGradient id="h3Ground" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ECFDF5" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#D1FAE5" stopOpacity="0.55" />
              </linearGradient>
              <linearGradient id="h3HubGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#022C22" />
                <stop offset="100%" stopColor="#047857" />
              </linearGradient>
              <linearGradient id="h3CashGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#059669" />
                <stop offset="100%" stopColor="#10B981" />
              </linearGradient>
              <filter id="h3Soft" x="-20%" y="-20%" width="140%" height="150%">
                <feDropShadow dx="0" dy="10" stdDeviation="10" floodColor="#064E3B" floodOpacity="0.12" />
              </filter>
            </defs>

            {/* Soft Open Horizon Curves (blends seamlessly into page white!) */}
            <ellipse cx="600" cy="340" rx="640" ry="74" fill="url(#h3Ground)" />
            <ellipse cx="185" cy="332" rx="135" ry="18" fill="#A7F3D0" opacity="0.48" />
            <ellipse cx="600" cy="332" rx="150" ry="20" fill="#6EE7B7" opacity="0.38" />
            <ellipse cx="1015" cy="332" rx="135" ry="18" fill="#FDE68A" opacity="0.48" />

            {/* Subtle Dotted Connection Arcs */}
            <path
              d="M250 185 Q425 90 545 162"
              fill="none"
              stroke={refundMode ? '#F87171' : stepIdx === 0 ? '#D97706' : '#6EE7B7'}
              strokeWidth="3.5"
              strokeDasharray="8 9"
              className="h2-dash-flow"
            />
            <path
              d="M655 162 Q775 90 950 185"
              fill="none"
              stroke={!refundMode && (stepIdx === 1 || stepIdx === 4) ? '#10B981' : '#A7F3D0'}
              strokeWidth="3.5"
              strokeDasharray="8 9"
              className="h2-dash-flow"
            />

            {/* Clean Sleek Delivery Lane */}
            <rect x="195" y="298" width="810" height="22" rx="11" fill="#1F322C" />
            <line
              x1="215"
              y1="309"
              x2="985"
              y2="309"
              stroke="#A7F3D0"
              strokeWidth="2.5"
              strokeDasharray="14 14"
              className={stepIdx === 2 ? 'h2-road-move' : ''}
            />

            {/* ============================
                LEFT CHARACTER: VERIFIED BUYER (Human!)
               ============================ */}
            <g className={`h3-actor ${step.activeActor === 'buyer' || step.activeActor === 'both' || refundMode ? 'is-active' : ''}`}>
              {/* Soft halo */}
              <circle cx="170" cy="235" r="76" fill={refundMode ? '#FEE2E2' : '#D1FAE5'} opacity="0.45" />

              {/* Legs */}
              <rect x="148" y="268" width="16" height="54" rx="8" fill="#1E293B" />
              <rect x="174" y="268" width="16" height="54" rx="8" fill="#1E293B" />
              {/* Shoes */}
              <ellipse cx="154" cy="322" rx="12" ry="6" fill="#064E3B" />
              <ellipse cx="182" cy="322" rx="12" ry="6" fill="#064E3B" />

              {/* Torso (Crisp Emerald Sweater) */}
              <rect x="136" y="198" width="66" height="78" rx="22" fill="#059669" filter="url(#h3Soft)" />
              <path d="M156 198 L169 218 L182 198" fill="#ECFDF5" opacity="0.9" />

              {/* Right Arm reaching forward with phone / cash gesture */}
              <g className={stepIdx === 0 ? 'h3-arm-pay' : ''} style={{ transformOrigin: '196px 218px' }}>
                <rect x="190" y="210" width="46" height="16" rx="8" fill="#047857" />
                <circle cx="236" cy="218" r="9" fill="#F1C29B" />
                {/* Smartphone in hand */}
                <rect x="234" y="196" width="14" height="24" rx="3" fill="#0F172A" stroke="#34D399" strokeWidth="1.5" />
              </g>
              {/* Left Arm relaxed */}
              <rect x="122" y="212" width="18" height="44" rx="9" fill="#047857" />
              <circle cx="131" cy="256" r="8" fill="#F1C29B" />

              {/* Head */}
              <circle cx="169" cy="162" r="28" fill="#F1C29B" filter="url(#h3Soft)" />
              {/* Hair */}
              <path d="M141 160 Q143 128 172 132 Q196 134 197 160 Q190 144 169 144 Q148 144 141 160 Z" fill="#1F2937" />
              {/* Friendly Eyes & Smile */}
              <circle cx="160" cy="162" r="2.8" fill="#0F172A" />
              <circle cx="179" cy="162" r="2.8" fill="#0F172A" />
              {refundMode ? (
                <path d="M160 178 Q169 171 178 178" fill="none" stroke="#991B1B" strokeWidth="2.6" strokeLinecap="round" />
              ) : (
                <path d="M160 173 Q169 182 178 173" fill="none" stroke="#7C2D12" strokeWidth="2.6" strokeLinecap="round" />
              )}

              {/* TrustMark Verified Buyer Badge pinned on shoulder */}
              <circle cx="136" cy="200" r="14" fill="#047857" stroke="#FFFFFF" strokeWidth="2.5" />
              <path d="M130 200 L134 204 L142 195" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />

              {/* Inspection Countdown Ring when checking */}
              {step.showInspectRing && !refundMode && (
                <g transform="translate(238, 174)">
                  <circle r="24" fill="#FFFBEB" stroke="#F59E0B" strokeWidth="3.5" className="h2-vault-pulse" />
                  <text y="4" textAnchor="middle" fill="#B45309" fontSize="11" fontWeight="800">48h</text>
                </g>
              )}

              {/* Label Pill */}
              <rect x="96" y="336" width="146" height="28" rx="14" fill="#064E3B" />
              <text x="169" y="354" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
                Verified Buyer
              </text>

              {/* Speech Bubble */}
              <g filter="url(#h3Soft)" transform="translate(46, 52)">
                <rect width="232" height="44" rx="16" fill={refundMode ? '#FEF2F2' : '#FFFFFF'} stroke={refundMode ? '#F87171' : '#34D399'} strokeWidth="2.2" />
                <polygon points="104,44 126,44 118,56" fill={refundMode ? '#FEF2F2' : '#FFFFFF'} />
                <text x="116" y="27" textAnchor="middle" fill={refundMode ? '#991B1B' : '#064E3B'} fontSize="12.5" fontWeight="700">
                  {buyerBubble}
                </text>
              </g>
            </g>

            {/* ============================
                CENTER HUB: TRUSTMARKET ESCROW DESK
               ============================ */}
            <g className={`h3-actor ${step.activeActor === 'hub' ? 'is-active' : ''}`}>
              <circle
                cx="600"
                cy="218"
                r="92"
                fill={refundMode ? '#FEE2E2' : stepIdx === 1 ? '#A7F3D0' : '#D1FAE5'}
                opacity="0.55"
                className="h2-vault-pulse"
              />

              {/* Central TrustMarket Shield Stand */}
              <g filter="url(#h3Soft)">
                <path
                  d="M600 120 L674 148 V218 C674 260 638 286 600 300 C562 286 526 260 526 218 V148 Z"
                  fill="url(#h3HubGrad)"
                  stroke={refundMode ? '#F87171' : '#34D399'}
                  strokeWidth="4"
                />
                {/* Inner soft shield */}
                <path
                  d="M600 136 L658 158 V215 C658 248 630 270 600 282 C570 270 542 248 542 215 V158 Z"
                  fill="rgba(255,255,255,0.08)"
                />
                <text x="600" y="182" textAnchor="middle" fill="#FFFFFF" fontSize="13.5" fontWeight="800" letterSpacing="0.8">
                  TRUSTMARKET
                </text>
                <rect x="572" y="198" width="56" height="44" rx="9" fill="#FFFFFF" />
                <circle cx="600" cy="216" r="6" fill="#059669" />
                <rect x="598" y="218" width="4" height="12" rx="2" fill="#059669" />
                <path d="M586 198 V186 A14 14 0 0 1 614 186 V198" fill="none" stroke="#FDE68A" strokeWidth="5" strokeLinecap="round" />

                <text x="600" y="264" textAnchor="middle" fill="#A7F3D0" fontSize="10.2" fontWeight="800" letterSpacing="0.5">
                  {refundMode ? 'ESCROW FROZEN' : step.hubStatus}
                </text>
              </g>

              {/* Center Hub Speech Bubble — BIG & CLEAR */}
              <g filter="url(#h3Soft)" transform="translate(454, 30)">
                <rect
                  width="292"
                  height="52"
                  rx="18"
                  fill={refundMode ? '#DC2626' : stepIdx === 1 ? '#047857' : '#064E3B'}
                  stroke={refundMode ? '#FCA5A5' : '#6EE7B7'}
                  strokeWidth="2.5"
                />
                <polygon
                  points="134,52 158,52 146,66"
                  fill={refundMode ? '#DC2626' : stepIdx === 1 ? '#047857' : '#064E3B'}
                />
                <text x="146" y="31" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="800">
                  {hubBubble}
                </text>
              </g>

              <rect x="520" y="336" width="160" height="28" rx="14" fill="#022C22" />
              <text x="600" y="354" textAnchor="middle" fill="#A7F3D0" fontSize="12" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
                TrustMarket Vault
              </text>
            </g>

            {/* ============================
                RIGHT CHARACTER: VERIFIED SELLER (Human!)
               ============================ */}
            <g className={`h3-actor ${step.activeActor === 'seller' || step.activeActor === 'both' ? 'is-active' : ''}`}>
              <circle cx="1028" cy="235" r="76" fill="#FEF3C7" opacity="0.55" />

              {/* Legs */}
              <rect x="1008" y="268" width="16" height="54" rx="8" fill="#1E293B" />
              <rect x="1034" y="268" width="16" height="54" rx="8" fill="#1E293B" />
              <ellipse cx="1014" cy="322" rx="12" ry="6" fill="#78350F" />
              <ellipse cx="1042" cy="322" rx="12" ry="6" fill="#78350F" />

              {/* Torso (Warm Amber / White Apron Shopkeeper!) */}
              <rect x="996" y="198" width="66" height="78" rx="22" fill="#D97706" filter="url(#h3Soft)" />
              <rect x="1006" y="220" width="46" height="54" rx="10" fill="#FFFBEB" opacity="0.95" />

              {/* Left Arm holding verified package */}
              <g className={stepIdx === 1 ? 'h3-arm-ship' : ''} style={{ transformOrigin: '998px 218px' }}>
                <rect x="954" y="210" width="46" height="16" rx="8" fill="#B45309" />
                <circle cx="954" cy="218" r="9" fill="#E8B288" />
              </g>
              {/* Right Arm waving / happy */}
              <rect x="1058" y="212" width="18" height="44" rx="9" fill="#B45309" />
              <circle cx="1067" cy="256" r="8" fill="#E8B288" />

              {/* Head */}
              <circle cx="1029" cy="162" r="28" fill="#E8B288" filter="url(#h3Soft)" />
              {/* Hair / Hijab-friendly neutral stylish hair */}
              <path d="M1001 160 Q1004 128 1030 132 Q1055 134 1057 160 Q1048 144 1029 144 Q1010 144 1001 160 Z" fill="#292524" />
              {/* Eyes & Warm Smile */}
              <circle cx="1020" cy="162" r="2.8" fill="#0F172A" />
              <circle cx="1038" cy="162" r="2.8" fill="#0F172A" />
              <path d="M1020 173 Q1029 182 1038 173" fill="none" stroke="#7C2D12" strokeWidth="2.6" strokeLinecap="round" />

              {/* Gold-Ringed Verified Seller Badge pinned on shoulder */}
              <circle cx="1062" cy="200" r="14" fill="#059669" stroke="#F59E0B" strokeWidth="2.8" />
              <path d="M1056 200 L1060 204 L1068 195" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />

              <rect x="955" y="336" width="146" height="28" rx="14" fill="#92400E" />
              <text x="1028" y="354" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
                Verified Seller
              </text>

              {/* Seller Speech Bubble */}
              <g filter="url(#h3Soft)" transform="translate(918, 52)">
                <rect width="236" height="44" rx="16" fill="#FFFFFF" stroke="#F59E0B" strokeWidth="2.2" />
                <polygon points="102,44 124,44 114,56" fill="#FFFFFF" />
                <text x="118" y="27" textAnchor="middle" fill="#92400E" fontSize="12.5" fontWeight="700">
                  {sellerBubble}
                </text>
              </g>
            </g>

            {/* ============================
                ANIMATED PARCEL BOX
               ============================ */}
            {step.parcelVisible && (
              <g
                className="h3-parcel"
                style={{ transform: `translate(${step.parcelX}px, 214px)` }}
                filter="url(#h3Soft)"
              >
                <rect x="-24" y="-20" width="48" height="40" rx="7" fill="#D97706" stroke="#FFFFFF" strokeWidth="2.5" />
                <rect x="-6" y="-20" width="12" height="40" fill="#FEF3C7" opacity="0.85" />
                <circle cx="0" cy="0" r="9" fill="#059669" />
                <path d="M-4 0 L-1 3 L4 -3" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" fill="none" />
              </g>
            )}

            {/* ============================
                SMOOTH COURIER TRUCK ON LANE (Facing LEFT: Seller → Buyer!)
               ============================ */}
            <g
              className="h3-truck"
              style={{ transform: `translate(${step.truckX}px, 268px)` }}
              filter="url(#h3Soft)"
            >
              {/* Left-facing Cab */}
              <path d="M39 10 H13 Q7 10 4 18 L0 36 H39 Z" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="2" />
              <path d="M33 15 H17 L11 26 H33 Z" fill="#ECFDF5" />
              {/* Cargo Box */}
              <rect x="39" y="0" width="76" height="36" rx="7" fill="#059669" stroke="#FFFFFF" strokeWidth="2" />
              <text x="77" y="22" textAnchor="middle" fill="#FFFFFF" fontSize="8.8" fontWeight="800" letterSpacing="0.5">
                EXPRESS
              </text>
              <g className={stepIdx === 2 ? 'h2-wheel-spin' : ''} style={{ transformOrigin: '21px 37px' }}>
                <circle cx="21" cy="37" r="9.5" fill="#0F172A" />
                <circle cx="21" cy="37" r="3.5" fill="#D1FAE5" />
              </g>
              <g className={stepIdx === 2 ? 'h2-wheel-spin' : ''} style={{ transformOrigin: '91px 37px' }}>
                <circle cx="91" cy="37" r="9.5" fill="#0F172A" />
                <circle cx="91" cy="37" r="3.5" fill="#D1FAE5" />
              </g>
            </g>

            {/* ============================
                ANIMATED CASH NOTE / TAKA PACKET
               ============================ */}
            {step.cashVisible && (
              <g
                className="h3-cash"
                style={{ transform: `translate(${cashX}px, ${cashY}px)` }}
                filter="url(#h3Soft)"
              >
                <rect x="-58" y="-20" width="116" height="38" rx="19" fill={cashFill} stroke="#FFFFFF" strokeWidth="3" />
                <rect x="-48" y="-12" width="18" height="22" rx="4" fill="rgba(255,255,255,0.22)" />
                <text x="-39" y="4" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="800">৳</text>
                <text x="11" y="4" textAnchor="middle" fill="#FFFFFF" fontSize="11.5" fontWeight="800">
                  {cashTag.replace('৳ ', '')}
                </text>
              </g>
            )}
          </svg>

          {/* Integrated Clean Story Controls (No bulky outer box!) */}
          <div className="h3-controls-bar">
            <div className="h3-caption">
              <div className="h3-caption-kicker" data-tone={refundMode ? 'danger' : step.tone}>
                {refundMode ? <AlertTriangle size={14} /> : <CheckCircle2 size={14} />}
                {refundMode ? 'Fraud Protection Mode' : `Step ${stepIdx + 1} of 5 · ${step.short}`}
              </div>
              <h3>{headline}</h3>
              <p>{detail}</p>
            </div>

            <div className="h3-control-actions">
              <button
                type="button"
                className={`btn btn-sm ${refundMode ? 'btn-danger' : 'btn-secondary'}`}
                onClick={() => {
                  setRefundMode((r) => !r)
                  setPlaying(false)
                }}
              >
                <AlertTriangle size={14} />
                {refundMode ? 'Happy Flow' : 'What if Fraud?'}
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setRefundMode(false)
                  setPlaying((p) => !p)
                }}
              >
                {playing && !refundMode ? <Pause size={14} /> : <Play size={14} />}
                {playing && !refundMode ? 'Pause' : 'Auto'}
              </button>
            </div>
          </div>

          {/* Crisp Step Timeline Strip */}
          <div className="h3-steps-strip" role="tablist" aria-label="Escrow story steps">
            {SCENE_STEPS.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={!refundMode && stepIdx === idx}
                className={`h3-step-item ${!refundMode && stepIdx === idx ? 'active' : ''}`}
                onClick={() => {
                  setRefundMode(false)
                  setStepIdx(idx)
                  setPlaying(false)
                }}
              >
                <span className="h3-step-num">{idx + 1}</span>
                <span className="h3-step-lbl">{s.short}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <a href="#bd-first" className="hero2-scroll-cue" style={{ marginTop: 14 }}>
        <span>Scroll to see Bangladesh&apos;s #1 Fraud-Free Marketplace</span>
        <ArrowDown size={15} />
      </a>
    </section>
  )
}
