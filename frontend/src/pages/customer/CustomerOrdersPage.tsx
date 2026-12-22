import { useEffect, useState } from 'react'
import { ArrowRight, PackageOpen } from 'lucide-react'
import { Link } from 'react-router-dom'
import CustomerEmptyState from '../../components/customer/CustomerEmptyState'
import CustomerPageTitle from '../../components/customer/CustomerPageTitle'
import { useAuth } from '../../context/useAuth'
import { useCustomerStore } from '../../context/useCustomerStore'
import { useLanguage } from '../../i18n/useLanguage'
import { ApiError } from '../../services/apiClient'
import type { ApiOrder } from '../../services/apiTypes'
import { formatCurrency } from '../../utils/formatCurrency'

const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

function CustomerOrdersPage() {
  const { user } = useAuth()
  return user?.role === 'customer' ? <LiveCustomerOrdersPage /> : <DemoCustomerOrdersPage />
}

function DemoCustomerOrdersPage() {
  const { store } = useCustomerStore()
  const { t } = useLanguage()

  return (
    <div className="customer-page">
      <CustomerPageTitle
        description="Only demo orders created in this browser appear here. No real farmers receive these orders."
        title={t('myOrders')}
      />
      {store.orders.length === 0 ? (
        <CustomerEmptyState
          action={
            <Link className="button button--primary" to="/customer/products">
              {t('continueShopping')} <ArrowRight aria-hidden="true" size={16} />
            </Link>
          }
          description="Place a demo order from checkout to see it in this list. No payment is taken."
          icon={<PackageOpen aria-hidden="true" size={22} />}
          title="No demo orders yet."
        />
      ) : (
        <div className="customer-orders-list">
          {store.orders.map((order) => (
            <article className="customer-order-card" key={order.id}>
              <div className="customer-order-card__top">
                <div>
                  <span className="customer-order-card__label">Demo order</span>
                  <h2>{order.id}</h2>
                  <p>{dateFormatter.format(new Date(order.createdAt))}</p>
                </div>
                <span className="customer-order-status">
                  {t('orderPlaced')}
                </span>
              </div>
              <div className="customer-order-card__items">
                {order.items.map((item) => (
                  <p key={`${order.id}-${item.productSlug}`}>
                    {item.name} · {item.quantity} {item.unit}
                    <span>{item.farmName}</span>
                  </p>
                ))}
              </div>
              <div className="customer-order-card__bottom">
                <strong>
                  {t('subtotal')}: {formatCurrency(order.subtotal)}
                </strong>
                <Link
                  className="text-link"
                  to={`/customer/orders/${order.id}/tracking`}
                >
                  {t('orderTracking')} <ArrowRight aria-hidden="true" size={15} />
                </Link>
              </div>
              <p className="customer-order-card__notice">
                Demo record only · No payment or fulfillment was initiated.
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}

function LiveCustomerOrdersPage() {
  const { request } = useAuth()
  const { t } = useLanguage()
  const [orders, setOrders] = useState<ApiOrder[]>([])
  const [errorMessage, setErrorMessage] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [refreshKey, setRefreshKey] = useState(0)
  const [cancellingId, setCancellingId] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    request<ApiOrder[]>('/orders')
      .then((items) => {
        if (active) setOrders(items)
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(
          error instanceof ApiError ? error.message : 'Your orders could not be loaded.',
        )
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [refreshKey, request])

  async function cancelOrder(orderId: string) {
    setErrorMessage('')
    setCancellingId(orderId)
    try {
      await request<ApiOrder>(`/orders/${orderId}/cancel`, { method: 'POST' })
      setRefreshKey((value) => value + 1)
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError ? error.message : 'The order could not be cancelled.',
      )
    } finally {
      setCancellingId(null)
    }
  }

  return (
    <div className="customer-page">
      <CustomerPageTitle
        description="These order records come from the VEYA API. Payment and fulfillment updates require their respective services."
        title={t('myOrders')}
      />
      {isLoading ? (
        <p role="status">Loading your orders…</p>
      ) : orders.length === 0 ? (
        <CustomerEmptyState
          action={
            <Link className="button button--primary" to="/customer/products">
              {t('continueShopping')} <ArrowRight aria-hidden="true" size={16} />
            </Link>
          }
          description="Live orders created through your account will appear here."
          icon={<PackageOpen aria-hidden="true" size={22} />}
          title="No account orders yet."
        />
      ) : (
        <div className="customer-orders-list">
          {orders.map((order) => (
            <article className="customer-order-card" key={order.id}>
              <div className="customer-order-card__top">
                <div>
                  <span className="customer-order-card__label">VEYA order · {order.payment_status}</span>
                  <h2>{order.id}</h2>
                  <p>{dateFormatter.format(new Date(order.created_at))}</p>
                </div>
                <span className="customer-order-status">{order.status.replaceAll('_', ' ')}</span>
              </div>
              <div className="customer-order-card__items">
                {order.items.map((item) => (
                  <p key={`${order.id}-${item.product_id}`}>
                    {item.product_name} · {item.quantity} {item.unit}
                    <span>{item.farm_name}</span>
                  </p>
                ))}
              </div>
              <div className="customer-order-card__bottom">
                <strong>{t('subtotal')}: {formatCurrency(Number(order.subtotal))}</strong>
                <Link className="text-link" to={`/customer/orders/${order.id}/tracking`}>
                  {t('orderTracking')} <ArrowRight aria-hidden="true" size={15} />
                </Link>
              </div>
              {(order.status === 'awaiting_payment' || order.status === 'placed') && (
                <button
                  className="button button--outline"
                  disabled={cancellingId === order.id}
                  onClick={() => cancelOrder(order.id)}
                  type="button"
                >
                  {cancellingId === order.id ? 'Cancelling…' : 'Cancel order'}
                </button>
              )}
              {order.status === 'awaiting_payment' && (
                <p className="customer-order-card__notice">
                  Payment is not processed. The order is awaiting payment and the farmer has not been notified.
                </p>
              )}
            </article>
          ))}
        </div>
      )}
      {errorMessage && <p className="customer-action-message--error" role="alert">{errorMessage}</p>}
    </div>
  )
}

export default CustomerOrdersPage
