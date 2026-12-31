import {
  Camera,
  CheckCircle2,
  CreditCard,
  Loader2,
  Lock,
  RefreshCcw,
  ScanFace,
  ShieldCheck,
  Sparkles,
  UserCheck,
  VideoOff,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { StatusPill, VerifiedBadge } from '../components/VerifiedBadge'
import { useApp } from '../context/useApp'
import { useActionBusy } from '../hooks/useActionBusy'

type VerifyStep = 'profile' | 'nid_front' | 'nid_back' | 'face' | 'done'

const FACE_SHOTS = [
  { key: 'center', label: 'Look straight & blink once', short: 'Center Shot', pct: 33 },
  { key: 'left', label: 'Turn your head slightly LEFT', short: 'Left Shot', pct: 66 },
  { key: 'right', label: 'Turn your head slightly RIGHT', short: 'Right Shot', pct: 100 },
] as const

function buildSimImage(label: string, sub: string): string {
  const c = document.createElement('canvas')
  c.width = 480
  c.height = 300
  const ctx = c.getContext('2d')
  if (!ctx) return ''
  const g = ctx.createLinearGradient(0, 0, 480, 300)
  g.addColorStop(0, '#064E3B')
  g.addColorStop(1, '#047857')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 480, 300)
  ctx.strokeStyle = '#34D399'
  ctx.lineWidth = 4
  ctx.strokeRect(18, 18, 444, 264)
  ctx.fillStyle = '#ECFDF5'
  ctx.textAlign = 'center'
  ctx.font = 'bold 20px system-ui, sans-serif'
  ctx.fillText(label, 240, 140)
  ctx.font = '14px monospace'
  ctx.fillStyle = '#A7F3D0'
  ctx.fillText(sub, 240, 178)
  return c.toDataURL('image/png')
}

export function VerifyPage() {
  const { user, navigate, submitIdentityVerification, resetDemoState } = useApp()

  const [step, setStep] = useState<VerifyStep>(
    user.verificationStatus === 'pending' || user.verificationStatus === 'verified' ? 'done' : 'profile',
  )
  const [name, setName] = useState(user.name === 'Guest Visitor' ? '' : user.name)
  const [email, setEmail] = useState(user.email === 'guest@trustmarket.bd' ? '' : user.email)
  const [phone, setPhone] = useState(user.phone.includes('XX') ? '+880 17' : user.phone)
  const [city, setCity] = useState(user.city || 'Dhaka')
  const [nidNumber, setNidNumber] = useState('')
  const [formError, setFormError] = useState('')

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [cameraActive, setCameraActive] = useState(false)
  const [cameraMode, setCameraMode] = useState<'idle' | 'live' | 'simulated'>('idle')
  const [nidFrontPreview, setNidFrontPreview] = useState('')
  const [nidBackPreview, setNidBackPreview] = useState('')

  // Clear 3-shot live face progress (Center → Left → Right)
  const [faceShots, setFaceShots] = useState<{ center?: string; left?: string; right?: string }>({})
  const [currentShotIdx, setCurrentShotIdx] = useState(0)
  const [autoRunning, setAutoRunning] = useState(false)
  const [submittedId, setSubmittedId] = useState('')
  const { isBusy, run } = useActionBusy()

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    setCameraActive(false)
    setCameraMode('idle')
  }, [])

  useEffect(() => () => stopCamera(), [stopCamera])

  // Bind live stream straight onto video element so user ALWAYS clearly sees their face!
  useEffect(() => {
    if (cameraMode === 'live' && streamRef.current && videoRef.current) {
      videoRef.current.srcObject = streamRef.current
      void videoRef.current.play().catch(() => undefined)
    }
  }, [cameraMode, step])

  const startCamera = useCallback(
    async (facingMode: 'environment' | 'user') => {
      stopCamera()
      if (navigator.mediaDevices?.getUserMedia) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode, width: { ideal: 1280 }, height: { ideal: 720 } },
            audio: false,
          })
          streamRef.current = stream
          setCameraActive(true)
          setCameraMode('live')
          return
        } catch {
          // fallback simulation
        }
      }
      setCameraActive(true)
      setCameraMode('simulated')
    },
    [stopCamera],
  )

  useEffect(() => {
    let cancelled = false
    const needsCam =
      (step === 'nid_front' && !nidFrontPreview) ||
      (step === 'nid_back' && !nidBackPreview) ||
      (step === 'face' && !(faceShots.center && faceShots.left && faceShots.right))
    const timer = window.setTimeout(() => {
      if (cancelled) return
      if (needsCam) void startCamera(step === 'face' ? 'user' : 'environment')
      else stopCamera()
    }, 0)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [step, nidFrontPreview, nidBackPreview, faceShots, startCamera, stopCamera])

  const captureFrame = (fallbackTitle: string): string => {
    if (cameraMode === 'live' && videoRef.current && videoRef.current.videoWidth > 0) {
      const v = videoRef.current
      const c = document.createElement('canvas')
      c.width = 400
      c.height = Math.round((v.videoHeight / v.videoWidth) * 400) || 250
      const ctx = c.getContext('2d')
      if (ctx) {
        if (step === 'face') {
          ctx.translate(c.width, 0)
          ctx.scale(-1, 1)
        }
        ctx.drawImage(v, 0, 0, c.width, c.height)
        return c.toDataURL('image/jpeg', 0.62)
      }
    }
    return buildSimImage(fallbackTitle, `${name || 'USER'} · ${nidNumber || 'LIVE'}`)
  }

  const capturedCount =
    (faceShots.center ? 1 : 0) + (faceShots.left ? 1 : 0) + (faceShots.right ? 1 : 0)
  const facePct = Math.round((capturedCount / 3) * 100)
  const allFaceDone = capturedCount === 3

  // Simple guided 3-shot auto-capture (Center → Left → Right)
  const runGuidedCapture = () => {
    setAutoRunning(true)
    setFaceShots({})
    setCurrentShotIdx(0)
    let i = 0
    const takeNext = () => {
      const shot = FACE_SHOTS[i]
      const img = captureFrame(`FACE: ${shot.short.toUpperCase()}`)
      setFaceShots((prev) => ({ ...prev, [shot.key]: img }))
      i += 1
      if (i < FACE_SHOTS.length) {
        setCurrentShotIdx(i)
        window.setTimeout(takeNext, 1300)
      } else {
        setAutoRunning(false)
        stopCamera()
      }
    }
    window.setTimeout(takeNext, 900)
  }

  const handleProfileNext = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !email.trim() || nidNumber.replace(/\D/g, '').length < 10) {
      setFormError('Enter your name, email, and at least a 10-digit NID number.')
      return
    }
    setFormError('')
    setStep('nid_front')
  }

  const handleFinalSubmit = async () => {
    await run('submit', async () => {
      const id = await submitIdentityVerification({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        city,
        nidNumber: nidNumber.trim(),
        nidFrontPreview,
        nidBackPreview,
        selfiePreview: faceShots.center,
        faceLeftPreview: faceShots.left,
        faceRightPreview: faceShots.right,
        livenessChecks: ['Center Look & Blink', 'Left Angle', 'Right Angle'],
      })
      if (id) {
        setSubmittedId(id)
        setStep('done')
      }
    })
  }

  return (
    <section className="section" style={{ paddingTop: 38 }}>
      <div className="container" style={{ maxWidth: 880 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 14, marginBottom: 20 }}>
          <div>
            <span className="eyebrow"><Camera size={14} /> Live Camera Only</span>
            <h1 style={{ fontSize: 'clamp(1.65rem, 2.8vw, 2.15rem)', marginBottom: 4 }}>Identity Verification</h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              Take NID front, back, and 3 quick live face shots (center, left, right).
            </p>
          </div>
          <StatusPill status={user.verificationStatus} />
        </div>

        {/* STEP 1 */}
        {step === 'profile' && (
          <form onSubmit={handleProfileNext} className="card card-pad" style={{ display: 'grid', gap: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <div className="icon-box" style={{ marginBottom: 0 }}><UserCheck size={20} /></div>
                <h2 style={{ fontSize: '1.15rem' }}>Step 1: Your Details</h2>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setName('Fahim Rahman')
                  setEmail('fahim@example.bd')
                  setPhone('+880 1711-554433')
                  setCity('Dhaka')
                  setNidNumber('5519 4820 1134 90')
                  setFormError('')
                }}
              >
                <Sparkles size={13} /> Fill Sample Info
              </button>
            </div>
            <div className="grid-2" style={{ gap: 12 }}>
              <div className="field"><label htmlFor="v-n">Full Name</label><input id="v-n" className="input" value={name} onChange={(e) => setName(e.target.value)} required /></div>
              <div className="field"><label htmlFor="v-e">Email</label><input id="v-e" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
              <div className="field"><label htmlFor="v-p">Phone</label><input id="v-p" className="input" value={phone} onChange={(e) => setPhone(e.target.value)} required /></div>
              <div className="field"><label htmlFor="v-c">City</label><input id="v-c" className="input" value={city} onChange={(e) => setCity(e.target.value)} /></div>
            </div>
            <div className="field"><label htmlFor="v-id">NID Number</label><input id="v-id" className="input mono" placeholder="5519 4820 1134 90" value={nidNumber} onChange={(e) => setNidNumber(e.target.value)} required /></div>
            {formError && <div className="pill pill-danger">{formError}</div>}
            <button type="submit" className="btn btn-primary" style={{ justifySelf: 'end' }}>Open Live Camera →</button>
          </form>
        )}

        {/* STEP 2 & 3: NID FRONT / BACK */}
        {(step === 'nid_front' || step === 'nid_back') && (
          <div className="card card-pad" style={{ display: 'grid', gap: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <div className="icon-box" style={{ marginBottom: 0 }}><CreditCard size={20} /></div>
                <h2 style={{ fontSize: '1.15rem' }}>{step === 'nid_front' ? 'Step 2: NID Front Side' : 'Step 3: NID Back Side'}</h2>
              </div>
              <span className="pill pill-danger" style={{ fontSize: '0.72rem' }}>Live Camera Only</span>
            </div>

            {(step === 'nid_front' ? nidFrontPreview : nidBackPreview) ? (
              <div style={{ display: 'grid', gap: 14, justifyItems: 'center' }}>
                <img src={step === 'nid_front' ? nidFrontPreview : nidBackPreview} alt="NID" style={{ maxWidth: 440, width: '100%', borderRadius: 12, border: '2px solid var(--green-500)' }} />
                <div style={{ display: 'flex', gap: 10 }}>
                  <button type="button" className="btn btn-secondary" onClick={() => (step === 'nid_front' ? setNidFrontPreview('') : setNidBackPreview(''))}>
                    <RefreshCcw size={15} /> Retake
                  </button>
                  <button type="button" className="btn btn-primary" onClick={() => setStep(step === 'nid_front' ? 'nid_back' : 'face')}>
                    <CheckCircle2 size={15} /> Next →
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="camera-shell">
                  {cameraMode === 'live' ? (
                    <video ref={videoRef} className="camera-video" playsInline muted autoPlay />
                  ) : (
                    <div className="camera-sim-bg" />
                  )}
                  <div className="camera-top-hud">
                    <span className="hud-badge"><Lock size={12} /> Fit NID inside frame</span>
                  </div>
                  <div className="camera-overlay-dim" style={{ pointerEvents: 'none' }}>
                    <div className="nid-frame locked" style={{ boxShadow: 'none' }}>
                      <span className="nid-corner tl" /><span className="nid-corner tr" /><span className="nid-corner bl" /><span className="nid-corner br" />
                      <span className="scan-beam" />
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    {cameraMode === 'simulated' ? <VideoOff size={14} /> : <Camera size={14} />}
                    {cameraMode === 'live' ? 'Live camera on.' : 'Simulation camera ready.'}
                  </span>
                  <button type="button" className="btn btn-primary" disabled={!cameraActive} onClick={() => {
                    const url = captureFrame(step === 'nid_front' ? 'NID FRONT' : 'NID BACK')
                    if (step === 'nid_front') setNidFrontPreview(url)
                    else setNidBackPreview(url)
                    stopCamera()
                  }}>
                    <Camera size={16} /> Capture {step === 'nid_front' ? 'Front' : 'Back'}
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {/* STEP 4: CLEAR LIVE FACE VIEW + 3 SIMPLE SHOTS */}
        {step === 'face' && (
          <div className="card card-pad" style={{ display: 'grid', gap: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <div className="icon-box" style={{ marginBottom: 0 }}><ScanFace size={20} /></div>
                <div>
                  <h2 style={{ fontSize: '1.15rem' }}>Step 4: Live Face Check (3 Angles)</h2>
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Look straight, then slightly left, then slightly right.</p>
                </div>
              </div>
              <span className="pill pill-green">{facePct}% Complete</span>
            </div>

            {/* Progress Bar */}
            <div style={{ height: 8, borderRadius: 99, background: 'var(--bg-subtle)', overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${facePct}%`, background: 'linear-gradient(90deg, var(--green-600), var(--green-400))', transition: 'width 350ms ease' }} />
            </div>

            {allFaceDone ? (
              <div style={{ display: 'grid', gap: 14 }}>
                <div className="grid-3" style={{ gap: 10 }}>
                  {FACE_SHOTS.map((s) => (
                    <div key={s.key} className="card" style={{ padding: 8, textAlign: 'center' }}>
                      <img src={faceShots[s.key]} alt={s.short} style={{ width: '100%', aspectRatio: '4/3', objectFit: 'cover', borderRadius: 8, marginBottom: 6 }} />
                      <span className="pill pill-green" style={{ fontSize: '0.7rem' }}>✓ {s.short}</span>
                    </div>
                  ))}
                </div>
                <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setFaceShots({})}>
                    <RefreshCcw size={15} /> Retake Photos
                  </button>
                  <button type="button" className="btn btn-primary btn-lg" disabled={isBusy('submit')} onClick={() => void handleFinalSubmit()}>
                    {isBusy('submit') ? <Loader2 size={17} className="spin-icon" /> : <ShieldCheck size={17} />}
                    {isBusy('submit') ? 'Submitting e-KYC...' : 'Complete & Submit (24–48h)'}
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Crystal-clear unobstructed live video preview! */}
                <div className="camera-shell" style={{ aspectRatio: '16/10', background: '#071912' }}>
                  {cameraMode === 'live' ? (
                    <video
                      ref={videoRef}
                      className="camera-video"
                      style={{ transform: 'scaleX(-1)', opacity: 1, zIndex: 1 }}
                      playsInline
                      muted
                      autoPlay
                    />
                  ) : (
                    <div className="camera-sim-bg">
                      <ScanFace size={72} color="#6EE7B7" />
                      <span style={{ fontSize: '0.8rem', marginTop: 8 }}>Live Face Preview (Simulation)</span>
                    </div>
                  )}

                  {/* Light non-blocking oval guide so face is 100% visible */}
                  <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', pointerEvents: 'none', zIndex: 2 }}>
                    <div
                      style={{
                        width: 'min(42%, 210px)',
                        aspectRatio: '3/4',
                        borderRadius: '50%',
                        border: '3px dashed rgba(52, 211, 153, 0.92)',
                        background: 'transparent',
                      }}
                    />
                  </div>

                  {/* Crisp Instruction Pill right inside bottom */}
                  <div style={{ position: 'absolute', bottom: 14, left: '50%', transform: 'translateX(-50%)', zIndex: 4, background: 'rgba(2,44,34,0.88)', color: '#ECFDF5', padding: '8px 18px', borderRadius: 99, fontSize: '0.85rem', fontWeight: 700, whiteSpace: 'nowrap', border: '1px solid rgba(52,211,153,0.45)' }}>
                    {autoRunning ? FACE_SHOTS[currentShotIdx].label : 'Press Start — 3 quick shots taken automatically'}
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'center' }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-lg"
                    disabled={autoRunning || !cameraActive}
                    onClick={runGuidedCapture}
                  >
                    <Sparkles size={16} />
                    {autoRunning ? `Capturing (${facePct}%)...` : 'Start 3-Shot Face Check'}
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {/* DONE — User never sees behind-the-scenes Gov API message! */}
        {step === 'done' && (
          <div className="card card-pad" style={{ textAlign: 'center', padding: '36px 24px', display: 'grid', gap: 14, justifyItems: 'center' }}>
            {user.verificationStatus === 'verified' ? (
              <VerifiedBadge size={62} />
            ) : (
              <div className="icon-box gold" style={{ width: 60, height: 60, borderRadius: 18, margin: 0 }}><ShieldCheck size={30} /></div>
            )}
            <h2 style={{ fontSize: '1.5rem' }}>
              {user.verificationStatus === 'verified' ? 'You Are Verified!' : 'Verification Submitted'}
            </h2>
            <p style={{ color: 'var(--text-secondary)', maxWidth: 480, fontSize: '0.92rem' }}>
              {user.verificationStatus === 'verified'
                ? 'Your green verified badge is active on your profile and Deal Rooms.'
                : `Request ${submittedId || 'received'} is under review by our verification team. You will be approved within 24–48 hours.`}
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}>
              {user.verificationStatus === 'pending' && (
                <button type="button" className="btn btn-gold" onClick={() => navigate('login')}>
                  Demo: Login as Admin to Review →
                </button>
              )}
              <button type="button" className="btn btn-primary" onClick={() => navigate('rooms')}>Open Deal Rooms</button>
              <button type="button" className="btn btn-secondary" disabled={isBusy('refresh')} onClick={() => void run('refresh', async () => { await resetDemoState(); setStep('profile') })}>
                {isBusy('refresh') && <Loader2 size={15} className="spin-icon" />}
                {isBusy('refresh') ? 'Refreshing...' : 'Refresh Status'}
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
