import { useEffect, useState } from 'react'
import FarmerPageTitle from '../../components/farmer/FarmerPageTitle'
import { useAuth } from '../../context/useAuth'
import { ApiError } from '../../services/apiClient'
import type { ApiProduct, DemandForecastResult } from '../../services/apiTypes'
import { useFarmerStore } from '../../context/useFarmerStore'
import { getSoldUnitsByProduct } from '../../utils/farmerMetrics'

function DemandForecastPage() {
  const { user } = useAuth()
  return user?.role === 'farmer' ? <LiveDemandForecastPage /> : <DemoDemandForecastPage />
}

function DemoDemandForecastPage() {
  const { store } = useFarmerStore()
  const soldUnits = getSoldUnitsByProduct(store)

  return (
    <div className="farmer-page">
      <FarmerPageTitle
        description="A factual summary of completed sample orders, not a future demand prediction."
        title="Demand overview"
      />
      <div className="farmer-alert" role="note">
        The authenticated backend can forecast from paid, delivered order history when enough data exists. This browser preview is not connected to that service and does not invent future demand numbers.
      </div>
      <section className="farmer-card" style={{ marginTop: '1rem' }}>
        <h2>Completed sample sales by product</h2>
        {store.products.length === 0 ? (
          <p className="farmer-muted">Add products to see a sales summary.</p>
        ) : (
          <div className="farmer-list">
            {store.products.map((product) => (
              <div className="farmer-list-row" key={product.slug}>
                <strong>{product.name}</strong>
                <span>{soldUnits[product.slug] ?? 0} units in completed demo orders</span>
                <span>{product.availableQuantity} currently listed</span>
                <span>
                  {(soldUnits[product.slug] ?? 0) > 0
                    ? 'Sample sales recorded'
                    : 'No completed sample sales'}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

function LiveDemandForecastPage() {
  const { request } = useAuth()
  const [products, setProducts] = useState<ApiProduct[]>([])
  const [selectedProductId, setSelectedProductId] = useState('')
  const [forecast, setForecast] = useState<DemandForecastResult | null>(null)
  const [errorMessage, setErrorMessage] = useState('')
  const [isLoadingProducts, setIsLoadingProducts] = useState(true)
  const [isLoadingForecast, setIsLoadingForecast] = useState(false)

  useEffect(() => {
    let active = true
    request<ApiProduct[]>('/farmer/products')
      .then((items) => {
        if (!active) return
        setProducts(items)
        setSelectedProductId(items[0]?.id ?? '')
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(
          error instanceof ApiError
            ? error.message
            : 'Your products could not be loaded.',
        )
      })
      .finally(() => {
        if (active) setIsLoadingProducts(false)
      })

    return () => {
      active = false
    }
  }, [request])

  async function loadForecast() {
    if (!selectedProductId) return
    setErrorMessage('')
    setForecast(null)
    setIsLoadingForecast(true)
    try {
      const result = await request<DemandForecastResult>(
        `/farmer/ai/demand-forecast?product_id=${encodeURIComponent(selectedProductId)}&forecast_days=7`,
      )
      setForecast(result)
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : 'The demand forecast could not be loaded.',
      )
    } finally {
      setIsLoadingForecast(false)
    }
  }

  return (
    <div className="farmer-page">
      <FarmerPageTitle
        description="Forecast future demand from your paid, delivered order history. VEYA needs at least 14 observed sales days before showing a prediction."
        title="Demand forecast"
      />
      <div className="farmer-alert" role="note">
        Live API analysis. Any recommendation is based only on your recorded VEYA sales; it is not an external market forecast.
      </div>
      <section className="farmer-card" style={{ marginTop: '1rem' }}>
        <h2>Select a product</h2>
        {isLoadingProducts ? (
          <p role="status">Loading your listings…</p>
        ) : products.length === 0 ? (
          <p className="farmer-muted">Add an active listing before requesting a forecast.</p>
        ) : (
          <div className="farmer-form">
            <label>
              <span>Product listing</span>
              <select
                onChange={(event) => {
                  setSelectedProductId(event.target.value)
                  setForecast(null)
                }}
                value={selectedProductId}
              >
                {products.map((product) => (
                  <option key={product.id} value={product.id}>{product.name}</option>
                ))}
              </select>
            </label>
            <button
              className="button button--primary"
              disabled={isLoadingForecast || !selectedProductId}
              onClick={loadForecast}
              type="button"
            >
              {isLoadingForecast ? 'Analysing sales…' : 'Forecast next 7 days'}
            </button>
          </div>
        )}
        {errorMessage && <p className="farmer-error" role="alert">{errorMessage}</p>}
        {forecast && (
          <div aria-live="polite" className="farmer-list" style={{ marginTop: '1.25rem' }}>
            <h3>{forecast.product_name}</h3>
            {forecast.status === 'ready' ? (
              <>
                <p>
                  Estimated total for the next {forecast.forecast_days} days:{' '}
                  <strong>{forecast.predicted_units?.toFixed(1)} units</strong>
                </p>
                <p>{forecast.recommendation}</p>
                {forecast.daily_forecast.map((day) => (
                  <div className="farmer-list-row" key={day.day}>
                    <strong>{day.day}</strong>
                    <span>{day.predicted_units.toFixed(1)} estimated units</span>
                  </div>
                ))}
              </>
            ) : (
              <p>{forecast.recommendation}</p>
            )}
            <p className="farmer-muted">
              {forecast.observed_sale_days} observed sales days from {forecast.history_window_days} days of history. {forecast.methodology}
            </p>
          </div>
        )}
      </section>
    </div>
  )
}

export default DemandForecastPage
