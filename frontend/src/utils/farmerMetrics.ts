import type { FarmerDemoStore, FarmerOrder } from '../types/farmer'

export function getOrderTotal(order: FarmerOrder) {
  return order.items.reduce(
    (total, item) => total + item.quantity * item.unitPrice,
    0,
  )
}

export function getFulfilledOrders(store: FarmerDemoStore) {
  return store.orders.filter((order) => order.status === 'fulfilled')
}

export function getRevenue(store: FarmerDemoStore) {
  return getFulfilledOrders(store).reduce(
    (total, order) => total + getOrderTotal(order),
    0,
  )
}

export function getSoldUnitsByProduct(store: FarmerDemoStore) {
  return getFulfilledOrders(store).reduce<Record<string, number>>(
    (totals, order) => {
      for (const item of order.items) {
        totals[item.productSlug] =
          (totals[item.productSlug] ?? 0) + item.quantity
      }

      return totals
    },
    {},
  )
}

export function getOrderStatusLabel(status: FarmerOrder['status']) {
  const labels: Record<FarmerOrder['status'], string> = {
    placed: 'Needs review',
    accepted: 'Accepted',
    preparing: 'Preparing',
    ready: 'Ready for collection',
    fulfilled: 'Completed',
    rejected: 'Declined',
  }

  return labels[status]
}

export function getNextOrderAction(status: FarmerOrder['status']) {
  const actions: Partial<Record<FarmerOrder['status'], string>> = {
    accepted: 'Start preparing',
    preparing: 'Mark ready',
    ready: 'Mark completed',
  }

  return actions[status]
}

export function getNextOrderStatus(
  status: FarmerOrder['status'],
): FarmerOrder['status'] | null {
  const statuses: Partial<
    Record<FarmerOrder['status'], FarmerOrder['status']>
  > = {
    accepted: 'preparing',
    preparing: 'ready',
    ready: 'fulfilled',
  }

  return statuses[status] ?? null
}
