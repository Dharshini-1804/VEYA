import { ArrowRight, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { DemoProduct } from '../types/marketplace'
import { useLanguage } from '../i18n/useLanguage'
import { formatCurrency } from '../utils/formatCurrency'
import { translateCategory } from '../utils/translateCategory'
import DemoBadge from './DemoBadge'

type ProductCardProps = {
  product: DemoProduct
  productBasePath?: string
}

function ProductCard({
  product,
  productBasePath = '/products',
}: ProductCardProps) {
  const { t } = useLanguage()
  const productPath = `${productBasePath}/${product.slug}`

  return (
    <article className="product-card">
      <Link
        aria-label={`${t('viewDetails')}: ${product.name}`}
        className="product-card__media"
        to={productPath}
      >
        <img
          alt={product.name}
          decoding="async"
          height="640"
          loading="lazy"
          src={product.imageUrl}
          width="800"
        />
        <DemoBadge />
      </Link>
      <div className="product-card__body">
        <div className="product-card__category">
          {translateCategory(product.category, t)}
        </div>
        <h3>
          <Link to={productPath}>{product.name}</Link>
        </h3>
        <p className="product-card__farm">
          <MapPin aria-hidden="true" size={14} />
          {product.farmName}
        </p>
        <div className="product-card__bottom">
          <p className="product-card__price">
            <strong>{formatCurrency(product.price)}</strong>
            <span> / {product.unit}</span>
          </p>
          <Link
            aria-label={`${t('viewDetails')}: ${product.name}`}
            className="product-card__arrow"
            to={productPath}
          >
            <ArrowRight aria-hidden="true" size={18} />
          </Link>
        </div>
      </div>
    </article>
  )
}

export default ProductCard
