import {
  ArrowRight,
  Award,
  CheckCircle2,
  Eye,
  FileKey2,
  Lock,
  Scale,
  ShieldCheck,
  Store,
  UserCheck,
  Users,
} from 'lucide-react'
import { useState } from 'react'
import { HeroSectionOne } from '../components/heroes/HeroSectionOne'
import { HeroSectionThree } from '../components/heroes/HeroSectionThree'
import { HeroSectionTwo } from '../components/heroes/HeroSectionTwo'
import { VerifiedBadge } from '../components/VerifiedBadge'
import { useApp } from '../context/useApp'
import { formatBDT } from '../data/seed'

export function HomePage() {
  const { navigate, products, isAuthenticated } = useApp()
  const [heroVariant, setHeroVariant] = useState<'ui1' | 'ui2' | 'ui3'>('ui3')
  const featured = products.slice(0, 4)

  return (
    <div>
      {/* Active Hero Section (Default: UI 3 — Human Escrow Scene; UI 1 & UI 2 preserved!) */}
      {heroVariant === 'ui1' && <HeroSectionOne />}
      {heroVariant === 'ui2' && <HeroSectionTwo />}
      {heroVariant === 'ui3' && <HeroSectionThree />}

      {/* Compact Saved Hero Switcher so you can switch back to UI 1 or UI 2 anytime */}
      <div className="hero-ui-switcher" aria-label="Switch saved hero designs">
        <div className="hero-ui-switcher-inner">
          <span className="hero-ui-switcher-label">Hero Design:</span>
          <button
            type="button"
            className={`hero-ui-btn ${heroVariant === 'ui1' ? 'active' : ''}`}
            onClick={() => setHeroVariant('ui1')}
          >
            UI 1 · Classic
          </button>
          <button
            type="button"
            className={`hero-ui-btn ${heroVariant === 'ui2' ? 'active' : ''}`}
            onClick={() => setHeroVariant('ui2')}
          >
            UI 2 · Supply Truck
          </button>
          <button
            type="button"
            className={`hero-ui-btn ${heroVariant === 'ui3' ? 'active' : ''}`}
            onClick={() => setHeroVariant('ui3')}
          >
            UI 3 · People &amp; Cash
          </button>
        </div>
      </div>

      {/* Scroll-Reveal Spotlight: #1 Fraud-Free Platform in Bangladesh */}
      <section id="bd-first" className="bd-spotlight">
        <div className="container bd-spotlight-inner">
          <div className="bd-rank-pill">
            <Award size={15} />
            #1 Verified Digital Marketplace in Bangladesh
          </div>
          <h2 className="bd-spotlight-title">
            Bangladesh&apos;s First Fraud-Free Digital Marketplace.
          </h2>
          <p className="bd-spotlight-sub">
            বাংলাদেশের প্রথম ফ্রড-ফ্রি ডিজিটাল মার্কেটপ্লেস — where every buyer and seller is NID &amp; live-face verified before a single taka changes hands.
          </p>
          <div className="bd-spotlight-metrics">
            <div>
              <strong>100%</strong>
              <span>Verified Identities</span>
            </div>
            <div>
              <strong>48h</strong>
              <span>Safe Inspection Slot</span>
            </div>
            <div>
              <strong>24–48h</strong>
              <span>Admin Review SLA</span>
            </div>
            <div>
              <strong>SDG 8</strong>
              <span>Decent Work &amp; Growth</span>
            </div>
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
                Tier 0 · Client
              </span>
              <h3 style={{ fontSize: '1.15rem', marginBottom: 8 }}>Browse Freely</h3>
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

            <div className="card card-pad" style={{ borderColor: 'var(--green-400)', boxShadow: 'var(--shadow-sm)' }}>
              <div className="icon-box">
                <UserCheck size={22} />
              </div>
              <span className="pill pill-green" style={{ marginBottom: 10 }}>
                <VerifiedBadge size={13} variant="buyer" /> Tier 1 · Verified Buyer
              </span>
              <h3 style={{ fontSize: '1.15rem', marginBottom: 8 }}>Live NID + Liveness Check</h3>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: 14 }}>
                Open your live camera, align your NID inside the card frame, complete face liveness prompts, and earn your green TrustMark badge after admin approval (24–48h).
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
                <VerifiedBadge size={13} variant="seller" /> Tier 2 · Verified Seller
              </span>
              <h3 style={{ fontSize: '1.15rem', marginBottom: 8 }}>One Extra Step to Sell</h3>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: 14 }}>
                Want to launch your own shop? Submit business details, pickup address, and optional Trade License/TIN to earn the gold-ringed Verified Seller badge.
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
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, marginBottom: 30 }}>
            <div>
              <span className="eyebrow">
                <VerifiedBadge size={14} variant="seller" /> Verified Entrepreneurs
              </span>
              <h2 className="section-title" style={{ marginBottom: 6 }}>Featured Verified Listings</h2>
              <p className="section-desc">Handpicked shops across Bangladesh — every seller identity confirmed.</p>
            </div>
            <button type="button" className="btn btn-secondary" onClick={() => navigate('marketplace')}>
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
                  <span className="product-seller">{product.sellerName}</span>
                  <h3 className="product-title">{product.title}</h3>
                  <div className="product-meta">
                    <span>{product.location}</span>
                    <span>★ {product.rating.toFixed(1)}</span>
                  </div>
                  <div className="product-footer">
                    <div>
                      <span className="price">{formatBDT(product.price)}</span>
                      {product.originalPrice && <span className="price-old">{formatBDT(product.originalPrice)}</span>}
                    </div>
                    <span className="pill pill-green" style={{ fontSize: '0.68rem' }}>Escrow</span>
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
              <h2 style={{ fontSize: '1.65rem' }}>Your Identity Documents Are Strictly Protected.</h2>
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
                  <div key={item.title} style={{ padding: 14, borderRadius: 12, background: 'var(--bg-soft)', border: '1px solid var(--border)' }}>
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
                <button type="button" className="btn btn-gold" onClick={() => navigate(isAuthenticated ? 'dashboard' : 'login')}>
                  <Users size={17} /> {isAuthenticated ? 'Go to My Dashboard' : 'Login / Try Demo Accounts'}
                </button>
                <button
                  type="button"
                  className="btn"
                  style={{ background: 'rgba(255,255,255,0.1)', color: '#fff', borderColor: 'rgba(255,255,255,0.22)' }}
                  onClick={() => navigate('verify')}
                >
                  Live Camera KYC
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
