import { useEffect, useRef, useState } from 'react'
import type { NoteChallenge } from '../../music/noteIdentificationGame'

interface MusicChallengeCardProps { challenge: NoteChallenge }

export function MusicChallengeCard({ challenge }: MusicChallengeCardProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    let disposed = false
    let resizeFrame: number | undefined
    let observer: ResizeObserver | undefined

    async function initializeRenderer() {
      try {
        const {
          Accidental,
          BarlineType,
          Formatter,
          GhostNote,
          Metrics,
          MetricsDefaults,
          Renderer,
          Stave,
          StaveNote,
          VexFlow,
          Voice,
        } = await import('vexflow/bravura')
        if (disposed || !container) return

        const draw = () => {
          if (disposed) return
          container.replaceChildren()
          const width = Math.floor(container.clientWidth || 520)
          const height = 190
          MetricsDefaults.fontSize = 54
          Metrics.clear()
          VexFlow.STEM_HEIGHT = 63
          VexFlow.STEM_WIDTH = 2.7
          VexFlow.STAVE_LINE_THICKNESS = 1.8
          const renderer = new Renderer(container, Renderer.Backends.SVG)
          renderer.resize(width, height)
          const context = renderer.getContext()
          const stave = new Stave(12, 50, width - 24, {
            spacingBetweenLinesPx: 18,
            spaceAboveStaffLn: 0,
            spaceBelowStaffLn: 0,
          })
          stave.setBegBarType(BarlineType.NONE).setEndBarType(BarlineType.NONE)
          stave.addClef(challenge.clef)
          stave.setContext(context).draw()
          const note = new StaveNote({
            clef: challenge.clef,
            keys: [challenge.vexFlowKey],
            duration: 'q',
            autoStem: true,
          })
          if (challenge.accidental !== 'natural') {
            note.addModifier(new Accidental(challenge.accidental === 'sharp' ? '#' : 'b'), 0)
          }
          const spacer = new GhostNote({ duration: 'q' })
          const voice = new Voice({ numBeats: 2, beatValue: 4 })
            .setMode(Voice.Mode.SOFT)
            .addTickables([spacer, note])
          new Formatter().joinVoices([voice]).formatToStave([voice], stave, { context })
          voice.draw(context, stave)
          setFailed(false)
        }

        draw()
        observer = new ResizeObserver(() => {
          window.cancelAnimationFrame(resizeFrame ?? 0)
          resizeFrame = window.requestAnimationFrame(draw)
        })
        observer.observe(container)
      } catch {
        if (!disposed) setFailed(true)
      }
    }

    initializeRenderer()
    return () => {
      disposed = true
      observer?.disconnect()
      window.cancelAnimationFrame(resizeFrame ?? 0)
      container.replaceChildren()
    }
  }, [challenge])

  return (
    <figure className="note-game-card" aria-label={`Nota para identificar em ${challenge.clef === 'treble' ? 'clave de Sol' : 'clave de Fá'}`}>
      <div ref={containerRef} className="note-game-notation" aria-hidden="true" />
      {failed ? <p role="alert">Não foi possível desenhar a pauta.</p> : null}
      <figcaption>{challenge.clef === 'treble' ? 'Clave de Sol' : 'Clave de Fá'}</figcaption>
    </figure>
  )
}
