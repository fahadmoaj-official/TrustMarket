import {
  CheckCircle2,
  Lock,
  MapPin,
  ShieldCheck,
  Star,
  Truck,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { useApp } from '../context/useApp'
import { formatBDT } from '../data/seed'
import type { Product } from '../types'
import { VerifiedBadge } from './VerifiedBadge'

interface OrderModalProps {
  product: Product
  onClose: () => void
  onOrderCreated: () => void
}

export function OrderModal({ product, onClose, onOrderCreated }: OrderModalProps) {
  const { user, placeEscrowOrder, navigate } = useApp()
  const [qty, setQty] = useState(1)
  const isVerified = user.verificationStatus === 'verified'
  const total = product.price * qty

  const handleCheckout = () => {
    const order = placeEscrowOrder(product, qty)
    if (order) {
      onOrderCreated()
      onClose()
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 18,
          }}
        >
          <span className="pill pill-green">
            <ShieldCheck size={14} /> TrustMarket Escrow Protected
          </span>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            aria-label="Close product modal"
          >
            <X size={18} />
          </button>
        </div>

        <div className="grid-2" style={{ gap: 22 }}>
          <div>
            <div
              style={{
                borderRadius: 16,
                overflow: 'hidden',
                border: '1px solid var(--border)',
                aspectRatio: '1 / 1',
                background: '#f4f7f5',
                marginBottom: 14,
              }}
            >
              <img
                src={product.image}
                alt={product.title}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </div>

            <div
              style={{
                padding: 12,
                borderRadius: 12,
                background: 'var(--green-50)',
                border: '1px solid var(--green-200)',
                fontSize: '0.8rem',
                color: 'var(--green-900)',
                display: 'grid',
                gap: 6,
              }}
            >
              <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Lock size={14} /> How Your Payment Stays Safe
              </div>
              <span>1. You pay TrustMarket Escrow — not the seller directly.</span>
              <span>2. After delivery, you get 48 hours to inspect &amp; verify.</span>
              <span>3. Seller receives payment only when you confirm.</span>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <span className="pill pill-neutral" style={{ alignSelf: 'flex-start' }}>
              {product.category}
            </span>
            <h2 style={{ fontSize: '1.45rem' }}>{product.title}</h2>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem' }}>
              <VerifiedBadge size={17} variant="seller" />
              <strong>{product.sellerName}</strong>
              <span style={{ color: 'var(--text-muted)' }}>· Since {product.sellerSince}</span>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Star size={14} color="#D97706" fill="#F59E0B" />
                {product.rating.toFixed(1)} ({product.reviewCount} reviews)
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <MapPin size={14} /> {product.location}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Truck size={14} /> {product.deliveryDays}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, margin: '4px 0' }}>
              <span className="price" style={{ fontSize: '1.55rem' }}>
                {formatBDT(product.price)}
              </span>
              {product.originalPrice && (
                <span className="price-old">{formatBDT(product.originalPrice)}</span>
              )}
            </div>

            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
              {product.description}
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {product.specs.map((spec) => (
                <span
                  key={spec}
                  className="pill pill-neutral"
                  style={{ fontSize: '0.73rem' }}
                >
                  <CheckCircle2 size={12} color="var(--green-600)" />
                  {spec}
                </span>
              ))}
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 14px',
                borderRadius: 12,
                background: 'var(--bg-soft)',
                border: '1px solid var(--border)',
                marginTop: 6,
              }}
            >
              <span style={{ fontSize: '0.86rem', fontWeight: 600 }}>Quantity</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                >
                  −
                </button>
                <strong style={{ minWidth: 20, textAlign: 'center' }}>{qty}</strong>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setQty((q) => Math.min(product.stock, q + 1))}
                >
                  +
                </button>
              </div>
            </div>

            {isVerified ? (
              <button
                type="button"
                className="btn btn-primary btn-lg"
                style={{ width: '100%', marginTop: 4 }}
                onClick={handleCheckout}
              >
                <Lock size={16} />
                Pay {formatBDT(total)} to Escrow Vault
              </button>
            ) : (
              <div
                style={{
                  padding: 14,
                  borderRadius: 12,
                  background: 'var(--gold-50)',
                  border: '1px solid var(--gold-200)',
                  display: 'grid',
                  gap: 10,
                }}
              >
                <div style={{ fontSize: '0.84rem', color: 'var(--gold-700)', fontWeight: 600 }}>
                  {user.verificationStatus === 'pending'
                    ? 'Your identity verification is currently under admin review (24–48h).'
                    : 'Unverified accounts can browse freely, but must complete live NID + face verification to buy.'}
                </div>
                <button
                  type="button"
                  className="btn btn-gold btn-sm"
                  onClick={() => {
                    onClose()
                    navigate(user.verificationStatus === 'pending' ? 'dashboard' : 'verify')
                  }}
                >
                  {user.verificationStatus === 'pending'
                    ? 'Demo: Review & Approve in Admin'
                    : 'Verify Identity Now'}
                </button>
              </div>
            )}

            {product.reviews.length > 0 && (
              <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12, marginTop: 4 }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: 8 }}>
                  Verified Buyer Reviews
                </div>
                <div style={{ display: 'grid', gap: 8 }}>
                  {product.reviews.map((rev) => (
                    <div
                      key={rev.id}
                      style={{
                        padding: 10,
                        borderRadius: 10,
                        background: 'var(--bg-soft)',
                        fontSize: '0.8rem',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 3 }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 600 }}>
                          {rev.authorName}
                          {rev.authorVerified && <VerifiedBadge size={13} />}
                        </span>
                        <span style={{ color: 'var(--gold-600)' }}>{'★'.repeat(rev.rating)}</span>
                      </div>
                      <p style={{ color: 'var(--text-secondary)' }}>{rev.comment}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
