import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/authContext'
import { useLang } from '../i18n/langContext'

/* Top-right profile button: Google photo + name. Tap it to see details and Log out. */
export default function UserMenu() {
  const { user, loading, signOut } = useAuth()
  const { t } = useLang()
  const [open, setOpen] = useState(false)
  const [imgFailed, setImgFailed] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (!open) return
    const onClick = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (loading || !user) return null

  const meta = user.user_metadata as Record<string, string | undefined>
  const name = meta.full_name ?? meta.name ?? user.email ?? 'Student'
  const photo = meta.avatar_url ?? meta.picture
  const initial = name.charAt(0).toUpperCase()

  const avatar = (size: string) =>
    photo && !imgFailed ? (
      <img
        src={photo}
        alt=""
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${size} rounded-full object-cover`}
      />
    ) : (
      <span className={`${size} grid place-items-center rounded-full bg-glass2 font-bold`}>{initial}</span>
    )

  async function handleLogout() {
    setOpen(false)
    await signOut()
    navigate('/', { replace: true })
  }

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="btn flex items-center gap-2 rounded-full border border-line bg-glass2 py-1 pl-1 pr-3 text-ink backdrop-blur-md"
      >
        {avatar('h-8 w-8')}
        <span className="hidden max-w-[9rem] truncate text-sm font-semibold sm:inline">{name}</span>
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-20 mt-2 w-64 rounded-2xl border border-line bg-[var(--bg)] p-4 text-ink shadow-2xl"
        >
          <div className="flex items-center gap-3">
            {avatar('h-12 w-12 text-lg')}
            <div className="min-w-0">
              <p className="truncate font-semibold">{name}</p>
              <p className="truncate text-sm text-mute">{user.email}</p>
            </div>
          </div>
          <Link
            to="/account"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="btn mt-4 block w-full rounded-xl border border-line bg-glass px-4 py-2 text-center text-sm font-semibold text-ink"
          >
            {t('menuAccount')}
          </Link>
          <button
            type="button"
            role="menuitem"
            onClick={handleLogout}
            className="btn mt-2 w-full rounded-xl border border-line bg-glass2 px-4 py-2 text-sm font-semibold text-ink"
          >
            {t('logOut')}
          </button>
        </div>
      )}
    </div>
  )
}