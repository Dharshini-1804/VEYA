import { useEffect, useState } from 'react'
import FarmerPageTitle from '../../components/farmer/FarmerPageTitle'
import { useAuth } from '../../context/useAuth'
import { useFarmerStore } from '../../context/useFarmerStore'
import { useLanguage } from '../../i18n/useLanguage'
import { ApiError } from '../../services/apiClient'
import type { ApiOrder } from '../../services/apiTypes'
import type { FarmerOrderStatus } from '../../types/farmer'
import { formatCurrency } from '../../utils/formatCurrency'
import {
  getNextOrderAction,
  getNextOrderStatus,
  getOrderStatusLabel,
  getOrderTotal,
} from '../../utils/farmerMetrics'

function ManageOrdersPage() {
  const { user } = useAuth()
  return user?.role === 'farmer' ? <LiveManageOrdersPage /> : <DemoManageOrdersPage />
}

function DemoManageOrdersPage() {
  const { store, storageError, updateStore } = useFarmerStore()
  const { t } = useLanguage()
  const [message, setMessage] = useState('')

  function updateOrder(orderId: string, status: FarmerOrderStatus) {
    const saved = updateStore((current) => ({
      ...current,
      orders: current.orders.map((order) =>
        order.id === orderId ? { ...order, status } : order,
      ),
    }))

    setMessage(
      saved
        ? `${orderId} updated to ${getOrderStatusLabel(status).toLowerCase()} in this browser.`
        : 'The sample order could not be updated.',
    )
  }

  return (
    <div className="farmer-page">
      <FarmerPageTitle
        description="These anonymous sample orders are separate from customer demo checkouts. Status changes are saved locally and do not notify anyone."
        title="Manage orders"
      />
      {store.orders.length === 0 ? (
        <div className="farmer-empty">No sample orders are available.</div>
      ) : (
        <div className="farmer-card-grid">
          {store.orders.map((order) => {
            const nextAction = getNextOrderAction(order.status)

            return (
              <article className="farmer-card farmer-order" key={order.id}>
                <div className="farmer-order__heading">
                  <div>
                    <p className="farmer-muted">{order.id} · {new Date(order.createdAt).toLocaleDateString()}</p>
                    <h2>{order.customerLabel}</h2>
                  </div>
                  <span className="farmer-status">{getOrderStatusLabel(order.status)}</span>
                </div>
                <p>Delivery area: {order.deliveryArea}</p>
                <div className="farmer-order__items">
                  {order.items.map((item) => (
                    <span key={item.productSlug}>
                      {item.name} · {item.quantity} {item.unit} × {formatCurrency(item.unitPrice)}
                    </span>
                  ))}
                </div>
                <strong>Sample total: {formatCurrency(getOrderTotal(order))}</strong>
                <div className="farmer-order__actions">
                  {order.status === 'placed' && (
                    <>
                      <button
                        className="button button--primary"
                        disabled={Boolean(storageError)}
                        onClick={() => updateOrder(order.id, 'accepted')}
                        type="button"
                      >
                        {t('acceptOrder')}
                      </button>
                      <button
                        className="button button--secondary"
                        disabled={Boolean(storageError)}
                        onClick={() => updateOrder(order.id, 'rejected')}
                        type="button"
                      >
                        {t('declineOrder')}
                      </button>
                    </>
                  )}
                  {nextAction && (
                    <button
                      className="button button--primary"
                      disabled={Boolean(storageError)}
                      onClick={() => {
                        const nextStatus = getNextOrderStatus(order.status)
                        if (nextStatus) updateOrder(order.id, nextStatus)
                      }}
                      type="button"
                    >
                      {t(
                        order.status === 'accepted'
                          ? 'startPreparing'
                          : order.status === 'preparing'
                            ? 'markReady'
                            : 'markCompleted',
                      )}
                    </button>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}
      {message && <p className="farmer-action-message" role="status">{message}</p>}
      {storageError && <p className="farmer-error" role="alert">{storageError}</p>}
    </div>
  )
}

function LiveManageOrdersPage() {
  const { request } = useAuth()
  const { t } = useLanguage()
  const [orders, setOrders] = useState<ApiOrder[]>([])
  const [message, setMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [savingOrder, setSavingOrder] = useState<string | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    let active = true
    request<ApiOrder[]>('/farmer/orders')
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

  async function updateOrder(order: ApiOrder, status: ApiOrder['status']) {
    setErrorMessage('')
    setMessage('')
    setSavingOrder(order.id)
    try {
      await request<ApiOrder>(`/farmer/orders/${order.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      })
      setMessage(`Order ${order.id} updated to ${status.replaceAll('_', ' ')}.`)
      setRefreshKey((value) => value + 1)
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError ? error.message : 'Order status could not be updated.',
      )
    } finally {
      setSavingOrder(null)
    }
  }

  function getNextStatus(order: ApiOrder): ApiOrder['status'] | null {
    if (order.status === 'accepted') return 'preparing'
    if (order.status === 'preparing') return 'ready'
    if (order.status === 'ready' && order.payment_status === 'paid') return 'delivered'
    return null
  }

  return (
    <div className="farmer-page">
      <FarmerPageTitle
        description="Only orders for your farm are loaded from the VEYA API. Delivery status cannot be set before payment is confirmed."
        title="Manage orders"
      />
      {isLoading ? (
        <p role="status">Loading your account orders…</p>
      ) : orders.length === 0 ? (
        <div className="farmer-empty">No live orders are associated with your account.</div>
      ) : (
        <div className="farmer-card-grid">
          {orders.map((order) => {
            const nextStatus = getNextStatus(order)
            return (
              <article className="farmer-card farmer-order" key={order.id}>
                <div className="farmer-order__heading">
                  <div>
                    <p className="farmer-muted">
                      {order.id} · {new Date(order.created_at).toLocaleDateString()}
                    </p>
                    <h2>Customer order</h2>
                  </div>
                  <span className="farmer-status">{order.status.replaceAll('_', ' ')}</span>
                </div>
                <p>
                  Delivery area: {order.delivery_city} · Payment: {order.payment_status}
                </p>
                <div className="farmer-order__items">
                  {order.items.map((item) => (
                    <span key={item.product_id}>
                      {item.product_name} · {item.quantity} {item.unit} × {formatCurrency(Number(item.unit_price))}
                    </span>
                  ))}
                </div>
                <strong>Order total: {formatCurrency(Number(order.subtotal))}</strong>
                <div className="farmer-order__actions">
                  {order.status === 'placed' && (
                    <>
                      <button
                        className="button button--primary"
                        disabled={savingOrder === order.id}
                        onClick={() => updateOrder(order, 'accepted')}
                        type="button"
                      >
                        {t('acceptOrder')}
                      </button>
                      <button
                        className="button button--secondary"
                        disabled={savingOrder === order.id}
                        onClick={() => updateOrder(order, 'rejected')}
                        type="button"
                      >
                        {t('declineOrder')}
                      </button>
                    </>
                  )}
                  {nextStatus && (
                    <button
                      className="button button--primary"
                      disabled={savingOrder === order.id}
                      onClick={() => updateOrder(order, nextStatus)}
                      type="button"
                    >
                      {nextStatus === 'preparing'
                        ? t('startPreparing')
                        : nextStatus === 'ready'
                          ? t('markReady')
                          : 'Mark delivered'}
                    </button>
                  )}
                </div>
                {order.status === 'awaiting_payment' && (
                  <p className="farmer-alert">
                    Payment is not configured. This order remains awaiting payment; no payment was taken and the farmer was not notified.
                  </p>
                )}
              </article>
            )
          })}
        </div>
      )}
      {message && <p className="farmer-action-message" role="status">{message}</p>}
      {errorMessage && <p className="farmer-error" role="alert">{errorMessage}</p>}
    </div>
  )
}

export default ManageOrdersPage
