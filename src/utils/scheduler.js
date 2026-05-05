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

  // Generate all possible pairs
  const pairs = []
  for (let i = 0; i < available.length; i++) {
    for (let j = i + 1; j < available.length; j++) {
      pairs.push([available[i], available[j]])
    }
  }

  // Generate game slots
  const slots = []
  let current = startMinutes
  while (current + GAME_DURATION <= endMinutes) {
    slots.push({ start: current, end: current + GAME_DURATION })
    current += GAME_DURATION
  }

  // Assign games greedily — maximize play time, minimize sitting out
  const games = []
  const playCount = {}
  available.forEach(p => { playCount[p.id] = 0 })

  for (const slot of slots) {
    // Find players available in this slot
    const slotPlayers = available.filter(p => {
      const pStart = timeToMinutes(p.available_from)
      const pEnd = timeToMinutes(p.available_to)
      return pStart <= slot.start && pEnd >= slot.end
    })

    if (slotPlayers.length < 4) continue

    // Pick 4 players: prioritize those who've played least
    const sorted = [...slotPlayers].sort((a, b) => (playCount[a.id] || 0) - (playCount[b.id] || 0))
    const picked = sorted.slice(0, 4)

    // Balance teams: pair 1st+4th vs 2nd+3rd (balanced by play count)
    const teamA = [picked[0], picked[3]]
    const teamB = [picked[1], picked[2]]

    games.push({
      time: `${minutesToTime(slot.start)}–${minutesToTime(slot.end)}`,
      teamA: teamA.map(p => p.name),
      teamB: teamB.map(p => p.name),
      teamAIds: teamA.map(p => p.id),
      teamBIds: teamB.map(p => p.id),
    })

    picked.forEach(p => { playCount[p.id] = (playCount[p.id] || 0) + 1 })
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
