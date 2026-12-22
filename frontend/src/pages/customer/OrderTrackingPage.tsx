import { useEffect, useState, type FormEvent } from 'react'
import { ArrowLeft, CircleCheck, CircleDashed } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import CustomerPageTitle from '../../components/customer/CustomerPageTitle'
import { useAuth } from '../../context/useAuth'
import { useCustomerStore } from '../../context/useCustomerStore'
import { useLanguage } from '../../i18n/useLanguage'
import { ApiError } from '../../services/apiClient'
import type { ApiOrder, ApiReview } from '../../services/apiTypes'
import { formatCurrency } from '../../utils/formatCurrency'

function OrderTrackingPage() {
  const { user } = useAuth()
  return user?.role === 'customer'
    ? <LiveOrderTrackingPage />
    : <DemoOrderTrackingPage />
}

function DemoOrderTrackingPage() {
  const { orderId } = useParams()
  const { store } = useCustomerStore()
  const { t } = useLanguage()
  const order = store.orders.find((item) => item.id === orderId)

  if (!order) {
    return (
      <div className="customer-page">
        <CustomerPageTitle title={t('orderTracking')} />
        <div className="customer-empty-state">
          <h2>Demo order not found.</h2>
          <Link className="button button--primary" to="/customer/orders">
            {t('myOrders')}
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="customer-page">
      <Link className="customer-back-link" to="/customer/orders">
        <ArrowLeft aria-hidden="true" size={16} />
        {t('myOrders')}
      </Link>
      <CustomerPageTitle
        description="This is a local browser record, not a live delivery update."
        title={t('orderTracking')}
      />
      <section className="customer-tracking-card">
        <div className="customer-tracking-card__header">
          <div>
            <span className="customer-order-card__label">Demo order</span>
            <h2>{order.id}</h2>
          </div>
          <span className="customer-order-status">{t('orderPlaced')}</span>
        </div>
        <div className="customer-tracking-timeline">
          <div className="customer-tracking-step customer-tracking-step--current">
            <span><CircleCheck aria-hidden="true" size={20} /></span>
            <div>
              <strong>{t('orderPlaced')}</strong>
              <p>Saved locally on this device.</p>
            </div>
          </div>
          <div className="customer-tracking-step customer-tracking-step--pending">
            <span><CircleDashed aria-hidden="true" size={20} /></span>
            <div>
              <strong>Farmer confirmation and delivery updates</strong>
              <p>Not available until real order and fulfillment services are connected.</p>
            </div>
          </div>
        </div>
        <div className="customer-tracking-summary">
          <p>
            {t('deliveryAddress')}: <strong>{order.deliveryAddress}</strong>
          </p>
          <p>
            {t('subtotal')}: <strong>{formatCurrency(order.subtotal)}</strong>
          </p>
          <p>No payment was processed and no farmer was contacted.</p>
        </div>
      </section>
    </div>
  )
}

function LiveOrderTrackingPage() {
  const { orderId } = useParams()
  const { request } = useAuth()
  const { t } = useLanguage()
  const [order, setOrder] = useState<ApiOrder | null>(null)
  const [errorMessage, setErrorMessage] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [reviewMessages, setReviewMessages] = useState<Record<string, string>>({})

  useEffect(() => {
    let active = true
    request<ApiOrder[]>('/orders')
      .then((orders) => {
        if (!active) return
        setOrder(orders.find((item) => item.id === orderId) ?? null)
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(
          error instanceof ApiError ? error.message : 'Order details could not be loaded.',
        )
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [orderId, request])

  async function submitReview(event: FormEvent<HTMLFormElement>, productId: string) {
    event.preventDefault()
    if (!order) return

    const formData = new FormData(event.currentTarget)
    const rating = Number(formData.get('rating'))
    const comment = String(formData.get('comment') ?? '')
    setReviewMessages((current) => ({ ...current, [productId]: '' }))

    try {
      await request<ApiReview>('/reviews', {
        method: 'POST',
        body: JSON.stringify({
          order_id: order.id,
          product_id: productId,
          rating,
          comment,
        }),
      })
      setReviewMessages((current) => ({
        ...current,
        [productId]: 'Thank you. Your review was saved.',
      }))
    } catch (error) {
      setReviewMessages((current) => ({
        ...current,
        [productId]: error instanceof ApiError
          ? error.message
          : 'Your review could not be saved.',
      }))
    }
  }

  if (isLoading) {
    return <div className="customer-page" role="status">Loading live order…</div>
  }
  if (!order) {
    return (
      <div className="customer-page">
        <CustomerPageTitle title={t('orderTracking')} />
        <div className="customer-empty-state">
          <h2>Order not found.</h2>
          {errorMessage && <p role="alert">{errorMessage}</p>}
          <Link className="button button--primary" to="/customer/orders">{t('myOrders')}</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="customer-page">
      <Link className="customer-back-link" to="/customer/orders">
        <ArrowLeft aria-hidden="true" size={16} />
        {t('myOrders')}
      </Link>
      <CustomerPageTitle
        description="Status is the current record in VEYA. Carrier tracking is not connected."
        title={t('orderTracking')}
      />
      <section className="customer-tracking-card">
        <div className="customer-tracking-card__header">
          <div>
            <span className="customer-order-card__label">VEYA order · {order.payment_status}</span>
            <h2>{order.id}</h2>
          </div>
          <span className="customer-order-status">{order.status.replaceAll('_', ' ')}</span>
        </div>
        <div className="customer-tracking-timeline">
          <div className="customer-tracking-step customer-tracking-step--current">
            <span><CircleCheck aria-hidden="true" size={20} /></span>
            <div>
              <strong>Order record created</strong>
              <p>{new Date(order.created_at).toLocaleString()}</p>
            </div>
          </div>
          <div className="customer-tracking-step customer-tracking-step--pending">
            <span><CircleDashed aria-hidden="true" size={20} /></span>
            <div>
              <strong>Payment and fulfillment</strong>
              <p>
                {order.status === 'awaiting_payment'
                  ? 'Payment is not configured. No payment was taken and the farmer has not been notified.'
                  : 'Carrier tracking is not connected; check the current status above.'}
              </p>
            </div>
          </div>
        </div>
        <div className="customer-tracking-summary">
          <p>
            {t('deliveryAddress')}:{' '}
            <strong>{order.delivery_address}, {order.delivery_city} {order.delivery_postal_code}</strong>
          </p>
          <p>{t('subtotal')}: <strong>{formatCurrency(Number(order.subtotal))}</strong></p>
          <div className="customer-cart-item__details">
            {order.items.map((item) => (
              <div key={item.product_id}>
                <p>{item.product_name} · {item.quantity} {item.unit}</p>
                {order.status === 'delivered' && order.payment_status === 'paid' && (
                  <form
                    className="customer-review-form"
                    onSubmit={(event) => submitReview(event, item.product_id)}
                  >
                    <label>
                      Rating
                      <select defaultValue="5" name="rating">
                        <option value="5">5 — Excellent</option>
                        <option value="4">4 — Good</option>
                        <option value="3">3 — Okay</option>
                        <option value="2">2 — Poor</option>
                        <option value="1">1 — Bad</option>
                      </select>
                    </label>
                    <label>
                      Review (optional)
                      <textarea maxLength={1000} name="comment" rows={3} />
                    </label>
                    <button className="button button--outline" type="submit">
                      Submit review
                    </button>
                    {reviewMessages[item.product_id] && (
                      <p aria-live="polite" role="status">{reviewMessages[item.product_id]}</p>
                    )}
                  </form>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}

export default OrderTrackingPage
