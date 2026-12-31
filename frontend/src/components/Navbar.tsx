import { LogIn, LogOut, Menu, ShieldCheck, User, X } from 'lucide-react'
import { useState } from 'react'
import { useApp } from '../context/useApp'
import type { NavRoute } from '../types'
import { VerifiedBadge } from './VerifiedBadge'

const NAV_ITEMS: { route: NavRoute; label: string }[] = [
  { route: 'home', label: 'Home' },
  { route: 'rooms', label: 'Deal Rooms' },
  { route: 'disputes', label: 'Disputes' },
  { route: 'verify', label: 'Verify ID' },
]

export function Navbar() {
  const { route, navigate, isAuthenticated, user, logout } = useApp()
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
            <span className="brand-tag">Trusted Transaction Layer</span>
          </span>
        </button>

        <nav className="nav-links" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.route}
              type="button"
              className={`nav-link ${route === item.route || (item.route === 'rooms' && route === 'room') ? 'active' : ''}`}
              onClick={() => handleNav(item.route)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="nav-actions">
          {isAuthenticated ? (
            <>
              <button
                type="button"
                className="desktop-only pill"
                style={{
                  background: user.role === 'admin' ? 'var(--green-950)' : 'var(--green-50)',
                  border: user.role === 'admin' ? '1px solid var(--green-800)' : '1px solid var(--green-200)',
                  color: user.role === 'admin' ? '#D1FAE5' : 'var(--green-900)',
                  cursor: 'pointer',
                  padding: '7px 13px',
                }}
                onClick={() => handleNav('dashboard')}
              >
                {user.verificationStatus === 'verified' ? <VerifiedBadge size={15} /> : <User size={14} />}
                <span>{user.name.split(' ')[0]} · Dashboard</span>
              </button>
              <button type="button" className="btn btn-secondary btn-sm desktop-only" onClick={logout}>
                <LogOut size={15} /> Logout
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-primary btn-sm desktop-only" onClick={() => handleNav('login')}>
              <LogIn size={15} /> Login
            </button>
          )}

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
              style={{ width: '100%', justifyContent: 'flex-start' }}
              onClick={() => handleNav(item.route)}
            >
              {item.label}
            </button>
          ))}
          {isAuthenticated ? (
            <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => handleNav('dashboard')}>
                Open Dashboard
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => { logout(); setMenuOpen(false) }}>
                Sign Out
              </button>
            </div>
          ) : (
            <button type="button" className="btn btn-primary btn-sm" style={{ marginTop: 8 }} onClick={() => handleNav('login')}>
              <LogIn size={15} /> Login / Register
            </button>
          )}
        </div>
      )}
    </header>
  )
}
