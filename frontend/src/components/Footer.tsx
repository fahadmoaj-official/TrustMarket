import { ShieldCheck } from 'lucide-react'
import { useApp } from '../context/useApp'

export function Footer() {
  const { navigate } = useApp()
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
              <span
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 11,
                  background: 'rgba(16, 185, 129, 0.2)',
                  border: '1px solid rgba(52, 211, 153, 0.4)',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <ShieldCheck size={20} color="#34D399" />
              </span>
              <span style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.15rem', color: '#fff' }}>
                Trust<span style={{ color: '#34D399' }}>Market</span>
              </span>
            </div>
            <p style={{ fontSize: '0.88rem', color: 'rgba(209,250,229,0.78)', maxWidth: 320, lineHeight: 1.6 }}>
              Bangladesh&apos;s first fraud-free digital marketplace where every buyer and seller holds a verified digital identity. <strong style={{ color: '#fff' }}>Trust Before Transaction.</strong>
            </p>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                marginTop: 16,
                padding: '6px 12px',
                borderRadius: 99,
                background: 'rgba(245, 158, 11, 0.14)',
                border: '1px solid rgba(253, 230, 138, 0.3)',
                color: '#FDE68A',
                fontSize: '0.76rem',
                fontWeight: 600,
              }}
            >
              UN SDG 8 · Decent Work &amp; Economic Growth
            </div>
          </div>

          <div>
            <h4>Platform</h4>
            <button type="button" className="footer-link" onClick={() => navigate('home')}>Home &amp; Escrow Flow</button>
            <button type="button" className="footer-link" onClick={() => navigate('marketplace')}>Verified Marketplace</button>
            <button type="button" className="footer-link" onClick={() => navigate('verify')}>Identity Verification</button>
            <button type="button" className="footer-link" onClick={() => navigate('disputes')}>Dispute Resolution</button>
          </div>

          <div>
            <h4>Protection</h4>
            <span className="footer-link" style={{ cursor: 'default' }}>NID + Live Liveness KYC</span>
            <span className="footer-link" style={{ cursor: 'default' }}>Protected Escrow Vault</span>
            <span className="footer-link" style={{ cursor: 'default' }}>48h Inspection Window</span>
            <span className="footer-link" style={{ cursor: 'default' }}>Evidence-Based Refunds</span>
          </div>

          <div>
            <h4>Security &amp; Privacy</h4>
            <span className="footer-link" style={{ cursor: 'default' }}>AES-256 Encrypted NID Vault</span>
            <span className="footer-link" style={{ cursor: 'default' }}>Restricted Admin Access</span>
            <span className="footer-link" style={{ cursor: 'default' }}>Immutable Audit Logs</span>
            <button type="button" className="footer-link" onClick={() => navigate('login')}>Sign In / Portal Access</button>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© 2026 TrustMarket Bangladesh · SEU Hackathon 26</span>
          <span>Core Value: Trust Before Transaction.</span>
        </div>
      </div>
    </footer>
  )
}
