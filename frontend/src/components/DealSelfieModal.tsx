import { Camera, Loader2, Lock, ShieldCheck, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'

interface DealSelfieModalProps {
  role: 'seller' | 'buyer'
  userName: string
  onCancel: () => void
  onCaptured: (dataUrl: string) => void | Promise<unknown>
}

function makeFallbackSelfie(role: 'seller' | 'buyer', name: string): string {
  const c = document.createElement('canvas')
  c.width = 320
  c.height = 240
  const ctx = c.getContext('2d')
  if (!ctx) return ''
  const g = ctx.createLinearGradient(0, 0, 320, 240)
  g.addColorStop(0, '#064E3B')
  g.addColorStop(1, '#047857')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 320, 240)
  ctx.strokeStyle = '#34D399'
  ctx.lineWidth = 4
  ctx.strokeRect(12, 12, 296, 216)
  ctx.beginPath()
  ctx.arc(160, 96, 38, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(209,250,229,0.28)'
  ctx.fill()
  ctx.fillStyle = '#FFFFFF'
  ctx.font = 'bold 15px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(`PRIVATE ${role.toUpperCase()} SELFIE`, 160, 170)
  ctx.font = '11px monospace'
  ctx.fillStyle = '#A7F3D0'
  ctx.fillText(`${name.toUpperCase()} · ${new Date().toISOString().slice(0, 16).replace('T', ' ')}`, 160, 196)
  return c.toDataURL('image/jpeg', 0.65)
}

export function DealSelfieModal({ role, userName, onCancel, onCaptured }: DealSelfieModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [live, setLive] = useState(false)
  const [ready, setReady] = useState(false)
  const [saving, setSaving] = useState(false)

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
  }, [])

  useEffect(() => {
    let cancelled = false
    async function init() {
      if (navigator.mediaDevices?.getUserMedia) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false })
          if (cancelled) {
            stream.getTracks().forEach((t) => t.stop())
            return
          }
          streamRef.current = stream
          setLive(true)
          window.requestAnimationFrame(() => {
            if (videoRef.current) {
              videoRef.current.srcObject = stream
              void videoRef.current.play().catch(() => undefined)
            }
          })
          setReady(true)
          return
        } catch {
          // graceful fallback
        }
      }
      if (!cancelled) {
        setLive(false)
        setReady(true)
      }
    }
    void init()
    return () => {
      cancelled = true
      stop()
    }
  }, [stop])

  const takePhoto = () => {
    if (saving) return
    setSaving(true)
    let dataUrl = ''
    if (live && videoRef.current && videoRef.current.videoWidth > 0) {
      const v = videoRef.current
      const c = document.createElement('canvas')
      c.width = 320
      c.height = Math.round((v.videoHeight / v.videoWidth) * 320) || 240
      const ctx = c.getContext('2d')
      if (ctx) {
        ctx.translate(c.width, 0)
        ctx.scale(-1, 1)
        ctx.drawImage(v, 0, 0, c.width, c.height)
        dataUrl = c.toDataURL('image/jpeg', 0.62)
      }
    }
    if (!dataUrl) dataUrl = makeFallbackSelfie(role, userName)
    stop()
    // Brief visual feedback so user sees loading state, then immediately advance
    // while any server/Cloudinary upload completes cleanly in the background.
    window.setTimeout(() => {
      void onCaptured(dataUrl)
    }, 150)
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={saving ? undefined : onCancel}>
      <div className="modal-panel" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldCheck size={22} color="var(--green-700)" />
            <h2 style={{ fontSize: '1.15rem' }}>Private Deal Selfie</h2>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" disabled={saving} onClick={onCancel}><X size={18} /></button>
        </div>

        <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: 12 }}>
          For safety, take a quick selfie before {role === 'seller' ? 'creating this deal' : 'entering this deal'}.{' '}
          <strong>Nobody else can see this photo</strong> — only Admin in case of fraud or police report.
        </p>

        <div className="camera-shell" style={{ aspectRatio: '4/3', marginBottom: 14 }}>
          {live ? (
            <video
              ref={videoRef}
              className="camera-video"
              style={{ transform: 'scaleX(-1)' }}
              playsInline
              muted
              autoPlay
            />
          ) : (
            <div className="camera-sim-bg">
              <Camera size={40} color="#6EE7B7" />
              <span style={{ fontSize: '0.76rem', marginTop: 8 }}>Demo Camera Ready</span>
            </div>
          )}
          <div className="camera-top-hud">
            <span className="hud-badge"><Lock size={12} /> Private · Admin Only</span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary btn-sm" disabled={saving} onClick={onCancel}>Cancel</button>
          <button type="button" className="btn btn-primary" disabled={!ready || saving} onClick={takePhoto}>
            {saving ? <Loader2 size={16} className="spin-icon" /> : <Camera size={16} />}
            {saving ? 'Saving & Continuing...' : 'Save & Continue'}
          </button>
        </div>
      </div>
    </div>
  )
}
