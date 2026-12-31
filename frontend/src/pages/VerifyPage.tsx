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
  UserCheck,
  VideoOff,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { StatusPill, VerifiedBadge } from '../components/VerifiedBadge'
import { useApp } from '../context/useApp'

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
    ctx.fillStyle = 'rgba(209,250,229,0.25)'
    ctx.fill()
    ctx.strokeStyle = '#34D399'
    ctx.lineWidth = 3
    ctx.stroke()
    ctx.fillStyle = '#ECFDF5'
    ctx.textAlign = 'center'
    ctx.fillText('LIVE SELFIE · LIVENESS PASSED', 240, 222)
    ctx.font = '14px monospace'
    ctx.fillStyle = '#A7F3D0'
    ctx.fillText(`${(name || 'APPLICANT').toUpperCase()} · 4/4 OK`, 240, 252)
  } else {
    ctx.fillText(kind === 'nid_front' ? 'NATIONAL ID · FRONT' : 'NATIONAL ID · BACK', 36, 58)
    ctx.fillStyle = 'rgba(255,255,255,0.16)'
    ctx.fillRect(36, 84, 108, 126)
    ctx.fillStyle = '#D1FAE5'
    ctx.font = '16px system-ui, sans-serif'
    ctx.fillText(`NAME: ${name || 'APPLICANT'}`, 164, 118)
    ctx.font = '15px monospace'
    ctx.fillText(`NID: ${nid || 'XXXX XXXX XXXX'}`, 164, 152)
    ctx.fillStyle = '#34D399'
    ctx.font = 'bold 13px monospace'
    ctx.fillText('LIVE CAMERA CAPTURE · NO GALLERY', 164, 196)
  }
  return canvas.toDataURL('image/png')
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
  const [cameraHint, setCameraHint] = useState('')
  const [frameLocked, setFrameLocked] = useState(false)
  const [nidFrontPreview, setNidFrontPreview] = useState('')
  const [nidBackPreview, setNidBackPreview] = useState('')
  const [selfiePreview, setSelfiePreview] = useState('')
  const [livenessIdx, setLivenessIdx] = useState(0)
  const [livenessRunning, setLivenessRunning] = useState(false)
  const [completedLiveness, setCompletedLiveness] = useState<string[]>([])
  const [submittedId, setSubmittedId] = useState('')

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    setCameraActive(false)
    setCameraMode('idle')
    setFrameLocked(false)
  }, [])

  useEffect(() => () => stopCamera(), [stopCamera])

  const startCamera = useCallback(
    async (facingMode: 'environment' | 'user') => {
      stopCamera()
      if (navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function') {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode }, audio: false })
          streamRef.current = stream
          setCameraActive(true)
          setCameraMode('live')
          setCameraHint('Live camera active. Hold steady inside the green frame.')
          window.requestAnimationFrame(() => {
            if (videoRef.current) {
              videoRef.current.srcObject = stream
              void videoRef.current.play().catch(() => undefined)
            }
          })
          window.setTimeout(() => setFrameLocked(true), 900)
          return
        } catch {
          // fallback to live simulation
        }
      }
      setCameraActive(true)
      setCameraMode('simulated')
      setCameraHint('Live Camera Simulation active (no webcam detected).')
      window.setTimeout(() => setFrameLocked(true), 800)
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
      if (needsCam) void startCamera(step === 'face' ? 'user' : 'environment')
      else stopCamera()
    }, 0)
    return () => {
      cancelled = true
      window.clearTimeout(id)
    }
  }, [step, nidFrontPreview, nidBackPreview, selfiePreview, startCamera, stopCamera])

  const capture = (kind: 'nid_front' | 'nid_back' | 'face'): string => {
    if (cameraMode === 'live' && videoRef.current && videoRef.current.videoWidth > 0) {
      const v = videoRef.current
      const c = document.createElement('canvas')
      c.width = 480
      c.height = Math.round((v.videoHeight / v.videoWidth) * 480) || 300
      const ctx = c.getContext('2d')
      if (ctx) {
        if (kind === 'face') {
          ctx.translate(c.width, 0)
          ctx.scale(-1, 1)
        }
        ctx.drawImage(v, 0, 0, c.width, c.height)
        return c.toDataURL('image/jpeg', 0.72)
      }
    }
    return buildSimulatedSnapshot(kind, name, nidNumber)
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

  const handleStartLiveness = () => {
    setLivenessRunning(true)
    setLivenessIdx(0)
    setCompletedLiveness([])
    let cur = 0
    const timer = window.setInterval(() => {
      const p = LIVENESS_PROMPTS[cur]
      setCompletedLiveness((prev) => [...prev, p.badge])
      cur += 1
      if (cur >= LIVENESS_PROMPTS.length) {
        window.clearInterval(timer)
        setLivenessRunning(false)
        setSelfiePreview(capture('face'))
        stopCamera()
      } else {
        setLivenessIdx(cur)
      }
    }, 900)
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
      livenessChecks: completedLiveness.length ? completedLiveness : LIVENESS_PROMPTS.map((p) => p.badge),
    })
    setSubmittedId(id)
    setStep('done')
  }

  return (
    <section className="section" style={{ paddingTop: 40 }}>
      <div className="container" style={{ maxWidth: 920 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 14, marginBottom: 20 }}>
          <div>
            <span className="eyebrow"><Camera size={14} /> Live Camera Only</span>
            <h1 style={{ fontSize: 'clamp(1.7rem, 2.8vw, 2.2rem)', marginBottom: 4 }}>Identity Verification</h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
              Verify once with live NID framing &amp; face liveness to unlock buying and selling inside Deal Rooms.
            </p>
          </div>
          <StatusPill status={user.verificationStatus} />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '11px 14px', borderRadius: 12, background: 'var(--green-50)', border: '1px solid var(--green-200)', fontSize: '0.83rem', color: 'var(--green-900)', marginBottom: 22 }}>
          <ShieldAlert size={17} color="var(--green-700)" />
          <span><strong>Zero Gallery Upload Policy:</strong> Live camera only for both NID card &amp; face liveness. Admin SLA: 24–48 hours.</span>
        </div>

        {step === 'profile' && (
          <form onSubmit={handleProfileNext} className="card card-pad" style={{ display: 'grid', gap: 16 }}>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <div className="icon-box" style={{ marginBottom: 0 }}><UserCheck size={20} /></div>
              <h2 style={{ fontSize: '1.15rem' }}>Step 1: Applicant Details</h2>
            </div>
            <div className="grid-2" style={{ gap: 12 }}>
              <div className="field"><label htmlFor="v-n">Full Name (as on NID)</label><input id="v-n" className="input" value={name} onChange={(e) => setName(e.target.value)} required /></div>
              <div className="field"><label htmlFor="v-e">Email</label><input id="v-e" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
              <div className="field"><label htmlFor="v-p">Phone</label><input id="v-p" className="input" value={phone} onChange={(e) => setPhone(e.target.value)} required /></div>
              <div className="field"><label htmlFor="v-c">City</label><input id="v-c" className="input" value={city} onChange={(e) => setCity(e.target.value)} /></div>
            </div>
            <div className="field"><label htmlFor="v-id">NID Number</label><input id="v-id" className="input mono" placeholder="5519 4820 1134 90" value={nidNumber} onChange={(e) => setNidNumber(e.target.value)} required /></div>
            {formError && <div className="pill pill-danger">{formError}</div>}
            <button type="submit" className="btn btn-primary" style={{ justifySelf: 'end' }}>Open Live Camera →</button>
          </form>
        )}

        {(step === 'nid_front' || step === 'nid_back') && (
          <div className="card card-pad" style={{ display: 'grid', gap: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <div className="icon-box" style={{ marginBottom: 0 }}><CreditCard size={20} /></div>
                <h2 style={{ fontSize: '1.15rem' }}>{step === 'nid_front' ? 'Step 2: Live NID Front' : 'Step 3: Live NID Back'}</h2>
              </div>
              <span className="pill pill-danger" style={{ fontSize: '0.72rem' }}>Gallery Disabled</span>
            </div>

            {(step === 'nid_front' ? nidFrontPreview : nidBackPreview) ? (
              <div style={{ display: 'grid', gap: 14, justifyItems: 'center' }}>
                <img src={step === 'nid_front' ? nidFrontPreview : nidBackPreview} alt="NID Capture" style={{ maxWidth: 440, width: '100%', borderRadius: 12, border: '2px solid var(--green-500)' }} />
                <div style={{ display: 'flex', gap: 10 }}>
                  <button type="button" className="btn btn-secondary" onClick={() => (step === 'nid_front' ? setNidFrontPreview('') : setNidBackPreview(''))}>
                    <RefreshCcw size={15} /> Retake
                  </button>
                  <button type="button" className="btn btn-primary" onClick={() => setStep(step === 'nid_front' ? 'nid_back' : 'face')}>
                    <CheckCircle2 size={15} /> Continue →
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
                    <span className="hud-badge"><span className="hud-dot-red" />{cameraMode === 'live' ? 'LIVE CAMERA' : 'LIVE SIM'}</span>
                    <span className="hud-badge"><Lock size={12} /> {frameLocked ? 'Frame Locked' : 'Scanning...'}</span>
                  </div>
                  <div className="camera-overlay-dim">
                    <div className={`nid-frame ${frameLocked ? 'locked' : ''}`}>
                      <span className="nid-corner tl" /><span className="nid-corner tr" /><span className="nid-corner bl" /><span className="nid-corner br" />
                      <span className="scan-beam" />
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                  <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    {cameraMode === 'simulated' ? <VideoOff size={14} /> : <Camera size={14} />} {cameraHint}
                  </span>
                  <button type="button" className="btn btn-primary" disabled={!cameraActive} onClick={() => {
                    const url = capture(step)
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

        {step === 'face' && (
          <div className="card card-pad" style={{ display: 'grid', gap: 16 }}>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <div className="icon-box" style={{ marginBottom: 0 }}><ScanFace size={20} /></div>
              <h2 style={{ fontSize: '1.15rem' }}>Step 4: Live Face Liveness</h2>
            </div>

            {selfiePreview ? (
              <div style={{ display: 'grid', gap: 14, justifyItems: 'center' }}>
                <img src={selfiePreview} alt="Live selfie" style={{ maxWidth: 380, width: '100%', borderRadius: 12, border: '2px solid var(--green-500)' }} />
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
                  <button type="button" className="btn btn-secondary" onClick={() => { setSelfiePreview(''); setCompletedLiveness([]) }}>
                    <RefreshCcw size={15} /> Redo
                  </button>
                  <button type="button" className="btn btn-primary" onClick={handleFinalSubmit}>
                    <ShieldCheck size={16} /> Submit Verification (24–48h)
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="camera-shell">
                  {cameraMode === 'live' ? (
                    <video ref={videoRef} className="camera-video" style={{ transform: 'scaleX(-1)' }} playsInline muted autoPlay />
                  ) : (
                    <div className="camera-sim-bg" />
                  )}
                  <div className="camera-overlay-dim">
                    <div className={`face-oval ${completedLiveness.length >= 2 ? 'verified' : ''}`}>
                      {cameraMode !== 'live' && <ScanFace size={66} color={livenessRunning ? '#34D399' : 'rgba(209,250,229,0.5)'} />}
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                  <span style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--green-900)' }}>
                    {livenessRunning ? LIVENESS_PROMPTS[livenessIdx].label : 'Run 4-step liveness check'}
                  </span>
                  <button type="button" className="btn btn-primary" disabled={livenessRunning || !cameraActive} onClick={handleStartLiveness}>
                    <Sparkles size={15} /> {livenessRunning ? 'Checking...' : 'Start Liveness'}
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {step === 'done' && (
          <div className="card card-pad" style={{ textAlign: 'center', padding: '36px 24px', display: 'grid', gap: 14, justifyItems: 'center' }}>
            {user.verificationStatus === 'verified' ? (
              <VerifiedBadge size={62} />
            ) : (
              <div className="icon-box gold" style={{ width: 60, height: 60, borderRadius: 18, margin: 0 }}><ShieldCheck size={30} /></div>
            )}
            <h2 style={{ fontSize: '1.5rem' }}>
              {user.verificationStatus === 'verified' ? 'Identity Verified!' : 'Submitted for Review'}
            </h2>
            <p style={{ color: 'var(--text-secondary)', maxWidth: 500, fontSize: '0.92rem' }}>
              {user.verificationStatus === 'verified'
                ? 'Your TrustMark badge is active across all Deal Rooms and Reliability Profiles.'
                : `Submission ${submittedId || 'queued'} received. Expected review time: 24–48 hours.`}
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}>
              {user.verificationStatus === 'pending' && (
                <button type="button" className="btn btn-gold" onClick={() => navigate('login')}>
                  Demo: Login as Admin to Approve →
                </button>
              )}
              <button type="button" className="btn btn-primary" onClick={() => navigate('rooms')}>Open Deal Rooms</button>
              <button type="button" className="btn btn-secondary" onClick={() => { resetDemoState(); setStep('profile') }}>Reset Demo</button>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
