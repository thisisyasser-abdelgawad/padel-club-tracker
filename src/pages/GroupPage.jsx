import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { supabase } from '../supabase'
import { Plus, Trash2, X, Calendar, Trophy, Users, ChevronRight, Pencil } from 'lucide-react'
import { generateSchedule } from '../utils/scheduler'

const PLAYER_COLORS = ['#e05c2a','#0a9e96','#c49d00','#2e9e6e','#d94f5c','#7c5cbf','#2e82c4','#e07020','#3a7fbf','#9e5a0a']

function formatTime(t) {
  if (!t) return ''
  return t.substring(0, 5)
}

export default function GroupPage() {
  const { id } = useParams()
  const [group, setGroup] = useState(null)
  const [players, setPlayers] = useState([])
  const [sessions, setSessions] = useState([])
  const [leaderboard, setLeaderboard] = useState([])
  const [tab, setTab] = useState('players')
  const [loading, setLoading] = useState(true)

  const [showAddPlayer, setShowAddPlayer] = useState(false)
  const [showNewSession, setShowNewSession] = useState(false)
  const [editSession, setEditSession] = useState(null)
  const [playerName, setPlayerName] = useState('')
  const [saving, setSaving] = useState(false)

  const [sessionLabel, setSessionLabel] = useState('')
  const [sessionDate, setSessionDate] = useState(new Date().toISOString().split('T')[0])
  const [courtStart, setCourtStart] = useState('08:00')
  const [courtEnd, setCourtEnd] = useState('11:00')
  const [playerAvail, setPlayerAvail] = useState({})

  useEffect(() => { fetchAll() }, [id])

  async function fetchAll() {
    setLoading(true)
    const [{ data: g }, { data: p }, { data: s }] = await Promise.all([
      supabase.from('groups').select('*').eq('id', id).single(),
      supabase.from('players').select('*').eq('group_id', id).order('name'),
      supabase.from('sessions').select('*, games(*)').eq('group_id', id).order('date', { ascending: false }),
    ])
    setGroup(g)
    setPlayers(p || [])
    setSessions(s || [])
    buildLeaderboard(p || [], s || [])
    setLoading(false)
  }

  function buildLeaderboard(players, sessions) {
    const stats = {}
    players.forEach(p => { stats[p.id] = { ...p, wins: 0, losses: 0, played: 0, points: 0 } })
    sessions.forEach(s => {
      ;(s.games || []).forEach(g => {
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
    })
    setLeaderboard(Object.values(stats).sort((a, b) => {
      if (b.wins !== a.wins) return b.wins - a.wins
      return (b.played ? b.points / b.played : 0) - (a.played ? a.points / a.played : 0)
    }))
  }

  async function addPlayer() {
    if (!playerName.trim()) return
    setSaving(true)
    await supabase.from('players').insert({ name: playerName.trim(), group_id: id })
    setPlayerName(''); setShowAddPlayer(false); setSaving(false); fetchAll()
  }

  async function removePlayer(pid) {
    if (!confirm('Remove this player?')) return
    await supabase.from('players').delete().eq('id', pid)
    fetchAll()
  }

  function initPlayerAvail(start, end) {
    const avail = {}
    players.forEach(p => { avail[p.id] = { from: start, to: end, included: true } })
    setPlayerAvail(avail)
  }

  function openNewSession() {
    setSessionLabel(''); setSessionDate(new Date().toISOString().split('T')[0])
    setCourtStart('08:00'); setCourtEnd('11:00')
    initPlayerAvail('08:00', '11:00')
    setEditSession(null); setShowNewSession(true)
  }

  function openEditSession(s, e) {
    e.preventDefault(); e.stopPropagation()
    const start = formatTime(s.court_start)
    const end = formatTime(s.court_end)
    setSessionLabel(s.label); setSessionDate(s.date)
    setCourtStart(start); setCourtEnd(end)
    setEditSession(s); setShowNewSession(true)
    initPlayerAvail(start, end)
  }

  async function saveSession() {
    if (!sessionLabel.trim()) return
    setSaving(true)
    if (editSession) {
      await supabase.from('sessions').update({ label: sessionLabel.trim(), date: sessionDate, court_start: courtStart, court_end: courtEnd }).eq('id', editSession.id)
      setShowNewSession(false); setSaving(false); fetchAll(); return
    }
    const activePlayers = players.filter(p => playerAvail[p.id]?.included !== false).map(p => ({ ...p, available_from: playerAvail[p.id]?.from || courtStart, available_to: playerAvail[p.id]?.to || courtEnd }))
    const schedule = generateSchedule(activePlayers, courtStart, courtEnd)
    const { data: sess } = await supabase.from('sessions').insert({ group_id: id, label: sessionLabel.trim(), date: sessionDate, court_start: courtStart, court_end: courtEnd }).select().single()
    if (sess && schedule.length > 0) {
      await supabase.from('games').insert(schedule.map((g, i) => ({ session_id: sess.id, game_number: i + 1, time_slot: g.time, team_a_names: g.teamA, team_b_names: g.teamB, team_a_ids: g.teamAIds, team_b_ids: g.teamBIds, score_a: null, score_b: null })))
    }
    setShowNewSession(false); setSaving(false); fetchAll()
  }

  async function deleteSession(sid, e) {
    e.preventDefault(); e.stopPropagation()
    if (!confirm('Delete this session and all its games?')) return
    await supabase.from('sessions').delete().eq('id', sid)
    fetchAll()
  }

  const getMedal = (i) => i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}`

  if (loading) return <div style={{ textAlign: 'center', padding: 80, color: 'var(--text-light)' }}>Loading...</div>
  if (!group) return <div style={{ textAlign: 'center', padding: 80 }}>Group not found. <Link to="/">Go back</Link></div>

  return (
    <div className="fade-in">
      <div style={{ marginBottom: 28 }}>
        <Link to="/" style={{ fontSize: 11, color: 'var(--text-light)', letterSpacing: 1 }}>← ALL GROUPS</Link>
        <h1 style={{ fontFamily: 'var(--sans)', fontWeight: 800, fontSize: 28, letterSpacing: '-0.03em', color: 'var(--green)', marginTop: 6 }}>{group.name}</h1>
        <p style={{ fontSize: 12, color: 'var(--text-light)', marginTop: 2 }}>{players.length} players · {sessions.length} sessions</p>
      </div>

      <div style={{ display: 'flex', gap: 2, marginBottom: 24, borderBottom: '2px solid var(--border)' }}>
        {[['players', <Users size={13}/>, 'Players'], ['sessions', <Calendar size={13}/>, 'Sessions'], ['leaderboard', <Trophy size={13}/>, 'Leaderboard']].map(([key, icon, label]) => (
          <button key={key} onClick={() => setTab(key)} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '10px 18px', border: 'none', background: 'transparent', cursor: 'pointer', fontSize: 11, letterSpacing: 1, textTransform: 'uppercase', color: tab === key ? 'var(--green)' : 'var(--text-light)', borderBottom: tab === key ? '2px solid var(--green)' : '2px solid transparent', marginBottom: -2, fontFamily: 'var(--mono)', transition: 'all 0.15s' }}>{icon}{label}</button>
        ))}
      </div>

      {/* PLAYERS TAB */}
      {tab === 'players' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
            <button className="btn btn-primary" onClick={() => setShowAddPlayer(true)}><Plus size={14}/>Add Player</button>
          </div>
          {players.length === 0 ? (
            <div className="card" style={{ padding: 48, textAlign: 'center' }}>
              <div style={{ fontSize: 32, marginBottom: 12 }}>👤</div>
              <div style={{ fontFamily: 'var(--sans)', fontWeight: 700, fontSize: 16, color: 'var(--green)', marginBottom: 20 }}>No players yet</div>
              <button className="btn btn-primary" onClick={() => setShowAddPlayer(true)}><Plus size={14}/>Add Player</button>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: 8 }}>
              {players.map((p, i) => (
                <div key={p.id} className="card" style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 36, height: 36, borderRadius: '50%', background: PLAYER_COLORS[i % PLAYER_COLORS.length] + '22', border: `2px solid ${PLAYER_COLORS[i % PLAYER_COLORS.length]}44`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <span style={{ fontSize: 13, fontWeight: 600, color: PLAYER_COLORS[i % PLAYER_COLORS.length] }}>{p.name[0].toUpperCase()}</span>
                  </div>
                  <div style={{ flex: 1, fontFamily: 'var(--sans)', fontWeight: 600, fontSize: 15 }}>{p.name}</div>
                  <button className="btn btn-danger btn-sm" onClick={() => removePlayer(p.id)}><Trash2 size={12}/></button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SESSIONS TAB */}
      {tab === 'sessions' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
            <button className="btn btn-primary" onClick={openNewSession}><Plus size={14}/>New Session</button>
          </div>
          {sessions.length === 0 ? (
            <div className="card" style={{ padding: 48, textAlign: 'center' }}>
              <div style={{ fontSize: 32, marginBottom: 12 }}>📅</div>
              <div style={{ fontFamily: 'var(--sans)', fontWeight: 700, fontSize: 16, color: 'var(--green)', marginBottom: 20 }}>No sessions yet</div>
              <button className="btn btn-primary" onClick={openNewSession}><Plus size={14}/>New Session</button>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: 10 }}>
              {sessions.map(s => {
                const played = (s.games || []).filter(g => g.score_a != null).length
                const total = (s.games || []).length
                return (
                  <Link key={s.id} to={`/session/${s.id}`} style={{ textDecoration: 'none' }}>
                    <div className="card" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 14, cursor: 'pointer', transition: 'box-shadow 0.15s' }}
                      onMouseEnter={e => e.currentTarget.style.boxShadow = 'var(--shadow-md)'}
                      onMouseLeave={e => e.currentTarget.style.boxShadow = 'var(--shadow)'}>
                      <div style={{ width: 42, height: 42, borderRadius: 10, background: played === total && total > 0 ? 'var(--green-pale)' : '#fff9e6', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <Calendar size={18} color={played === total && total > 0 ? 'var(--green)' : '#c49d00'} />
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontFamily: 'var(--sans)', fontWeight: 700, fontSize: 15, color: 'var(--green)' }}>{s.label}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-light)', marginTop: 3 }}>
                          {s.date} · {formatTime(s.court_start)}–{formatTime(s.court_end)} · {total} games
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: 13, fontWeight: 500, color: played === total && total > 0 ? 'var(--green-light)' : 'var(--accent)' }}>{played}/{total}</div>
                          <div style={{ fontSize: 10, color: 'var(--text-light)' }}>played</div>
                        </div>
                        <button className="btn btn-ghost btn-sm" onClick={(e) => openEditSession(s, e)} style={{ padding: '6px 8px' }}><Pencil size={12}/></button>
                        <button className="btn btn-danger btn-sm" onClick={(e) => deleteSession(s.id, e)} style={{ padding: '6px 8px' }}><Trash2 size={12}/></button>
                        <ChevronRight size={16} color="var(--text-light)" />
                      </div>
                    </div>
                  </Link>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* LEADERBOARD TAB */}
      {tab === 'leaderboard' && (
        <div>
          <div style={{ fontSize: 10, color: 'var(--text)', letterSpacing: 2, textAlign: 'center', marginBottom: 16, fontWeight: 600 }}>RANKED BY WINS → POINTS RATIO → HEAD TO HEAD</div>
          {leaderboard.length === 0 ? (
            <div className="card" style={{ padding: 48, textAlign: 'center', color: 'var(--text-light)', fontSize: 13 }}>Play some sessions to see the leaderboard</div>
          ) : (
            <div style={{ display: 'grid', gap: 8 }}>
              {leaderboard.map((p, i) => (
                <div key={p.id} className="card" style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 14, background: i === 0 ? 'linear-gradient(135deg, #f0faf5, #e6f5ee)' : 'var(--card)', border: i === 0 ? '1px solid #4caf7d66' : '1px solid var(--border)' }}>
                  <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#f0f0ec', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: i < 3 ? 16 : 12, flexShrink: 0 }}>{getMedal(i)}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontFamily: 'var(--sans)', fontWeight: 700, fontSize: 15, color: PLAYER_COLORS[players.findIndex(pl => pl.id === p.id) % PLAYER_COLORS.length] }}>{p.name}</div>
                    <div style={{ fontSize: 10, color: 'var(--text-light)', marginTop: 2 }}>{p.played} games played</div>
                  </div>
                  <div style={{ display: 'flex', gap: 18, textAlign: 'center' }}>
                    <div><div style={{ fontSize: 18, fontWeight: 600, color: '#2e9e6e' }}>{p.wins}</div><div style={{ fontSize: 9, color: 'var(--text-light)', letterSpacing: 1 }}>WINS</div></div>
                    <div><div style={{ fontSize: 18, fontWeight: 600, color: '#d94f5c' }}>{p.losses}</div><div style={{ fontSize: 9, color: 'var(--text-light)', letterSpacing: 1 }}>LOSS</div></div>
                    <div><div style={{ fontSize: 18, fontWeight: 600, color: '#c49d00' }}>{p.points}</div><div style={{ fontSize: 9, color: 'var(--text-light)', letterSpacing: 1 }}>PTS</div></div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ADD PLAYER MODAL */}
      {showAddPlayer && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200, padding: 20 }}>
          <div className="card fade-in" style={{ width: '100%', maxWidth: 400, padding: 28 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <div style={{ fontFamily: 'var(--sans)', fontWeight: 700, fontSize: 18, color: 'var(--green)' }}>Add Player</div>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowAddPlayer(false)}><X size={14}/></button>
            </div>
            <input className="input" placeholder="Player name..." value={playerName} onChange={e => setPlayerName(e.target.value)} onKeyDown={e => e.key === 'Enter' && addPlayer()} autoFocus />
            <div style={{ display: 'flex', gap: 8, marginTop: 16, justifyContent: 'flex-end' }}>
              <button className="btn btn-ghost" onClick={() => setShowAddPlayer(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={addPlayer} disabled={saving || !playerName.trim()}>{saving ? 'Adding...' : 'Add Player'}</button>
            </div>
          </div>
        </div>
      )}

      {/* NEW / EDIT SESSION MODAL */}
      {showNewSession && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', zIndex: 200, padding: '40px 20px', overflowY: 'auto' }}>
          <div className="card fade-in" style={{ width: '100%', maxWidth: 500, padding: 28, margin: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
              <div style={{ fontFamily: 'var(--sans)', fontWeight: 700, fontSize: 18, color: 'var(--green)' }}>{editSession ? 'Edit Session' : 'New Session'}</div>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowNewSession(false)}><X size={14}/></button>
            </div>

            <div style={{ display: 'grid', gap: 14 }}>
              <div>
                <label style={{ fontSize: 11, letterSpacing: 1, color: 'var(--text-light)', display: 'block', marginBottom: 6 }}>SESSION NAME</label>
                <input className="input" placeholder="e.g. Tuesday May 6" value={sessionLabel} onChange={e => setSessionLabel(e.target.value)} />
              </div>
              <div>
                <label style={{ fontSize: 11, letterSpacing: 1, color: 'var(--text-light)', display: 'block', marginBottom: 6 }}>DATE</label>
                <input className="input" type="date" value={sessionDate} onChange={e => setSessionDate(e.target.value)} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={{ fontSize: 11, letterSpacing: 1, color: 'var(--text-light)', display: 'block', marginBottom: 6 }}>COURT FROM</label>
                  <input className="input" type="time" value={courtStart} onChange={e => { setCourtStart(e.target.value); if (!editSession) initPlayerAvail(e.target.value, courtEnd) }} />
                </div>
                <div>
                  <label style={{ fontSize: 11, letterSpacing: 1, color: 'var(--text-light)', display: 'block', marginBottom: 6 }}>COURT TO</label>
                  <input className="input" type="time" value={courtEnd} onChange={e => { setCourtEnd(e.target.value); if (!editSession) initPlayerAvail(courtStart, e.target.value) }} />
                </div>
              </div>

              {!editSession && (
                <div>
                  <label style={{ fontSize: 11, letterSpacing: 1, color: 'var(--text-light)', display: 'block', marginBottom: 10 }}>PLAYER AVAILABILITY</label>
                  <div style={{ display: 'grid', gap: 8 }}>
                    {players.map(p => (
                      <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', borderRadius: 8, background: playerAvail[p.id]?.included !== false ? 'var(--green-pale)' : '#f5f5f0', border: '1px solid var(--border)' }}>
                        <input type="checkbox" checked={playerAvail[p.id]?.included !== false} onChange={e => setPlayerAvail(prev => ({ ...prev, [p.id]: { ...prev[p.id], included: e.target.checked } }))} style={{ accentColor: 'var(--green)', width: 16, height: 16 }} />
                        <span style={{ flex: 1, fontSize: 13, fontWeight: 500 }}>{p.name}</span>
                        {playerAvail[p.id]?.included !== false && (
                          <>
                            <input type="time" value={playerAvail[p.id]?.from || courtStart} onChange={e => setPlayerAvail(prev => ({ ...prev, [p.id]: { ...prev[p.id], from: e.target.value } }))} style={{ fontSize: 12, padding: '5px 8px', border: '1px solid var(--border)', borderRadius: 6, background: 'white', color: 'var(--text)', width: 95 }} />
                            <span style={{ fontSize: 11, color: 'var(--text-light)' }}>→</span>
                            <input type="time" value={playerAvail[p.id]?.to || courtEnd} onChange={e => setPlayerAvail(prev => ({ ...prev, [p.id]: { ...prev[p.id], to: e.target.value } }))} style={{ fontSize: 12, padding: '5px 8px', border: '1px solid var(--border)', borderRadius: 6, background: 'white', color: 'var(--text)', width: 95 }} />
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', gap: 8, marginTop: 24, justifyContent: 'flex-end' }}>
              <button className="btn btn-ghost" onClick={() => setShowNewSession(false)}>Cancel</button>
              <button className="btn btn-primary btn-lg" onClick={saveSession} disabled={saving || !sessionLabel.trim()}>
                {saving ? 'Saving...' : editSession ? '💾 Save Changes' : '⚡ Generate Schedule'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
