import { useState, type FormEvent } from 'react'
import { ArrowRight, Sprout } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { ApiError } from '../services/apiClient'
import { useAuth } from '../context/useAuth'
import type { AccountRole } from '../context/AuthContext'
import { useLanguage } from '../i18n/useLanguage'

const workspaceByRole: Record<AccountRole, string> = {
  customer: '/customer/dashboard',
  farmer: '/farmer/dashboard',
  admin: '/admin/dashboard',
}

function LoginPage() {
  const [errorMessage, setErrorMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const { t } = useLanguage()

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage('')
    setIsSubmitting(true)
    const formData = new FormData(event.currentTarget)

    try {
      const user = await signIn(
        String(formData.get('email') ?? '').trim(),
        String(formData.get('password') ?? ''),
      )
      navigate(workspaceByRole[user.role], { replace: true })
    } catch (error) {
      if (error instanceof ApiError) setErrorMessage(error.message)
      else throw error
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="page-content auth-page">
      <div className="auth-card auth-card--login">
        <div className="auth-card__intro">
          <span className="auth-card__icon">
            <Sprout aria-hidden="true" size={23} />
          </span>
          <p className="eyebrow">Welcome to VEYA</p>
          <h1>{t('login')}</h1>
          <p>Sign in securely to access the workspace for your account.</p>
        </div>

        <div className="setup-notice" role="note">
          <span>Your credentials are sent to the configured VEYA API. Use HTTPS in production.</span>
        </div>

        <form className="account-form" onSubmit={handleSubmit}>
          <label>
            <span>{t('email')}</span>
            <input autoComplete="email" name="email" required type="email" />
          </label>
          <label>
            <span>{t('password')}</span>
            <input
              autoComplete="current-password"
              minLength={8}
              name="password"
              required
              type="password"
            />
          </label>
          <button
            className="button button--primary button--large"
            disabled={isSubmitting}
            type="submit"
          >
            {t('signInAction')}
            <ArrowRight aria-hidden="true" size={16} />
          </button>
          {errorMessage && <p className="form-status" role="alert">{errorMessage}</p>}
        </form>

        <p className="auth-switch">
          {t('register')}? <Link to="/register">{t('joinVeya')}</Link>
        </p>
      </div>
    </div>
  )
}

export default LoginPage
