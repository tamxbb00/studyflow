import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'

type RevealType = 'fade-up' | 'fade-down' | 'fade-left' | 'fade-right' | 'zoom-in' | 'flip-up'

type Props = {
  type?: RevealType
  delay?: number // milliseconds
  className?: string
  children: ReactNode
}

/* Content flies in when it scrolls into view (same effect as TAMX Vault). */
export default function Reveal({ type = 'fade-up', delay = 0, className, children }: Props) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.classList.add('aos-in')
          io.disconnect()
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <div ref={ref} data-aos={type} style={{ '--d': `${delay}ms` } as CSSProperties} className={className}>
      {children}
    </div>
  )
}