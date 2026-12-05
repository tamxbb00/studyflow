/* Ripple on every element with the class "btn" (same effect as TAMX Vault).
   Call once: useEffect(() => enableRipple(), []) */
export function enableRipple() {
  const onDown = (e: PointerEvent) => {
    const target = e.target as HTMLElement | null
    const b = target?.closest?.('.btn') as HTMLButtonElement | null
    if (!b || b.disabled) return
    const r = b.getBoundingClientRect()
    const s = Math.max(r.width, r.height) * 2
    const sp = document.createElement('span')
    sp.className = 'ripple'
    sp.style.width = sp.style.height = `${s}px`
    sp.style.left = `${e.clientX - r.left - s / 2}px`
    sp.style.top = `${e.clientY - r.top - s / 2}px`
    b.append(sp)
    window.setTimeout(() => sp.remove(), 650)
  }
  window.addEventListener('pointerdown', onDown)
  return () => window.removeEventListener('pointerdown', onDown)
}