import { CheckCircle2, CreditCard, Loader2, ShieldCheck, Smartphone, X } from 'lucide-react'
import { useState } from 'react'
import { formatBDT } from '../data/seed'

interface TrustPayModalProps {
  amount: number
  roomTitle: string
  onClose: () => void
  onSuccess: (method: 'bKash' | 'SSLCommerz', paymentRef: string) => void | Promise<unknown>
}

export function TrustPayModal({ amount, roomTitle, onClose, onSuccess }: TrustPayModalProps) {
  const [method, setMethod] = useState<'bKash' | 'SSLCommerz'>('bKash')
  const [step, setStep] = useState<'form' | 'processing' | 'done'>('form')
  const [bkashNum, setBkashNum] = useState('')
  const [bkashPin, setBkashPin] = useState('')
  const [cardNum, setCardNum] = useState('')
  const [cardExp, setCardExp] = useState('')
  const [cardCvv, setCardCvv] = useState('')
  const [refId, setRefId] = useState('')
  const [confirming, setConfirming] = useState(false)

  const fillSample = () => {
    if (method === 'bKash') {
      setBkashNum('01711-223344')
      setBkashPin('4821')
    } else {
      setCardNum('4532 8810 9240 1122')
      setCardExp('09/28')
      setCardCvv('742')
    }
  }

  const handlePay = (e: React.FormEvent) => {
    e.preventDefault()
    setStep('processing')
    const generated =
      method === 'bKash'
        ? `BKS-${Math.floor(100000 + Math.random() * 899999)}`
        : `SSL-${Math.floor(100000 + Math.random() * 899999)}`
    window.setTimeout(() => {
      setRefId(generated)
      setStep('done')
    }, 1150)
  }

  const finish = async () => {
    setConfirming(true)
    try {
      await onSuccess(method, refId)
      onClose()
    } finally {
      setConfirming(false)
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="modal-panel" style={{ maxWidth: 460, padding: 0, overflow: 'hidden' }} onClick={(e) => e.stopPropagation()}>
        {/* Header Bar */}
        <div
          style={{
            background: method === 'bKash' ? '#E2136E' : '#1E40AF',
            color: '#fff',
            padding: '18px 22px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            transition: 'background 200ms ease',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ShieldCheck size={24} />
            <div>
              <strong style={{ display: 'block', fontSize: '1.05rem', lineHeight: 1.1 }}>
                TrustPay · {method}
              </strong>
              <span style={{ fontSize: '0.73rem', opacity: 0.9 }}>Demo Payment Screen (No real money)</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'rgba(255,255,255,0.18)', border: 'none', borderRadius: 8, width: 32, height: 32, display: 'grid', placeItems: 'center', color: '#fff' }}
            aria-label="Close payment window"
          >
            <X size={17} />
          </button>
        </div>

        <div style={{ padding: 22 }}>
          {step === 'form' && (
            <form onSubmit={handlePay} style={{ display: 'grid', gap: 14 }}>
              {/* Amount Box */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', borderRadius: 12, background: 'var(--bg-soft)', border: '1px solid var(--border)' }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>Paying into TrustPay Shield</div>
                  <div style={{ fontSize: '0.84rem', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 230 }}>{roomTitle}</div>
                </div>
                <strong className="price" style={{ fontSize: '1.25rem' }}>{formatBDT(amount)}</strong>
              </div>

              {/* Method Switcher */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => setMethod('bKash')}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 12,
                    border: method === 'bKash' ? '2px solid #E2136E' : '1px solid var(--border)',
                    background: method === 'bKash' ? '#FDF2F8' : '#fff',
                    color: method === 'bKash' ? '#BE185D' : 'var(--text-secondary)',
                    fontWeight: 700,
                    fontSize: '0.86rem',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                  }}
                >
                  <Smartphone size={16} /> bKash
                </button>
                <button
                  type="button"
                  onClick={() => setMethod('SSLCommerz')}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 12,
                    border: method === 'SSLCommerz' ? '2px solid #1E40AF' : '1px solid var(--border)',
                    background: method === 'SSLCommerz' ? '#EFF6FF' : '#fff',
                    color: method === 'SSLCommerz' ? '#1E40AF' : 'var(--text-secondary)',
                    fontWeight: 700,
                    fontSize: '0.86rem',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                  }}
                >
                  <CreditCard size={16} /> SSLCommerz
                </button>
              </div>

              <button type="button" className="btn btn-secondary btn-sm" onClick={fillSample} style={{ justifySelf: 'start' }}>
                Fill Sample {method} Info
              </button>

              {method === 'bKash' ? (
                <>
                  <div className="field">
                    <label htmlFor="bk-num">bKash Number</label>
                    <input id="bk-num" className="input mono" placeholder="017XX-XXXXXX" value={bkashNum} onChange={(e) => setBkashNum(e.target.value)} required />
                  </div>
                  <div className="field">
                    <label htmlFor="bk-pin">Demo 4-Digit PIN / OTP</label>
                    <input id="bk-pin" type="password" className="input mono" placeholder="••••" value={bkashPin} onChange={(e) => setBkashPin(e.target.value)} required />
                  </div>
                </>
              ) : (
                <>
                  <div className="field">
                    <label htmlFor="ssl-card">Card Number</label>
                    <input id="ssl-card" className="input mono" placeholder="4532 XXXX XXXX XXXX" value={cardNum} onChange={(e) => setCardNum(e.target.value)} required />
                  </div>
                  <div className="grid-2" style={{ gap: 10 }}>
                    <div className="field">
                      <label htmlFor="ssl-exp">Expiry</label>
                      <input id="ssl-exp" className="input mono" placeholder="MM/YY" value={cardExp} onChange={(e) => setCardExp(e.target.value)} required />
                    </div>
                    <div className="field">
                      <label htmlFor="ssl-cvv">CVV</label>
                      <input id="ssl-cvv" className="input mono" placeholder="123" value={cardCvv} onChange={(e) => setCardCvv(e.target.value)} required />
                    </div>
                  </div>
                </>
              )}

              <button
                type="submit"
                className="btn btn-lg"
                style={{
                  width: '100%',
                  background: method === 'bKash' ? '#E2136E' : '#1E40AF',
                  color: '#fff',
                  marginTop: 4,
                }}
              >
                Pay {formatBDT(amount)} Safely
              </button>
              <span style={{ fontSize: '0.73rem', color: 'var(--text-muted)', textAlign: 'center' }}>
                Fake demo gateway. Money stays held in TrustPay until you check the item.
              </span>
            </form>
          )}

          {step === 'processing' && (
            <div style={{ padding: '40px 12px', textAlign: 'center', display: 'grid', gap: 14, justifyItems: 'center' }}>
              <div className="tp-spinner" />
              <h3 style={{ fontSize: '1.15rem' }}>Connecting to {method}...</h3>
              <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                Holding {formatBDT(amount)} inside TrustPay Shield safely.
              </p>
            </div>
          )}

          {step === 'done' && (
            <div style={{ padding: '20px 8px', textAlign: 'center', display: 'grid', gap: 12, justifyItems: 'center' }}>
              <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'var(--green-100)', color: 'var(--green-700)', display: 'grid', placeItems: 'center' }}>
                <CheckCircle2 size={36} />
              </div>
              <h3 style={{ fontSize: '1.3rem', color: 'var(--green-950)' }}>Money Received by TrustPay!</h3>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', maxWidth: 340 }}>
                <strong>{formatBDT(amount)}</strong> is safely held in TrustPay Shield. The seller has not been paid yet — they will send your item now.
              </p>
              <span className="pill pill-green mono">Ref: {refId}</span>
              <button type="button" className="btn btn-primary btn-lg" disabled={confirming} style={{ width: '100%', marginTop: 6 }} onClick={() => void finish()}>
                {confirming && <Loader2 size={16} className="spin-icon" />}
                {confirming ? 'Saving Payment...' : 'Back to Deal Room ✓'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
