import { useAuth } from '../lib/authContext'

/* Header button: shows Sign out when signed in, nothing while loading. */
export default function AuthButton() {
  const { user, loading, signOut } = useAuth()
  if (loading || !user) return null

  const name = (user.user_metadata?.full_name as string | undefined) ?? user.email ?? 'Student'

  return (
    <button
      type="button"
      onClick={signOut}
      title={`Signed in as ${name}. Tap to sign out.`}
      className="btn rounded-full border border-line bg-glass2 px-4 py-2 text-sm font-semibold text-ink backdrop-blur-md"
    >
      Sign out
    </button>
  )
}