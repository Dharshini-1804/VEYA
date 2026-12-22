import { useState, type FormEvent } from 'react'
import { ArrowLeft, CircleAlert, Sprout } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { ApiError } from '../services/apiClient'
import { useAuth } from '../context/useAuth'
import type { AccountRole } from '../context/AuthContext'
import { useLanguage } from '../i18n/useLanguage'

type RegistrationFormPageProps = {
  role: 'customer' | 'farmer'
}

function RegistrationFormPage({ role }: RegistrationFormPageProps) {
  const [errorMessage, setErrorMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { register } = useAuth()
  const navigate = useNavigate()
  const { t } = useLanguage()
  const isFarmer = role === 'farmer'

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage('')
    setIsSubmitting(true)
    const formData = new FormData(event.currentTarget)
    const payload: Record<string, string> = {
      full_name: String(formData.get('name') ?? '').trim(),
      email: String(formData.get('email') ?? '').trim(),
      password: String(formData.get('password') ?? ''),
      role,
      phone: String(formData.get('phone') ?? '').trim(),
    }
    if (isFarmer) {
      payload.farm_name = String(formData.get('farmName') ?? '').trim()
      payload.farm_location = String(formData.get('farmLocation') ?? '').trim()
    }

    try {
      const user = await register(payload)
      const destination: Record<AccountRole, string> = {
        customer: '/customer/dashboard',
        farmer: '/farmer/dashboard',
        admin: '/admin/dashboard',
      }
      navigate(destination[user.role], { replace: true })
    } catch (error) {
      if (error instanceof ApiError) setErrorMessage(error.message)
      else throw error
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="page-content auth-page">
      <Link className="back-link" to="/register">
        <ArrowLeft aria-hidden="true" size={16} />
        {t('register')}
      </Link>
      <div className="auth-card">
        <div className="auth-card__intro">
          <span className="auth-card__icon">
            <Sprout aria-hidden="true" size={23} />
          </span>
          <p className="eyebrow">
            {isFarmer ? t('farmerRegistration') : t('customerRegistration')}
          </p>
          <h1>{isFarmer ? t('farmerRole') : t('customerRole')}</h1>
          <p>
            Create a real {isFarmer ? 'farmer' : 'customer'} account using the VEYA API.
          </p>
        </div>

        <div className="setup-notice" role="note">
          <CircleAlert aria-hidden="true" size={18} />
          <span>Your password is sent only to the backend and is never saved in browser storage.</span>
        </div>

        <form className="account-form" onSubmit={handleSubmit}>
          <label>
            <span>{t('fullName')}</span>
            <input autoComplete="name" name="name" required />
          </label>
          <label>
            <span>{t('email')}</span>
            <input
              autoComplete="email"
              name="email"
              required
              type="email"
            />
          </label>
          {isFarmer ? (
            <>
              <label>
                <span>{t('phone')}</span>
                <input
                  autoComplete="tel"
                  name="phone"
                  required
                  type="tel"
                />
              </label>
              <label>
                <span>{t('farmName')}</span>
                <input autoComplete="organization" name="farmName" required />
              </label>
              <label>
                <span>{t('farmLocation')}</span>
                <input autoComplete="address-level2" name="farmLocation" required />
              </label>
            </>
          ) : (
            <label>
              <span>{t('phone')}</span>
              <input autoComplete="tel" name="phone" type="tel" />
            </label>
          )}
          <label>
            <span>{t('password')}</span>
            <input
              autoComplete="new-password"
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
            {t('createAccountAction')}
          </button>
          {errorMessage && <p className="form-status" role="alert">{errorMessage}</p>}
        </form>

        <p className="auth-switch">
          {t('login')}? <Link to="/login">{t('signInAction')}</Link>
        </p>
      </div>
    </div>
  )
}

export default RegistrationFormPage
