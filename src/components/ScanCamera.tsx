import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useScanText } from '../lib/scanText'
import type { Page } from '../lib/scanPages'

/* Continuous scanning: the camera stays open. Each tap on Capture adds a page by itself, with a page counter and small pictures. */
export default function ScanCamera({
  pages,
  pending,
  onCapture,
  onClose,
}: {
  pages: Page[]
  pending: number
  onCapture: (frame: HTMLCanvasElement) => void
  onClose: () => void
}) {
  const s = useScanText()
  const video = useRef<HTMLVideoElement>(null)
  const strip = useRef<HTMLDivElement>(null)
  const [problem, setProblem] = useState<'denied' | 'missing' | null>(null)
  const [ready, setReady] = useState(false)
  const [flash, setFlash] = useState(false)

  useEffect(() => {
    let stream: MediaStream | null = null
    let cancelled = false
    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setProblem('missing')
        return
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1440 } }, audio: false })
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
        if (video.current) {
          video.current.srcObject = stream
          await video.current.play().catch(() => undefined)
          setReady(true)
        }
      } catch {
        setProblem('denied')
      }
    }
    void start()
    return () => {
      cancelled = true
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [])

  // Phone comforts: the page behind does not scroll, and the screen stays awake while scanning.
  useEffect(() => {
    const before = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    let lock: { release: () => Promise<void> } | null = null
    const nav = navigator as Navigator & { wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> } }
    nav.wakeLock?.request('screen').then((l) => { lock = l }).catch(() => undefined)
    return () => {
      document.body.style.overflow = before
      void lock?.release().catch(() => undefined)
    }
  }, [])

  useEffect(() => {
    strip.current?.scrollTo({ left: strip.current.scrollWidth })
  }, [pages.length])

  function capture() {
    const v = video.current
    if (!v || !ready || v.videoWidth === 0) return
    const scale = Math.min(1, 1800 / Math.max(v.videoWidth, v.videoHeight))
    const c = document.createElement('canvas')
    c.width = Math.round(v.videoWidth * scale)
    c.height = Math.round(v.videoHeight * scale)
    c.getContext('2d')?.drawImage(v, 0, 0, c.width, c.height)
    setFlash(true)
    setTimeout(() => setFlash(false), 120)
    navigator.vibrate?.(25)
    onCapture(c)
  }

  // Drawn on the page body so no part of the site (header, menu) can sit on top of the camera.
  return createPortal(
    <div role="dialog" aria-label={s('cameraTitle')} className="fixed inset-0 z-50 flex flex-col bg-black text-white">
      <div className="flex items-center justify-between px-4 pb-3" style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}>
        <p className="font-bold" aria-live="polite">{s('counter', { count: pages.length })}{pending > 0 && <span className="ml-2 text-sm font-normal text-white/70">{s('pending', { count: pending })}</span>}</p>
        <button type="button" onClick={onClose} className="min-h-11 rounded-xl border border-white/40 px-5 py-2 text-sm font-semibold">{s('done')}</button>
      </div>

      <div className="relative min-h-0 flex-1">
        {problem ? (
          <p className="p-6 text-center text-sm">{problem === 'denied' ? s('cameraDenied') : s('cameraMissing')}</p>
        ) : (
          <video ref={video} playsInline muted autoPlay className="h-full w-full object-contain" />
        )}
        {flash && <div className="pointer-events-none absolute inset-0 bg-white/70" />}
      </div>

      <div ref={strip} className="flex gap-2 overflow-x-auto px-4 py-2">
        {pages.map((p, i) => (
          <div key={p.id} className="relative shrink-0">
            <img src={p.thumb} alt={`${i + 1}`} className="h-16 rounded border border-white/30" />
            <span className="absolute bottom-0 left-0 rounded-tr bg-black/70 px-1 text-xs">{i + 1}</span>
          </div>
        ))}
      </div>

      <div className="flex flex-col items-center gap-2 px-4 pt-2" style={{ paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))' }}>
        {!problem && <p className="text-xs text-white/70">{s('cameraHint')}</p>}
        <button
          type="button"
          onClick={capture}
          disabled={!ready}
          aria-label={s('capture')}
          className="h-[4.5rem] w-[4.5rem] rounded-full border-4 border-white bg-white/20 disabled:opacity-40"
        />
      </div>
    </div>,
    document.body,
  )
}