import { useEffect, useState, type FormEvent } from 'react'
import { CircleUserRound } from 'lucide-react'
import CustomerPageTitle from '../../components/customer/CustomerPageTitle'
import { useAuth } from '../../context/useAuth'
import { useCustomerStore } from '../../context/useCustomerStore'
import { useLanguage } from '../../i18n/useLanguage'
import { ApiError } from '../../services/apiClient'
import type { ApiCustomerProfile } from '../../services/apiTypes'
import type { CustomerProfile } from '../../types/customer'

function CustomerProfilePage() {
  const { user } = useAuth()
  return user?.role === 'customer' ? <LiveCustomerProfilePage /> : <DemoCustomerProfilePage />
}

function DemoCustomerProfilePage() {
  const { store, storageError, updateStore } = useCustomerStore()
  const { t } = useLanguage()
  const [saved, setSaved] = useState(false)
  const profile = store.profile

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const nextProfile: CustomerProfile = {
      name: String(formData.get('name') ?? '').trim(),
      email: String(formData.get('email') ?? '').trim(),
      phone: String(formData.get('phone') ?? '').trim(),
      address: String(formData.get('address') ?? '').trim(),
      city: String(formData.get('city') ?? '').trim(),
      postalCode: String(formData.get('postalCode') ?? '').trim(),
    }

    setSaved(
      updateStore((current) => ({ ...current, profile: nextProfile })),
    )
  }

  return (
    <div className="customer-page">
      <CustomerPageTitle
        description={t('profileDescription')}
        title={t('profile')}
      />
      <form className="customer-profile-form" onSubmit={handleSubmit}>
        <div className="customer-profile-form__heading">
          <span><CircleUserRound aria-hidden="true" size={22} /></span>
          <div>
            <h2>{t('customerDemoProfile')}</h2>
            <p>{t('savedOnlyBrowser')}</p>
          </div>
        </div>
        <label>
          <span>{t('fullName')}</span>
          <input autoComplete="name" defaultValue={profile?.name ?? ''} name="name" required />
        </label>
        <label>
          <span>{t('email')}</span>
          <input autoComplete="email" defaultValue={profile?.email ?? ''} name="email" required type="email" />
        </label>
        <label>
          <span>{t('phone')}</span>
          <input autoComplete="tel" defaultValue={profile?.phone ?? ''} name="phone" type="tel" />
        </label>
        <label>
          <span>{t('deliveryAddress')}</span>
          <input autoComplete="street-address" defaultValue={profile?.address ?? ''} name="address" />
        </label>
        <div className="customer-checkout-form__row">
          <label>
            <span>{t('cityDistrict')}</span>
            <input autoComplete="address-level2" defaultValue={profile?.city ?? ''} name="city" />
          </label>
          <label>
            <span>{t('pinCode')}</span>
            <input autoComplete="postal-code" defaultValue={profile?.postalCode ?? ''} inputMode="numeric" maxLength={6} minLength={6} name="postalCode" pattern="[0-9]{6}" />
          </label>
        </div>
        <button
          className="button button--primary"
          disabled={Boolean(storageError)}
          type="submit"
        >
          {t('saveProfile')}
        </button>
        {saved && <p className="customer-action-message" role="status">{t('profileSaved')}</p>}
        {storageError && <p className="customer-action-message--error" role="alert">{storageError}</p>}
      </form>
    </div>
  )
}

function LiveCustomerProfilePage() {
  const { request, user } = useAuth()
  const { t } = useLanguage()
  const [profile, setProfile] = useState<ApiCustomerProfile | null>(null)
  const [errorMessage, setErrorMessage] = useState('')
  const [saved, setSaved] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    let active = true
    request<ApiCustomerProfile>('/customer/profile')
      .then((value) => {
        if (active) setProfile(value)
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(
          error instanceof ApiError
            ? error.message
            : 'Your account profile could not be loaded.',
        )
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [request])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage('')
    setSaved(false)
    setIsSaving(true)
    const formData = new FormData(event.currentTarget)
    const payload = {
      full_name: String(formData.get('full_name') ?? '').trim(),
      phone: String(formData.get('phone') ?? '').trim(),
      address: String(formData.get('address') ?? '').trim(),
      city: String(formData.get('city') ?? '').trim(),
      postal_code: String(formData.get('postal_code') ?? '').trim(),
    }

    try {
      const updated = await request<ApiCustomerProfile>('/customer/profile', {
        method: 'PUT',
        body: JSON.stringify(payload),
      })
      setProfile(updated)
      setSaved(true)
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError ? error.message : 'Your profile could not be saved.',
      )
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return <div className="customer-page" role="status">Loading your account profile…</div>
  }
  if (!profile) {
    return (
      <div className="customer-page">
        <CustomerPageTitle title={t('profile')} />
        <p className="customer-action-message--error" role="alert">{errorMessage}</p>
      </div>
    )
  }

  return (
    <div className="customer-page">
      <CustomerPageTitle
        description="These profile details are saved to your authenticated VEYA account."
        title={t('profile')}
      />
      <form className="customer-profile-form" onSubmit={handleSubmit}>
        <div className="customer-profile-form__heading">
          <span><CircleUserRound aria-hidden="true" size={22} /></span>
          <div>
            <h2>Account profile</h2>
            <p>{user?.email}</p>
          </div>
        </div>
        <label>
          <span>{t('fullName')}</span>
          <input autoComplete="name" defaultValue={profile.full_name} name="full_name" required />
        </label>
        <label>
          <span>{t('email')}</span>
          <input autoComplete="email" disabled value={user?.email ?? ''} type="email" />
        </label>
        <label>
          <span>{t('phone')}</span>
          <input autoComplete="tel" defaultValue={profile.phone ?? ''} name="phone" type="tel" />
        </label>
        <label>
          <span>{t('deliveryAddress')}</span>
          <input autoComplete="street-address" defaultValue={profile.address ?? ''} name="address" />
        </label>
        <label>
          <span>{t('cityDistrict')}</span>
          <input autoComplete="address-level2" defaultValue={profile.city ?? ''} name="city" />
        </label>
        <label>
          <span>{t('pinCode')}</span>
          <input autoComplete="postal-code" defaultValue={profile.postal_code ?? ''} name="postal_code" />
        </label>
        <button className="button button--primary" disabled={isSaving} type="submit">
          {isSaving ? 'Saving…' : t('saveProfile')}
        </button>
        {saved && <p className="customer-action-message" role="status">{t('profileSaved')}</p>}
        {errorMessage && <p className="customer-action-message--error" role="alert">{errorMessage}</p>}
      </form>
    </div>
  )
}

export default CustomerProfilePage
