import { useEffect, useState, type FormEvent } from 'react'
import { ArrowLeft, CircleAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import CustomerPageTitle from '../../components/customer/CustomerPageTitle'
import { useAuth } from '../../context/useAuth'
import { useCustomerStore } from '../../context/useCustomerStore'
import { useLanguage } from '../../i18n/useLanguage'
import { ApiError } from '../../services/apiClient'
import type { ApiCartLine, ApiCheckoutResponse } from '../../services/apiTypes'
import type { CustomerProfile, DemoOrder } from '../../types/customer'
import { calculateCartSubtotal, resolveCartLines } from '../../utils/customerCart'
import { formatCurrency } from '../../utils/formatCurrency'

function CheckoutPage() {
  const { user } = useAuth()
  return user?.role === 'customer' ? <LiveCheckoutPage /> : <DemoCheckoutPage />
}

function DemoCheckoutPage() {
  const { store, storageError, updateStore } = useCustomerStore()
  const { t } = useLanguage()
  const [createdOrder, setCreatedOrder] = useState<DemoOrder | null>(null)
  const lines = resolveCartLines(store.cart)
  const subtotal = calculateCartSubtotal(lines)
  const hasInvalidCartLine = lines.some(
    ({ item, product }) => !product || item.quantity > product.availableQuantity,
  )
  const profile = store.profile

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (hasInvalidCartLine || storageError) {
      return
    }

    const formData = new FormData(event.currentTarget)
    const customer: CustomerProfile = {
      name: String(formData.get('name') ?? '').trim(),
      email: String(formData.get('email') ?? '').trim(),
      phone: String(formData.get('phone') ?? '').trim(),
      address: String(formData.get('address') ?? '').trim(),
      city: String(formData.get('city') ?? '').trim(),
      postalCode: String(formData.get('postalCode') ?? '').trim(),
    }
    const order: DemoOrder = {
      id: `demo-${Date.now().toString(36)}`,
      createdAt: new Date().toISOString(),
      status: 'placed',
      items: lines.flatMap(({ item, product }) =>
        product
          ? [
              {
                productSlug: product.slug,
                name: product.name,
                farmName: product.farmName,
                unit: product.unit,
                price: product.price,
                quantity: item.quantity,
              },
            ]
          : [],
      ),
      subtotal,
      deliveryAddress: `${customer.address}, ${customer.city} ${customer.postalCode}`,
      customerName: customer.name,
    }

    const saved = updateStore((current) => ({
      ...current,
      cart: [],
      orders: [order, ...current.orders],
      profile: customer,
    }))

    if (saved) {
      setCreatedOrder(order)
    }
  }

  if (createdOrder) {
    return (
      <div className="customer-page">
        <CustomerPageTitle title={t('demoCheckoutComplete')} />
        <div className="customer-checkout-confirmation" role="status">
          <span className="customer-checkout-confirmation__icon">
            <CircleAlert aria-hidden="true" size={23} />
          </span>
          <h2>{t('demoOrderSaved')}</h2>
          <p>
            {t('orderReference')}: <strong>{createdOrder.id}</strong>
          </p>
          <p>{t('noFarmerNotification')}</p>
          <Link
            className="button button--primary"
            to={`/customer/orders/${createdOrder.id}/tracking`}
          >
            {t('orderTracking')}
          </Link>
        </div>
      </div>
    )
  }

  if (lines.length === 0) {
    return (
      <div className="customer-page">
        <CustomerPageTitle title={t('checkout')} />
        <div className="customer-empty-state">
          <h2>{t('emptyCart')}</h2>
          <Link className="button button--primary" to="/customer/products">
            {t('continueShopping')}
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="customer-page">
      <Link className="customer-back-link" to="/customer/cart">
        <ArrowLeft aria-hidden="true" size={16} />
        {t('cart')}
      </Link>
      <CustomerPageTitle
        description={t('checkoutDescription')}
        title={t('checkout')}
      />
      <div className="customer-checkout-layout">
        <form className="customer-checkout-form" onSubmit={handleSubmit}>
          <h2>{t('deliveryDetails')}</h2>
          <p>{t('checkoutLocalNote')}</p>
          <label>
            <span>{t('fullName')}</span>
            <input
              autoComplete="name"
              defaultValue={profile?.name ?? ''}
              name="name"
              required
            />
          </label>
          <label>
            <span>{t('email')}</span>
            <input
              autoComplete="email"
              defaultValue={profile?.email ?? ''}
              name="email"
              required
              type="email"
            />
          </label>
          <label>
            <span>{t('phone')}</span>
            <input
              autoComplete="tel"
              defaultValue={profile?.phone ?? ''}
              name="phone"
              required
              type="tel"
            />
          </label>
          <label>
            <span>{t('deliveryAddress')}</span>
            <input
              autoComplete="street-address"
              defaultValue={profile?.address ?? ''}
              name="address"
              required
            />
          </label>
          <div className="customer-checkout-form__row">
            <label>
              <span>{t('cityDistrict')}</span>
              <input
                autoComplete="address-level2"
                defaultValue={profile?.city ?? ''}
                name="city"
                required
              />
            </label>
            <label>
              <span>{t('pinCode')}</span>
              <input
                autoComplete="postal-code"
                defaultValue={profile?.postalCode ?? ''}
                inputMode="numeric"
                maxLength={6}
                minLength={6}
                name="postalCode"
                pattern="[0-9]{6}"
                required
              />
            </label>
          </div>
          <div className="setup-notice">
            <CircleAlert aria-hidden="true" size={18} />
            <span>{t('noPayment')}</span>
          </div>
          <button
            className="button button--primary button--large"
            disabled={hasInvalidCartLine || Boolean(storageError)}
            type="submit"
          >
            {t('placeDemoOrder')}
          </button>
          {storageError && (
            <p className="customer-action-message--error" role="alert">
              {storageError}
            </p>
          )}
        </form>

        <aside className="customer-order-summary">
          <h2>{t('sampleOrder')}</h2>
          {lines.map(({ item, product }) => (
            <div className="customer-checkout-summary-line" key={item.productSlug}>
              <span>{product?.name ?? 'Unavailable listing'} × {item.quantity}</span>
              <strong>
                {product
                  ? formatCurrency(product.price * item.quantity)
                  : '—'}
              </strong>
            </div>
          ))}
          <div className="customer-order-summary__total">
            <span>{t('subtotal')}</span>
            <strong>{formatCurrency(subtotal)}</strong>
          </div>
          {hasInvalidCartLine && (
            <p className="customer-action-message--error">
              {t('cartAvailabilityError')}
            </p>
          )}
        </aside>
      </div>
    </div>
  )
}

function LiveCheckoutPage() {
  const { request } = useAuth()
  const { t } = useLanguage()
  const [lines, setLines] = useState<ApiCartLine[]>([])
  const [checkout, setCheckout] = useState<ApiCheckoutResponse | null>(null)
  const [errorMessage, setErrorMessage] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)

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
  }, [request])

  async function submitCheckout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage('')
    setIsSubmitting(true)
    const formData = new FormData(event.currentTarget)
    try {
      const result = await request<ApiCheckoutResponse>('/orders/checkout', {
        method: 'POST',
        body: JSON.stringify({
          address: String(formData.get('address') ?? '').trim(),
          city: String(formData.get('city') ?? '').trim(),
          postal_code: String(formData.get('postalCode') ?? '').trim(),
        }),
      })
      setCheckout(result)
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : 'Checkout could not be completed.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const subtotal = lines.reduce((total, item) => total + Number(item.subtotal), 0)
  const unavailable = lines.some(
    (item) => !item.is_active || item.quantity > item.available_quantity,
  )

  if (checkout) {
    return (
      <div className="customer-page">
        <CustomerPageTitle title="Order created — payment still pending" />
        <div className="customer-checkout-confirmation" role="status">
          <span className="customer-checkout-confirmation__icon">
            <CircleAlert aria-hidden="true" size={23} />
          </span>
          <h2>No payment was taken</h2>
          <p>{checkout.payment_notice}</p>
          {checkout.orders.map((order) => (
            <p key={order.id}>
              Order {order.id} · {order.status.replaceAll('_', ' ')} ·{' '}
              {order.payment_status}
            </p>
          ))}
          <Link className="button button--primary" to="/customer/orders">
            View my orders
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="customer-page">
      <Link className="customer-back-link" to="/customer/cart">
        <ArrowLeft aria-hidden="true" size={16} />
        {t('cart')}
      </Link>
      <CustomerPageTitle
        description="This creates an order record only. Payment processing is not configured."
        title={t('checkout')}
      />
      {isLoading ? (
        <p role="status">Loading your account cart…</p>
      ) : lines.length === 0 ? (
        <div className="customer-empty-state">
          <h2>Your account cart is empty.</h2>
          <Link className="button button--primary" to="/customer/products">
            {t('continueShopping')}
          </Link>
        </div>
      ) : (
        <div className="customer-checkout-layout">
          <form className="customer-checkout-form" onSubmit={submitCheckout}>
            <h2>{t('deliveryDetails')}</h2>
            <p>These details are sent to the VEYA API to create the order record.</p>
            <label>
              <span>{t('deliveryAddress')}</span>
              <input autoComplete="street-address" minLength={4} name="address" required />
            </label>
            <label>
              <span>{t('cityDistrict')}</span>
              <input autoComplete="address-level2" minLength={2} name="city" required />
            </label>
            <label>
              <span>{t('pinCode')}</span>
              <input
                autoComplete="postal-code"
                maxLength={20}
                minLength={4}
                name="postalCode"
                required
              />
            </label>
            <div className="setup-notice" role="note">
              <CircleAlert aria-hidden="true" size={18} />
              <span>Payment is not configured. The order will remain awaiting payment; no payment is taken and no farmer is notified.</span>
            </div>
            {unavailable && (
              <p className="customer-action-message--error" role="alert">
                One or more cart items are unavailable or exceed current stock.
              </p>
            )}
            {errorMessage && <p className="customer-action-message--error" role="alert">{errorMessage}</p>}
            <button
              className="button button--primary button--large"
              disabled={isSubmitting || unavailable}
              type="submit"
            >
              {isSubmitting ? 'Creating order record…' : 'Create order (no payment)'}
            </button>
          </form>
          <aside className="customer-order-summary">
            <h2>Live cart summary</h2>
            {lines.map((item) => (
              <div className="customer-checkout-summary-line" key={item.product_id}>
                <span>{item.name} × {item.quantity}</span>
                <strong>{formatCurrency(Number(item.subtotal))}</strong>
              </div>
            ))}
            <div className="customer-order-summary__total">
              <span>{t('subtotal')}</span>
              <strong>{formatCurrency(subtotal)}</strong>
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}

export default CheckoutPage
