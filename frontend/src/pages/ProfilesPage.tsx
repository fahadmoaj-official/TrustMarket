import { Loader2, Search, Send, Star, User } from 'lucide-react'
import { useMemo, useState } from 'react'
import { ReliabilityCard } from '../components/ReliabilityCard'
import { VerifiedBadge } from '../components/VerifiedBadge'
import { useApp } from '../context/useApp'
import { useActionBusy } from '../hooks/useActionBusy'

export function ProfilesPage() {
  const { accounts, rooms, user, isAuthenticated, sendRoomInvite, navigate } = useApp()
  const [query, setQuery] = useState('')
  const [inviteTarget, setInviteTarget] = useState<string | null>(null)
  const [selectedRoomId, setSelectedRoomId] = useState('')
  const { isBusy, run } = useActionBusy()

  const publicUsers = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^@/, '')
    return accounts
      .filter((a) => a.role !== 'admin')
      .filter(
        (a) =>
          !q ||
          a.id.toLowerCase().includes(q) ||
          a.username.toLowerCase().includes(q) ||
          a.name.toLowerCase().includes(q),
      )
  }, [accounts, query])

  const myOpenRooms = rooms.filter((r) => r.sellerId === user.id && r.status === 'proposal_draft')

  const handleSendInvite = async (targetId: string) => {
    const rid = selectedRoomId || myOpenRooms[0]?.id
    if (!rid) return
    await run(`inv-${targetId}`, async () => {
      await sendRoomInvite(rid, targetId)
      setInviteTarget(null)
    })
  }

  return (
    <section className="section" style={{ paddingTop: 40 }}>
      <div className="container" style={{ maxWidth: 1060 }}>
        <div style={{ marginBottom: 22 }}>
          <span className="eyebrow"><User size={14} /> Profile Lookup &amp; Invites</span>
          <h1 style={{ fontSize: 'clamp(1.7rem, 2.8vw, 2.2rem)', marginBottom: 6 }}>
            Find User Profile &amp; Send Room Invite
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
            Search by Profile ID (e.g., <code className="mono">USR-S01</code>) or username (e.g., <code className="mono">@rafiq</code>, <code className="mono">@mehedi</code>, <code className="mono">@quickkeys</code>) to inspect ratings and strikes before dealing.
          </p>
        </div>

        <div className="card" style={{ padding: 14, marginBottom: 22, display: 'flex', alignItems: 'center', gap: 10 }}>
          <Search size={17} color="var(--text-muted)" />
          <input
            className="input mono"
            placeholder="Search by Profile ID or @username..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className="grid-2" style={{ gap: 18 }}>
          {publicUsers.map((acc) => {
            const strikeClass =
              acc.accountState === 'frozen'
                ? 'strike-card-frozen'
                : acc.strikes >= 3
                  ? 'strike-card-red'
                  : acc.strikes === 2
                    ? 'strike-card-orange'
                    : acc.strikes === 1
                      ? 'strike-card-yellow'
                      : ''
            return (
              <div key={acc.id} className={`card card-pad ${strikeClass}`} style={{ display: 'grid', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <div className="mono" style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-muted)' }}>
                    {acc.id} · @{acc.username}
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {acc.verificationStatus === 'verified' && (
                      <span className="pill pill-green" style={{ fontSize: '0.7rem' }}>
                        <VerifiedBadge size={12} /> Verified
                      </span>
                    )}
                    {acc.accountState === 'frozen' && <span className="pill pill-danger">FROZEN</span>}
                    {acc.accountState !== 'frozen' && acc.strikes === 1 && <span className="pill strike-pill-1">1st Strike · Yellow</span>}
                    {acc.accountState !== 'frozen' && acc.strikes === 2 && <span className="pill strike-pill-2">2nd Strike · Orange</span>}
                    {acc.accountState !== 'frozen' && acc.strikes >= 3 && <span className="pill strike-pill-3">3rd Strike · Recommended Ban</span>}
                  </div>
                </div>

                <ReliabilityCard profile={acc} compact />

                {acc.reviews.length > 0 && (
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Star size={13} color="#D97706" fill="#F59E0B" />
                    <span>&ldquo;{acc.reviews[0].comment}&rdquo; — {acc.reviews[0].fromName}</span>
                  </div>
                )}

                {isAuthenticated && acc.id !== user.id && acc.accountState !== 'frozen' && (
                  inviteTarget === acc.id ? (
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {myOpenRooms.length > 0 ? (
                        <>
                          <select className="select" style={{ flex: 1 }} value={selectedRoomId || myOpenRooms[0].id} onChange={(e) => setSelectedRoomId(e.target.value)}>
                            {myOpenRooms.map((r) => (
                              <option key={r.id} value={r.id}>{r.id} — {r.title}</option>
                            ))}
                          </select>
                          <button type="button" className="btn btn-primary btn-sm" disabled={isBusy(`inv-${acc.id}`)} onClick={() => void handleSendInvite(acc.id)}>
                            {isBusy(`inv-${acc.id}`) ? <Loader2 size={14} className="spin-icon" /> : <Send size={14} />}
                            {isBusy(`inv-${acc.id}`) ? 'Sending...' : 'Send'}
                          </button>
                        </>
                      ) : (
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => navigate('dashboard')}>
                          Create an open room in Dashboard first
                        </button>
                      )}
                    </div>
                  ) : (
                    <button type="button" className="btn btn-secondary btn-sm" style={{ justifySelf: 'start' }} onClick={() => setInviteTarget(acc.id)}>
                      <Send size={14} /> Invite to Deal Room
                    </button>
                  )
                )}
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
