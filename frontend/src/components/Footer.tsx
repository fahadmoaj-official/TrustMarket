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
              <span style={{ width: 34, height: 34, borderRadius: 10, background: 'rgba(16,185,129,0.2)', border: '1px solid rgba(52,211,153,0.4)', display: 'grid', placeItems: 'center' }}>
                <ShieldCheck size={19} color="#34D399" />
              </span>
              <span style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.12rem', color: '#fff' }}>
                Trust<span style={{ color: '#34D399' }}>Market</span>
              </span>
            </div>
            <p style={{ fontSize: '0.86rem', color: 'rgba(209,250,229,0.78)', maxWidth: 320, lineHeight: 1.6 }}>
              A trusted transaction layer between verified buyers and sellers for non-returnable digital deals. Not a financial institution.
            </p>
          </div>
          <div>
            <h4>Platform</h4>
            <button type="button" className="footer-link" onClick={() => navigate('home')}>Home</button>
            <button type="button" className="footer-link" onClick={() => navigate('rooms')}>Deal Rooms</button>
            <button type="button" className="footer-link" onClick={() => navigate('disputes')}>Disputes</button>
            <button type="button" className="footer-link" onClick={() => navigate('how_verify')}>How Verification Works</button>
            <button type="button" className="footer-link" onClick={() => navigate('docs')}>Docs (/docs)</button>
          </div>
          <div>
            <h4>Categories</h4>
            <span className="footer-link" style={{ cursor: 'default' }}>Tickets &amp; Reservations</span>
            <span className="footer-link" style={{ cursor: 'default' }}>Digital Subscriptions &amp; Licenses</span>
          </div>
          <div>
            <h4>Portal</h4>
            <button type="button" className="footer-link" onClick={() => navigate('login')}>Sign In / Register</button>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© 2026 TrustMarket · SEU Hackathon 26</span>
          <span>Trust Before Transaction · UN SDG 8</span>
        </div>
      </div>
    </footer>
  )
}
