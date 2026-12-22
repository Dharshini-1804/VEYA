import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, SlidersHorizontal } from 'lucide-react'
import PageIntro from '../components/PageIntro'
import ProductCard from '../components/ProductCard'
import { categories, demoProducts } from '../data/demoCatalog'
import { useLanguage } from '../i18n/useLanguage'
import { formatCurrency } from '../utils/formatCurrency'
import { translateCategory } from '../utils/translateCategory'

type ExploreProductsPageProps = {
  productBasePath?: string
}

function ExploreProductsPage({
  productBasePath = '/products',
}: ExploreProductsPageProps) {
  const [searchParams] = useSearchParams()
  const initialQuery = searchParams.get('q') ?? ''
  const initialCategory =
    categories.find((item) => item === searchParams.get('category')) ?? 'all'
  const [query, setQuery] = useState(initialQuery)
  const [category, setCategory] = useState(initialCategory)
  const [maxPrice, setMaxPrice] = useState(300)
  const { t } = useLanguage()

  const filteredProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase()

    return demoProducts.filter((product) => {
      const matchesQuery =
        normalizedQuery.length === 0 ||
        `${product.name} ${product.farmName} ${product.location}`
          .toLocaleLowerCase()
          .includes(normalizedQuery)
      const matchesCategory =
        category === 'all' || product.category === category

      return matchesQuery && matchesCategory && product.price <= maxPrice
    })
  }, [category, maxPrice, query])

  return (
    <div className="page-content">
      <PageIntro
        description="Browse a sample of the produce experience VEYA is building. Listings, prices, and availability are demonstration data, not live offers."
        eyebrow="The local harvest"
        title="Fresh picks, closer to home."
      />

      <section aria-label="Search and filter demo products" className="catalog-tools">
        <label className="search-field">
          <Search aria-hidden="true" size={19} />
          <span className="sr-only">{t('searchProducts')}</span>
          <input
            onChange={(event) => setQuery(event.target.value)}
            placeholder={`${t('searchProducts')}...`}
            type="search"
            value={query}
          />
        </label>
        <label className="filter-field">
          <span className="filter-field__label">
            <SlidersHorizontal aria-hidden="true" size={15} />
            {t('categoryLabel')}
          </span>
          <select
            onChange={(event) => setCategory(event.target.value)}
            value={category}
          >
            <option value="all">{t('allCategories')}</option>
            {categories.map((item) => (
              <option key={item} value={item}>
                {translateCategory(item, t)}
              </option>
            ))}
          </select>
        </label>
        <label className="price-filter">
          <span>
            {t('maximumPrice')}: <strong>{formatCurrency(maxPrice)}</strong>
          </span>
          <input
            max="300"
            min="25"
            onChange={(event) => setMaxPrice(Number(event.target.value))}
            step="5"
            type="range"
            value={maxPrice}
          />
        </label>
      </section>

      <div aria-live="polite" className="catalog-results">
        <p>
          {filteredProducts.length} sample{' '}
          {filteredProducts.length === 1 ? 'listing' : 'listings'}
        </p>
        <span className="demo-badge">{t('demoData')}</span>
      </div>

      {filteredProducts.length > 0 ? (
        <div className="product-grid product-grid--catalog">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.slug}
              product={product}
              productBasePath={productBasePath}
            />
          ))}
        </div>
      ) : (
        <div className="empty-state" role="status">
          <span className="empty-state__icon">
            <Search aria-hidden="true" size={22} />
          </span>
          <h2>{t('noProducts')}</h2>
          <p>Try a different search, category, or maximum price.</p>
          <button
            className="button button--outline"
            onClick={() => {
              setQuery('')
              setCategory('all')
              setMaxPrice(300)
            }}
            type="button"
          >
            {t('clearFilters')}
          </button>
        </div>
      )}
    </div>
  )
}

export default ExploreProductsPage
