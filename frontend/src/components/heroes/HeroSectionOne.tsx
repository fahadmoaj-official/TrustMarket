import { ArrowRight, Award, Camera, Lock, Sparkles } from 'lucide-react'
import { useApp } from '../../context/useApp'
import { HeroEscrowAnimation } from '../HeroEscrowAnimation'
import { VerifiedBadge } from '../VerifiedBadge'

/**
 * SAVED MODULE: Original HeroSectionOne (kept intact for future reuse).
 * Swap it into HomePage.tsx anytime instead of HeroSectionTwo.
 */
export function HeroSectionOne() {
  const { navigate, isAuthenticated, user } = useApp()

  return (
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
              onClick={() => navigate(isAuthenticated ? 'dashboard' : 'login')}
            >
              <Camera size={18} />
              {isAuthenticated
                ? `Open ${user.role.toUpperCase()} Dashboard`
                : 'Get Started / Login'}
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
  )
}
