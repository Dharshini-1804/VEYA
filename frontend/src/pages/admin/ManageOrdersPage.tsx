import { useEffect, useMemo, useState, type FormEvent } from 'react'
import AdminPageTitle from '../../components/admin/AdminPageTitle'
import { useAuth } from '../../context/useAuth'
import { useAdminStore } from '../../context/useAdminStore'
import { useLanguage } from '../../i18n/useLanguage'
import { ApiError } from '../../services/apiClient'
import type { ApiOrder } from '../../services/apiTypes'
import type { AdminOrderStatus } from '../../types/admin'
import { formatCurrency } from '../../utils/formatCurrency'
import {
  getAdminOrderStatusClass,
  getAdminOrderStatusLabel,
  getAdminOrderTotal,
} from '../../utils/adminMetrics'

const orderStatuses: AdminOrderStatus[] = [
  'placed',
  'accepted',
  'preparing',
  'delivered',
  'cancelled',
]

function isOrderStatus(value: string): value is AdminOrderStatus {
  return orderStatuses.some((status) => status === value)
}

function ManageOrdersPage() {
  const { user } = useAuth()
  return user?.role === 'admin'
    ? <LiveAdminManageOrdersPage />
    : <DemoAdminManageOrdersPage />
}

function DemoAdminManageOrdersPage() {
  const { store, storageError, updateStore } = useAdminStore()
  const { t } = useLanguage()
  const [query, setQuery] = useState('')
  const [message, setMessage] = useState('')
  const orders = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    return store.orders.filter((order) =>
      `${order.id} ${order.customerLabel} ${order.farmerLabel} ${order.deliveryArea}`
        .toLowerCase()
        .includes(normalizedQuery),
    )
  }, [query, store.orders])

  function saveStatus(event: FormEvent<HTMLFormElement>, orderId: string) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const status = String(formData.get('status') ?? '')
    if (!isOrderStatus(status)) {
      setMessage('Choose a valid sample order status.')
      return
    }

    const saved = updateStore((current) => ({
      ...current,
      orders: current.orders.map((order) =>
        order.id === orderId ? { ...order, status } : order,
      ),
    }))
    setMessage(saved ? 'Sample order status saved in this browser.' : 'Status was not saved.')
  }

  const orderStatusLabels: Record<AdminOrderStatus, string> = {
    placed: t('placedStatus'),
    accepted: t('acceptedStatus'),
    preparing: t('preparingStatus'),
    delivered: t('deliveredStatus'),
    cancelled: t('cancelledStatus'),
  }

  return (
    <div className="admin-page">
      <AdminPageTitle
        description="Inspect anonymous sample orders and adjust their preview status. No customer, farmer, delivery provider, or payment service is contacted."
        title="Manage demo orders"
      />
      <div className="admin-toolbar">
        <input
          aria-label="Search sample orders"
          className="admin-search"
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search order ID, demo label, or area"
          type="search"
          value={query}
        />
        <span className="admin-muted">{orders.length} matching sample orders</span>
      </div>
      {orders.length === 0 ? (
        <div className="admin-empty">No sample orders match this search.</div>
      ) : (
        <div className="admin-grid">
          {orders.map((order) => (
            <article className="admin-card" key={order.id}>
              <div className="admin-order-heading">
                <div>
                  <h2>{order.id}</h2>
                  <p>{new Date(order.createdAt).toLocaleDateString()}</p>
                </div>
                <span className={getAdminOrderStatusClass(order.status)}>
                  {getAdminOrderStatusLabel(order.status)}
                </span>
              </div>
              <p>{order.customerLabel} → {order.farmerLabel}</p>
              <p>Delivery area: {order.deliveryArea}</p>
              <ul className="admin-order-items">
                {order.items.map((item, index) => (
                  <li key={`${item.productName}-${index}`}>
                    {item.productName} · {item.quantity} {item.unit} × {formatCurrency(item.unitPrice)}
                  </li>
                ))}
              </ul>
              <strong>Sample total: {formatCurrency(getAdminOrderTotal(order))}</strong>
              <form
                className="admin-order-status-form"
                onSubmit={(event) => saveStatus(event, order.id)}
              >
                <label>
                  <span className="sr-only">Status for {order.id}</span>
                  <select defaultValue={order.status} name="status">
                    {orderStatuses.map((status) => (
                      <option key={status} value={status}>{orderStatusLabels[status]}</option>
                    ))}
                  </select>
                </label>
                <button
                  className="button button--secondary"
                  disabled={Boolean(storageError)}
                  type="submit"
                >
                  {t('saveOrderStatus')}
                </button>
              </form>
            </article>
          ))}
        </div>
      )}
      {message && <p className="admin-message" role="status">{message}</p>}
      {storageError && <p className="farmer-error" role="alert">{storageError}</p>}
    </div>
  )
}

function LiveAdminManageOrdersPage() {
  const { request } = useAuth()
  const { t } = useLanguage()
  const [orders, setOrders] = useState<ApiOrder[]>([])
  const [query, setQuery] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [savingOrder, setSavingOrder] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    request<ApiOrder[]>('/admin/orders')
      .then((items) => {
        if (active) setOrders(items)
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(
          error instanceof ApiError ? error.message : 'Orders could not be loaded.',
        )
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [request])

  const filteredOrders = useMemo(() => {
    const term = query.trim().toLowerCase()
    return orders.filter((order) =>
      `${order.id} ${order.farmer_id} ${order.delivery_city} ${order.status}`
        .toLowerCase()
        .includes(term),
    )
  }, [orders, query])

  function availableTransitions(order: ApiOrder): ApiOrder['status'][] {
    if (order.status === 'awaiting_payment') return ['cancelled']
    if (order.status === 'placed') return ['accepted', 'rejected', 'cancelled']
    if (order.status === 'accepted') return ['preparing', 'cancelled']
    if (order.status === 'preparing') return ['ready']
    if (order.status === 'ready' && order.payment_status === 'paid') return ['delivered']
    return []
  }

  async function saveStatus(event: FormEvent<HTMLFormElement>, order: ApiOrder) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const selectedStatus = String(formData.get('status') ?? '')
    const status = availableTransitions(order).find(
      (candidate) => candidate === selectedStatus,
    )
    if (!status) {
      setErrorMessage('That order status transition is not available.')
      return
    }
    setErrorMessage('')
    setSavingOrder(order.id)
    try {
      const updated = await request<ApiOrder>(`/admin/orders/${order.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      })
      setOrders((current) =>
        current.map((item) => item.id === updated.id ? updated : item),
      )
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError ? error.message : 'Order status could not be saved.',
      )
    } finally {
      setSavingOrder(null)
    }
  }

  const statusLabel = (status: ApiOrder['status']) => {
    const keyByStatus: Record<ApiOrder['status'], string> = {
      awaiting_payment: 'Awaiting payment',
      placed: t('placedStatus'),
      accepted: t('acceptedStatus'),
      preparing: t('preparingStatus'),
      ready: 'Ready',
      delivered: t('deliveredStatus'),
      rejected: 'Rejected',
      cancelled: t('cancelledStatus'),
    }
    return keyByStatus[status]
  }

  return (
    <div className="admin-page">
      <AdminPageTitle
        description="Live orders from the protected admin API. Only backend-allowed status transitions are offered."
        title="Manage orders"
      />
      <div className="admin-toolbar">
        <input
          aria-label="Search orders"
          className="admin-search"
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search order ID, farmer ID, or city"
          type="search"
          value={query}
        />
        <span className="admin-muted">{filteredOrders.length} matching orders</span>
      </div>
      {isLoading && <p role="status">Loading live orders…</p>}
      {errorMessage && <p className="farmer-error" role="alert">{errorMessage}</p>}
      {!isLoading && !errorMessage && filteredOrders.length === 0 && (
        <div className="admin-empty">No live orders match this search.</div>
      )}
      {filteredOrders.length > 0 && (
        <div className="admin-grid">
          {filteredOrders.map((order) => {
            const transitions = availableTransitions(order)
            return (
              <article className="admin-card" key={order.id}>
                <div className="admin-order-heading">
                  <div>
                    <h2>{order.id}</h2>
                    <p>{new Date(order.created_at).toLocaleDateString()}</p>
                  </div>
                  <span className="admin-status">{statusLabel(order.status)}</span>
                </div>
                <p>Farmer account: {order.farmer_id}</p>
                <p>Delivery area: {order.delivery_city} · Payment: {order.payment_status}</p>
                <ul className="admin-order-items">
                  {order.items.map((item) => (
                    <li key={item.product_id}>
                      {item.product_name} · {item.quantity} {item.unit} × {formatCurrency(Number(item.unit_price))}
                    </li>
                  ))}
                </ul>
                <strong>Order total: {formatCurrency(Number(order.subtotal))}</strong>
                {order.status === 'awaiting_payment' && (
                  <p className="admin-notice">
                    Payment is not configured. This order remains unpaid; no payment was taken and no farmer was notified.
                  </p>
                )}
                {transitions.length > 0 && (
                  <form
                    className="admin-order-status-form"
                    onSubmit={(event) => saveStatus(event, order)}
                  >
                    <label>
                      <span className="sr-only">Next status for {order.id}</span>
                      <select defaultValue={transitions[0]} name="status">
                        {transitions.map((status) => (
                          <option key={status} value={status}>{statusLabel(status)}</option>
                        ))}
                      </select>
                    </label>
                    <button className="button button--secondary" disabled={savingOrder === order.id} type="submit">
                      {savingOrder === order.id ? 'Saving…' : t('saveOrderStatus')}
                    </button>
                  </form>
                )}
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default ManageOrdersPage
