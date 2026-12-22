import { useMemo, useState, type FormEvent } from 'react'
import { ArrowRight, MapPin, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import CustomerPageTitle from '../../components/customer/CustomerPageTitle'
import FarmerCard from '../../components/FarmerCard'
import { useAuth } from '../../context/useAuth'
import { demoFarmers } from '../../data/demoCatalog'
import { ApiError } from '../../services/apiClient'
import type { FarmerRecommendationsResult } from '../../services/apiTypes'
import { useLanguage } from '../../i18n/useLanguage'

function NearbyFarmersPage() {
  const { user } = useAuth()
  return user?.role === 'customer'
    ? <LiveNearbyFarmersPage />
    : <DemoNearbyFarmersPage />
}

function DemoNearbyFarmersPage() {
  const [query, setQuery] = useState('')
  const { t } = useLanguage()
  const filteredFarmers = useMemo(() => {
    const searchTerm = query.trim().toLocaleLowerCase()

    return demoFarmers.filter((farmer) =>
      `${farmer.farmName} ${farmer.location} ${farmer.focus}`
        .toLocaleLowerCase()
        .includes(searchTerm),
    )
  }, [query])

  return (
    <div className="customer-page">
      <CustomerPageTitle
        description="Explore fictional sample farms and filter their sample locations. VEYA does not have your location or live distance data in this preview."
        title={t('nearbyFarmers')}
      />
      <label className="customer-search">
        <Search aria-hidden="true" size={18} />
        <span className="sr-only">{t('searchFarmers')}</span>
        <input
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t('searchFarmers')}
          type="search"
          value={query}
        />
      </label>
      <div aria-live="polite" className="customer-results">
        <span>{filteredFarmers.length} demo farms</span>
        <span>
          <MapPin aria-hidden="true" size={14} />
          Sample locations only
        </span>
      </div>
      {filteredFarmers.length > 0 ? (
        <div className="farmer-grid">
          {filteredFarmers.map((farmer) => (
            <div className="customer-farmer-result" key={farmer.slug}>
              <FarmerCard farmer={farmer} />
              <Link
                className="text-link"
                to={`/customer/products?q=${encodeURIComponent(farmer.farmName)}`}
              >
                Browse this farm's listings
                <ArrowRight aria-hidden="true" size={15} />
              </Link>
            </div>
          ))}
        </div>
      ) : (
        <div className="customer-empty-state" role="status">
          <h2>{t('noFarmers')}</h2>
          <button
            className="button button--outline"
            onClick={() => setQuery('')}
            type="button"
          >
            {t('clearSearch')}
          </button>
        </div>
      )}
    </div>
  )
}

function LiveNearbyFarmersPage() {
  const { request } = useAuth()
  const [category, setCategory] = useState('vegetables')
  const [location, setLocation] = useState('')
  const [result, setResult] = useState<FarmerRecommendationsResult | null>(null)
  const [errorMessage, setErrorMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  async function findFarmers(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage('')
    setResult(null)
    setIsLoading(true)
    const params = new URLSearchParams({ category_slug: category })
    if (location.trim()) params.set('location', location.trim())

    try {
      const recommendations = await request<FarmerRecommendationsResult>(
        `/customer/recommendations?${params.toString()}`,
      )
      setResult(recommendations)
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : 'Farmer recommendations could not be loaded.',
      )
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="customer-page">
      <CustomerPageTitle
        description="Find active VEYA listings using category, optional location text, price, stock and ratings where available."
        title="Farmer recommendations"
      />
      <form className="customer-live-form" onSubmit={findFarmers}>
        <label>
          <span>Product category</span>
          <select onChange={(event) => setCategory(event.target.value)} value={category}>
            <option value="vegetables">Vegetables</option>
            <option value="fruits">Fruits</option>
            <option value="greens">Greens</option>
          </select>
        </label>
        <label>
          <span>Location (optional)</span>
          <input
            maxLength={160}
            onChange={(event) => setLocation(event.target.value)}
            placeholder="City or district"
            value={location}
          />
        </label>
        <button className="button button--primary" disabled={isLoading} type="submit">
          {isLoading ? 'Searching listings…' : 'Find farmers'}
        </button>
      </form>
      {errorMessage && <p className="customer-action-message--error" role="alert">{errorMessage}</p>}
      {result && (
        <section aria-live="polite" className="customer-live-results">
          <p className="customer-live-muted">{result.location_basis} · {result.ranking_basis}</p>
          {result.recommendations.length === 0 ? (
            <div className="customer-empty-state" role="status">
              <h2>No matching active listings</h2>
              <p>Try another category or location.</p>
            </div>
          ) : (
            <div className="customer-live-result-list">
              {result.recommendations.map((item) => (
                <article className="customer-live-result" key={`${item.product_id}-${item.farmer_id}`}>
                  <h2>{item.farm_name}</h2>
                  <p>{item.product_name} · {item.location}</p>
                  <p>
                    ₹{Number(item.price).toFixed(2)} / {item.unit} · {item.available_quantity} available
                  </p>
                  <p>
                    {item.average_rating === null
                      ? 'No customer rating yet'
                      : `${item.average_rating.toFixed(1)} / 5 from ${item.review_count} reviews`}
                  </p>
                  <ul>
                    {item.reasons.map((reason) => <li key={reason}>{reason}</li>)}
                  </ul>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  )
}

export default NearbyFarmersPage
