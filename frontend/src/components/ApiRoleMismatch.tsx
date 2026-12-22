import { useNavigate } from 'react-router-dom'
import type { AccountRole } from '../context/AuthContext'
import { useAuth } from '../context/useAuth'

const roleLabels: Record<AccountRole, string> = {
  customer: 'customer',
  farmer: 'farmer',
  admin: 'administrator',
}

type ApiRoleMismatchProps = {
  expectedRole: AccountRole
}

export function ApiRoleMismatch({ expectedRole }: ApiRoleMismatchProps) {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()

  function switchAccount() {
    signOut()
    navigate('/login', { replace: true })
  }

  return (
    <main className="workspace-role-error">
      <h1>This workspace is not available for this account.</h1>
      <p>
        You are signed in as {user ? roleLabels[user.role] : 'a different role'}.
        Sign in with a {roleLabels[expectedRole]} account to continue.
      </p>
      <button className="button button--primary" onClick={switchAccount} type="button">
        Sign out and switch account
      </button>
    </main>
  )
}
