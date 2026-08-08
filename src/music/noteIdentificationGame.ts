export type GameClef = 'treble' | 'bass'
export type ClefChoice = GameClef | 'both'
export type PitchClass = 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'B'
export type NaturalPitch = PitchClass
export type NotationMode = 'latin' | 'letter'
export type Accidental = 'natural' | 'sharp' | 'flat'
export type SelectedAccidental = Exclude<Accidental, 'natural'> | null
export type ContentMode = 'natural' | 'natural-and-accidentals'

export interface NoteChallenge {
  id: string
  clef: GameClef
  pitchClass: PitchClass
  octave: number
  latinName: string
  letterName: PitchClass
  vexFlowKey: string
  accidental: Accidental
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

export const CONTENT_MODE_LABELS: Record<ContentMode, string> = {
  natural: 'Somente notas naturais',
  'natural-and-accidentals': 'Naturais, sustenidos e bemóis',
}

export const ACCIDENTAL_SYMBOLS: Record<Accidental, string> = {
  natural: '',
  sharp: '♯',
  flat: '♭',
}

export const ACCIDENTAL_WEIGHTS = {
  natural: 0.5,
  sharp: 0.25,
  flat: 0.25,
} as const satisfies Record<Accidental, number>

export function noteLabel(pitch: PitchClass, mode: NotationMode): string {
  return NOTE_LABELS[pitch][mode === 'latin' ? 'latin' : 'letter']
}

export function formatNoteLabel(
  pitch: PitchClass,
  accidental: Accidental | SelectedAccidental,
  mode: NotationMode,
): string {
  return `${noteLabel(pitch, mode)}${ACCIDENTAL_SYMBOLS[accidental ?? 'natural']}`
}

export function selectedAccidentalToAccidental(selected: SelectedAccidental): Accidental {
  return selected ?? 'natural'
}

export function chooseAccidental(contentMode: ContentMode, random = Math.random): Accidental {
  if (contentMode === 'natural') return 'natural'
  const value = random()
  if (value < ACCIDENTAL_WEIGHTS.natural) return 'natural'
  if (value < ACCIDENTAL_WEIGHTS.natural + ACCIDENTAL_WEIGHTS.sharp) return 'sharp'
  return 'flat'
}

// O jogo avalia a grafia exibida, não a equivalência sonora enarmônica.
// Portanto F♯ e G♭, por exemplo, são respostas diferentes.
export function isCorrectAnswer(
  challenge: NoteChallenge,
  pitchClass: PitchClass,
  accidental: SelectedAccidental,
): boolean {
  return challenge.pitchClass === pitchClass &&
    challenge.accidental === selectedAccidentalToAccidental(accidental)
}

function clefsFor(choice: ClefChoice): GameClef[] {
  return choice === 'both' ? ['treble', 'bass'] : [choice]
}

export function createNoteChallenge(
  choice: ClefChoice,
  contentMode: ContentMode = 'natural',
  previousId?: string,
  random = Math.random,
): NoteChallenge {
  const candidates = clefsFor(choice).flatMap((clef) =>
    CLEF_RANGES[clef].flatMap((noteId) => {
      const accidentals: Accidental[] = contentMode === 'natural'
        ? ['natural']
        : ['natural', 'sharp', 'flat']
      return accidentals.map((accidental) => ({
        clef,
        noteId,
        accidental,
        id: `${clef}-${noteId}-${accidental}`,
      }))
    }),
  )
  const available = candidates.length > 1 ? candidates.filter((item) => item.id !== previousId) : candidates
  const accidental = chooseAccidental(contentMode, random)
  const weightedCandidates = available.filter((item) => item.accidental === accidental)
  const pool = weightedCandidates.length > 0 ? weightedCandidates : available
  const selected = pool[Math.floor(random() * pool.length)]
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
    accidental: selected.accidental,
  }
}
