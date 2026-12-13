import { useEffect, useRef } from 'react'

/* Calm purple background for the welcome page: small stars and a few shooting stars that keep falling.
   It never reacts to the mouse, touch or clicks, and nothing changes size or shape. */

type Star = { x: number; y: number; r: number; speed: number; alpha: number; color: string }
type Comet = { x: number; y: number; speed: number; tail: number; wait: number; width: number }

const STAR_COLORS = ['243,228,255', '217,179,255', '181,124,255']
/* fall direction: down and a little to the left */
const DIR_X = -0.45
const DIR_Y = 0.89

export default function FallingStars() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const isMobile = window.matchMedia('(max-width: 768px)').matches
    let w = 0
    let h = 0
    let stars: Star[] = []
    let comets: Comet[] = []
    let raf = 0
    let last = performance.now()

    const rand = (a: number, b: number) => a + Math.random() * (b - a)

    const spawnStar = (star: Star, anywhere: boolean) => {
      star.x = rand(-h * 0.3, w + h * 0.3)
      star.y = anywhere ? rand(0, h) : rand(-20, -2)
    }

    const spawnComet = (c: Comet, first: boolean) => {
      c.x = rand(w * 0.2, w + h * 0.4)
      c.y = -c.tail
      c.wait = first ? rand(0, 5) : rand(2, 7)
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const count = Math.round(Math.min(isMobile ? 70 : 150, (w * h) / 9000))
      stars = Array.from({ length: count }, () => {
        const r = Math.random() < 0.1 ? rand(1.8, 2.6) : rand(0.6, 1.6)
        const s: Star = {
          x: 0,
          y: 0,
          r,
          speed: 14 + r * 22, // bigger = closer = faster
          alpha: rand(0.35, 0.95),
          color: STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)],
        }
        spawnStar(s, true)
        return s
      })

      comets = Array.from({ length: isMobile ? 3 : 6 }, () => {
        const c: Comet = { x: 0, y: 0, speed: rand(260, 420), tail: rand(110, 220), wait: 0, width: rand(1.2, 2) }
        spawnComet(c, true)
        return c
      })
    }

    const draw = () => {
      ctx.clearRect(0, 0, w, h)

      for (const s of stars) {
        ctx.fillStyle = `rgba(${s.color},${s.alpha * 0.25})`
        ctx.beginPath()
        ctx.arc(s.x, s.y, s.r * 2.6, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = `rgba(${s.color},${s.alpha})`
        ctx.beginPath()
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
        ctx.fill()
      }

      for (const c of comets) {
        if (c.wait > 0) continue
        const tx = c.x - DIR_X * c.tail
        const ty = c.y - DIR_Y * c.tail
        const g = ctx.createLinearGradient(c.x, c.y, tx, ty)
        g.addColorStop(0, 'rgba(255,226,255,0.95)')
        g.addColorStop(0.35, 'rgba(190,110,255,0.45)')
        g.addColorStop(1, 'rgba(140,60,255,0)')
        ctx.strokeStyle = g
        ctx.lineWidth = c.width
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(c.x, c.y)
        ctx.lineTo(tx, ty)
        ctx.stroke()
        ctx.fillStyle = 'rgba(255,236,255,0.95)'
        ctx.beginPath()
        ctx.arc(c.x, c.y, c.width * 1.2, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    const step = (now: number) => {
      raf = requestAnimationFrame(step)
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now

      for (const s of stars) {
        s.x += DIR_X * s.speed * dt
        s.y += DIR_Y * s.speed * dt
        if (s.y > h + 10 || s.x < -10) spawnStar(s, false)
      }
      for (const c of comets) {
        if (c.wait > 0) {
          c.wait -= dt
          continue
        }
        c.x += DIR_X * c.speed * dt
        c.y += DIR_Y * c.speed * dt
        if (c.y - DIR_Y * c.tail > h || c.x + c.tail < 0) spawnComet(c, false)
      }
      draw()
    }

    resize()
    window.addEventListener('resize', resize)
    if (reduced) draw() /* one still picture, no motion */
    else raf = requestAnimationFrame(step)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [])

  return <canvas ref={ref} className="sf-stars" aria-hidden="true" />
}