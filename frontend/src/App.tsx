import { CheckCircle2 } from 'lucide-react'
import { Footer } from './components/Footer'
import { Navbar } from './components/Navbar'
import { AppProvider } from './context/AppContext'
import { useApp } from './context/useApp'
import { AdminDashboard } from './pages/AdminDashboard'
import { DealRoomPage } from './pages/DealRoomPage'
import { DisputesPage } from './pages/DisputesPage'
import { HomePage } from './pages/HomePage'
import { HowVerifyPage } from './pages/HowVerifyPage'
import { LoginPage } from './pages/LoginPage'
import { ProfilesPage } from './pages/ProfilesPage'
import { RoomsPage } from './pages/RoomsPage'
import { UserDashboard } from './pages/UserDashboard'
import { VerifyPage } from './pages/VerifyPage'

function AppShell() {
  const { route, toast, isAuthenticated, user } = useApp()

  return (
    <div style={{ minHeight: '100svh', display: 'flex', flexDirection: 'column', background: '#fff' }}>
      <Navbar />
      <main style={{ flex: 1 }}>
        {route === 'home' && <HomePage />}
        {route === 'rooms' && <RoomsPage />}
        {route === 'room' && <DealRoomPage />}
        {route === 'profiles' && <ProfilesPage />}
        {route === 'how_verify' && <HowVerifyPage />}
        {route === 'disputes' && <DisputesPage />}
        {route === 'verify' && <VerifyPage />}
        {route === 'login' && <LoginPage />}
        {route === 'dashboard' &&
          (!isAuthenticated ? (
            <LoginPage />
          ) : user.role === 'admin' ? (
            <AdminDashboard />
          ) : (
            <UserDashboard />
          ))}
      </main>
      {route !== 'dashboard' && <Footer />}

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          <CheckCircle2 size={18} color="#34D399" style={{ flexShrink: 0 }} />
          <span>{toast}</span>
        </div>
      )}
    </div>
  )
}

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  )
}
