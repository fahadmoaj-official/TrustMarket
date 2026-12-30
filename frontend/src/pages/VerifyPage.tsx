import {
  Camera,
  CheckCircle2,
  CreditCard,
  Lock,
  RefreshCcw,
  ScanFace,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Store,
  UserCheck,
  VideoOff,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { StatusPill, VerifiedBadge } from '../components/VerifiedBadge'
import { useApp } from '../context/useApp'
import { CATEGORIES } from '../data/seed'

type VerifyStep = 'profile' | 'nid_front' | 'nid_back' | 'face' | 'done'

const LIVENESS_PROMPTS = [
  { id: 'center', label: 'Center your face inside the green oval', badge: 'Face Centered' },
  { id: 'blink', label: 'Blink both eyes slowly once', badge: 'Blink Detected' },
  { id: 'turn', label: 'Turn your head slightly to the left', badge: 'Head Turn Verified' },
  { id: 'smile', label: 'Hold a natural smile to finish liveness', badge: 'Smile Match' },
]

function buildSimulatedSnapshot(kind: 'nid_front' | 'nid_back' | 'face', name: string, nid: string): string {
  const canvas = document.createElement('canvas')
  canvas.width = 480
  canvas.height = 300
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''

  const grad = ctx.createLinearGradient(0, 0, 480, 300)
  grad.addColorStop(0, '#064E3B')
  grad.addColorStop(1, '#047857')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 480, 300)

  ctx.strokeStyle = '#34D399'
  ctx.lineWidth = 4
  ctx.strokeRect(18, 18, 444, 264)

  ctx.fillStyle = '#ECFDF5'
  ctx.font = 'bold 20px system-ui, sans-serif'
  if (kind === 'face') {
    ctx.beginPath()
    ctx.arc(240, 122, 54, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(209, 250, 229, 0.25)'
    ctx.fill()
    ctx.strokeStyle = '#34D399'
    ctx.lineWidth = 3
    ctx.stroke()

    ctx.fillStyle = '#ECFDF5'
    ctx.textAlign = 'center'
    ctx.fillText('LIVE SELFIE · LIVENESS PASSED', 240, 222)
    ctx.font = '14px monospace'
    ctx.fillStyle = '#A7F3D0'
    ctx.fillText(`SUBJECT: ${(name || 'APPLICANT').toUpperCase()} · 4/4 CHECKS OK`, 240, 252)
  } else {
    ctx.fillText(
      kind === 'nid_front' ? 'NATIONAL ID · FRONT (LIVE CAPTURE)' : 'NATIONAL ID · BACK (LIVE CAPTURE)',
      36,
      58,
    )
    ctx.fillStyle = 'rgba(255,255,255,0.16)'
    ctx.fillRect(36, 84, 108, 126)
    ctx.fillStyle = '#D1FAE5'
    ctx.font = '16px system-ui, sans-serif'
    ctx.fillText(`NAME: ${name || 'VERIFIED APPLICANT'}`, 164, 118)
    ctx.font = '15px monospace'
    ctx.fillText(`NID: ${nid || 'XXXX XXXX XXXX'}`, 164, 152)
    ctx.fillStyle = '#34D399'
    ctx.font = 'bold 13px monospace'
    ctx.fillText(
      kind === 'nid_front' ? 'NO GALLERY UPLOAD · CAMERA SEAL OK' : 'BARCODE / ADDRESS SIDE CAPTURED',
      164,
      196,
    )
    ctx.fillStyle = '#A7F3D0'
    ctx.font = '12px monospace'
    ctx.fillText(`ENCRYPTED SIMULATION · ${new Date().toISOString().slice(0, 19)}Z`, 36, 258)
  }
  return canvas.toDataURL('image/png')
}

export function VerifyPage() {
  const {
    user,
    navigate,
    submitIdentityVerification,
    submitSellerShopRequest,
    resetDemoState,
  } = useApp()

  const [step, setStep] = useState<VerifyStep>(
    user.verificationStatus === 'pending' || user.verificationStatus === 'verified'
      ? 'done'
      : 'profile',
  )

  // Profile fields
  const [name, setName] = useState(user.name === 'Guest Explorer' ? '' : user.name)
  const [email, setEmail] = useState(user.email === 'guest@trustmarket.bd' ? '' : user.email)
  const [phone, setPhone] = useState(user.phone.includes('XX') ? '+880 17' : user.phone)
  const [city, setCity] = useState(user.city || 'Dhaka')
  const [nidNumber, setNidNumber] = useState('')
  const [formError, setFormError] = useState('')

  // Live Camera state
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [cameraActive, setCameraActive] = useState(false)
  const [cameraMode, setCameraMode] = useState<'idle' | 'live' | 'simulated'>('idle')
  const [cameraHint, setCameraHint] = useState('')
  const [flash, setFlash] = useState(false)
  const [frameLocked, setFrameLocked] = useState(false)

  // Captured frames
  const [nidFrontPreview, setNidFrontPreview] = useState<string>('')
  const [nidBackPreview, setNidBackPreview] = useState<string>('')
  const [selfiePreview, setSelfiePreview] = useState<string>('')
  const [livenessIdx, setLivenessIdx] = useState(0)
  const [livenessRunning, setLivenessRunning] = useState(false)
  const [completedLiveness, setCompletedLiveness] = useState<string[]>([])
  const [submittedId, setSubmittedId] = useState<string>('')

  // Extra Seller Shop verification form
  const [shopName, setShopName] = useState(user.shopName ?? '')
  const [shopCategory, setShopCategory] = useState<string>(CATEGORIES[1])
  const [pickupAddress, setPickupAddress] = useState(user.pickupAddress ?? '')
  const [pledgeChecked, setPledgeChecked] = useState(false)

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    setCameraActive(false)
    setCameraMode('idle')
    setFrameLocked(false)
  }, [])

  useEffect(() => {
    return () => stopCamera()
  }, [stopCamera])

  // Start camera when entering nid_front, nid_back, or face steps
  const startCamera = useCallback(
    async (facingMode: 'environment' | 'user') => {
      stopCamera()
      setCameraHint('Requesting live camera stream (gallery uploads disabled)...')
      if (navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function') {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode, width: { ideal: 1280 }, height: { ideal: 720 } },
            audio: false,
          })
          streamRef.current = stream
          setCameraActive(true)
          setCameraMode('live')
          setCameraHint('Live camera active. Align clearly inside the green guide frame.')
          window.requestAnimationFrame(() => {
            if (videoRef.current) {
              videoRef.current.srcObject = stream
              void videoRef.current.play().catch(() => undefined)
            }
          })
          window.setTimeout(() => setFrameLocked(true), 1100)
          return
        } catch {
          // Gracefully fall back to live simulation when permission is denied or no webcam exists
        }
      }
      setCameraActive(true)
      setCameraMode('simulated')
      setCameraHint(
        'Demo Live Camera Simulation active (no webcam detected). Real device camera opens automatically in browser when permitted.',
      )
      window.setTimeout(() => setFrameLocked(true), 900)
    },
    [stopCamera],
  )

  useEffect(() => {
    let cancelled = false
    const needsCam =
      (step === 'nid_front' && !nidFrontPreview) ||
      (step === 'nid_back' && !nidBackPreview) ||
      (step === 'face' && !selfiePreview)

    const id = window.setTimeout(() => {
      if (cancelled) return
      if (needsCam) {
        void startCamera(step === 'face' ? 'user' : 'environment')
      } else {
        stopCamera()
      }
    }, 0)

    return () => {
      cancelled = true
      window.clearTimeout(id)
    }
  }, [step, nidFrontPreview, nidBackPreview, selfiePreview, startCamera, stopCamera])

  const captureFromVideoOrSim = (kind: 'nid_front' | 'nid_back' | 'face'): string => {
    setFlash(true)
    window.setTimeout(() => setFlash(false), 260)

    if (cameraMode === 'live' && videoRef.current && videoRef.current.videoWidth > 0) {
      const video = videoRef.current
      const canvas = document.createElement('canvas')
      canvas.width = 480
      canvas.height = Math.round((video.videoHeight / video.videoWidth) * 480) || 300
      const ctx = canvas.getContext('2d')
      if (ctx) {
        if (kind === 'face') {
          ctx.translate(canvas.width, 0)
          ctx.scale(-1, 1)
        }
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
        return canvas.toDataURL('image/jpeg', 0.72)
      }
    }
    return buildSimulatedSnapshot(kind, name, nidNumber)
  }

  const handleProfileNext = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !email.trim() || nidNumber.replace(/\D/g, '').length < 10) {
      setFormError('Please enter your full name, valid email, and at least a 10-digit NID number.')
      return
    }
    setFormError('')
    setStep('nid_front')
  }

  const handleStartLiveness = () => {
    setLivenessRunning(true)
    setLivenessIdx(0)
    setCompletedLiveness([])
    let current = 0
    const timer = window.setInterval(() => {
      const prompt = LIVENESS_PROMPTS[current]
      setCompletedLiveness((prev) => [...prev, prompt.badge])
      current += 1
      if (current >= LIVENESS_PROMPTS.length) {
        window.clearInterval(timer)
        setLivenessRunning(false)
        const snap = captureFromVideoOrSim('face')
        setSelfiePreview(snap)
        stopCamera()
      } else {
        setLivenessIdx(current)
      }
    }, 950)
  }

  const handleFinalSubmit = () => {
    const id = submitIdentityVerification({
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      city,
      nidNumber: nidNumber.trim(),
      nidFrontPreview,
      nidBackPreview,
      selfiePreview,
      livenessChecks: completedLiveness.length
        ? completedLiveness
        : LIVENESS_PROMPTS.map((p) => p.badge),
    })
    setSubmittedId(id)
    setStep('done')
  }

  const handleSellerRequest = (e: React.FormEvent) => {
    e.preventDefault()
    if (!shopName.trim() || !pickupAddress.trim() || !pledgeChecked) return
    submitSellerShopRequest({
      shopName: shopName.trim(),
      shopCategory,
      pickupAddress: pickupAddress.trim(),
    })
  }

  const stepsMeta: { id: VerifyStep; label: string }[] = [
    { id: 'profile', label: '1. Profile' },
    { id: 'nid_front', label: '2. Live NID Front' },
    { id: 'nid_back', label: '3. Live NID Back' },
    { id: 'face', label: '4. Face Liveness' },
    { id: 'done', label: '5. Status' },
  ]
  const currentStepIdx = stepsMeta.findIndex((s) => s.id === step)

  return (
    <section className="section" style={{ paddingTop: 42 }}>
      <div className="container" style={{ maxWidth: 960 }}>
        {/* Header */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 16,
            marginBottom: 24,
          }}
        >
          <div>
            <span className="eyebrow">
              <Camera size={14} /> Live Camera Only · Anti-Spoofing KYC
            </span>
            <h1 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.3rem)', marginBottom: 6 }}>
              Identity Verification Center
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
              Gallery uploads are strictly disabled. Capture your NID card and live selfie directly inside the guided frames.
            </p>
          </div>
          <StatusPill status={user.verificationStatus} />
        </div>

        {/* Anti-gallery policy banner */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 12,
            padding: '12px 16px',
            borderRadius: 14,
            background: 'var(--green-50)',
            border: '1px solid var(--green-200)',
            fontSize: '0.84rem',
            color: 'var(--green-900)',
            marginBottom: 24,
          }}
        >
          <ShieldAlert size={18} color="var(--green-700)" />
          <span>
            <strong>Zero Gallery Upload Policy:</strong> Both NID capture and facial liveness require live camera framing to prevent fake IDs, screenshots, or stolen photos. Expected admin approval: <strong>24–48 hours</strong>.
          </span>
        </div>

        {/* Stepper Progress */}
        {step !== 'done' && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(5, 1fr)',
              gap: 8,
              marginBottom: 26,
            }}
          >
            {stepsMeta.map((s, idx) => (
              <div
                key={s.id}
                style={{
                  padding: '9px 8px',
                  borderRadius: 10,
                  textAlign: 'center',
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  border: '1px solid',
                  borderColor:
                    idx === currentStepIdx
                      ? 'var(--green-600)'
                      : idx < currentStepIdx
                        ? 'var(--green-200)'
                        : 'var(--border)',
                  background:
                    idx === currentStepIdx
                      ? 'var(--green-700)'
                      : idx < currentStepIdx
                        ? 'var(--green-50)'
                        : '#fff',
                  color:
                    idx === currentStepIdx
                      ? '#fff'
                      : idx < currentStepIdx
                        ? 'var(--green-800)'
                        : 'var(--text-muted)',
                }}
              >
                {s.label}
              </div>
            ))}
          </div>
        )}

        {/* Step 1: Profile */}
        {step === 'profile' && (
          <form onSubmit={handleProfileNext} className="card card-pad" style={{ display: 'grid', gap: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div className="icon-box" style={{ marginBottom: 0 }}>
                <UserCheck size={20} />
              </div>
              <div>
                <h2 style={{ fontSize: '1.2rem' }}>Step 1: Applicant Identity Details</h2>
                <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  Details must match the National ID (NID) card you capture in the next step.
                </p>
              </div>
            </div>

            <div className="grid-2" style={{ gap: 14 }}>
              <div className="field">
                <label htmlFor="v-name">Full Name (as on NID)</label>
                <input
                  id="v-name"
                  className="input"
                  placeholder="e.g., Tanvir Ahmed"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="v-email">Email Address</label>
                <input
                  id="v-email"
                  type="email"
                  className="input"
                  placeholder="tanvir@example.bd"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="v-phone">Mobile Number</label>
                <input
                  id="v-phone"
                  className="input"
                  placeholder="+880 17XX-XXXXXX"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="v-city">Division / City</label>
                <select
                  id="v-city"
                  className="select"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                >
                  {['Dhaka', 'Chattogram', 'Sylhet', 'Rajshahi', 'Khulna', 'Barishal', 'Rangpur', 'Mymensingh'].map(
                    (c) => (
                      <option key={c} value={c}>{c}</option>
                    ),
                  )}
                </select>
              </div>
            </div>

            <div className="field">
              <label htmlFor="v-nid">National ID (NID) Number (10, 13, or 17 digits)</label>
              <input
                id="v-nid"
                className="input mono"
                placeholder="e.g., 5519 4820 1134 90"
                value={nidNumber}
                onChange={(e) => setNidNumber(e.target.value)}
                required
              />
            </div>

            {formError && (
              <div className="pill pill-danger" style={{ borderRadius: 10, padding: '8px 12px' }}>
                {formError}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Lock size={14} /> Encrypted AES-256 vault · Restricted admin review
              </span>
              <button type="submit" className="btn btn-primary">
                Open Live Camera for NID Front →
              </button>
            </div>
          </form>
        )}

        {/* Step 2 & 3: Live Camera NID Card Frame */}
        {(step === 'nid_front' || step === 'nid_back') && (
          <div className="card card-pad" style={{ display: 'grid', gap: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div className="icon-box" style={{ marginBottom: 0 }}>
                  <CreditCard size={20} />
                </div>
                <div>
                  <h2 style={{ fontSize: '1.2rem' }}>
                    {step === 'nid_front'
                      ? 'Step 2: Capture NID Card — Front Side'
                      : 'Step 3: Capture NID Card — Back Side'}
                  </h2>
                  <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                    Place your physical NID card strictly inside the CR80 green frame. No gallery option is enabled.
                  </p>
                </div>
              </div>
              <span className="pill pill-danger" style={{ fontSize: '0.73rem' }}>
                Gallery Upload Disabled
              </span>
            </div>

            {(step === 'nid_front' ? nidFrontPreview : nidBackPreview) ? (
              <div style={{ display: 'grid', gap: 14 }}>
                <img
                  src={step === 'nid_front' ? nidFrontPreview : nidBackPreview}
                  alt={step === 'nid_front' ? 'Captured NID front' : 'Captured NID back'}
                  style={{
                    width: '100%',
                    maxWidth: 480,
                    margin: '0 auto',
                    borderRadius: 14,
                    border: '2px solid var(--green-500)',
                  }}
                />
                <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      if (step === 'nid_front') setNidFrontPreview('')
                      else setNidBackPreview('')
                    }}
                  >
                    <RefreshCcw size={16} /> Retake Live Photo
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setStep(step === 'nid_front' ? 'nid_back' : 'face')}
                  >
                    <CheckCircle2 size={16} />
                    {step === 'nid_front'
                      ? 'Looks Sharp · Scan Back Side →'
                      : 'Looks Sharp · Continue to Face Liveness →'}
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="camera-shell">
                  {cameraMode === 'live' ? (
                    <video
                      ref={videoRef}
                      className="camera-video"
                      playsInline
                      muted
                      autoPlay
                    />
                  ) : (
                    <div className="camera-sim-bg">
                      <span style={{ fontSize: '0.76rem', opacity: 0.72, position: 'absolute', bottom: 14, zIndex: 5 }}>
                        Simulated Live Viewfinder · Real webcam opens automatically when permitted
                      </span>
                    </div>
                  )}

                  {flash && (
                    <div
                      style={{
                        position: 'absolute',
                        inset: 0,
                        background: '#fff',
                        opacity: 0.85,
                        zIndex: 10,
                      }}
                    />
                  )}

                  <div className="camera-top-hud">
                    <span className="hud-badge">
                      <span className="hud-dot-red" />
                      {cameraMode === 'live' ? 'LIVE CAMERA' : 'LIVE SIM STREAM'}
                    </span>
                    <span className="hud-badge">
                      <Lock size={12} /> {frameLocked ? 'Frame Locked · Ready' : 'Detecting Card Edges...'}
                    </span>
                  </div>

                  {/* Card-Sized Frame Overlay */}
                  <div className="camera-overlay-dim">
                    <div className={`nid-frame ${frameLocked ? 'locked' : ''}`}>
                      <span className="nid-corner tl" />
                      <span className="nid-corner tr" />
                      <span className="nid-corner bl" />
                      <span className="nid-corner br" />
                      <span className="scan-beam" />
                      {cameraMode !== 'live' && (
                        <div className="nid-mock-card">
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.06em' }}>
                            <span>BANGLADESH NID</span>
                            <span>{step === 'nid_front' ? 'FRONT' : 'BACK'}</span>
                          </div>
                          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                            {step === 'nid_front' && (
                              <div style={{ width: 42, height: 50, borderRadius: 6, border: '1px solid rgba(167,243,208,0.5)', background: 'rgba(16,185,129,0.16)' }} />
                            )}
                            <div style={{ flex: 1, display: 'grid', gap: 5 }}>
                              <div style={{ height: 6, width: '75%', borderRadius: 4, background: 'rgba(209,250,229,0.38)' }} />
                              <div style={{ height: 6, width: '55%', borderRadius: 4, background: 'rgba(209,250,229,0.28)' }} />
                              <div style={{ height: 6, width: '85%', borderRadius: 4, background: 'rgba(209,250,229,0.2)' }} />
                            </div>
                          </div>
                          <div className="mono" style={{ fontSize: '0.68rem', color: '#A7F3D0' }}>
                            {step === 'nid_front' ? nidNumber || '0000 0000 0000' : '||||||||||||||||||||||||'}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                  <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    {cameraMode === 'simulated' ? <VideoOff size={15} /> : <Camera size={15} />}
                    {cameraHint}
                  </span>
                  <div style={{ display: 'flex', gap: 10 }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setStep(step === 'nid_front' ? 'profile' : 'nid_front')}
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={!cameraActive}
                      onClick={() => {
                        const dataUrl = captureFromVideoOrSim(step)
                        if (step === 'nid_front') setNidFrontPreview(dataUrl)
                        else setNidBackPreview(dataUrl)
                        stopCamera()
                      }}
                    >
                      <Camera size={17} />
                      Capture {step === 'nid_front' ? 'Front Side' : 'Back Side'}
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* Step 4: Live Face & Liveness Detection */}
        {step === 'face' && (
          <div className="card card-pad" style={{ display: 'grid', gap: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div className="icon-box" style={{ marginBottom: 0 }}>
                  <ScanFace size={20} />
                </div>
                <div>
                  <h2 style={{ fontSize: '1.2rem' }}>Step 4: Live Face &amp; Liveness Detection</h2>
                  <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                    Real-time selfie check confirms you are a live human matching the NID card.
                  </p>
                </div>
              </div>
              <span className="pill pill-green">Anti-Spoof Liveness</span>
            </div>

            {selfiePreview ? (
              <div style={{ display: 'grid', gap: 18 }}>
                <div className="grid-3" style={{ gap: 14 }}>
                  <div className="card" style={{ padding: 10, textAlign: 'center' }}>
                    <img src={nidFrontPreview} alt="NID Front" style={{ width: '100%', aspectRatio: '1.6/1', objectFit: 'cover', borderRadius: 8, marginBottom: 6 }} />
                    <span className="pill pill-green" style={{ fontSize: '0.7rem' }}>NID Front Captured</span>
                  </div>
                  <div className="card" style={{ padding: 10, textAlign: 'center' }}>
                    <img src={nidBackPreview} alt="NID Back" style={{ width: '100%', aspectRatio: '1.6/1', objectFit: 'cover', borderRadius: 8, marginBottom: 6 }} />
                    <span className="pill pill-green" style={{ fontSize: '0.7rem' }}>NID Back Captured</span>
                  </div>
                  <div className="card" style={{ padding: 10, textAlign: 'center' }}>
                    <img src={selfiePreview} alt="Live Selfie" style={{ width: '100%', aspectRatio: '1.6/1', objectFit: 'cover', borderRadius: 8, marginBottom: 6 }} />
                    <span className="pill pill-green" style={{ fontSize: '0.7rem' }}>Liveness 4/4 Passed</span>
                  </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
                  {(completedLiveness.length ? completedLiveness : LIVENESS_PROMPTS.map((p) => p.badge)).map((badge) => (
                    <span key={badge} className="pill pill-green">
                      <CheckCircle2 size={13} /> {badge}
                    </span>
                  ))}
                </div>

                <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      setSelfiePreview('')
                      setCompletedLiveness([])
                      setLivenessIdx(0)
                    }}
                  >
                    <RefreshCcw size={16} /> Redo Liveness Scan
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-lg"
                    onClick={handleFinalSubmit}
                  >
                    <ShieldCheck size={18} /> Submit for Admin Verification (24–48h)
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="camera-shell">
                  {cameraMode === 'live' ? (
                    <video
                      ref={videoRef}
                      className="camera-video"
                      style={{ transform: 'scaleX(-1)' }}
                      playsInline
                      muted
                      autoPlay
                    />
                  ) : (
                    <div className="camera-sim-bg" />
                  )}

                  <div className="camera-top-hud">
                    <span className="hud-badge">
                      <span className="hud-dot-red" />
                      FRONT CAMERA · LIVENESS
                    </span>
                    <span className="hud-badge">
                      {completedLiveness.length}/{LIVENESS_PROMPTS.length} checks passed
                    </span>
                  </div>

                  <div className="camera-overlay-dim">
                    <div className={`face-oval ${completedLiveness.length >= 2 ? 'verified' : ''}`}>
                      {cameraMode !== 'live' && (
                        <ScanFace
                          size={72}
                          color={livenessRunning ? '#34D399' : 'rgba(209,250,229,0.5)'}
                          strokeWidth={1.3}
                        />
                      )}
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    padding: '12px 16px',
                    borderRadius: 12,
                    background: 'var(--bg-soft)',
                    border: '1px solid var(--border)',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--green-900)' }}>
                      {livenessRunning
                        ? `Prompt ${livenessIdx + 1}/4: ${LIVENESS_PROMPTS[livenessIdx].label}`
                        : 'Position your face inside the oval guide and run the 4-step liveness check'}
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                      {LIVENESS_PROMPTS.map((p, idx) => {
                        const done = completedLiveness.includes(p.badge)
                        return (
                          <span
                            key={p.id}
                            className={`pill ${done ? 'pill-green' : livenessRunning && idx === livenessIdx ? 'pill-gold' : 'pill-neutral'}`}
                            style={{ fontSize: '0.7rem' }}
                          >
                            {done ? '✓ ' : ''}
                            {p.badge}
                          </span>
                        )
                      })}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={livenessRunning || !cameraActive}
                    onClick={handleStartLiveness}
                  >
                    <Sparkles size={16} />
                    {livenessRunning ? 'Verifying Liveness...' : 'Start Liveness Scan'}
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {/* Step 5: Pending / Verified Status + Extra Seller Shop Step */}
        {step === 'done' && (
          <div style={{ display: 'grid', gap: 22 }}>
            <div className="card card-pad" style={{ textAlign: 'center', padding: '36px 26px' }}>
              <div style={{ display: 'inline-flex', marginBottom: 14 }}>
                {user.verificationStatus === 'verified' ? (
                  <VerifiedBadge size={68} variant={user.sellerStatus === 'verified' ? 'seller' : 'buyer'} />
                ) : (
                  <div className="icon-box gold" style={{ width: 64, height: 64, borderRadius: 20, margin: 0 }}>
                    <ShieldCheck size={32} />
                  </div>
                )}
              </div>

              <h2 style={{ fontSize: '1.6rem', marginBottom: 8 }}>
                {user.verificationStatus === 'verified'
                  ? 'You Are TrustMarket Verified!'
                  : 'Verification Submitted for Admin Review'}
              </h2>
              <p style={{ color: 'var(--text-secondary)', maxWidth: 560, margin: '0 auto 18px', fontSize: '0.94rem' }}>
                {user.verificationStatus === 'verified'
                  ? `Welcome ${user.name}! Your TrustMark badge is now active across the marketplace. You can place escrow-protected orders${user.sellerStatus === 'verified' ? ' and sell from your verified storefront.' : ' — or complete the extra seller step below to open your own shop.'}`
                  : `Submission ${submittedId || 'queued'} received with live NID front/back and 4/4 liveness checks. Expected admin approval time is 24–48 hours.`}
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}>
                {user.verificationStatus === 'pending' && (
                  <button
                    type="button"
                    className="btn btn-gold"
                    onClick={() => navigate('admin')}
                  >
                    Hackathon Demo: Approve in Admin Console →
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => navigate('marketplace')}
                >
                  Go to Marketplace
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    resetDemoState()
                    setStep('profile')
                    setNidFrontPreview('')
                    setNidBackPreview('')
                    setSelfiePreview('')
                    setCompletedLiveness([])
                  }}
                >
                  Reset Demo Account
                </button>
              </div>
            </div>

            {/* Extra Step: Open Your Seller Storefront */}
            {user.verificationStatus === 'verified' && (
              <div
                className="card card-pad"
                style={{
                  borderColor: 'var(--gold-200)',
                  background: 'linear-gradient(180deg, #ffffff 0%, var(--gold-50) 100%)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
                  <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                    <div className="icon-box gold" style={{ marginBottom: 0 }}>
                      <Store size={22} />
                    </div>
                    <div>
                      <h3 style={{ fontSize: '1.2rem' }}>
                        Extra Step: Open Your Verified Seller Shop
                      </h3>
                      <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                        Verified buyers who want to run an online storefront complete one additional step to earn the gold-ringed Verified Seller badge.
                      </p>
                    </div>
                  </div>
                  <span className={`pill ${user.sellerStatus === 'verified' ? 'pill-green' : user.sellerStatus === 'pending' ? 'pill-gold' : 'pill-neutral'}`}>
                    {user.sellerStatus === 'verified'
                      ? 'Seller Shop Verified ✓'
                      : user.sellerStatus === 'pending'
                        ? 'Shop Under Review'
                        : 'Optional Tier 2'}
                  </span>
                </div>

                {user.sellerStatus === 'verified' ? (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ fontSize: '0.9rem', color: 'var(--green-900)' }}>
                      <strong>{user.shopName}</strong> ({user.shopCategory}) is live and verified! Head to Marketplace → Seller Shop to list products.
                    </div>
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => navigate('marketplace')}>
                      Open Seller Studio →
                    </button>
                  </div>
                ) : user.sellerStatus === 'pending' ? (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '0.9rem', color: 'var(--gold-700)' }}>
                      Shop verification for <strong>{user.shopName}</strong> is pending admin approval.
                    </span>
                    <button type="button" className="btn btn-gold btn-sm" onClick={() => navigate('admin')}>
                      Demo: Approve Shop in Admin →
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSellerRequest} style={{ display: 'grid', gap: 14 }}>
                    <div className="grid-2" style={{ gap: 14 }}>
                      <div className="field">
                        <label htmlFor="s-name">Storefront / Business Name</label>
                        <input
                          id="s-name"
                          className="input"
                          placeholder="e.g., Bangla Loom Studio"
                          value={shopName}
                          onChange={(e) => setShopName(e.target.value)}
                          required
                        />
                      </div>
                      <div className="field">
                        <label htmlFor="s-cat">Primary Product Category</label>
                        <select
                          id="s-cat"
                          className="select"
                          value={shopCategory}
                          onChange={(e) => setShopCategory(e.target.value)}
                        >
                          {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className="field">
                      <label htmlFor="s-addr">Verified Pickup / Dispatch Address</label>
                      <input
                        id="s-addr"
                        className="input"
                        placeholder="House, Road, Area, City"
                        value={pickupAddress}
                        onChange={(e) => setPickupAddress(e.target.value)}
                        required
                      />
                    </div>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 9, fontSize: '0.85rem', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={pledgeChecked}
                        onChange={(e) => setPledgeChecked(e.target.checked)}
                        required
                      />
                      I pledge to ship authentic listed items and accept TrustMarket&apos;s escrow inspection &amp; dispute policies.
                    </label>
                    <button type="submit" className="btn btn-gold" style={{ justifySelf: 'start' }}>
                      Submit Seller Storefront Step →
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
