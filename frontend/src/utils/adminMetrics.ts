import type { AdminDemoStore, AdminOrder } from '../types/admin'

export function getAdminOrderTotal(order: AdminOrder) {
  return order.items.reduce(
    (total, item) => total + item.quantity * item.unitPrice,
    0,
  )
}

export function getDeliveredRevenue(store: AdminDemoStore) {
  return store.orders
    .filter((order) => order.status === 'delivered')
    .reduce((total, order) => total + getAdminOrderTotal(order), 0)
}

export function getOpenOrderCount(store: AdminDemoStore) {
  return store.orders.filter(
    (order) => order.status !== 'delivered' && order.status !== 'cancelled',
  ).length
}

export function getAdminOrderStatusLabel(status: AdminOrder['status']) {
  const labels: Record<AdminOrder['status'], string> = {
    placed: 'Placed',
    accepted: 'Accepted',
    preparing: 'Preparing',
    delivered: 'Delivered',
    cancelled: 'Cancelled',
  }

  return labels[status]
}

export function getAdminOrderStatusClass(status: AdminOrder['status']) {
  return status === 'placed' || status === 'cancelled'
    ? 'admin-status admin-status--warning'
    : status === 'delivered'
      ? 'admin-status admin-status--muted'
      : 'admin-status'
}
