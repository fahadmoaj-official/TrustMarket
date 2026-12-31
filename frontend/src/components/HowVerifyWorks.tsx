import { CheckCircle2, Pause, Play } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useApp } from '../context/useApp'
import { COPY } from '../data/i18n'

const VERIFY_STEPS = [
  {
    id: 0,
    title: '1. TrustMarket Scans User',
    titleBn: '১. TrustMarket ইউজারকে স্ক্যান করে',
    desc: 'User opens live camera inside their Dashboard — TrustMarket scans NID front, back & 3 live face angles.',
    descBn: 'ড্যাশবোর্ড থেকে লাইভ ক্যামেরা খুলে NID ও মুখের ৩টি দিকের ছবি স্ক্যান করা হয়।',
    badge: 'SCANNING...',
    packetX: 280,
  },
  {
    id: 1,
    title: '2. Sent to BD Gov Server',
    titleBn: '২. বাংলাদেশ গভঃ সার্ভারে যাচাই',
    desc: 'NID and live face data securely travel to Bangladesh Government verification server for identity match.',
    descBn: 'NID ও ফেস ডেটা নিরাপদে বাংলাদেশ গভমেন্ট সার্ভারে পাঠানো হয় মিলিয়ে দেখার জন্য।',
    badge: 'BD GOV CHECK',
    packetX: 590,
  },
  {
    id: 2,
    title: '3. Sent to TrustMarket Admin',
    titleBn: '৩. TrustMarket অ্যাডমিনের কাছে ফলাফল',
    desc: 'After the government server confirms a match, the full dossier arrives at the TrustMarket Admin panel.',
    descBn: 'সার্ভার ম্যাচ নিশ্চিত করলে সম্পূর্ণ রিপোর্ট TrustMarket অ্যাডমিনের কাছে আসে।',
    badge: 'MATCHED 98.4%',
    packetX: 890,
  },
  {
    id: 3,
    title: '4. Admin Approves → Badge Live!',
    titleBn: '৪. অ্যাডমিন অ্যাপ্রুভ → ব্যাজ চালু!',
    desc: 'Admin reviews full details and clicks Approve. The green Verified Badge immediately appears on the profile.',
    descBn: 'অ্যাডমিন সব তথ্য দেখে অ্যাপ্রুভ করলেই প্রোফাইলে সবুজ ভেরিফায়েড ব্যাজ চালু হয়।',
    badge: 'VERIFIED ✓',
    packetX: 165,
  },
]

export function HowVerifyWorks() {
  const { lang } = useApp()
  const t = COPY[lang]
  const [idx, setIdx] = useState(0)
  const [playing, setPlaying] = useState(true)

  useEffect(() => {
    if (!playing) return
    const timer = window.setInterval(() => setIdx((p) => (p + 1) % VERIFY_STEPS.length), 3200)
    return () => window.clearInterval(timer)
  }, [playing])

  const active = VERIFY_STEPS[idx]

  return (
    <section className="hvw-section" aria-label="How identity verification works">
      <div className="container">
        <div className="hvw-head">
          <div>
            <span className="eyebrow">Auto-Playing Verification Flow</span>
            <h2 className="section-title" style={{ marginBottom: 4 }}>{t.howVerifyTitle}</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.94rem', maxWidth: 640 }}>{t.howVerifySub}</p>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setPlaying((p) => !p)}>
            {playing ? <Pause size={14} /> : <Play size={14} />}
            {playing ? t.pause : t.autoPlay}
          </button>
        </div>

        <svg viewBox="0 0 1200 310" className="hvw-svg" role="img" aria-label="Animated verification pipeline">
          <defs>
            <linearGradient id="hvwGovGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#022C22" />
              <stop offset="100%" stopColor="#047857" />
            </linearGradient>
          </defs>

          <ellipse cx="600" cy="272" rx="590" ry="28" fill="#DCFCE7" opacity="0.65" />
          <line x1="175" y1="158" x2="1025" y2="158" stroke="#86EFAC" strokeWidth="4" strokeDasharray="10 10" className="h2-dash-flow" />

          {/* STEP 1: HUMAN + LIVE SCAN BEAM */}
          <g transform="translate(165, 152)">
            <circle r="68" fill={idx === 0 || idx === 3 ? '#D1FAE5' : '#FFFFFF'} stroke="#10B981" strokeWidth="3.5" />
            <circle cy="-18" r="19" fill="#059669" />
            <path d="M-30 30 Q0 2 30 30 Z" fill="#059669" />
            {/* Scanning line sweep when active */}
            {idx === 0 && (
              <rect x="-48" y="-36" width="96" height="4" rx="2" fill="#F59E0B" className="hvw-scan-beam" />
            )}
            {idx === 3 && (
              <g transform="translate(46, -42)">
                <circle r="20" fill="#047857" stroke="#FFFFFF" strokeWidth="3" />
                <path d="M-8 0 L-2 6 L9 -6" stroke="#FFFFFF" strokeWidth="3.4" fill="none" strokeLinecap="round" />
              </g>
            )}
            <text y="96" textAnchor="middle" fill="#064E3B" fontSize="13.5" fontWeight="800">
              {lang === 'bn' ? '১. ইউজার স্ক্যান' : '1. User + Live Scan'}
            </text>
          </g>

          {/* STEP 2: TRUSTMARKET SCAN ENGINE */}
          <g transform="translate(455, 152)">
            <rect x="-78" y="-62" width="156" height="124" rx="24" fill="#FFFFFF" stroke={idx === 0 ? '#F59E0B' : '#059669'} strokeWidth="3.5" />
            <rect x="-42" y="-26" width="84" height="52" rx="12" fill="#ECFDF5" stroke="#34D399" strokeWidth="2" />
            <text y="-2" textAnchor="middle" fill="#064E3B" fontSize="11.5" fontWeight="800">NID + FACE</text>
            <text y="15" textAnchor="middle" fill="#059669" fontSize="10" fontWeight="700">3 Angles OK</text>
            <text y="96" textAnchor="middle" fill="#064E3B" fontSize="13.5" fontWeight="800">
              {lang === 'bn' ? '২. TrustMarket' : '2. TrustMarket'}
            </text>
          </g>

          {/* STEP 3: BD GOV SERVER */}
          <g transform="translate(745, 152)">
            <rect x="-82" y="-64" width="164" height="128" rx="24" fill="url(#hvwGovGrad)" stroke={idx === 1 || idx === 2 ? '#34D399' : '#065F46'} strokeWidth="3.5" />
            <text y="-22" textAnchor="middle" fill="#FDE68A" fontSize="12.5" fontWeight="800">BD GOV API</text>
            <text y="6" textAnchor="middle" fill="#FFFFFF" fontSize="13.5" fontWeight="700">
              {idx === 1 ? 'Checking...' : idx >= 2 ? 'MATCHED ✓' : 'Waiting'}
            </text>
            <text y="32" textAnchor="middle" fill="#A7F3D0" fontSize="10.5">Official NID Server</text>
            <text y="96" textAnchor="middle" fill="#064E3B" fontSize="13.5" fontWeight="800">
              {lang === 'bn' ? '৩. বিডি গভঃ সার্ভার' : '3. BD Gov Verify'}
            </text>
          </g>

          {/* STEP 4: ADMIN APPROVAL */}
          <g transform="translate(1035, 152)">
            <circle r="58" fill={idx >= 2 ? '#FEF3C7' : '#FFFFFF'} stroke="#D97706" strokeWidth="3.5" />
            <path d="M-16 2 L-4 14 L18 -12" stroke={idx === 3 ? '#059669' : idx === 2 ? '#D97706' : '#CBD5E1'} strokeWidth="6.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <text y="96" textAnchor="middle" fill="#064E3B" fontSize="13.5" fontWeight="800">
              {lang === 'bn' ? '৪. অ্যাডমিন অ্যাপ্রুভ' : '4. Admin Approve'}
            </text>
          </g>

          {/* Traveling Status Packet */}
          <g style={{ transform: `translate(${active.packetX}px, 52px)`, transition: 'transform 0.9s cubic-bezier(0.22,1,0.36,1)' }}>
            <rect x="-72" y="-18" width="144" height="34" rx="17" fill="#064E3B" stroke="#FFFFFF" strokeWidth="2.5" />
            <text y="4" textAnchor="middle" fill="#A7F3D0" fontSize="11.5" fontWeight="800">{active.badge}</text>
          </g>
        </svg>

        <div className="hvw-steps">
          {VERIFY_STEPS.map((s, i) => (
            <button
              key={s.id}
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
