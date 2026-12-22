import { ArrowLeft, MapPin, PackageCheck } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import DemoBadge from '../components/DemoBadge'
import ProductCard from '../components/ProductCard'
import { demoProducts } from '../data/demoCatalog'
import { useLanguage } from '../i18n/useLanguage'
import { formatCurrency } from '../utils/formatCurrency'
import NotFoundPage from './NotFoundPage'

function ProductDetailsPage() {
  const { slug } = useParams()
  const { t } = useLanguage()
  const product = demoProducts.find((item) => item.slug === slug)

  if (!product) {
    return <NotFoundPage />
  }

  const similarProducts = demoProducts
    .filter(
      (item) => item.category === product.category && item.slug !== product.slug,
    )
    .slice(0, 3)

  return (
    <div className="page-content">
      <Link className="back-link" to="/products">
        <ArrowLeft aria-hidden="true" size={16} />
        {t('explore')}
      </Link>
      <div className="product-detail">
        <div className="product-detail__media">
          <img
            alt={product.name}
            decoding="async"
            height="1000"
            src={product.imageUrl}
            width="1200"
          />
          <DemoBadge />
        </div>
        <div className="product-detail__content">
          <p className="eyebrow">{product.category} · Sample listing</p>
          <h1>{product.name}</h1>
          <p className="product-detail__price">
            <strong>{formatCurrency(product.price)}</strong> / {product.unit}
          </p>
          <p className="product-detail__description">{product.description}</p>
          <div className="product-detail__facts">
            <p>
              <MapPin aria-hidden="true" size={18} />
              <span>
                <strong>Demo farm location</strong>
                {product.location}
              </span>
            </p>
            <p>
              <PackageCheck aria-hidden="true" size={18} />
              <span>
                <strong>Sample availability</strong>
                {product.availableQuantity} {product.unit} shown in demo data
              </span>
            </p>
          </div>
          <div className="setup-notice">
            <strong>Demo listing — not available to order.</strong>
            <span>
              Public sample listings cannot be ordered. Sign in to browse active
              VEYA listings and add them to your account cart.
            </span>
          </div>
          <Link className="button button--primary button--large" to="/register/customer">
            {t('joinCustomer')}
          </Link>
        </div>
      </div>

      {similarProducts.length > 0 && (
        <section className="related-products">
          <div className="section-heading">
            <div>
              <p className="eyebrow">More from this category</p>
              <h2>Explore other sample listings</h2>
            </div>
          </div>
          <div className="product-grid">
            {similarProducts.map((item) => (
              <ProductCard key={item.slug} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

export default ProductDetailsPage
