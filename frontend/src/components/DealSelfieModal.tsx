import { Camera, Lock, ShieldCheck, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'

interface DealSelfieModalProps {
  role: 'seller' | 'buyer'
  userName: string
  onCancel: () => void
  onCaptured: (dataUrl: string) => void
}

function makeFallbackSelfie(role: 'seller' | 'buyer', name: string): string {
  const c = document.createElement('canvas')
  c.width = 400
  c.height = 300
  const ctx = c.getContext('2d')
  if (!ctx) return ''
  const g = ctx.createLinearGradient(0, 0, 400, 300)
  g.addColorStop(0, '#064E3B')
  g.addColorStop(1, '#047857')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 400, 300)
  ctx.strokeStyle = '#34D399'
  ctx.lineWidth = 4
  ctx.strokeRect(14, 14, 372, 272)
  ctx.beginPath()
  ctx.arc(200, 120, 50, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(209,250,229,0.28)'
  ctx.fill()
  ctx.fillStyle = '#FFFFFF'
  ctx.font = 'bold 18px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(`PRIVATE ${role.toUpperCase()} SELFIE`, 200, 212)
  ctx.font = '13px monospace'
  ctx.fillStyle = '#A7F3D0'
  ctx.fillText(`${name.toUpperCase()} · ${new Date().toISOString().slice(0, 16).replace('T', ' ')}`, 200, 242)
  return c.toDataURL('image/png')
}

export function DealSelfieModal({ role, userName, onCancel, onCaptured }: DealSelfieModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [live, setLive] = useState(false)
  const [ready, setReady] = useState(false)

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
    let dataUrl = ''
    if (live && videoRef.current && videoRef.current.videoWidth > 0) {
      const v = videoRef.current
      const c = document.createElement('canvas')
      c.width = 400
      c.height = Math.round((v.videoHeight / v.videoWidth) * 400) || 300
      const ctx = c.getContext('2d')
      if (ctx) {
        ctx.translate(c.width, 0)
        ctx.scale(-1, 1)
        ctx.drawImage(v, 0, 0, c.width, c.height)
        dataUrl = c.toDataURL('image/jpeg', 0.72)
      }
    }
    if (!dataUrl) dataUrl = makeFallbackSelfie(role, userName)
    stop()
    onCaptured(dataUrl)
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onCancel}>
      <div className="modal-panel" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldCheck size={22} color="var(--green-700)" />
            <h2 style={{ fontSize: '1.15rem' }}>Private Deal Selfie</h2>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel}><X size={18} /></button>
        </div>

        <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: 12 }}>
          For safety, take a quick selfie before {role === 'seller' ? 'creating this deal' : 'locking this deal'}.{' '}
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

        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onCancel}>Cancel</button>
          <button type="button" className="btn btn-primary" disabled={!ready} onClick={takePhoto}>
            <Camera size={16} /> Take Private Selfie &amp; Continue
          </button>
        </div>
      </div>
    </div>
  )
}
