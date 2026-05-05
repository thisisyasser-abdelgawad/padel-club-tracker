import { useState, useEffect } from 'react'
import { supabase } from '../supabase'
import { Trophy } from 'lucide-react'

const PLAYER_COLORS = ['#e05c2a','#0a9e96','#c49d00','#2e9e6e','#d94f5c','#7c5cbf','#2e82c4','#e07020','#3a7fbf','#9e5a0a']

export default function GlobalLeaderboard() {
  const [leaderboard, setLeaderboard] = useState([])
  const [loading, setLoading] = useState(true)
  const [totalGames, setTotalGames] = useState(0)

  useEffect(() => { fetchGlobal() }, [])

  async function fetchGlobal() {
    setLoading(true)
    const { data: players } = await supabase.from('players').select('*')
    const { data: games } = await supabase.from('games').select('*').not('score_a', 'is', null)

    setTotalGames(games?.length || 0)

    const stats = {}
    ;(players || []).forEach(p => { stats[p.id] = { ...p, wins: 0, losses: 0, played: 0, points: 0 } })
    ;(games || []).forEach(g => {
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

    const lb = Object.values(stats)
      .filter(p => p.played > 0)
      .sort((a, b) => {
        if (b.wins !== a.wins) return b.wins - a.wins
        const ar = a.played ? a.points / a.played : 0
        const br = b.played ? b.points / b.played : 0
        return br - ar
      })

    setLeaderboard(lb)
    setLoading(false)
  }

  const getMedal = (i) => i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}`

  return (
    <div className="fade-in">
      <div style={{ marginBottom: 28 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
          <Trophy size={22} color="var(--accent)" />
          <h1 style={{ fontFamily: 'var(--sans)', fontWeight: 800, fontSize: 28, letterSpacing: '-0.03em', color: 'var(--green)' }}>Global Leaderboard</h1>
        </div>
        <p style={{ fontSize: 12, color: 'var(--text-light)' }}>All-time standings across every group and session · {totalGames} total games played</p>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 80, color: 'var(--text-light)', fontSize: 13 }}>Loading...</div>
      ) : leaderboard.length === 0 ? (
        <div className="card" style={{ padding: 60, textAlign: 'center' }}>
          <div style={{ fontSize: 40, marginBottom: 16 }}>🏆</div>
          <div style={{ fontFamily: 'var(--sans)', fontWeight: 700, fontSize: 18, color: 'var(--green)', marginBottom: 8 }}>No results yet</div>
          <p style={{ color: 'var(--text-light)', fontSize: 13 }}>Play some sessions to see the global leaderboard</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontSize: 10, color: '#000', letterSpacing: 2, textAlign: 'center', marginBottom: 12, fontWeight: 600 }}>
            ALL-TIME · RANKED BY WINS → POINTS RATIO
          </div>

          {/* Top 3 podium */}
          {leaderboard.length >= 3 && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr 1fr', gap: 10, marginBottom: 16 }}>
              {[leaderboard[1], leaderboard[0], leaderboard[2]].map((p, podiumIdx) => {
                const rank = podiumIdx === 1 ? 0 : podiumIdx === 0 ? 1 : 2
                const height = rank === 0 ? 120 : rank === 1 ? 100 : 90
                return (
                  <div key={p.id} style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: 28, marginBottom: 6 }}>{getMedal(rank)}</div>
                    <div style={{ fontFamily: 'var(--sans)', fontWeight: 700, fontSize: 14, color: PLAYER_COLORS[rank], marginBottom: 4 }}>{p.name}</div>
                    <div style={{ height, background: rank === 0 ? 'linear-gradient(180deg, #f0faf5, var(--green-pale))' : '#f5f5f0', border: `2px solid ${rank === 0 ? 'var(--green-light)' : 'var(--border)'}`, borderRadius: '8px 8px 0 0', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                      <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--green)' }}>{p.wins}</div>
                      <div style={{ fontSize: 9, color: 'var(--text-light)', letterSpacing: 1 }}>WINS</div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {/* Full list */}
          {leaderboard.map((p, i) => (
            <div key={p.id} className="card" style={{
              padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 14,
              background: i === 0 ? 'linear-gradient(135deg, #f0faf5, #e6f5ee)' : 'white',
              border: i === 0 ? '1px solid #4caf7d55' : '1px solid var(--border)',
            }}>
              <div style={{ width: 32, height: 32, borderRadius: '50%', background: i === 0 ? 'var(--green-pale)' : '#f0f0ec', border: `1px solid ${i === 0 ? 'var(--green-light)' : 'var(--border)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: i < 3 ? 16 : 12, flexShrink: 0 }}>{getMedal(i)}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontFamily: 'var(--sans)', fontWeight: 700, fontSize: 15, color: PLAYER_COLORS[i % PLAYER_COLORS.length] }}>{p.name}</div>
                <div style={{ fontSize: 10, color: 'var(--text-light)', marginTop: 2 }}>{p.played} games · {p.wins}W {p.losses}L</div>
              </div>
              <div style={{ display: 'flex', gap: 20, textAlign: 'center' }}>
                <div>
                  <div style={{ fontSize: 20, fontWeight: 700, color: '#2e9e6e' }}>{p.wins}</div>
                  <div style={{ fontSize: 9, color: 'var(--text-light)', letterSpacing: 1 }}>WINS</div>
                </div>
                <div>
                  <div style={{ fontSize: 20, fontWeight: 700, color: '#d94f5c' }}>{p.losses}</div>
                  <div style={{ fontSize: 9, color: 'var(--text-light)', letterSpacing: 1 }}>LOSS</div>
                </div>
                <div>
                  <div style={{ fontSize: 20, fontWeight: 700, color: '#c49d00' }}>{p.points}</div>
                  <div style={{ fontSize: 9, color: 'var(--text-light)', letterSpacing: 1 }}>PTS</div>
                </div>
                <div>
                  <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--green)' }}>{p.played ? (p.wins / p.played * 100).toFixed(0) : 0}%</div>
                  <div style={{ fontSize: 9, color: 'var(--text-light)', letterSpacing: 1 }}>WIN%</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
