import { useEffect, useState, type FormEvent } from 'react'
import { CircleUserRound } from 'lucide-react'
import FarmerPageTitle from '../../components/farmer/FarmerPageTitle'
import { useAuth } from '../../context/useAuth'
import { useFarmerStore } from '../../context/useFarmerStore'
import { useLanguage } from '../../i18n/useLanguage'
import { ApiError } from '../../services/apiClient'
import type { ApiFarmerProfile } from '../../services/apiTypes'
import type { FarmerProfile } from '../../types/farmer'

function FarmerProfilePage() {
  const { user } = useAuth()
  return user?.role === 'farmer' ? <LiveFarmerProfilePage /> : <DemoFarmerProfilePage />
}

function DemoFarmerProfilePage() {
  const { store, storageError, updateStore } = useFarmerStore()
  const { t } = useLanguage()
  const [saved, setSaved] = useState(false)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const profile: FarmerProfile = {
      farmName: String(formData.get('farmName') ?? '').trim(),
      ownerName: String(formData.get('ownerName') ?? '').trim(),
      location: String(formData.get('location') ?? '').trim(),
      phone: String(formData.get('phone') ?? '').trim(),
      email: String(formData.get('email') ?? '').trim(),
    }

    setSaved(
      updateStore((current) => ({ ...current, profile })),
    )
  }

  return (
    <div className="farmer-page">
      <FarmerPageTitle
        description="This sample farm profile is saved only in this browser. It is not a verified or public farmer account."
        title="Farm profile"
      />
      <form className="farmer-form" onSubmit={handleSubmit}>
        <div className="farmer-form__grid">
          <label>
            <span>Farm name</span>
            <input
              autoComplete="organization"
              defaultValue={store.profile.farmName}
              maxLength={100}
              name="farmName"
              required
            />
          </label>
          <label>
            <span>{t('farmerName')}</span>
            <input
              autoComplete="name"
              defaultValue={store.profile.ownerName}
              maxLength={100}
              name="ownerName"
              required
            />
          </label>
          <label>
            <span>{t('farmLocation')}</span>
            <input
              autoComplete="address-level2"
              defaultValue={store.profile.location}
              maxLength={100}
              name="location"
              required
            />
          </label>
          <label>
            <span>Phone number</span>
            <input
              autoComplete="tel"
              defaultValue={store.profile.phone}
              name="phone"
              type="tel"
            />
          </label>
          <label>
            <span>Email address</span>
            <input
              autoComplete="email"
              defaultValue={store.profile.email}
              name="email"
              type="email"
            />
          </label>
        </div>
        <div className="farmer-notice">
          <CircleUserRound aria-hidden="true" size={18} />
          Changes stay in your browser and do not create or verify an account.
        </div>
        <button
          className="button button--primary"
          disabled={Boolean(storageError)}
          type="submit"
        >
          {t('saveFarmProfile')}
        </button>
        {saved && <p className="farmer-action-message" role="status">Farm profile saved in this browser.</p>}
        {storageError && <p className="farmer-error" role="alert">{storageError}</p>}
      </form>
    </div>
  )
}

function LiveFarmerProfilePage() {
  const { request, user } = useAuth()
  const { t } = useLanguage()
  const [profile, setProfile] = useState<ApiFarmerProfile | null>(null)
  const [errorMessage, setErrorMessage] = useState('')
  const [saved, setSaved] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    let active = true
    request<ApiFarmerProfile>('/farmer/profile')
      .then((value) => {
        if (active) setProfile(value)
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(
          error instanceof ApiError ? error.message : 'Your farm profile could not be loaded.',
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
      farm_name: String(formData.get('farm_name') ?? '').trim(),
      location: String(formData.get('location') ?? '').trim(),
      phone: String(formData.get('phone') ?? '').trim() || null,
    }
    try {
      const updated = await request<ApiFarmerProfile>('/farmer/profile', {
        method: 'PUT',
        body: JSON.stringify(payload),
      })
      setProfile(updated)
      setSaved(true)
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError ? error.message : 'Your farm profile could not be saved.',
      )
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return <div className="farmer-page" role="status">Loading your farm profile…</div>
  }
  if (!profile) {
    return (
      <div className="farmer-page">
        <FarmerPageTitle title="Farm profile" />
        <p className="farmer-error" role="alert">{errorMessage}</p>
      </div>
    )
  }

  return (
    <div className="farmer-page">
      <FarmerPageTitle
        description="These profile details are saved to your authenticated farmer account."
        title="Farm profile"
      />
      <form className="farmer-form" onSubmit={handleSubmit}>
        <div className="farmer-form__grid">
          <label>
            <span>{t('farmName')}</span>
            <input
              autoComplete="organization"
              defaultValue={profile.farm_name}
              maxLength={120}
              name="farm_name"
              required
            />
          </label>
          <label>
            <span>{t('farmLocation')}</span>
            <input
              autoComplete="address-level2"
              defaultValue={profile.location}
              maxLength={160}
              name="location"
              required
            />
          </label>
          <label>
            <span>{t('phone')}</span>
            <input
              autoComplete="tel"
              defaultValue={profile.phone ?? ''}
              maxLength={30}
              name="phone"
              type="tel"
            />
          </label>
          <label>
            <span>{t('email')}</span>
            <input disabled type="email" value={user?.email ?? ''} />
          </label>
        </div>
        <div className="farmer-notice">
          <CircleUserRound aria-hidden="true" size={18} />
          This farm profile is attached to your verified VEYA login identity; identity verification workflows are not connected.
        </div>
        <button className="button button--primary" disabled={isSaving} type="submit">
          {isSaving ? 'Saving…' : t('saveFarmProfile')}
        </button>
        {saved && <p className="farmer-action-message" role="status">Farm profile saved to your VEYA account.</p>}
        {errorMessage && <p className="farmer-error" role="alert">{errorMessage}</p>}
      </form>
    </div>
  )
}

export default FarmerProfilePage
