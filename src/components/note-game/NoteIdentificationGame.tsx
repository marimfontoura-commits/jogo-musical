import { useCallback, useEffect, useRef, useState } from 'react'
import {
  CLEF_LABELS, CONTENT_MODE_LABELS, NATURAL_PITCHES, createNoteChallenge,
  formatNoteLabel, isCorrectAnswer, noteLabel,
  type ClefChoice, type ContentMode, type NaturalPitch, type NotationMode,
  type NoteChallenge, type SelectedAccidental,
} from '../../music/noteIdentificationGame'
import {
  PLAYER_NAME_MAX_LENGTH, loadNoteGameRanking, saveNoteGameScore,
  type NoteGameRankingEntry,
} from '../../services/noteGameRankingService'
import { MusicChallengeCard } from './MusicChallengeCard'
import '../../styles/note-game.css'

const GAME_DURATION_SECONDS = 60
const FEEDBACK_DURATION_MS = 550

const CLEF_OPTION_DETAILS: Record<ClefChoice, { icon: string; description: string }> = {
  treble: { icon: '𝄞', description: 'Região média e aguda' },
  bass: { icon: '𝄢', description: 'Região média e grave' },
  both: { icon: '𝄞 𝄢', description: 'Alterne entre as duas claves' },
}

const CONTENT_OPTION_DESCRIPTIONS: Record<ContentMode, string> = {
  natural: 'Pratique as sete notas sem alterações.',
  'natural-and-accidentals': 'Inclui também desafios com ♯ e ♭.',
}

interface Session {
  id: string
  clefChoice: ClefChoice
  contentMode: ContentMode
  challenge: NoteChallenge
  correct: number
  answered: number
  endAt: number
}
type GameState =
  | { phase: 'setup' }
  | { phase: 'playing'; session: Session }
  | { phase: 'feedback'; session: Session; correctAnswer: boolean }
  | { phase: 'result'; session: Session }
  | { phase: 'ranking'; session: Session }

function uniqueId(): string { return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}` }
function formatTime(seconds: number): string { return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}` }

export function NoteIdentificationGame() {
  const [state, setState] = useState<GameState>({ phase: 'setup' })
  const [clefChoice, setClefChoice] = useState<ClefChoice>('both')
  const [contentMode, setContentMode] = useState<ContentMode>('natural')
  const [notationMode, setNotationMode] = useState<NotationMode>('latin')
  const [selected, setSelected] = useState<NaturalPitch | null>(null)
  const [selectedAccidental, setSelectedAccidental] = useState<SelectedAccidental>(null)
  const [remaining, setRemaining] = useState(GAME_DURATION_SECONDS)
  const [ranking, setRanking] = useState(loadNoteGameRanking)
  const [name, setName] = useState('')
  const [saved, setSaved] = useState(false)
  const feedbackTimer = useRef<number | undefined>(undefined)

  const finish = useCallback(() => {
    window.clearTimeout(feedbackTimer.current)
    setSelected(null)
    setSelectedAccidental(null)
    setRemaining(0)
    setState((current) => current.phase === 'playing' || current.phase === 'feedback'
      ? { phase: 'result', session: current.session } : current)
  }, [])

  useEffect(() => {
    if (state.phase !== 'playing' && state.phase !== 'feedback') return
    const update = () => {
      const seconds = Math.max(0, Math.ceil((state.session.endAt - Date.now()) / 1000))
      setRemaining(seconds)
      if (seconds === 0) finish()
    }
    update()
    const interval = window.setInterval(update, 250)
    return () => window.clearInterval(interval)
  }, [finish, state])

  useEffect(() => () => window.clearTimeout(feedbackTimer.current), [])

  function startGame() {
    const challenge = createNoteChallenge(clefChoice, contentMode)
    setRemaining(GAME_DURATION_SECONDS); setSelected(null); setSelectedAccidental(null); setSaved(false); setName('')
    setState({ phase: 'playing', session: { id: uniqueId(), clefChoice, contentMode, challenge, correct: 0, answered: 0, endAt: Date.now() + GAME_DURATION_SECONDS * 1000 } })
  }

  const submit = useCallback(() => {
    if (state.phase !== 'playing' || !selected || Date.now() >= state.session.endAt) return
    const wasCorrect = isCorrectAnswer(state.session.challenge, selected, selectedAccidental)
    const updated = { ...state.session, correct: state.session.correct + (wasCorrect ? 1 : 0), answered: state.session.answered + 1 }
    setSelected(null)
    setSelectedAccidental(null)
    setState({ phase: 'feedback', session: updated, correctAnswer: wasCorrect })
    feedbackTimer.current = window.setTimeout(() => {
      if (Date.now() >= updated.endAt) { setState({ phase: 'result', session: updated }); setRemaining(0); return }
      setState({ phase: 'playing', session: { ...updated, challenge: createNoteChallenge(updated.clefChoice, updated.contentMode, updated.challenge.id) } })
    }, FEEDBACK_DURATION_MS)
  }, [selected, selectedAccidental, state])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Enter' && state.phase === 'playing') { event.preventDefault(); submit() }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [state.phase, submit])

  if (state.phase === 'setup') return (
    <main className="note-game-stage"><section className="note-game-setup" aria-labelledby="game-title">
      <header className="note-game-setup-heading"><p className="note-game-kicker">Treino de leitura musical</p><h1 id="game-title">Identifique a nota</h1>
      <p>Leia a pauta, escolha sua resposta e treine sua percepção por um minuto.</p></header>
      <div className="note-game-settings">
      <fieldset><legend>Quais claves você quer praticar?</legend><div className="note-game-choice-grid">
        {(Object.keys(CLEF_LABELS) as ClefChoice[]).map((choice) => <label key={choice} className={clefChoice === choice ? 'selected' : ''}><input type="radio" name="clef" value={choice} checked={clefChoice === choice} onChange={() => setClefChoice(choice)} /><span className="choice-icon" aria-hidden="true">{CLEF_OPTION_DETAILS[choice].icon}</span><strong>{CLEF_LABELS[choice]}</strong><small>{CLEF_OPTION_DETAILS[choice].description}</small><i aria-hidden="true">{clefChoice === choice ? '✓' : ''}</i></label>)}
      </div></fieldset>
      <fieldset><legend>Quais notas você quer praticar?</legend><div className="note-game-choice-grid content-mode-grid">
        {(Object.keys(CONTENT_MODE_LABELS) as ContentMode[]).map((mode) => <label key={mode} className={contentMode === mode ? 'selected' : ''}><input type="radio" name="content-mode" value={mode} checked={contentMode === mode} onChange={() => setContentMode(mode)} /><strong>{CONTENT_MODE_LABELS[mode]}</strong><small>{CONTENT_OPTION_DESCRIPTIONS[mode]}</small><i aria-hidden="true">{contentMode === mode ? '✓' : ''}</i></label>)}
      </div></fieldset>
      </div><button className="note-game-primary note-game-start" type="button" onClick={startGame}>Começar treino <span aria-hidden="true">→</span></button>
    </section></main>
  )

  const session = state.session
  const errors = session.answered - session.correct
  const accuracy = session.answered ? Math.round(session.correct / session.answered * 100) : 0

  if (state.phase === 'result' || state.phase === 'ranking') return (
    <main className="note-game-stage"><section className="note-game-result" aria-labelledby="result-title">
      <header className="result-heading"><p className="note-game-kicker">Treino concluído</p><h1 id="result-title"><strong>{session.correct}</strong> {session.correct === 1 ? 'acerto' : 'acertos'}</h1><p>Bom trabalho! Veja como foi esta rodada.</p></header>
      <dl className="note-game-summary"><div><dt>Respondidas</dt><dd>{session.answered}</dd></div><div><dt>Erros</dt><dd>{errors}</dd></div><div><dt>Precisão</dt><dd>{accuracy}%</dd></div><div><dt>Clave</dt><dd>{CLEF_LABELS[session.clefChoice]}</dd></div><div className="summary-wide"><dt>Conteúdo</dt><dd>{CONTENT_MODE_LABELS[session.contentMode]}</dd></div></dl>
      {state.phase === 'result' ? <div className="note-game-result-actions"><button className="note-game-primary" onClick={startGame}>Jogar novamente</button><button className="note-game-secondary" onClick={() => setState({ phase: 'ranking', session })}>Registrar no ranking</button></div> : <RankingPanel ranking={ranking} name={name} saved={saved} onName={setName} onSave={() => {
        const cleanName = name.trim(); if (!cleanName || saved) return
        const entry: NoteGameRankingEntry = { id: uniqueId(), gameId: session.id, name: cleanName.slice(0, PLAYER_NAME_MAX_LENGTH), score: session.correct, playedAt: new Date().toISOString(), clefChoice: session.clefChoice, contentMode: session.contentMode }
        setRanking(saveNoteGameScore(entry)); setSaved(true)
      }} onReplay={startGame} />}
    </section></main>
  )

  const feedback = state.phase === 'feedback'
  return <main className="note-game-stage"><section className="note-game-play" aria-label="Partida em andamento">
    <header className="note-game-status" aria-label="Status da partida"><div className="time-chip"><span>Tempo</span><strong className={remaining <= 10 ? 'urgent' : ''}>{formatTime(remaining)}</strong></div><div><span>Acertos</span><strong>{session.correct}</strong></div><div><span>Respondidas</span><strong>{session.answered}</strong></div></header>
    <div className="note-game-board"><div className="note-game-main"><MusicChallengeCard challenge={session.challenge} /><div className={`note-game-feedback ${feedback ? (state.correctAnswer ? 'correct' : 'incorrect') : ''}`} role="status" aria-live="polite">{feedback ? (state.correctAnswer ? '✓ Acertou!' : `✕ A resposta correta era ${formatNoteLabel(session.challenge.pitchClass, session.challenge.accidental, notationMode)}.`) : 'Qual é a nota?'}</div></div>
      <aside className="note-game-answer" aria-label="Painel de resposta"><div className="answer-section"><span className="answer-label">Como responder</span><div className="notation-toggle" aria-label="Forma dos nomes"><button className={notationMode === 'latin' ? 'active' : ''} aria-pressed={notationMode === 'latin'} onClick={() => setNotationMode('latin')}>Nomes</button><button className={notationMode === 'letter' ? 'active' : ''} aria-pressed={notationMode === 'letter'} onClick={() => setNotationMode('letter')}>Cifras</button></div></div>
        <div className="answer-section"><span className="answer-label">Nota</span>
        <div className="note-options">{NATURAL_PITCHES.map((pitch) => <button key={pitch} type="button" disabled={feedback} className={selected === pitch ? 'selected' : ''} aria-pressed={selected === pitch} onClick={() => setSelected(pitch)}>{noteLabel(pitch, notationMode)}</button>)}</div>
        </div>{session.contentMode === 'natural-and-accidentals' && <div className="answer-section"><span className="answer-label">Alteração <small>opcional</small></span><div className="accidental-options" aria-label="Alteração musical">
          {(['sharp', 'flat'] as const).map((accidental) => { const active = selectedAccidental === accidental; const symbol = accidental === 'sharp' ? '♯' : '♭'; const label = accidental === 'sharp' ? 'Sustenido' : 'Bemol'; return <button key={accidental} type="button" disabled={feedback} className={active ? 'selected' : ''} aria-pressed={active} aria-label={`${label}${active ? ', selecionado' : ''}`} onClick={() => setSelectedAccidental(active ? null : accidental)}><strong>{symbol}</strong><span>{label}</span><i aria-hidden="true">{active ? '✓' : ''}</i></button> })}
        </div></div>}
        <div className="answer-preview"><span>Sua resposta:</span><strong>{selected ? formatNoteLabel(selected, selectedAccidental, notationMode) : '—'}</strong></div><button className="note-game-primary submit-answer" type="button" disabled={!selected || feedback} onClick={submit}>Enviar resposta <span>· Enter</span></button>
      </aside></div>
  </section></main>
}

function RankingPanel({ ranking, name, saved, onName, onSave, onReplay }: { ranking: NoteGameRankingEntry[]; name: string; saved: boolean; onName: (value: string) => void; onSave: () => void; onReplay: () => void }) {
  return <div className="ranking-panel"><form onSubmit={(event) => { event.preventDefault(); onSave() }}><label htmlFor="player-name">Digite seu nome</label><div className="ranking-form-row"><input id="player-name" maxLength={PLAYER_NAME_MAX_LENGTH} value={name} disabled={saved} onChange={(event) => onName(event.target.value)} /><button className="note-game-primary" disabled={!name.trim() || saved}>{saved ? 'Pontuação salva' : 'Salvar no ranking'}</button></div></form>
    <h2>Ranking local</h2>{ranking.length ? <ol>{ranking.slice(0, 10).map((entry, index) => <li key={entry.id} className={index < 3 ? 'ranking-highlight' : ''}><span className="ranking-position">{index + 1}</span><strong>{entry.name}</strong><span>{entry.score} pts</span><time dateTime={entry.playedAt}>{new Date(entry.playedAt).toLocaleDateString('pt-BR')}</time></li>)}</ol> : <p>Ainda não há pontuações registradas.</p>}<button className="note-game-secondary" onClick={onReplay}>Jogar novamente</button></div>
}
