import { Link, useLocation } from 'react-router-dom'

const RacketIcon = () => (
  <svg width="28" height="28" viewBox="0 0 48 48" fill="none">
    <rect x="10" y="4" width="28" height="28" rx="8" fill="none" stroke="#4caf7d" strokeWidth="2.5"/>
    <line x1="10" y1="11" x2="38" y2="11" stroke="#4caf7d" strokeWidth="1" opacity="0.6"/>
    <line x1="10" y1="17" x2="38" y2="17" stroke="#4caf7d" strokeWidth="1" opacity="0.6"/>
    <line x1="10" y1="23" x2="38" y2="23" stroke="#4caf7d" strokeWidth="1" opacity="0.6"/>
    <line x1="10" y1="29" x2="38" y2="29" stroke="#4caf7d" strokeWidth="1" opacity="0.6"/>
    <line x1="16" y1="4" x2="16" y2="32" stroke="#4caf7d" strokeWidth="1" opacity="0.6"/>
    <line x1="22" y1="4" x2="22" y2="32" stroke="#4caf7d" strokeWidth="1" opacity="0.6"/>
    <line x1="28" y1="4" x2="28" y2="32" stroke="#4caf7d" strokeWidth="1" opacity="0.6"/>
    <line x1="34" y1="4" x2="34" y2="32" stroke="#4caf7d" strokeWidth="1" opacity="0.6"/>
    <rect x="20" y="32" width="8" height="12" rx="3" fill="#4caf7d" opacity="0.9"/>
  </svg>
)

export default function Layout({ children }) {
  const { pathname } = useLocation()

  const nav = [
    { to: '/', label: 'Groups' },
    { to: '/leaderboard', label: 'Global Board' },
  ]

  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--bg)', colorScheme: 'light', WebkitColorScheme: 'light' }}>
      <header style={{ backgroundColor: 'var(--green)', borderBottom: '3px solid var(--green-light)', position: 'sticky', top: 0, zIndex: 100 }}>
        <div style={{ maxWidth: 1100, margin: '0 auto', padding: '0 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 64 }}>
          <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <RacketIcon />
            <div>
              <div style={{ fontFamily: 'var(--sans)', fontWeight: 800, fontSize: 17, color: '#fff', letterSpacing: '-0.02em', lineHeight: 1 }}>PADEL CLUB</div>
              <div style={{ fontSize: 9, color: 'var(--green-light)', letterSpacing: 3, marginTop: 2 }}>TRACKER</div>
            </div>
          </Link>
          <nav style={{ display: 'flex', gap: 4 }}>
            {nav.map(n => (
              <Link key={n.to} to={n.to} style={{
                padding: '8px 18px', borderRadius: 6, fontSize: 11, letterSpacing: 1,
                textTransform: 'uppercase', color: pathname === n.to ? '#fff' : 'rgba(255,255,255,0.5)',
                background: pathname === n.to ? 'rgba(255,255,255,0.12)' : 'transparent',
                transition: 'all 0.15s',
              }}>{n.label}</Link>
            ))}
          </nav>
        </div>
      </header>
      <main style={{ maxWidth: 1100, margin: '0 auto', padding: '40px 32px' }}>
        <div style={{ maxWidth: 760, margin: '0 auto' }}>
          {children}
        </div>
      </main>
    </div>
  )
}
