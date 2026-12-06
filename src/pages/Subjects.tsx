import Reveal from '../components/Reveal'
import { useProfile } from '../lib/useProfile'

export default function Subjects() {
  const { profile, loading, error } = useProfile()

  return (
    <div className="mx-auto max-w-xl space-y-4 pt-6">
      <Reveal type="fade-down">
        <h1 className="text-3xl font-bold">My Subjects</h1>
      </Reveal>

      {/* Temporary check for step 3. We remove this box in the next step. */}
      <div className="rounded-2xl border border-line bg-glass p-4 text-sm backdrop-blur-md">
        {loading && <p className="text-mute">Loading your profile...</p>}
        {error && <p className="text-red-400">Database problem: {error}</p>}
        {!loading && !error && !profile && (
          <p className="text-red-400">No profile row found. Run the SQL script in Supabase (step 3.1).</p>
        )}
        {profile && (
          <p>
            Profile found for <strong>{profile.full_name ?? 'you'}</strong>. Sign-up questions done:{' '}
            <strong>{profile.onboarding_done ? 'yes' : 'not yet'}</strong>.
          </p>
        )}
      </div>
    </div>
  )
}