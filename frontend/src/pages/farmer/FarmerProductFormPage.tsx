import { useEffect, useState, type FormEvent } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import FarmerPageTitle from '../../components/farmer/FarmerPageTitle'
import { useAuth } from '../../context/useAuth'
import { useFarmerStore } from '../../context/useFarmerStore'
import { useLanguage } from '../../i18n/useLanguage'
import { ApiError } from '../../services/apiClient'
import type { ApiProduct } from '../../services/apiTypes'
import type { FarmerProduct } from '../../types/farmer'
import type { ProductCategory } from '../../types/marketplace'
import { translateCategory } from '../../utils/translateCategory'

const productCategories: ProductCategory[] = ['Vegetables', 'Fruits', 'Greens']

function isProductCategory(value: string): value is ProductCategory {
  return productCategories.some((category) => category === value)
}

function createSlug(value: string) {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function isHttpUrl(value: string) {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

function FarmerProductFormPage() {
  const { user } = useAuth()
  return user?.role === 'farmer'
    ? <LiveFarmerProductFormPage />
    : <DemoFarmerProductFormPage />
}

function DemoFarmerProductFormPage() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const { store, storageError, updateStore } = useFarmerStore()
  const { t } = useLanguage()
  const product = slug
    ? store.products.find((item) => item.slug === slug)
    : undefined
  const [imageDraft, setImageDraft] = useState({
    slug,
    url: product?.imageUrl ?? '',
  })
  const [message, setMessage] = useState('')
  const imageUrl =
    imageDraft.slug === slug ? imageDraft.url : product?.imageUrl ?? ''

  if (slug && !product) {
    return (
      <div className="farmer-page">
        <FarmerPageTitle title="Product not found" />
        <div className="farmer-empty">
          <p>This sample listing is no longer available.</p>
          <Link className="button button--primary" to="/farmer/products">
            Manage products
          </Link>
        </div>
      </div>
    )
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (storageError) return

    const formData = new FormData(event.currentTarget)
    const name = String(formData.get('name') ?? '').trim()
    const category = String(formData.get('category') ?? '')
    const price = Number(formData.get('price'))
    const quantity = Number(formData.get('quantity'))
    const unit = String(formData.get('unit') ?? '').trim()
    const location = String(formData.get('location') ?? '').trim()
    const description = String(formData.get('description') ?? '').trim()
    const nextImageUrl = String(formData.get('imageUrl') ?? '').trim()

    if (
      !name ||
      !isProductCategory(category) ||
      !Number.isFinite(price) ||
      price < 0 ||
      !Number.isInteger(quantity) ||
      quantity < 0 ||
      !unit ||
      !location ||
      !isHttpUrl(nextImageUrl)
    ) {
      setMessage('Check the product details and try again.')
      return
    }

    const nextProduct: FarmerProduct = {
      slug: product?.slug ?? `${createSlug(name) || 'produce'}-${Date.now().toString(36)}`,
      name,
      category,
      price,
      unit,
      availableQuantity: quantity,
      location,
      description,
      imageUrl: nextImageUrl,
    }
    const saved = updateStore((current) => ({
      ...current,
      products: product
        ? current.products.map((item) =>
            item.slug === product.slug ? nextProduct : item,
          )
        : [nextProduct, ...current.products],
    }))

    if (saved) {
      navigate('/farmer/products')
    }
  }

  return (
    <div className="farmer-page">
      <Link className="customer-back-link" to="/farmer/products">
        <ArrowLeft aria-hidden="true" size={16} />
        Manage products
      </Link>
      <FarmerPageTitle
        description="Use a public image URL for this preview. A secure photo upload service is not connected yet."
        title={product ? 'Edit product' : 'Add a product'}
      />
      <form className="farmer-form" key={slug ?? 'new'} onSubmit={handleSubmit}>
        <div className="farmer-form__grid">
          <label>
            <span>{t('productName')}</span>
            <input defaultValue={product?.name ?? ''} maxLength={70} name="name" required />
          </label>
          <label>
            <span>Category</span>
            <select defaultValue={product?.category ?? 'Vegetables'} name="category" required>
              {productCategories.map((category) => (
                <option key={category} value={category}>
                  {translateCategory(category, t)}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>{t('pricePerUnit')}</span>
            <input
              defaultValue={product?.price ?? ''}
              min="0"
              name="price"
              required
              step="0.01"
              type="number"
            />
          </label>
          <label>
            <span>{t('unit')}</span>
            <select defaultValue={product?.unit ?? 'kg'} name="unit" required>
              <option value="kg">Kilogram (kg)</option>
              <option value="bunch">Bunch</option>
              <option value="dozen">Dozen</option>
              <option value="piece">Piece</option>
              <option value="box">Box</option>
            </select>
          </label>
          <label>
            <span>{t('availableQuantity')}</span>
            <input
              defaultValue={product?.availableQuantity ?? 0}
              min="0"
              name="quantity"
              required
              step="1"
              type="number"
            />
          </label>
          <label>
            <span>{t('farmLocation')}</span>
            <input
              defaultValue={product?.location ?? store.profile.location}
              maxLength={80}
              name="location"
              required
            />
          </label>
        </div>
        <label>
          <span>{t('productPhotoUrl')}</span>
          <input
            defaultValue={product?.imageUrl ?? ''}
            name="imageUrl"
            onChange={(event) =>
              setImageDraft({ slug, url: event.target.value })
            }
            placeholder="https://example.com/produce.jpg"
            required
            type="url"
          />
        </label>
        {imageUrl && (
          <img alt="Product preview" className="farmer-image-preview" src={imageUrl} />
        )}
        <label>
          <span>{t('productDescription')}</span>
          <textarea
            defaultValue={product?.description ?? ''}
            maxLength={500}
            name="description"
            placeholder="Describe freshness, harvest timing, or growing practices."
            rows={4}
          />
        </label>
        <div className="farmer-notice">
          This preview saves listing details only in this browser. It does not publish to the customer catalog.
        </div>
        <div className="farmer-order__actions">
          <button
            className="button button--primary"
            disabled={Boolean(storageError)}
            type="submit"
          >
            {product ? t('saveChanges') : t('saveProduct')}
          </button>
          <Link className="button button--secondary" to="/farmer/products">
            {t('cancel')}
          </Link>
        </div>
        {message && <p className="farmer-error" role="alert">{message}</p>}
        {storageError && <p className="farmer-error" role="alert">{storageError}</p>}
      </form>
    </div>
  )
}

function LiveFarmerProductFormPage() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const { request } = useAuth()
  const { t } = useLanguage()
  const [product, setProduct] = useState<ApiProduct | null>(null)
  const [isLoading, setIsLoading] = useState(Boolean(slug))
  const [isSaving, setIsSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [photoUrl, setPhotoUrl] = useState('')

  useEffect(() => {
    if (!slug) return
    let active = true
    request<ApiProduct[]>('/farmer/products')
      .then((products) => {
        if (!active) return
        const found = products.find((item) => item.id === slug)
        if (found) {
          setProduct(found)
          setPhotoUrl(found.photo_url ?? '')
        } else {
          setErrorMessage('Product not found in your active account listings.')
        }
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(
          error instanceof ApiError ? error.message : 'Your product could not be loaded.',
        )
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [request, slug])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage('')
    setIsSaving(true)
    const formData = new FormData(event.currentTarget)
    const payload: Record<string, string | number | null> = {
      name: String(formData.get('name') ?? '').trim(),
      category_slug: String(formData.get('category') ?? ''),
      price: Number(formData.get('price')),
      unit: String(formData.get('unit') ?? '').trim(),
      available_quantity: Number(formData.get('quantity')),
      location: String(formData.get('location') ?? '').trim(),
      description: String(formData.get('description') ?? '').trim(),
      photo_url: photoUrl.trim() || null,
    }

    try {
      await request<ApiProduct>(
        product ? `/products/${product.id}` : '/products',
        {
          method: product ? 'PATCH' : 'POST',
          body: JSON.stringify(payload),
        },
      )
      navigate('/farmer/products')
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError ? error.message : 'The listing could not be saved.',
      )
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return <div className="farmer-page" role="status">Loading your product…</div>
  }
  if (slug && !product) {
    return (
      <div className="farmer-page">
        <FarmerPageTitle title="Product not found" />
        <div className="farmer-empty">
          <p role="alert">{errorMessage}</p>
          <Link className="button button--primary" to="/farmer/products">Manage products</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="farmer-page">
      <Link className="customer-back-link" to="/farmer/products">
        <ArrowLeft aria-hidden="true" size={16} />
        Manage products
      </Link>
      <FarmerPageTitle
        description="This form creates or updates an active listing through the VEYA API. Product photo URLs are optional."
        title={product ? 'Edit live product' : 'Add a live product'}
      />
      <form className="farmer-form" key={slug ?? 'new'} onSubmit={handleSubmit}>
        <div className="farmer-form__grid">
          <label>
            <span>{t('productName')}</span>
            <input defaultValue={product?.name ?? ''} maxLength={120} name="name" required />
          </label>
          <label>
            <span>Category</span>
            <select
              defaultValue={product?.category.slug ?? 'vegetables'}
              name="category"
              required
            >
              <option value="vegetables">Vegetables</option>
              <option value="fruits">Fruits</option>
              <option value="greens">Greens</option>
            </select>
          </label>
          <label>
            <span>{t('pricePerUnit')}</span>
            <input
              defaultValue={product?.price ?? ''}
              min="0.01"
              name="price"
              required
              step="0.01"
              type="number"
            />
          </label>
          <label>
            <span>{t('unit')}</span>
            <select defaultValue={product?.unit ?? 'kg'} name="unit" required>
              <option value="kg">Kilogram (kg)</option>
              <option value="bunch">Bunch</option>
              <option value="dozen">Dozen</option>
              <option value="piece">Piece</option>
              <option value="box">Box</option>
            </select>
          </label>
          <label>
            <span>{t('availableQuantity')}</span>
            <input
              defaultValue={product?.available_quantity ?? 0}
              min="0"
              name="quantity"
              required
              step="1"
              type="number"
            />
          </label>
          <label>
            <span>{t('farmLocation')}</span>
            <input
              defaultValue={product?.location ?? ''}
              maxLength={160}
              name="location"
              required
            />
          </label>
        </div>
        <label>
          <span>{t('productPhotoUrl')}</span>
          <input
            maxLength={2048}
            onChange={(event) => setPhotoUrl(event.target.value)}
            placeholder="https://example.com/produce.jpg (optional)"
            type="url"
            value={photoUrl}
          />
        </label>
        {photoUrl && (
          <img alt="Product preview" className="farmer-image-preview" src={photoUrl} />
        )}
        <label>
          <span>{t('productDescription')}</span>
          <textarea
            defaultValue={product?.description ?? ''}
            maxLength={1000}
            name="description"
            rows={4}
          />
        </label>
        <div className="farmer-notice">
          Live listings are visible in the API catalog when active. Only enter image URLs that you have permission to use.
        </div>
        <div className="farmer-order__actions">
          <button className="button button--primary" disabled={isSaving} type="submit">
            {isSaving ? 'Saving…' : product ? t('saveChanges') : t('saveProduct')}
          </button>
          <Link className="button button--secondary" to="/farmer/products">{t('cancel')}</Link>
        </div>
        {errorMessage && <p className="farmer-error" role="alert">{errorMessage}</p>}
      </form>
    </div>
  )
}

export default FarmerProductFormPage
