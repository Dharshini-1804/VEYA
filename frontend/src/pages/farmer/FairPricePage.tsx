import { useMemo, useState, type FormEvent } from 'react'
import FarmerPageTitle from '../../components/farmer/FarmerPageTitle'
import { useAuth } from '../../context/useAuth'
import { demoProducts } from '../../data/demoCatalog'
import { ApiError } from '../../services/apiClient'
import type { FairPriceResult } from '../../services/apiTypes'
import { formatCurrency } from '../../utils/formatCurrency'
import type { ProductCategory } from '../../types/marketplace'

type Assumption = 'low' | 'balanced' | 'high'
type SupplyAssumption = 'limited' | 'balanced' | 'plentiful'
type SeasonAssumption = 'in-season' | 'typical' | 'off-season'

const categories: ProductCategory[] = ['Vegetables', 'Fruits', 'Greens']
const supplyFactors: Record<SupplyAssumption, number> = {
  limited: 1.08,
  balanced: 1,
  plentiful: 0.94,
}
const demandFactors: Record<Assumption, number> = {
  low: 0.94,
  balanced: 1,
  high: 1.08,
}
const seasonFactors: Record<SeasonAssumption, number> = {
  'in-season': 0.94,
  typical: 1,
  'off-season': 1.08,
}

function isProductCategory(value: string): value is ProductCategory {
  return categories.some((category) => category === value)
}

function isSupplyAssumption(value: string): value is SupplyAssumption {
  return value === 'limited' || value === 'balanced' || value === 'plentiful'
}

function isAssumption(value: string): value is Assumption {
  return value === 'low' || value === 'balanced' || value === 'high'
}

function isSeasonAssumption(value: string): value is SeasonAssumption {
  return value === 'in-season' || value === 'typical' || value === 'off-season'
}

function FairPricePage() {
  const { user } = useAuth()
  return user?.role === 'farmer' ? <LiveFairPricePage /> : <DemoFairPricePage />
}

function DemoFairPricePage() {
  const [category, setCategory] = useState<ProductCategory>('Vegetables')
  const [supply, setSupply] = useState<SupplyAssumption>('balanced')
  const [demand, setDemand] = useState<Assumption>('balanced')
  const [season, setSeason] = useState<SeasonAssumption>('typical')
  const [unit, setUnit] = useState('kg')
  const categoryProducts = useMemo(
    () => demoProducts.filter((product) => product.category === category),
    [category],
  )
  const availableUnits = [...new Set(categoryProducts.map((product) => product.unit))]
  const selectedUnit = availableUnits.includes(unit)
    ? unit
    : availableUnits[0] ?? unit
  const matchingProducts = categoryProducts.filter(
    (product) => product.unit === selectedUnit,
  )
  const sampleAverage =
    matchingProducts.reduce((total, product) => total + product.price, 0) /
    (matchingProducts.length || 1)
  const suggestedPrice =
    sampleAverage *
    supplyFactors[supply] *
    demandFactors[demand] *
    seasonFactors[season]

  return (
    <div className="farmer-page">
      <FarmerPageTitle
        description="Try a simple pricing scenario. The calculation uses current fictional VEYA sample listing prices and your assumptions only."
        title="Fair price assistant"
      />
      <div className="farmer-alert" role="note">
        Demo estimate only · This browser calculation uses fictional sample listings and assumptions. The authenticated backend price estimate uses VEYA listings and paid completed orders, but this page is not connected to it or to an external live market feed.
      </div>
      <div className="farmer-card-grid" style={{ marginTop: '1rem' }}>
        <form className="farmer-form" onSubmit={(event) => event.preventDefault()}>
          <label>
            <span>Product category</span>
            <select
              onChange={(event) => {
                const next = event.target.value
                if (isProductCategory(next)) {
                  setCategory(next)
                  const nextUnit = demoProducts.find(
                    (product) => product.category === next,
                  )?.unit
                  if (nextUnit) setUnit(nextUnit)
                }
              }}
              value={category}
            >
              {categories.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <label>
            <span>Listing unit</span>
            <select
              onChange={(event) => setUnit(event.target.value)}
              value={selectedUnit}
            >
              {availableUnits.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <label>
            <span>Supply assumption</span>
            <select
              onChange={(event) => {
                if (isSupplyAssumption(event.target.value)) {
                  setSupply(event.target.value)
                }
              }}
              value={supply}
            >
              <option value="limited">Limited supply</option>
              <option value="balanced">Balanced supply</option>
              <option value="plentiful">Plentiful supply</option>
            </select>
          </label>
          <label>
            <span>Demand assumption</span>
            <select
              onChange={(event) => {
                if (isAssumption(event.target.value)) {
                  setDemand(event.target.value)
                }
              }}
              value={demand}
            >
              <option value="low">Low demand</option>
              <option value="balanced">Steady demand</option>
              <option value="high">High demand</option>
            </select>
          </label>
          <label>
            <span>Season assumption</span>
            <select
              onChange={(event) => {
                if (isSeasonAssumption(event.target.value)) {
                  setSeason(event.target.value)
                }
              }}
              value={season}
            >
              <option value="in-season">In-season supply</option>
              <option value="typical">Typical season</option>
              <option value="off-season">Off-season supply</option>
            </select>
          </label>
        </form>
        <section className="farmer-card" aria-live="polite">
          <p className="farmer-status">Sample price reference</p>
          <h2>{category}</h2>
          <p>
            {matchingProducts.length} sample listing
            {matchingProducts.length === 1 ? '' : 's'} used for this category average.
          </p>
          <div className="farmer-stat-card">
            <span className="farmer-stat-card__label">Sample category average</span>
            <strong>{formatCurrency(sampleAverage)}</strong>
          </div>
          <div className="farmer-stat-card" style={{ marginTop: '0.75rem' }}>
            <span className="farmer-stat-card__label">Illustrative range after assumptions (per {selectedUnit})</span>
            <strong>
              {formatCurrency(suggestedPrice * 0.95)} – {formatCurrency(suggestedPrice * 1.05)}
            </strong>
          </div>
          <p>
            No live season, demand, or supply feed is connected. Assumption factors are fixed demo rules and should not be used as a real selling quote.
          </p>
        </section>
      </div>
    </div>
  )
}

function LiveFairPricePage() {
  const { request } = useAuth()
  const [result, setResult] = useState<FairPriceResult | null>(null)
  const [errorMessage, setErrorMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  async function estimate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage('')
    setResult(null)
    setIsLoading(true)
    const formData = new FormData(event.currentTarget)
    const params = new URLSearchParams({
      category_slug: String(formData.get('category') ?? ''),
      unit: String(formData.get('unit') ?? '').trim(),
    })
    const location = String(formData.get('location') ?? '').trim()
    if (location) params.set('location', location)

    try {
      const estimateResult = await request<FairPriceResult>(
        `/farmer/ai/fair-price?${params.toString()}`,
      )
      setResult(estimateResult)
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : 'The estimate could not be loaded.',
      )
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="farmer-page">
      <FarmerPageTitle
        description="A data-backed estimate from VEYA listings and paid, delivered order history. No external market feed is connected."
        title="Fair price assistant"
      />
      <div className="farmer-alert" role="note">
        Live API analysis. If there are too few comparable listings and completed sales, no suggested price is shown.
      </div>
      <div className="farmer-card-grid" style={{ marginTop: '1rem' }}>
        <form className="farmer-form" onSubmit={estimate}>
          <label>
            <span>Product category</span>
            <select defaultValue="vegetables" name="category">
              <option value="vegetables">Vegetables</option>
              <option value="fruits">Fruits</option>
              <option value="greens">Greens</option>
            </select>
          </label>
          <label>
            <span>Listing unit</span>
            <input defaultValue="kg" maxLength={30} name="unit" required />
          </label>
          <label>
            <span>Location (optional)</span>
            <input maxLength={160} name="location" />
          </label>
          <button className="button button--primary" disabled={isLoading} type="submit">
            {isLoading ? 'Checking VEYA data…' : 'Get fair price estimate'}
          </button>
        </form>
        <section aria-live="polite" className="farmer-card">
          {!result && !errorMessage && (
            <p className="farmer-muted">Submit the form to analyse available VEYA data.</p>
          )}
          {errorMessage && <p className="farmer-error" role="alert">{errorMessage}</p>}
          {result && (
            <>
              <p className="farmer-status">
                {result.status === 'ready' ? 'Estimate available' : 'More data needed'}
              </p>
              <h2>{result.category_slug} · per {result.unit}</h2>
              {result.suggested_price !== null ? (
                <div className="farmer-stat-card">
                  <span className="farmer-stat-card__label">Suggested price range</span>
                  <strong>
                    {formatCurrency(Number(result.lower_bound))} –{' '}
                    {formatCurrency(Number(result.upper_bound))}
                  </strong>
                  <span>Suggested centre: {formatCurrency(Number(result.suggested_price))}</span>
                </div>
              ) : (
                <p>No price is shown because the available evidence is insufficient.</p>
              )}
              <p>{result.explanation.join(' ')}</p>
              <p className="farmer-muted">
                {result.listing_comparables} listings · {result.completed_sale_comparables} completed-sale comparisons · Sources: {result.data_sources.join(', ') || 'none'}
              </p>
            </>
          )}
        </section>
      </div>
    </div>
  )
}

export default FairPricePage
