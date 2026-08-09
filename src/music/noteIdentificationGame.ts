export type GameClef = 'treble' | 'bass'
export type ClefChoice = GameClef | 'both'
export type PitchClass = 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'B'
export type NaturalPitch = PitchClass
export type NotationMode = 'latin' | 'letter'

export interface NoteChallenge {
  id: string
  clef: GameClef
  pitchClass: PitchClass
  octave: number
  latinName: string
  letterName: PitchClass
  vexFlowKey: string
}

export const NATURAL_PITCHES: PitchClass[] = ['C', 'D', 'E', 'F', 'G', 'A', 'B']

export const NOTE_LABELS: Record<NaturalPitch, { latin: string; letter: NaturalPitch }> = {
  C: { latin: 'Dó', letter: 'C' },
  D: { latin: 'Ré', letter: 'D' },
  E: { latin: 'Mi', letter: 'E' },
  F: { latin: 'Fá', letter: 'F' },
  G: { latin: 'Sol', letter: 'G' },
  A: { latin: 'Lá', letter: 'A' },
  B: { latin: 'Si', letter: 'B' },
}

const CLEF_RANGES: Record<GameClef, readonly string[]> = {
  treble: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F5', 'G5', 'A5'],
  bass: ['E2', 'F2', 'G2', 'A2', 'B2', 'C3', 'D3', 'E3', 'F3', 'G3', 'A3', 'B3', 'C4'],
}

export const CLEF_LABELS: Record<ClefChoice, string> = {
  treble: 'Clave de Sol',
  bass: 'Clave de Fá',
  both: 'Ambas',
}

export function noteLabel(pitch: PitchClass, mode: NotationMode): string {
  return NOTE_LABELS[pitch][mode === 'latin' ? 'latin' : 'letter']
}

export function isCorrectAnswer(
  challenge: NoteChallenge,
  pitchClass: PitchClass,
): boolean {
  return challenge.pitchClass === pitchClass
}

function clefsFor(choice: ClefChoice): GameClef[] {
  return choice === 'both' ? ['treble', 'bass'] : [choice]
}

export function createNoteChallenge(
  choice: ClefChoice,
  previousId?: string,
  random = Math.random,
): NoteChallenge {
  const candidates = clefsFor(choice).flatMap((clef) =>
    CLEF_RANGES[clef].map((noteId) => ({ clef, noteId, id: `${clef}-${noteId}` })),
  )
  const available = candidates.length > 1 ? candidates.filter((item) => item.id !== previousId) : candidates
  const selected = available[Math.floor(random() * available.length)]
  const pitchClass = selected.noteId[0] as PitchClass
  const octave = Number(selected.noteId.slice(1))

  return {
    id: selected.id,
    clef: selected.clef,
    pitchClass,
    octave,
    latinName: NOTE_LABELS[pitchClass].latin,
    letterName: pitchClass,
    vexFlowKey: `${pitchClass.toLowerCase()}/${octave}`,
  }
}
