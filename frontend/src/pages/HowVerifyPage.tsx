import { ArrowRight, ShieldCheck } from 'lucide-react'
import { HowVerifyWorks } from '../components/HowVerifyWorks'
import { useApp } from '../context/useApp'

export function HowVerifyPage() {
  const { isAuthenticated, navigate } = useApp()

  return (
    <div>
      <section className="minimal-hero" style={{ paddingBottom: 38 }}>
        <div className="container minimal-hero-inner">
          <div className="hero-eyebrow-clean">
            <ShieldCheck size={14} /> Identity &amp; Safety Guide
          </div>
          <h1 className="minimal-hero-title">
            Why Everyone Is <span className="accent-green">Verified</span> Before Trading.
          </h1>
          <p className="minimal-hero-sub">
            New accounts can browse freely, but cannot create or join any Deal Room until completing live e-KYC from their personal Dashboard.
          </p>
          <button
            type="button"
            className="btn btn-primary btn-lg"
            onClick={() => navigate(isAuthenticated ? 'dashboard' : 'login')}
          >
            {isAuthenticated ? 'Complete e-KYC in Dashboard' : 'Login to Verify Your Profile'}
            <ArrowRight size={17} />
          </button>
        </div>
      </section>

      <HowVerifyWorks />

      <section className="section">
        <div className="container" style={{ maxWidth: 960 }}>
          <div className="grid-3">
            <div className="card card-pad">
              <strong style={{ fontSize: '1rem', display: 'block', marginBottom: 6 }}>No Fake Uploads</strong>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                Both NID capture and 3-angle face shots use live camera only — gallery uploads are blocked.
              </p>
            </div>
            <div className="card card-pad">
              <strong style={{ fontSize: '1rem', display: 'block', marginBottom: 6 }}>3-Strike Protection</strong>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                Strike 1 shows Yellow warning, Strike 2 shows Orange warning, and Strike 3 turns Deep Red (permanent freeze recommended).
              </p>
            </div>
            <div className="card card-pad">
              <strong style={{ fontSize: '1rem', display: 'block', marginBottom: 6 }}>Legal Accountability</strong>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                Private deal-time selfies &amp; full identity records stay locked — released strictly for police investigation PDFs.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
