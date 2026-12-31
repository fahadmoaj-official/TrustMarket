import { Loader2, LogOut, Menu, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useApp } from '../context/useApp'
import { VerifiedBadge } from './VerifiedBadge'

export interface SidebarNavItem {
  id: string
  label: string
  icon: ReactNode
  badge?: number
}

interface DashboardShellProps {
  title: string
  roleLabel: string
  roleTone: 'admin' | 'seller' | 'buyer' | 'client'
  items: SidebarNavItem[]
  activeId: string
  onSelect: (id: string) => void
  children: ReactNode
}

export function DashboardShell({
  title,
  roleLabel,
  roleTone,
  items,
  activeId,
  onSelect,
  children,
}: DashboardShellProps) {
  const { user, logout, navigate } = useApp()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)

  const handleLogout = async () => {
    setSigningOut(true)
    try {
      await logout()
    } finally {
      setSigningOut(false)
    }
  }

  const handleSelect = (id: string) => {
    onSelect(id)
    setSidebarOpen(false)
  }

  return (
    <div className="dash-layout">
      {/* Mobile Sidebar Bar */}
      <div className="dash-mobile-bar">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => setSidebarOpen((o) => !o)}
        >
          {sidebarOpen ? <X size={16} /> : <Menu size={16} />}
          Menu
        </button>
        <strong style={{ fontSize: '0.92rem' }}>{title}</strong>
        <span className={`pill ${roleTone === 'admin' ? 'pill-green' : roleTone === 'seller' ? 'pill-gold' : 'pill-neutral'}`}>
          {roleLabel}
        </span>
      </div>

      {/* Backdrop for mobile drawer */}
      {sidebarOpen && (
        <div
          className="dash-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Sidebar */}
      <aside className={`dash-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="dash-profile-box">
          <div className={`dash-avatar tone-${roleTone}`}>
            {user.name
              .split(' ')
              .slice(0, 2)
              .map((s) => s[0])
              .join('')
              .toUpperCase()}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontWeight: 700, fontSize: '0.92rem', color: '#fff' }}>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {user.name}
              </span>
              {user.verificationStatus === 'verified' && <VerifiedBadge size={15} />}
            </div>
            <div style={{ fontSize: '0.73rem', color: '#A7F3D0', fontWeight: 600 }}>
              {roleLabel}
            </div>
          </div>
        </div>

        <nav className="dash-nav" aria-label="Dashboard navigation">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`dash-nav-item ${activeId === item.id ? 'active' : ''}`}
              onClick={() => handleSelect(item.id)}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                {item.icon}
                <span>{item.label}</span>
              </span>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <span className="dash-badge">{item.badge}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="dash-sidebar-footer">
          <button
            type="button"
            className="dash-nav-item"
            onClick={() => navigate('rooms')}
          >
            Deal Rooms
          </button>
          <button
            type="button"
            className="dash-nav-item danger"
            disabled={signingOut}
            onClick={() => void handleLogout()}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
              {signingOut ? <Loader2 size={16} className="spin-icon" /> : <LogOut size={16} />}
              {signingOut ? 'Signing Out...' : 'Sign Out'}
            </span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="dash-main">{children}</div>
    </div>
  )
}
