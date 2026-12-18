/* A simple alarm for the reading timer. Browsers only allow sound after a tap, so call primeAlarm() from the Start button's click.
   The alarm then repeats (beeps and vibration) until stopAlarm() is called. */

let ctx: AudioContext | null = null
let loop: number | null = null

export function primeAlarm(): void {
  try {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return
    ctx ??= new Ctor()
    void ctx.resume()
  } catch {
    /* no sound available; the on-screen message still shows */
  }
}

function beep(at: number): void {
  if (!ctx) return
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'square'
  osc.frequency.value = 880
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(0.3, at + 0.02)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.2)
  osc.connect(gain).connect(ctx.destination)
  osc.start(at)
  osc.stop(at + 0.22)
}

function round(): void {
  if (ctx) {
    void ctx.resume()
    const t = ctx.currentTime
    beep(t)
    beep(t + 0.3)
    beep(t + 0.6)
  }
  try {
    navigator.vibrate?.([300, 150, 300, 150, 300])
  } catch {
    /* vibration is optional */
  }
}

export function startAlarm(): void {
  if (loop !== null) return
  round()
  loop = window.setInterval(round, 1600)
}

export function stopAlarm(): void {
  if (loop !== null) window.clearInterval(loop)
  loop = null
  try {
    navigator.vibrate?.(0)
  } catch {
    /* ignore */
  }
}