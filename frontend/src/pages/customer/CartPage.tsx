import { useEffect, useState } from 'react'
import { ArrowRight, Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import CustomerEmptyState from '../../components/customer/CustomerEmptyState'
import CustomerPageTitle from '../../components/customer/CustomerPageTitle'
import { useAuth } from '../../context/useAuth'
import { useCustomerStore } from '../../context/useCustomerStore'
import { useLanguage } from '../../i18n/useLanguage'
import { ApiError } from '../../services/apiClient'
import type { ApiCartLine } from '../../services/apiTypes'
import { calculateCartSubtotal, resolveCartLines } from '../../utils/customerCart'
import { formatCurrency } from '../../utils/formatCurrency'

function CartPage() {
  const { user } = useAuth()
  return user?.role === 'customer' ? <LiveCartPage /> : <DemoCartPage />
}

function DemoCartPage() {
  const { store, storageError, updateStore } = useCustomerStore()
  const { t } = useLanguage()
  const navigate = useNavigate()
  const lines = resolveCartLines(store.cart)
  const subtotal = calculateCartSubtotal(lines)
  const hasInvalidCartLine = lines.some(
    ({ item, product }) => !product || item.quantity > product.availableQuantity,
  )

  function updateQuantity(productSlug: string, quantity: number) {
    updateStore((current) => ({
      ...current,
      cart: current.cart.map((item) =>
        item.productSlug === productSlug
          ? { ...item, quantity: Math.max(1, quantity) }
          : item,
      ),
    }))
  }

  function removeItem(productSlug: string) {
    updateStore((current) => ({
      ...current,
      cart: current.cart.filter((item) => item.productSlug !== productSlug),
    }))
  }

  return (
    <div className="customer-page">
      <CustomerPageTitle
        description="Cart changes are saved only in this browser. All displayed prices are demo listing prices."
        title={t('cart')}
      />
      {lines.length === 0 ? (
        <CustomerEmptyState
          action={
            <Link className="button button--primary" to="/customer/products">
              {t('continueShopping')} <ArrowRight aria-hidden="true" size={16} />
            </Link>
          }
          description="Browse demo produce and add an item to try the cart."
          icon={<ShoppingCart aria-hidden="true" size={22} />}
          title={t('emptyCart')}
        />
      ) : (
        <div className="customer-cart-layout">
          <div className="customer-cart-list">
            {lines.map(({ item, product }) => (
              <article className="customer-cart-item" key={item.productSlug}>
                {product ? (
                  <img
                    alt=""
                    decoding="async"
                    height="180"
                    loading="lazy"
                    src={product.imageUrl}
                    width="180"
                  />
                ) : (
                  <div className="customer-cart-item__missing">Unavailable</div>
                )}
                <div className="customer-cart-item__details">
                  <div>
                    <span className="customer-cart-item__farm">
                      {product?.farmName ?? 'Saved demo listing'}
                    </span>
                    <h2>{product?.name ?? 'This sample product is unavailable'}</h2>
                    {product && (
                      <p>
                        {formatCurrency(product.price)} / {product.unit}
                      </p>
                    )}
                  </div>
                  {product ? (
                    <div className="customer-cart-item__controls">
                      <div className="customer-stepper">
                        <button
                          aria-label={`Decrease ${product.name} quantity`}
                          disabled={item.quantity <= 1 || Boolean(storageError)}
                          onClick={() =>
                            updateQuantity(item.productSlug, item.quantity - 1)
                          }
                          type="button"
                        >
                          <Minus aria-hidden="true" size={14} />
                        </button>
                        <output aria-label={`${t('quantity')}: ${item.quantity}`}>
                          {item.quantity}
                        </output>
                        <button
                          aria-label={`Increase ${product.name} quantity`}
                          disabled={
                            item.quantity >= product.availableQuantity ||
                            Boolean(storageError)
                          }
                          onClick={() =>
                            updateQuantity(item.productSlug, item.quantity + 1)
                          }
                          type="button"
                        >
                          <Plus aria-hidden="true" size={14} />
                        </button>
                      </div>
                      <strong>
                        {formatCurrency(product.price * item.quantity)}
                      </strong>
                      <button
                        aria-label={`${t('remove')} ${product.name}`}
                        className="customer-remove-button"
                        disabled={Boolean(storageError)}
                        onClick={() => removeItem(item.productSlug)}
                        type="button"
                      >
                        <Trash2 aria-hidden="true" size={16} />
                        {t('remove')}
                      </button>
                    </div>
                  ) : (
                    <button
                      className="customer-remove-button"
                      disabled={Boolean(storageError)}
                      onClick={() => removeItem(item.productSlug)}
                      type="button"
                    >
                      <Trash2 aria-hidden="true" size={16} />
                      {t('remove')}
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
          <aside className="customer-order-summary">
            <h2>Demo order summary</h2>
            <div>
              <span>{t('subtotal')}</span>
              <strong>{formatCurrency(subtotal)}</strong>
            </div>
            <p>Delivery fees and taxes are not configured in this demo.</p>
            {hasInvalidCartLine && (
              <p className="customer-action-message--error">
                {t('cartAvailabilityError')}
              </p>
            )}
            <button
              className="button button--primary"
              disabled={hasInvalidCartLine || Boolean(storageError)}
              onClick={() => navigate('/customer/checkout')}
              type="button"
            >
              {t('checkout')} <ArrowRight aria-hidden="true" size={16} />
            </button>
            <Link className="customer-order-summary__back" to="/customer/products">
              {t('continueShopping')}
            </Link>
          </aside>
        </div>
      )}
      {storageError && (
        <p className="customer-action-message customer-action-message--error" role="alert">
          {storageError}
        </p>
      )}
    </div>
  )
}

function LiveCartPage() {
  const { request } = useAuth()
  const { t } = useLanguage()
  const [lines, setLines] = useState<ApiCartLine[]>([])
  const [errorMessage, setErrorMessage] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    let active = true
    request<ApiCartLine[]>('/cart')
      .then((items) => {
        if (active) setLines(items)
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(
          error instanceof ApiError ? error.message : 'Your cart could not be loaded.',
        )
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [refreshKey, request])

  async function changeQuantity(productId: string, quantity: number) {
    setErrorMessage('')
    setIsSaving(true)
    try {
      await request<ApiCartLine>(`/cart/items/${productId}`, {
        method: 'PUT',
        body: JSON.stringify({ quantity }),
      })
      setRefreshKey((value) => value + 1)
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError ? error.message : 'The cart could not be updated.',
      )
    } finally {
      setIsSaving(false)
    }
  }

  async function removeItem(productId: string) {
    setErrorMessage('')
    setIsSaving(true)
    try {
      await request<void>(`/cart/items/${productId}`, { method: 'DELETE' })
      setRefreshKey((value) => value + 1)
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError ? error.message : 'The item could not be removed.',
      )
    } finally {
      setIsSaving(false)
    }
  }

  const subtotal = lines.reduce((total, item) => total + Number(item.subtotal), 0)
  const unavailable = lines.some(
    (item) => !item.is_active || item.quantity > item.available_quantity,
  )

  return (
    <div className="customer-page">
      <CustomerPageTitle
        description="This cart is stored by the VEYA API for your account."
        title={t('cart')}
      />
      {isLoading ? (
        <p role="status">Loading your account cart…</p>
      ) : lines.length === 0 ? (
        <CustomerEmptyState
          action={
            <Link className="button button--primary" to="/customer/products">
              {t('continueShopping')} <ArrowRight aria-hidden="true" size={16} />
            </Link>
          }
          description="Browse live listings and add items to your account cart."
          icon={<ShoppingCart aria-hidden="true" size={22} />}
          title="Your account cart is empty."
        />
      ) : (
        <div className="customer-cart-layout">
          <div className="customer-cart-list">
            {lines.map((item) => (
              <article className="customer-cart-item" key={item.product_id}>
                {item.photo_url ? (
                  <img alt="" decoding="async" loading="lazy" src={item.photo_url} />
                ) : (
                  <div className="customer-cart-item__missing">No photo</div>
                )}
                <div className="customer-cart-item__details">
                  <div>
                    <span className="customer-cart-item__farm">VEYA listing</span>
                    <h2>{item.name}</h2>
                    <p>{formatCurrency(Number(item.price))} / {item.unit}</p>
                    {!item.is_active && <p className="customer-action-message--error">This listing is inactive.</p>}
                  </div>
                  <div className="customer-cart-item__controls">
                    <div className="customer-stepper">
                      <button
                        aria-label={`Decrease ${item.name} quantity`}
                        disabled={isSaving || item.quantity <= 1}
                        onClick={() => changeQuantity(item.product_id, item.quantity - 1)}
                        type="button"
                      >
                        <Minus aria-hidden="true" size={14} />
                      </button>
                      <output aria-label={`${t('quantity')}: ${item.quantity}`}>{item.quantity}</output>
                      <button
                        aria-label={`Increase ${item.name} quantity`}
                        disabled={isSaving || item.quantity >= item.available_quantity}
                        onClick={() => changeQuantity(item.product_id, item.quantity + 1)}
                        type="button"
                      >
                        <Plus aria-hidden="true" size={14} />
                      </button>
                    </div>
                    <strong>{formatCurrency(Number(item.subtotal))}</strong>
                    <button
                      className="customer-remove-button"
                      disabled={isSaving}
                      onClick={() => removeItem(item.product_id)}
                      type="button"
                    >
                      <Trash2 aria-hidden="true" size={16} />
                      {t('remove')}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
          <aside className="customer-order-summary">
            <h2>Account cart summary</h2>
            <div>
              <span>{t('subtotal')}</span>
              <strong>{formatCurrency(subtotal)}</strong>
            </div>
            <p>Payment processing is not configured.</p>
            {unavailable && (
              <p className="customer-action-message--error">
                Review inactive items or quantities against current stock before checkout.
              </p>
            )}
            <Link
              aria-disabled={unavailable}
              className={`button button--primary${unavailable ? ' button--disabled' : ''}`}
              onClick={(event) => {
                if (unavailable) event.preventDefault()
              }}
              to="/customer/checkout"
            >
              {t('checkout')} <ArrowRight aria-hidden="true" size={16} />
            </Link>
          </aside>
        </div>
      )}
      {errorMessage && <p className="customer-action-message--error" role="alert">{errorMessage}</p>}
    </div>
  )
}

export default CartPage
