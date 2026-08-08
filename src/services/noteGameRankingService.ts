export interface NoteGameRankingEntry {
  id: string
  gameId: string
  name: string
  score: number
  playedAt: string
  clefChoice?: 'treble' | 'bass' | 'both'
  contentMode?: 'natural' | 'natural-and-accidentals'
}

const STORAGE_KEY = 'jogo-notas-musicais-ranking-v1'
export const PLAYER_NAME_MAX_LENGTH = 20

export function loadNoteGameRanking(): NoteGameRankingEntry[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((entry): entry is NoteGameRankingEntry =>
        typeof entry?.id === 'string' && typeof entry?.gameId === 'string' &&
        typeof entry?.name === 'string' && typeof entry?.score === 'number' &&
        typeof entry?.playedAt === 'string')
      .sort((a, b) => b.score - a.score || a.playedAt.localeCompare(b.playedAt))
  } catch {
    return []
  }
}

export function saveNoteGameScore(entry: NoteGameRankingEntry): NoteGameRankingEntry[] {
  const current = loadNoteGameRanking()
  if (current.some((item) => item.gameId === entry.gameId)) return current
  const next = [...current, entry].sort((a, b) => b.score - a.score || a.playedAt.localeCompare(b.playedAt))
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  return next
}
