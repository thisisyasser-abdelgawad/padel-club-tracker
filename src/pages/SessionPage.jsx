import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { supabase } from '../supabase'
import { Save, Trophy, CheckCircle } from 'lucide-react'

const PLAYER_COLORS = ['#e05c2a','#0a9e96','#c49d00','#2e9e6e','#d94f5c','#7c5cbf','#2e82c4','#e07020','#3a7fbf','#9e5a0a']

function formatTime(t) {
  if (!t) return ''
  return t.substring(0, 5)
}

export default function SessionPage() {
  const { id } = useParams()
  const [session, setSession] = useState(null)
  const [group, setGroup] = useState(null)
  const [games, setGames] = useState([])
  const [players, setPlayers] = useState([])
  const [scores, setScores] = useState({})
  const [saved, setSaved] = useState({})
  const [saving, setSaving] = useState({})
  const [tab, setTab] = useState('games')
  const [loading, setLoading] = useState(true)

  useEffect(() => { fetchAll() }, [id])

  async function fetchAll() {
    setLoading(true)
    const { data: sess } = await supabase.from('sessions').select('*, groups(*)').eq('id', id).single()
    if (!sess) { setLoading(false); return }
    setSession(sess)
    setGroup(sess.groups)
    const { data: g } = await supabase.from('games').select('*').eq('session_id', id).order('game_number')
    setGames(g || [])
    const initScores = {}
    const initSaved = {}
    ;(g || []).forEach(game => {
      initScores[game.id] = { a: game.score_a ?? '', b: game.score_b ?? '' }
      initSaved[game.id] = game.score_a != null
    })
    setScores(initScores)
    setSaved(initSaved)
    const { data: p } = await supabase.from('players').select('*').eq('group_id', sess.group_id)
    setPlayers(p || [])
    setLoading(false)
  }

  function setScore(gameId, side, value) {
    const num = value === '' ? '' : Math.max(0, Math.min(9, parseInt(value) || 0))
    setScores(prev => ({ ...prev, [gameId]: { ...prev[gameId], [side]: num } }))
    setSaved(prev => ({ ...prev, [gameId]: false }))
  }

  async function saveScore(gameId) {
    const s = scores[gameId]
    if (s.a === '' || s.b === '') return
    setSaving(prev => ({ ...prev, [gameId]: true }))
    await supabase.from('games').update({ score_a: Number(s.a), score_b: Number(s.b) }).eq('id', gameId)
    setSaving(prev => ({ ...prev, [gameId]: false }))
    setSaved(prev => ({ ...prev, [gameId]: true }))
    fetchAll()
  }

  function getWinner(gameId) {
    const s = scores[gameId]
    if (!s || s.a === '' || s.b === '') return null
    if (Number(s.a) > Number(s.b)) return 'A'
    if (Number(s.b) > Number(s.a)) return 'B'
    return 'draw'
  }

  function calcLeaderboard() {
    const stats = {}
    players.forEach(p => { stats[p.id] = { ...p, wins: 0, losses: 0, played: 0, points: 0 } })
    games.forEach(g => {
      if (g.score_a == null || g.score_b == null) return
      const teamA = g.team_a_ids || []
      const teamB = g.team_b_ids || []
      const winner = g.score_a > g.score_b ? 'A' : g.score_b > g.score_a ? 'B' : 'draw'
      ;[...teamA, ...teamB].forEach(pid => {
        if (!stats[pid]) return
        stats[pid].played++
        stats[pid].points += teamA.includes(pid) ? g.score_a : g.score_b
      })
      if (winner === 'A') { teamA.forEach(pid => { if (stats[pid]) stats[pid].wins++ }); teamB.forEach(pid => { if (stats[pid]) stats[pid].losses++ }) }
      else if (winner === 'B') { teamB.forEach(pid => { if (stats[pid]) stats[pid].wins++ }); teamA.forEach(pid => { if (stats[pid]) stats[pid].losses++ }) }
    })
    return Object.values(stats).filter(p => p.played > 0).sort((a, b) => {
      if (b.wins !== a.wins) return b.wins - a.wins
      return (b.played ? b.points / b.played : 0) - (a.played ? a.points / a.played : 0)
    })
  }

  const leaderboard = calcLeaderboard()
  const completedGames = games.filter(g => g.score_a != null).length
  const getMedal = (i) => i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}`

  function getPlayerColor(name) {
    const idx = players.findIndex(p => p.name === name)
    return PLAYER_COLORS[idx % PLAYER_COLORS.length] || '#999'
  }

  if (loading) return <div style={{ textAlign: 'center', padding: 80, color: 'var(--text-light)' }}>Loading...</div>
  if (!session) return <div style={{ textAlign: 'center', padding: 80 }}>Session not found. <Link to="/">Go back</Link></div>

  return (
    <div className="fade-in">
      <div style={{ marginBottom: 20 }}>
        {group && <Link to={`/group/${session.group_id}`} style={{ fontSize: 11, color: 'var(--text-light)', letterSpacing: 1 }}>← {group.name?.toUpperCase()}</Link>}
        <div style={{ marginTop: 6 }}>
          <h1 style={{ fontFamily: 'var(--sans)', fontWeight: 800, fontSize: 26, letterSpacing: '-0.03em', color: 'var(--green)' }}>{session.label}</h1>
          <p style={{ fontSize: 12, color: 'var(--text-light)', marginTop: 2 }}>
            {session.date} · {formatTime(session.court_start)}–{formatTime(session.court_end)} · {completedGames}/{games.length} played
          </p>
        </div>
        <div style={{ height: 4, background: 'var(--border)', borderRadius: 2, marginTop: 12 }}>
          <div style={{ height: '100%', width: `${games.length ? (completedGames / games.length) * 100 : 0}%`, background: 'linear-gradient(90deg, var(--green-light), #a8d8a8)', borderRadius: 2, transition: 'width 0.4s' }} />
        </div>
      </div>

      <div style={{ display: 'flex', gap: 2, marginBottom: 20, borderBottom: '2px solid var(--border)' }}>
        {[['games', 'Games'], ['leaderboard', 'Session Board']].map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)} style={{ padding: '10px 18px', border: 'none', background: 'transparent', cursor: 'pointer', fontSize: 11, letterSpacing: 1, textTransform: 'uppercase', color: tab === key ? 'var(--green)' : 'var(--text-light)', borderBottom: tab === key ? '2px solid var(--green)' : '2px solid transparent', marginBottom: -2, fontFamily: 'var(--mono)', transition: 'all 0.15s' }}>{label}</button>
        ))}
      </div>

      {tab === 'games' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {games.map(game => {
            const winner = getWinner(game.id)
            const s = scores[game.id] || { a: '', b: '' }
            const teamA = game.team_a_names || []
            const teamB = game.team_b_names || []
            const isDirty = !saved[game.id] && s.a !== '' && s.b !== ''

            return (
              <div key={game.id} className="card" style={{ overflow: 'hidden', border: `1px solid ${winner ? (winner === 'draw' ? '#bbb' : 'var(--green-light)') : 'var(--border)'}`, transition: 'border-color 0.3s' }}>
                {/* Game header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 16px', background: '#f9f9f6', borderBottom: '1px solid #eee' }}>
                  <span style={{ fontSize: 11, color: 'var(--green)', letterSpacing: 2, fontWeight: 600 }}>GAME {game.game_number}</span>
                  <span style={{ fontSize: 11, color: 'var(--text-light)' }}>{game.time_slot}</span>
                  <span style={{ fontSize: 10, fontWeight: 600, color: winner === 'draw' ? '#888' : winner ? 'var(--green-light)' : 'transparent' }}>
                    {winner === 'draw' ? 'DRAW' : winner ? `${(winner === 'A' ? teamA : teamB).join(' & ')} WIN` : saved[game.id] ? '✓ SAVED' : '–'}
                  </span>
                </div>

                {/* Mobile-friendly layout: stacked */}
                <div style={{ padding: '14px 16px', background: 'white' }}>
                  {/* Teams row */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', flex: 1 }}>
                      {teamA.map(name => (
                        <span key={name} style={{ fontSize: 11, padding: '4px 10px', borderRadius: 20, background: getPlayerColor(name) + '18', color: getPlayerColor(name), border: `1px solid ${getPlayerColor(name)}44`, fontWeight: 600 }}>{name}</span>
                      ))}
                    </div>
                    <span style={{ fontSize: 12, color: 'var(--text-light)', margin: '0 8px', flexShrink: 0 }}>vs</span>
                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', flex: 1, justifyContent: 'flex-end' }}>
                      {teamB.map(name => (
                        <span key={name} style={{ fontSize: 11, padding: '4px 10px', borderRadius: 20, background: getPlayerColor(name) + '18', color: getPlayerColor(name), border: `1px solid ${getPlayerColor(name)}44`, fontWeight: 600 }}>{name}</span>
                      ))}
                    </div>
                  </div>

                  {/* Score row - large touch targets for mobile */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
                    <input type="number" min="0" max="9" value={s.a} onChange={e => setScore(game.id, 'a', e.target.value)}
                      inputMode="numeric" pattern="[0-9]*"
                      style={{ width: 64, height: 64, textAlign: 'center', background: winner === 'A' ? 'var(--green-pale)' : '#f5f5f0', border: `2px solid ${winner === 'A' ? 'var(--green-light)' : '#ddd'}`, borderRadius: 12, color: '#000', fontSize: 28, fontWeight: 700, outline: 'none', fontFamily: 'var(--mono)' }} />
                    <span style={{ color: '#ccc', fontSize: 20, fontWeight: 300 }}>–</span>
                    <input type="number" min="0" max="9" value={s.b} onChange={e => setScore(game.id, 'b', e.target.value)}
                      inputMode="numeric" pattern="[0-9]*"
                      style={{ width: 64, height: 64, textAlign: 'center', background: winner === 'B' ? 'var(--green-pale)' : '#f5f5f0', border: `2px solid ${winner === 'B' ? 'var(--green-light)' : '#ddd'}`, borderRadius: 12, color: '#000', fontSize: 28, fontWeight: 700, outline: 'none', fontFamily: 'var(--mono)' }} />
                    <button onClick={() => saveScore(game.id)} disabled={!isDirty || saving[game.id]}
                      style={{ width: 64, height: 64, borderRadius: 12, border: 'none', background: saved[game.id] ? 'var(--green-pale)' : isDirty ? 'var(--green)' : 'var(--border)', color: saved[game.id] ? 'var(--green)' : isDirty ? 'white' : 'var(--text-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: isDirty ? 'pointer' : 'default', transition: 'all 0.15s', flexShrink: 0 }}>
                      {saving[game.id] ? <span style={{ fontSize: 11 }}>...</span> : saved[game.id] ? <CheckCircle size={22} /> : <Save size={20} />}
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {tab === 'leaderboard' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontSize: 10, color: '#000', letterSpacing: 2, textAlign: 'center', marginBottom: 12, fontWeight: 600 }}>SESSION STANDINGS · RANKED BY WINS → POINTS RATIO</div>
          {leaderboard.length === 0 ? (
            <div className="card" style={{ padding: 48, textAlign: 'center', color: 'var(--text-light)', fontSize: 13 }}>Enter scores to see standings</div>
          ) : leaderboard.map((p, i) => (
            <div key={p.id} className="card" style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 14, background: i === 0 ? 'linear-gradient(135deg, #f0faf5, #e6f5ee)' : 'white', border: i === 0 ? '1px solid #4caf7d55' : '1px solid var(--border)' }}>
              <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#f0f0ec', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: i < 3 ? 16 : 12, flexShrink: 0 }}>{getMedal(i)}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontFamily: 'var(--sans)', fontWeight: 700, fontSize: 15, color: getPlayerColor(p.name) }}>{p.name}</div>
                <div style={{ fontSize: 10, color: 'var(--text-light)', marginTop: 2 }}>{p.played} games played</div>
              </div>
              <div style={{ display: 'flex', gap: 18, textAlign: 'center' }}>
                <div><div style={{ fontSize: 18, fontWeight: 600, color: '#2e9e6e' }}>{p.wins}</div><div style={{ fontSize: 9, color: 'var(--text-light)' }}>WINS</div></div>
                <div><div style={{ fontSize: 18, fontWeight: 600, color: '#d94f5c' }}>{p.losses}</div><div style={{ fontSize: 9, color: 'var(--text-light)' }}>LOSS</div></div>
                <div><div style={{ fontSize: 18, fontWeight: 600, color: '#c49d00' }}>{p.points}</div><div style={{ fontSize: 9, color: 'var(--text-light)' }}>PTS</div></div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
