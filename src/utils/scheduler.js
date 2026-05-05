// Generate optimal round-robin schedule based on player availability
// Each game is 20 minutes, court booked for a time range

export function generateSchedule(players, startTime, endTime) {
  if (players.length < 4) return []

  const startMinutes = timeToMinutes(startTime)
  const endMinutes = timeToMinutes(endTime)
  const GAME_DURATION = 20

  // Filter players who overlap with the session
  const available = players.filter(p => {
    const pStart = timeToMinutes(p.available_from)
    const pEnd = timeToMinutes(p.available_to)
    return pStart < endMinutes && pEnd > startMinutes
  })

  if (available.length < 4) return []

  // Generate game slots
  const slots = []
  let current = startMinutes
  while (current + GAME_DURATION <= endMinutes) {
    slots.push({ start: current, end: current + GAME_DURATION })
    current += GAME_DURATION
  }

  // Pre-generate all possible team combinations for 4 players
  // There are exactly 3 ways to split 4 players into 2 pairs:
  // [0,1] vs [2,3] | [0,2] vs [1,3] | [0,3] vs [1,2]
  const FOUR_PLAYER_ROTATIONS = [
    { a: [0, 1], b: [2, 3] },
    { a: [0, 2], b: [1, 3] },
    { a: [0, 3], b: [1, 2] },
  ]

  const games = []
  const playCount = {}
  const pairCount = {}
  available.forEach(p => { playCount[p.id] = 0 })

  for (const slot of slots) {
    // Find players available in this slot
    const slotPlayers = available.filter(p => {
      const pStart = timeToMinutes(p.available_from)
      const pEnd = timeToMinutes(p.available_to)
      return pStart <= slot.start && pEnd >= slot.end
    })

    if (slotPlayers.length < 4) continue

    let bestGame = null

    if (slotPlayers.length === 4) {
      // Exactly 4 players — rotate through the 3 pairings
      // Pick the pairing where partners have played together least
      let bestScore = Infinity
      for (const rotation of FOUR_PLAYER_ROTATIONS) {
        const teamA = rotation.a.map(i => slotPlayers[i])
        const teamB = rotation.b.map(i => slotPlayers[i])
        const pairKeyA = [teamA[0].id, teamA[1].id].sort().join('-')
        const pairKeyB = [teamB[0].id, teamB[1].id].sort().join('-')
        const score = (pairCount[pairKeyA] || 0) + (pairCount[pairKeyB] || 0)
        if (score < bestScore) {
          bestScore = score
          bestGame = { teamA, teamB, pairKeyA, pairKeyB }
        }
      }
      // Update pair counts
      pairCount[bestGame.pairKeyA] = (pairCount[bestGame.pairKeyA] || 0) + 1
      pairCount[bestGame.pairKeyB] = (pairCount[bestGame.pairKeyB] || 0) + 1
    } else {
      // More than 4 players — pick 4 who've played least, balance teams
      const sorted = [...slotPlayers].sort((a, b) => (playCount[a.id] || 0) - (playCount[b.id] || 0))
      const picked = sorted.slice(0, 4)
      const teamA = [picked[0], picked[3]]
      const teamB = [picked[1], picked[2]]
      bestGame = { teamA, teamB }
    }

    games.push({
      time: `${minutesToTime(slot.start)}–${minutesToTime(slot.end)}`,
      teamA: bestGame.teamA.map(p => p.name),
      teamB: bestGame.teamB.map(p => p.name),
      teamAIds: bestGame.teamA.map(p => p.id),
      teamBIds: bestGame.teamB.map(p => p.id),
    })

    ;[...bestGame.teamA, ...bestGame.teamB].forEach(p => {
      playCount[p.id] = (playCount[p.id] || 0) + 1
    })
  }

  return games
}

function timeToMinutes(t) {
  if (!t) return 0
  const [h, m] = t.split(':').map(Number)
  return h * 60 + (m || 0)
}

function minutesToTime(m) {
  const h = Math.floor(m / 60)
  const min = m % 60
  return `${h}:${min.toString().padStart(2, '0')}`
}