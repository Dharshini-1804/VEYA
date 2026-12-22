import { useEffect, useState } from 'react'
import { ArrowUpRight, Carrot, Leaf, Salad } from 'lucide-react'
import { Link } from 'react-router-dom'
import CustomerPageTitle from '../../components/customer/CustomerPageTitle'
import { useAuth } from '../../context/useAuth'
import { categories, demoProducts } from '../../data/demoCatalog'
import { ApiError } from '../../services/apiClient'
import type { ApiCategory, ApiProduct } from '../../services/apiTypes'
import { translateCategory } from '../../utils/translateCategory'
import { useLanguage } from '../../i18n/useLanguage'

const categoryVisuals = {
  Vegetables: {
    icon: Carrot,
    image:
      'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=960&q=74',
  },
  Fruits: {
    icon: Salad,
    image:
      'https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=960&q=74',
  },
  Greens: {
    icon: Leaf,
    image:
      'https://images.unsplash.com/photo-1576045057995-568f588f82fb?auto=format&fit=crop&w=960&q=74',
  },
}

function CustomerCategoriesPage() {
  const { user } = useAuth()
  return user?.role === 'customer'
    ? <LiveCustomerCategoriesPage />
    : <DemoCustomerCategoriesPage />
}

function DemoCustomerCategoriesPage() {
  const { t } = useLanguage()

  return (
    <div className="customer-page">
      <CustomerPageTitle
        description="Choose a category to see matching demo listings. All items and prices are sample data."
        title={t('categories')}
      />
      <div className="customer-category-grid">
        {categories.map((category) => {
          const visual = categoryVisuals[category]
          const Icon = visual.icon
          const count = demoProducts.filter(
            (product) => product.category === category,
          ).length

          return (
            <Link
              className="customer-category-card"
              key={category}
              to={`/customer/products?category=${encodeURIComponent(category)}`}
            >
              <img alt="" decoding="async" loading="lazy" src={visual.image} />
              <span className="customer-category-card__shade" />
              <span className="customer-category-card__icon">
                <Icon aria-hidden="true" size={21} />
              </span>
              <span className="customer-category-card__content">
                <strong>{translateCategory(category, t)}</strong>
                <small>
                  {count} sample {count === 1 ? 'listing' : 'listings'}
                </small>
              </span>
              <ArrowUpRight
                aria-hidden="true"
                className="customer-category-card__arrow"
                size={20}
              />
            </Link>
          )
        })}
      </div>
    </div>
  )
}

function LiveCustomerCategoriesPage() {
  const { request } = useAuth()
  const { t } = useLanguage()
  const [liveCategories, setLiveCategories] = useState<ApiCategory[]>([])
  const [products, setProducts] = useState<ApiProduct[]>([])
  const [errorMessage, setErrorMessage] = useState('')
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let active = true
    Promise.all([
      request<ApiCategory[]>('/categories'),
      request<ApiProduct[]>('/products?limit=100'),
    ])
      .then(([categoryRows, listings]) => {
        if (!active) return
        setLiveCategories(categoryRows)
        setProducts(listings)
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(
          error instanceof ApiError
            ? error.message
            : 'Live categories could not be loaded.',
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
    <div className="customer-page">
      <CustomerPageTitle
        description="Categories and listing counts are loaded from the VEYA API."
        title={t('categories')}
      />
      {isLoading && <p role="status">Loading live categories…</p>}
      {errorMessage && <p className="customer-action-message--error" role="alert">{errorMessage}</p>}
      <div className="customer-category-grid">
        {liveCategories.map((category) => {
          const visual = categoryVisuals[category.name]
          const Icon = visual.icon
          const count = products.filter((product) => product.category.slug === category.slug).length
          return (
            <Link
              className="customer-category-card"
              key={category.id}
              to={`/customer/products?category=${encodeURIComponent(category.slug)}`}
            >
              <img alt="" decoding="async" loading="lazy" src={visual.image} />
              <span className="customer-category-card__shade" />
              <span className="customer-category-card__icon"><Icon aria-hidden="true" size={21} /></span>
              <span className="customer-category-card__content">
                <strong>{translateCategory(category.name, t)}</strong>
                <small>{count} live {count === 1 ? 'listing' : 'listings'}</small>
              </span>
              <ArrowUpRight
                aria-hidden="true"
                className="customer-category-card__arrow"
                size={20}
              />
            </Link>
          )
        })}
      </div>
    </div>
  )
}

export default CustomerCategoriesPage
