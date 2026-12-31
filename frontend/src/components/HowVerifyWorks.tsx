import { CheckCircle2, Pause, Play } from 'lucide-react'
import { useEffect, useState } from 'react'
import { COPY } from '../data/i18n'
import { useApp } from '../context/useApp'

const VERIFY_FLOW = [
  {
    step: 0,
    title: '1. Live NID + Face Scan',
    titleBn: '১. লাইভ এনআইডি ও ফেস স্ক্যান',
    desc: 'User opens live camera — captures NID front, back & 3 face angles (center, left, right).',
    descBn: 'ইউজার লাইভ ক্যামেরায় এনআইডির দুই পাশ এবং মুখের ৩টি দিকের ছবি তোলে।',
    packetX: 300,
    packetLabel: 'NID + 3 Face Shots',
    govState: 'Waiting',
    badgeVisible: false,
  },
  {
    step: 1,
    title: '2. Secure Check with BD Gov API',
    titleBn: '২. বাংলাদেশ গভমেন্ট এপিআই যাচাই',
    desc: 'TrustMarket privately verifies the NID and face match with the Bangladesh Government server.',
    descBn: 'TrustMarket গোপনে বাংলাদেশ সরকারের সার্ভার থেকে এনআইডি ও ফেস মিলিয়ে যাচাই করে।',
    packetX: 600,
    packetLabel: 'Checking Match...',
    govState: 'Matching 98.4%',
    badgeVisible: false,
  },
  {
    step: 2,
    title: '3. Gov Confirms Match ✓',
    titleBn: '৩. গভমেন্ট অ্যাপ্রুভাল পাঠায় ✓',
    desc: 'Government verification confirms real identity and sends approval back to TrustMarket Admin.',
    descBn: 'যাচাই সঠিক হলে অনুমোদন সংকেত TrustMarket অ্যাডমিনের কাছে ফিরে আসে।',
    packetX: 900,
    packetLabel: 'MATCHED ✓',
    govState: 'Verified ✓',
    badgeVisible: false,
  },
  {
    step: 3,
    title: '4. Verified Badge Granted!',
    titleBn: '৪. ভেরিফায়েড ব্যাজ চালু!',
    desc: 'Admin grants final approval and the green TrustMark Verified badge appears on the account.',
    descBn: 'অ্যাডমিন অ্যাপ্রুভ করলে ইউজারের প্রোফাইলে সবুজ ভেরিফায়েড ব্যাজ যুক্ত হয়ে যায়।',
    packetX: 195,
    packetLabel: 'BADGE ACTIVE',
    govState: 'Approved ✓',
    badgeVisible: true,
  },
]

/**
 * Seamless built-in "How Verification Works" auto-playing animation
 * integrated directly onto the Home page (no bulky outer card).
 */
export function HowVerifyWorks() {
  const { lang } = useApp()
  const t = COPY[lang]
  const [idx, setIdx] = useState(0)
  const [playing, setPlaying] = useState(true)

  useEffect(() => {
    if (!playing) return
    const timer = window.setInterval(() => {
      setIdx((p) => (p + 1) % VERIFY_FLOW.length)
    }, 3200)
    return () => window.clearInterval(timer)
  }, [playing])

  const active = VERIFY_FLOW[idx]

  return (
    <section className="hvw-section" aria-label="How identity verification works">
      <div className="container">
        <div className="hvw-head">
          <div>
            <span className="eyebrow">Auto-Playing Verification Flow</span>
            <h2 className="section-title" style={{ marginBottom: 4 }}>{t.howVerifyTitle}</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.94rem' }}>{t.howVerifySub}</p>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setPlaying((p) => !p)}
          >
            {playing ? <Pause size={14} /> : <Play size={14} />}
            {playing ? t.pause : t.autoPlay}
          </button>
        </div>

        {/* Seamless SVG Animation Band */}
        <svg viewBox="0 0 1200 280" className="hvw-svg" role="img" aria-label="User NID scan to BD Gov API to Verified Badge">
          <defs>
            <linearGradient id="hvwGov" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#064E3B" />
              <stop offset="100%" stopColor="#047857" />
            </linearGradient>
          </defs>

          {/* Ground curve */}
          <ellipse cx="600" cy="245" rx="580" ry="30" fill="#DCFCE7" opacity="0.55" />

          {/* Connecting Line */}
          <line x1="210" y1="142" x2="990" y2="142" stroke="#A7F3D0" strokeWidth="4" strokeDasharray="10 10" className="h2-dash-flow" />

          {/* NODE 1: USER + FACE + NID */}
          <g transform="translate(195, 138)">
            <circle r="64" fill={idx === 0 || idx === 3 ? '#D1FAE5' : '#FFFFFF'} stroke="#10B981" strokeWidth="3" />
            {/* Human Silhouette */}
            <circle cy="-16" r="18" fill="#059669" />
            <path d="M-28 28 Q0 4 28 28 Z" fill="#059669" />
            {active.badgeVisible && (
              <g transform="translate(42, -40)">
                <circle r="18" fill="#047857" stroke="#FFFFFF" strokeWidth="3" />
                <path d="M-7 0 L-2 5 L8 -6" stroke="#FFFFFF" strokeWidth="3.2" fill="none" strokeLinecap="round" />
              </g>
            )}
            <text y="92" textAnchor="middle" fill="#064E3B" fontSize="14" fontWeight="800">
              {lang === 'bn' ? 'ইউজার (NID + ফেস)' : 'User (NID + Face)'}
            </text>
          </g>

          {/* NODE 2: TRUSTMARKET ENGINE */}
          <g transform="translate(500, 138)">
            <rect x="-74" y="-58" width="148" height="116" rx="22" fill="#FFFFFF" stroke="#059669" strokeWidth="3" />
            <rect x="-36" y="-22" width="72" height="44" rx="10" fill="#ECFDF5" stroke="#34D399" strokeWidth="2" />
            <text y="5" textAnchor="middle" fill="#064E3B" fontSize="12" fontWeight="800">SCAN</text>
            <text y="92" textAnchor="middle" fill="#064E3B" fontSize="14" fontWeight="800">
              TrustMarket
            </text>
          </g>

          {/* NODE 3: BANGLADESH GOV SERVER */}
          <g transform="translate(805, 138)">
            <rect x="-78" y="-62" width="156" height="124" rx="22" fill="url(#hvwGov)" stroke={idx >= 2 ? '#34D399' : '#065F46'} strokeWidth="3.5" />
            <text y="-20" textAnchor="middle" fill="#FDE68A" fontSize="12" fontWeight="800">BD GOV API</text>
            <text y="6" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="700">{active.govState}</text>
            <text y="32" textAnchor="middle" fill="#A7F3D0" fontSize="10">NID &amp; Face Match</text>
            <text y="92" textAnchor="middle" fill="#064E3B" fontSize="14" fontWeight="800">
              {lang === 'bn' ? 'বাংলাদেশ গভঃ সার্ভার' : 'BD Gov Verification'}
            </text>
          </g>

          {/* NODE 4: ADMIN APPROVAL */}
          <g transform="translate(1035, 138)">
            <circle r="52" fill={idx >= 2 ? '#FEF3C7' : '#FFFFFF'} stroke="#D97706" strokeWidth="3" />
            <path d="M-14 0 L-4 10 L16 -12" stroke={idx >= 2 ? '#059669' : '#CBD5E1'} strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <text y="92" textAnchor="middle" fill="#064E3B" fontSize="14" fontWeight="800">
              {lang === 'bn' ? 'অ্যাডমিন অ্যাপ্রুভ' : 'Admin Approval'}
            </text>
          </g>

          {/* Moving Packet Pill */}
          <g style={{ transform: `translate(${active.packetX}px, 50px)`, transition: 'transform 0.9s cubic-bezier(0.22,1,0.36,1)' }}>
            <rect x="-74" y="-18" width="148" height="34" rx="17" fill="#064E3B" stroke="#FFFFFF" strokeWidth="2.5" />
            <text y="4" textAnchor="middle" fill="#A7F3D0" fontSize="11.5" fontWeight="800">{active.packetLabel}</text>
          </g>
        </svg>

        {/* Plain Text Step Explanation Below */}
        <div className="hvw-steps">
          {VERIFY_FLOW.map((s, i) => (
            <button
              key={s.step}
              type="button"
              className={`hvw-step ${idx === i ? 'active' : ''}`}
              onClick={() => {
                setIdx(i)
                setPlaying(false)
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '0.86rem', marginBottom: 4 }}>
                {idx === i && <CheckCircle2 size={15} color="var(--green-600)" />}
                <span>{lang === 'bn' ? s.titleBn : s.title}</span>
              </div>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textAlign: 'left' }}>
                {lang === 'bn' ? s.descBn : s.desc}
              </p>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
