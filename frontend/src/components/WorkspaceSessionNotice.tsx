import { useAuth } from '../context/useAuth'
import type { AccountRole } from '../context/AuthContext'

type WorkspaceSessionNoticeProps = {
  role: AccountRole
  previewMessage: string
}

export function WorkspaceSessionNotice({
  role,
  previewMessage,
}: WorkspaceSessionNoticeProps) {
  const { user, signOut } = useAuth()

  if (!user) return <span>{previewMessage}</span>

  return (
    <>
      <span>
        Signed in as {user.email}. Account routes use live VEYA data; payment
        processing is not configured.
      </span>
      <button className="workspace-sign-out" onClick={signOut} type="button">
        Sign out
      </button>
      <span className="sr-only">Current workspace role: {role}</span>
    </>
  )
}
