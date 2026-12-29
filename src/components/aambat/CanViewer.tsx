import { useEffect, useRef, useState } from 'react'
import { RotateCcw, RotateCw } from 'lucide-react'
import { AAMBAT_FLAVOURS, AAMBAT_IMAGES } from '@/data/aambat'
import type { CanScene } from './canScene'

const START = 1 // raw mango, the middle can in the artwork

/**
 * The three cans in 3D: drag to turn one, pick a flavour to bring it forward,
 * open it for a small fountain of soda.
 * The flat artwork shows until the 3D scene is ready, and stays if it cannot run.
 */
export default function CanViewer() {
  const stageRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sceneRef = useRef<CanScene | null>(null)
  const [selected, setSelected] = useState(START)
  const [open, setOpen] = useState(false)
  const [ready, setReady] = useState(false)
  const poster = AAMBAT_IMAGES.cans

  useEffect(() => {
    const stage = stageRef.current
    const canvas = canvasRef.current
    if (!stage || !canvas) return
    let cancelled = false
    let started = false
    let visible = false

    const start = async () => {
      started = true
      try {
        const { createCanScene } = await import('./canScene')
        if (cancelled) return
        const scene = await createCanScene(canvas, {
          initial: START,
          reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
          onSelect: setSelected,
          onOpenChange: setOpen,
        })
        if (cancelled) return scene.dispose()
        sceneRef.current = scene
        scene.setActive(visible)
        setReady(true)
      } catch (error) {
        console.warn('3D cans unavailable, showing the flat artwork.', error)
      }
    }

    const near = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !started) start()
    }, { rootMargin: '600px' })
    const onScreen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      sceneRef.current?.setActive(visible)
    })
    near.observe(stage)
    onScreen.observe(stage)
    return () => {
      cancelled = true
      near.disconnect()
      onScreen.disconnect()
      sceneRef.current?.dispose()
      sceneRef.current = null
    }
  }, [])

  const turnButton = 'flex h-11 w-11 items-center justify-center rounded-full bg-white text-gray-900'

  return (
    <div>
      {/* Same pink as the flat artwork, so the swap to 3D is seamless */}
      <div ref={stageRef} className="relative aspect-[4/5] overflow-hidden bg-[#F7D4DF] sm:aspect-[16/10]">
        <img
          src={poster.src}
          alt={poster.alt}
          width={poster.width}
          height={poster.height}
          loading="lazy"
          decoding="async"
          className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-500 ${ready ? 'opacity-0' : ''}`}
        />
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className={`absolute inset-0 h-full w-full cursor-grab touch-pan-y select-none transition-opacity duration-500 ${ready ? '' : 'pointer-events-none opacity-0'}`}
        />
        {ready && (
          <div className="absolute bottom-3 right-3 flex gap-2 sm:bottom-4 sm:right-4">
            <button type="button" className={turnButton} aria-label="Turn can left" onClick={() => sceneRef.current?.turn(-1)}>
              <RotateCw className="h-5 w-5" aria-hidden="true" />
            </button>
            <button type="button" className={turnButton} aria-label="Turn can right" onClick={() => sceneRef.current?.turn(1)}>
              <RotateCcw className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        )}
        {ready && (
          <button
            type="button"
            onClick={() => sceneRef.current?.setOpen(!open)}
            className="absolute bottom-3 left-3 min-h-11 rounded-full bg-[#3A0520] px-5 text-sm font-medium text-white sm:bottom-4 sm:left-4"
          >
            {open ? 'Close the can' : 'Open the can'}
          </button>
        )}
        {ready && !open && (
          <p className="pointer-events-none absolute left-4 top-3 text-sm text-[#3A0520] sm:left-5 sm:top-4">Drag to turn the can</p>
        )}
      </div>

      {ready && (
        <div role="group" aria-label="Choose a flavour" className="grid grid-cols-3 gap-3 sm:gap-6">
          {AAMBAT_FLAVOURS.map((flavour, i) => (
            <button
              key={flavour.name}
              type="button"
              aria-pressed={selected === i}
              onClick={() => sceneRef.current?.select(i)}
              className="border-t-2 py-3 text-left text-sm transition-colors sm:text-base"
              style={{ borderColor: selected === i ? 'var(--primary-color)' : 'var(--border-color)' }}
            >
              <span className="block font-medium">{flavour.name}</span>
              <span className="mt-0.5 block text-sm" style={{ color: 'var(--muted-color)' }}>{flavour.level}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
