import { Bell, Globe, Loader2, LogIn, LogOut, Menu, ShieldCheck, User, X } from 'lucide-react'
import { useState } from 'react'
import { useApp } from '../context/useApp'
import { COPY } from '../data/i18n'
import type { NavRoute } from '../types'
import { VerifiedBadge } from './VerifiedBadge'

export function Navbar() {
  const {
    route,
    navigate,
    isAuthenticated,
    user,
    logout,
    lang,
    setLang,
    notifications,
    unreadNotificationsCount,
    markNotificationRead,
    openRoom,
    apiBusy,
    dataLoading,
  } = useApp()
  const [menuOpen, setMenuOpen] = useState(false)
  const [bellOpen, setBellOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const t = COPY[lang]

  const navItems: { route: NavRoute; label: string }[] = [
    { route: 'home', label: t.navHome },
    { route: 'rooms', label: t.navRooms },
    { route: 'profiles', label: t.navProfiles },
    { route: 'how_verify', label: t.navHowVerify },
    { route: 'disputes', label: t.navDisputes },
    { route: 'docs', label: t.navDocs },
  ]

  const myNotifications = notifications.filter((n) => n.toUserId === user.id)

  const handleNav = (r: NavRoute) => {
    navigate(r)
    setMenuOpen(false)
    setBellOpen(false)
  }

  const handleLogout = async () => {
    setLoggingOut(true)
    try {
      await logout()
    } finally {
      setLoggingOut(false)
      setMenuOpen(false)
      setBellOpen(false)
    }
  }

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <button type="button" className="brand" onClick={() => handleNav('home')}>
          <span className="brand-mark">
            <ShieldCheck size={22} color="#fff" strokeWidth={2.3} />
          </span>
          <span className="brand-text">
            <span className="brand-name">Trust<span>Market</span></span>
            <span className="brand-tag">{t.brandTag}</span>
          </span>
        </button>

        <nav className="nav-links" aria-label="Primary navigation">
          {navItems.map((item) => (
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
          <button
            type="button"
            className="lang-toggle"
            onClick={() => setLang(lang === 'en' ? 'bn' : 'en')}
            aria-label="Switch language"
          >
            <Globe size={14} />
            <span>{lang === 'en' ? 'বাংলা' : 'EN'}</span>
          </button>

          {isAuthenticated && (
            <div style={{ position: 'relative' }}>
              <button
                type="button"
                className="notif-bell-btn"
                aria-label="Notifications"
                onClick={() => setBellOpen((o) => !o)}
              >
                <Bell size={17} />
                {unreadNotificationsCount > 0 && (
                  <span className="notif-badge">{unreadNotificationsCount}</span>
                )}
              </button>

              {bellOpen && (
                <div className="notif-dropdown">
                  <div style={{ padding: '10px 14px', borderBottom: '1px solid var(--border)', fontWeight: 700, fontSize: '0.84rem', display: 'flex', justifyContent: 'space-between' }}>
                    <span>Notifications</span>
                    <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{myNotifications.length}</span>
                  </div>
                  <div style={{ maxHeight: 300, overflowY: 'auto' }}>
                    {myNotifications.length === 0 ? (
                      <div style={{ padding: 14, fontSize: '0.8rem', color: 'var(--text-muted)' }}>No notifications yet.</div>
                    ) : (
                      myNotifications.map((n) => (
                        <div
                          key={n.id}
                          className={`notif-item ${!n.read ? 'unread' : ''} ${n.type === 'warning' ? 'is-warn' : ''}`}
                          onClick={() => {
                            void markNotificationRead(n.id)
                            setBellOpen(false)
                            if (n.roomId) void openRoom(n.roomId)
                          }}
                        >
                          <div style={{ fontWeight: 700, fontSize: '0.82rem' }}>{n.title}</div>
                          <div style={{ fontSize: '0.77rem', color: 'var(--text-secondary)' }}>{n.message}</div>
                          <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: 3 }}>
                            {n.createdAt} {n.roomId ? '· Click to open room' : ''}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {isAuthenticated ? (
            <>
              <button
                type="button"
                className={`desktop-only pill ${user.strikes >= 3 ? 'strike-pill-3' : user.strikes === 2 ? 'strike-pill-2' : user.strikes === 1 ? 'strike-pill-1' : user.role === 'admin' ? '' : 'pill-green'}`}
                style={{
                  background: user.role === 'admin' ? 'var(--green-950)' : undefined,
                  color: user.role === 'admin' ? '#D1FAE5' : undefined,
                  cursor: 'pointer',
                  padding: '7px 13px',
                }}
                onClick={() => handleNav('dashboard')}
              >
                {user.verificationStatus === 'verified' ? <VerifiedBadge size={15} /> : <User size={14} />}
                <span>{user.name.split(' ')[0]} · {t.dashboard}</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm desktop-only"
                onClick={() => void handleLogout()}
                disabled={loggingOut}
                title={t.logout}
              >
                {loggingOut ? <Loader2 size={15} className="spin-icon" /> : <LogOut size={15} />}
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-primary btn-sm desktop-only" onClick={() => handleNav('login')}>
              <LogIn size={15} /> {t.login}
            </button>
          )}

          <button type="button" className="mobile-toggle" aria-label="Toggle menu" onClick={() => setMenuOpen((o) => !o)}>
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Slim global top loading bar for any in-flight server request */}
      {(apiBusy || dataLoading) && <div className="global-api-loader" aria-hidden="true" />}

      {menuOpen && (
        <div className="mobile-drawer">
          {navItems.map((item) => (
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
              <button type="button" className="btn btn-primary btn-sm" onClick={() => handleNav('dashboard')}>Open Dashboard</button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={loggingOut}
                onClick={() => void handleLogout()}
              >
                {loggingOut ? <Loader2 size={15} className="spin-icon" /> : <LogOut size={15} />}
                {loggingOut ? 'Signing out...' : 'Sign Out'}
              </button>
            </div>
          ) : (
            <button type="button" className="btn btn-primary btn-sm" style={{ marginTop: 8 }} onClick={() => handleNav('login')}>
              <LogIn size={15} /> {t.login}
            </button>
          )}
        </div>
      )}
    </header>
  )
}
