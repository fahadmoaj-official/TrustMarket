import {
  ArrowRight,
  Award,
  Camera,
  CheckCircle2,
  Eye,
  FileKey2,
  Lock,
  Scale,
  ShieldCheck,
  Sparkles,
  Store,
  UserCheck,
  Users,
} from 'lucide-react'
import { HeroEscrowAnimation } from '../components/HeroEscrowAnimation'
import { VerifiedBadge } from '../components/VerifiedBadge'
import { useApp } from '../context/useApp'
import { formatBDT } from '../data/seed'

export function HomePage() {
  const { navigate, products, user } = useApp()
  const featured = products.slice(0, 4)

  return (
    <div>
      {/* Eye-Catching Hero Section */}
      <section className="hero">
        <div className="hero-grid-bg" aria-hidden="true" />
        <div className="container hero-layout">
          <div>
            <div className="hero-badge">
              <span className="hero-badge-dot">
                <Sparkles size={13} />
              </span>
              Bangladesh&apos;s First Fraud-Free Digital Marketplace
            </div>

            <h1 className="hero-title">
              <span className="accent-green">Trust</span> Before{' '}
              <span className="accent-gold">Transaction.</span>
            </h1>

            <p className="hero-sub">
              Trade confidently with <strong>NID- &amp; face-verified buyers and sellers</strong>. Every payment stays locked inside TrustMarket Escrow until you inspect and approve your order — zero anonymous deals, zero scam risk.
            </p>

            <div className="hero-cta-row">
              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={() => navigate('verify')}
              >
                <Camera size={18} />
                {user.verificationStatus === 'verified'
                  ? 'View Verified Profile'
                  : 'Verify Identity (Live Camera)'}
                <ArrowRight size={17} />
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-lg"
                onClick={() => navigate('marketplace')}
              >
                Explore Marketplace
              </button>
            </div>

            <div className="hero-trust-row">
              <span className="hero-trust-item">
                <VerifiedBadge size={17} variant="buyer" />
                Verified Buyers
              </span>
              <span className="hero-trust-item">
                <VerifiedBadge size={17} variant="seller" />
                Verified Sellers
              </span>
              <span className="hero-trust-item">
                <Lock size={15} color="var(--green-700)" />
                Escrow Protected
              </span>
              <span className="hero-trust-item">
                <Award size={15} color="var(--gold-600)" />
                UN SDG 8 Aligned
              </span>
            </div>
          </div>

          <HeroEscrowAnimation />
        </div>
      </section>

      {/* Metrics Strip */}
      <section className="stats-strip" aria-label="Platform trust metrics">
        <div className="container stats-grid">
          <div className="stat-item">
            <span className="stat-value">100%</span>
            <span className="stat-label">Verified Buyers &amp; Sellers</span>
          </div>
          <div className="stat-item">
            <span className="stat-value">48 Hours</span>
            <span className="stat-label">Buyer Inspection Protection Slot</span>
          </div>
          <div className="stat-item">
            <span className="stat-value">24–48h</span>
            <span className="stat-label">Admin Identity Verification SLA</span>
          </div>
          <div className="stat-item">
            <span className="stat-value">0%</span>
            <span className="stat-label">Gallery Spoofing (Live Cam Only)</span>
          </div>
        </div>
      </section>

      {/* Dual Verification + Extra Seller Shop Step */}
      <section className="section">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">
              <ShieldCheck size={14} /> Dual Identity Architecture
            </span>
            <h2 className="section-title">
              One Account. Verified Twice for Total Safety.
            </h2>
            <p className="section-desc">
              Unlike open marketplaces where anyone can sell anonymously, every user verifies with live NID + facial liveness. Opening a shop requires one extra verified step.
            </p>
          </div>

          <div className="grid-3">
            <div className="card card-pad">
              <div className="icon-box">
                <Eye size={22} />
              </div>
              <span className="pill pill-neutral" style={{ marginBottom: 10 }}>
                Tier 0 · Unverified
              </span>
              <h3 style={{ fontSize: '1.15rem', marginBottom: 8 }}>
                Browse Freely
              </h3>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: 14 }}>
                Explore verified products, seller badges, pricing, and reviews. Transactions stay locked until identity is verified.
              </p>
              <ul style={{ listStyle: 'none', display: 'grid', gap: 7, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                <li style={{ display: 'flex', gap: 7, alignItems: 'center' }}>
                  <CheckCircle2 size={15} color="var(--green-600)" /> Browse &amp; search listings
                </li>
                <li style={{ display: 'flex', gap: 7, alignItems: 'center' }}>
                  <Lock size={15} color="var(--text-muted)" /> Cannot pay or sell yet
                </li>
              </ul>
            </div>

            <div
              className="card card-pad"
              style={{ borderColor: 'var(--green-400)', boxShadow: 'var(--shadow-sm)' }}
            >
              <div className="icon-box">
                <UserCheck size={22} />
              </div>
              <span className="pill pill-green" style={{ marginBottom: 10 }}>
                <VerifiedBadge size={13} variant="buyer" /> Tier 1 · Verified Buyer
              </span>
              <h3 style={{ fontSize: '1.15rem', marginBottom: 8 }}>
                Live NID + Liveness Check
              </h3>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: 14 }}>
                Open your live camera, align your NID inside the card frame, complete face liveness prompts, and receive your green TrustMark badge after admin approval (24–48h).
              </p>
              <ul style={{ listStyle: 'none', display: 'grid', gap: 7, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                <li style={{ display: 'flex', gap: 7, alignItems: 'center' }}>
                  <CheckCircle2 size={15} color="var(--green-600)" /> Protected escrow purchasing
                </li>
                <li style={{ display: 'flex', gap: 7, alignItems: 'center' }}>
                  <CheckCircle2 size={15} color="var(--green-600)" /> No gallery uploads allowed
                </li>
              </ul>
            </div>

            <div
              className="card card-pad"
              style={{ borderColor: 'var(--gold-200)', background: 'linear-gradient(180deg, #fff 0%, var(--gold-50) 100%)' }}
            >
              <div className="icon-box gold">
                <Store size={22} />
              </div>
              <span className="pill pill-gold" style={{ marginBottom: 10 }}>
                <VerifiedBadge size={13} variant="seller" /> Tier 2 · Verified Seller Shop
              </span>
              <h3 style={{ fontSize: '1.15rem', marginBottom: 8 }}>
                One Extra Step to Sell
              </h3>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: 14 }}>
                Already a verified buyer? Complete one extra storefront step — shop name, category, pickup address &amp; anti-fraud pledge — to earn the gold-ringed Seller badge and start selling.
              </p>
              <ul style={{ listStyle: 'none', display: 'grid', gap: 7, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                <li style={{ display: 'flex', gap: 7, alignItems: 'center' }}>
                  <CheckCircle2 size={15} color="var(--gold-600)" /> Build instant buyer confidence
                </li>
                <li style={{ display: 'flex', gap: 7, alignItems: 'center' }}>
                  <CheckCircle2 size={15} color="var(--gold-600)" /> Guaranteed escrow payout
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Verified Products */}
      <section className="section section-soft">
        <div className="container">
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              gap: 16,
              marginBottom: 30,
            }}
          >
            <div>
              <span className="eyebrow">
                <VerifiedBadge size={14} variant="seller" /> Verified Entrepreneurs
              </span>
              <h2 className="section-title" style={{ marginBottom: 6 }}>
                Featured Verified Listings
              </h2>
              <p className="section-desc">
                Handpicked shops across Bangladesh — every seller identity confirmed.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => navigate('marketplace')}
            >
              View All {products.length} Listings <ArrowRight size={16} />
            </button>
          </div>

          <div className="grid-4">
            {featured.map((product) => (
              <article
                key={product.id}
                className="product-card"
                style={{ cursor: 'pointer' }}
                onClick={() => navigate('marketplace')}
              >
                <div className="product-img-wrap">
                  <img src={product.image} alt={product.title} loading="lazy" />
                  <span className="product-img-badge">
                    <VerifiedBadge size={14} variant="seller" />
                    Verified Seller
                  </span>
                </div>
                <div className="product-body">
                  <span className="product-seller">
                    {product.sellerName}
                  </span>
                  <h3 className="product-title">{product.title}</h3>
                  <div className="product-meta">
                    <span>{product.location}</span>
                    <span>★ {product.rating.toFixed(1)}</span>
                  </div>
                  <div className="product-footer">
                    <div>
                      <span className="price">{formatBDT(product.price)}</span>
                      {product.originalPrice && (
                        <span className="price-old">{formatBDT(product.originalPrice)}</span>
                      )}
                    </div>
                    <span className="pill pill-green" style={{ fontSize: '0.68rem' }}>
                      Escrow
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Security, Privacy & SDG 8 */}
      <section className="section">
        <div className="container">
          <div className="grid-2" style={{ alignItems: 'stretch' }}>
            <div className="card card-pad" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <span className="eyebrow">
                <FileKey2 size={14} /> Security &amp; Privacy Standards
              </span>
              <h2 style={{ fontSize: '1.65rem' }}>
                Your Identity Documents Are Strictly Protected.
              </h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.94rem' }}>
                We follow privacy-by-design rules so sensitive NID and selfie data can never be exposed, downloaded publicly, or misused.
              </p>
              <div className="grid-2" style={{ gap: 12, marginTop: 4 }}>
                {[
                  { icon: Lock, title: 'AES-256 Encryption', desc: 'All NID & biometric payloads encrypted at rest.' },
                  { icon: ShieldCheck, title: 'Restricted Vault', desc: 'Only authorized verification admins can review.' },
                  { icon: Scale, title: 'Legal-Only Sharing', desc: 'Zero third-party sale; legal procedure only.' },
                  { icon: Eye, title: 'Immutable Audit Logs', desc: 'Every admin review & escrow action is logged.' },
                ].map((item) => (
                  <div
                    key={item.title}
                    style={{
                      padding: 14,
                      borderRadius: 12,
                      background: 'var(--bg-soft)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    <item.icon size={17} color="var(--green-700)" style={{ marginBottom: 6 }} />
                    <div style={{ fontWeight: 700, fontSize: '0.86rem', marginBottom: 2 }}>{item.title}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{item.desc}</div>
                  </div>
                ))}
              </div>
            </div>

            <div
              className="card card-pad"
              style={{
                background: 'linear-gradient(155deg, var(--green-950), var(--green-800))',
                color: '#fff',
                borderColor: 'var(--green-800)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 20,
              }}
            >
              <div>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 7,
                    padding: '5px 12px',
                    borderRadius: 99,
                    background: 'rgba(245, 158, 11, 0.2)',
                    border: '1px solid rgba(253, 230, 138, 0.35)',
                    color: '#FDE68A',
                    fontSize: '0.76rem',
                    fontWeight: 700,
                    marginBottom: 16,
                  }}
                >
                  <Award size={14} /> UN Sustainable Development Goal 8
                </span>
                <h2 style={{ color: '#fff', fontSize: '1.75rem', marginBottom: 12 }}>
                  Decent Work &amp; Economic Growth for Small Entrepreneurs.
                </h2>
                <p style={{ color: 'rgba(209,250,229,0.85)', fontSize: '0.94rem', lineHeight: 1.6 }}>
                  Talented makers and independent sellers across Bangladesh struggle to earn customer trust without a brand name. TrustMarket turns a verified identity into instant credibility — helping unknown entrepreneurs sell safely and grow sustainable digital livelihoods.
                </p>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
                <button
                  type="button"
                  className="btn btn-gold"
                  onClick={() => navigate('verify')}
                >
                  <Users size={17} /> Start Verification Demo
                </button>
                <button
                  type="button"
                  className="btn"
                  style={{
                    background: 'rgba(255,255,255,0.1)',
                    color: '#fff',
                    borderColor: 'rgba(255,255,255,0.22)',
                  }}
                  onClick={() => navigate('admin')}
                >
                  Open Admin Console
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
