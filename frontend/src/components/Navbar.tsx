import { Menu, ShieldCheck, X } from 'lucide-react'
import { useState } from 'react'
import { useApp } from '../context/useApp'
import type { NavRoute } from '../types'
import { VerifiedBadge } from './VerifiedBadge'

const NAV_ITEMS: { route: NavRoute; label: string }[] = [
  { route: 'home', label: 'Home' },
  { route: 'marketplace', label: 'Marketplace' },
  { route: 'verify', label: 'Verify Identity' },
  { route: 'disputes', label: 'Disputes' },
  { route: 'admin', label: 'Admin' },
]

export function Navbar() {
  const {
    route,
    navigate,
    user,
    pendingVerificationCount,
    openDisputeCount,
  } = useApp()
  const [menuOpen, setMenuOpen] = useState(false)

  const handleNav = (r: NavRoute) => {
    navigate(r)
    setMenuOpen(false)
  }

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <button type="button" className="brand" onClick={() => handleNav('home')}>
          <span className="brand-mark">
            <ShieldCheck size={22} color="#fff" strokeWidth={2.3} />
          </span>
          <span className="brand-text">
            <span className="brand-name">
              Trust<span>Market</span>
            </span>
            <span className="brand-tag">Trust Before Transaction</span>
          </span>
        </button>

        <nav className="nav-links" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const count =
              item.route === 'admin'
                ? pendingVerificationCount + openDisputeCount
                : 0
            return (
              <button
                key={item.route}
                type="button"
                className={`nav-link ${route === item.route ? 'active' : ''}`}
                onClick={() => handleNav(item.route)}
              >
                {item.label}
                {count > 0 && <span className="nav-count">{count}</span>}
              </button>
            )
          })}
        </nav>

        <div className="nav-actions">
          <button
            type="button"
            className="desktop-only pill"
            style={{
              background:
                user.verificationStatus === 'verified'
                  ? 'var(--green-50)'
                  : user.verificationStatus === 'pending'
                    ? 'var(--gold-50)'
                    : 'var(--bg-subtle)',
              border:
                user.verificationStatus === 'verified'
                  ? '1px solid var(--green-200)'
                  : user.verificationStatus === 'pending'
                    ? '1px solid var(--gold-200)'
                    : '1px solid var(--border)',
              color:
                user.verificationStatus === 'verified'
                  ? 'var(--green-900)'
                  : user.verificationStatus === 'pending'
                    ? 'var(--gold-700)'
                    : 'var(--text-secondary)',
              cursor: 'pointer',
              padding: '6px 12px',
            }}
            onClick={() => handleNav('verify')}
          >
            {user.verificationStatus === 'verified' ? (
              <>
                <VerifiedBadge
                  size={15}
                  variant={user.sellerStatus === 'verified' ? 'seller' : 'buyer'}
                />
                {user.sellerStatus === 'verified' ? 'Verified Seller' : 'Verified Buyer'}
              </>
            ) : user.verificationStatus === 'pending' ? (
              'Pending (24–48h)'
            ) : (
              'Unverified'
            )}
          </button>

          <button
            type="button"
            className="btn btn-primary btn-sm desktop-only"
            onClick={() =>
              handleNav(
                user.verificationStatus === 'verified' ? 'marketplace' : 'verify',
              )
            }
          >
            {user.verificationStatus === 'verified' ? 'Shop Now' : 'Verify Now'}
          </button>

          <button
            type="button"
            className="mobile-toggle"
            aria-label="Toggle menu"
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="mobile-drawer">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.route}
              type="button"
              className={`nav-link ${route === item.route ? 'active' : ''}`}
              style={{ width: '100%', justifyContent: 'space-between' }}
              onClick={() => handleNav(item.route)}
            >
              <span>{item.label}</span>
              {item.route === 'admin' && pendingVerificationCount + openDisputeCount > 0 && (
                <span className="nav-count">
                  {pendingVerificationCount + openDisputeCount}
                </span>
              )}
            </button>
          ))}
          <button
            type="button"
            className="btn btn-primary btn-sm"
            style={{ marginTop: 8 }}
            onClick={() => handleNav('verify')}
          >
            {user.verificationStatus === 'verified'
              ? 'View Verified Profile'
              : 'Start Live Camera Verification'}
          </button>
        </div>
      )}
    </header>
  )
}
