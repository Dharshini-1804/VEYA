import { useEffect, useState } from 'react'
import FarmerPageTitle from '../../components/farmer/FarmerPageTitle'
import { useAuth } from '../../context/useAuth'
import { ApiError } from '../../services/apiClient'
import type { SurplusResult } from '../../services/apiTypes'
import { useFarmerStore } from '../../context/useFarmerStore'
import { getFulfilledOrders } from '../../utils/farmerMetrics'

function SurplusDetectionPage() {
  const { user } = useAuth()
  return user?.role === 'farmer' ? <LiveSurplusDetectionPage /> : <DemoSurplusDetectionPage />
}

function DemoSurplusDetectionPage() {
  const { store } = useFarmerStore()
  const completedOrders = getFulfilledOrders(store)
  const stockSignals = store.products.map((product) => {
    const unitsSold = completedOrders
      .flatMap((order) => order.items)
      .filter((item) => item.productSlug === product.slug)
      .reduce((total, item) => total + item.quantity, 0)
    const weeksOfStock =
      unitsSold > 0 ? product.availableQuantity / unitsSold : null

    return { product, unitsSold, weeksOfStock }
  })

  return (
    <div className="farmer-page">
      <FarmerPageTitle
        description="A simple stock-to-sales check using only this browser's sample product and completed-order data."
        title="Surplus stock check"
      />
      <div className="farmer-alert" role="note">
        This browser-only signal compares sample stock and sample sales. The backend offers a separate stock-coverage heuristic using actual paid, delivered orders; it is not connected to this preview or a spoilage prediction.
      </div>
      <section className="farmer-card" style={{ marginTop: '1rem' }}>
        <h2>Review current inventory</h2>
        {stockSignals.length === 0 ? (
          <p className="farmer-muted">Add products to review sample stock.</p>
        ) : (
          <div className="farmer-list">
            {stockSignals.map(({ product, unitsSold, weeksOfStock }) => {
              const needsReview = weeksOfStock !== null && weeksOfStock >= 3

              return (
                <div className="farmer-list-row" key={product.slug}>
                  <strong>{product.name}</strong>
                  <span>{product.availableQuantity} {product.unit} in sample stock</span>
                  <span>{unitsSold} units in completed sample orders</span>
                  <span className={needsReview ? 'farmer-status' : 'farmer-muted'}>
                    {weeksOfStock === null
                      ? 'Not enough sample sales history'
                      : needsReview
                        ? 'Review stock or consider a promotion'
                        : 'No high-stock signal in this demo'}
                  </span>
                </div>
              )
            })}
          </div>
        )}
        <p className="farmer-muted">
          Rule used: flag when available sample stock is at least three times completed demo sales. This does not account for crop age, season, or external demand.
        </p>
      </section>
    </div>
  )
}

function LiveSurplusDetectionPage() {
  const { request } = useAuth()
  const [result, setResult] = useState<SurplusResult | null>(null)
  const [errorMessage, setErrorMessage] = useState('')
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let active = true
    request<SurplusResult>('/farmer/ai/surplus-detection')
      .then((response) => {
        if (active) setResult(response)
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(
          error instanceof ApiError
            ? error.message
            : 'Your stock review could not be loaded.',
        )
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [request])

  return (
    <div className="farmer-page">
      <FarmerPageTitle
        description="Review current inventory against your paid, delivered order history to identify possible overstock."
        title="Surplus stock check"
      />
      <div className="farmer-alert" role="note">
        Live API stock-coverage heuristic. This does not detect expiry or spoilage and is not a substitute for checking produce freshness.
      </div>
      <section aria-live="polite" className="farmer-card" style={{ marginTop: '1rem' }}>
        <h2>Inventory review</h2>
        {isLoading && <p role="status">Reviewing your stock…</p>}
        {errorMessage && <p className="farmer-error" role="alert">{errorMessage}</p>}
        {result && result.products.length === 0 && (
          <p className="farmer-muted">No active listings are available to review.</p>
        )}
        {result && result.products.length > 0 && (
          <div className="farmer-list">
            {result.products.map((product) => (
              <div className="farmer-list-row" key={product.product_id}>
                <strong>{product.product_name}</strong>
                <span>{product.available_quantity} {product.unit} in stock</span>
                <span>{product.delivered_units_last_30_days} sold in the last 30 days</span>
                <span>
                  {product.coverage_days === null
                    ? 'Coverage estimate unavailable'
                    : `${product.coverage_days.toFixed(1)} days of estimated coverage`}
                </span>
                <span className="farmer-status">
                  {product.risk.replaceAll('_', ' ')}
                  {product.suggested_discount_percent !== null
                    ? ` · consider up to ${product.suggested_discount_percent}% promotion`
                    : ''}
                </span>
                <span>{product.recommendation}</span>
              </div>
            ))}
          </div>
        )}
        {result && <p className="farmer-muted">{result.assessment_basis}</p>}
      </section>
    </div>
  )
}

export default SurplusDetectionPage
