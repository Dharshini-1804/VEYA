import type {
  CartItem,
  CustomerDemoStore,
  CustomerProfile,
  DemoOrder,
  DemoOrderItem,
  DemoOrderStatus,
} from '../types/customer'

const storageKey = 'veya.customer-demo.v1'
const orderStatuses: DemoOrderStatus[] = [
  'placed',
  'accepted',
  'preparing',
  'ready',
  'delivered',
  'cancelled',
]

export class CustomerStoreError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'CustomerStoreError'
  }
}

export function createEmptyCustomerStore(): CustomerDemoStore {
  return {
    version: 1,
    cart: [],
    wishlist: [],
    orders: [],
    profile: null,
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isCartItem(value: unknown): value is CartItem {
  return (
    isRecord(value) &&
    typeof value.productSlug === 'string' &&
    Number.isInteger(value.quantity) &&
    Number(value.quantity) > 0
  )
}

function isCustomerProfile(value: unknown): value is CustomerProfile {
  return (
    isRecord(value) &&
    typeof value.name === 'string' &&
    typeof value.email === 'string' &&
    typeof value.phone === 'string' &&
    typeof value.address === 'string' &&
    typeof value.city === 'string' &&
    typeof value.postalCode === 'string'
  )
}

function isDemoOrderItem(value: unknown): value is DemoOrderItem {
  return (
    isRecord(value) &&
    typeof value.productSlug === 'string' &&
    typeof value.name === 'string' &&
    typeof value.farmName === 'string' &&
    typeof value.unit === 'string' &&
    typeof value.price === 'number' &&
    Number.isFinite(value.price) &&
    Number(value.price) >= 0 &&
    Number.isInteger(value.quantity) &&
    Number(value.quantity) > 0
  )
}

function isDemoOrder(value: unknown): value is DemoOrder {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.createdAt === 'string' &&
    !Number.isNaN(Date.parse(value.createdAt)) &&
    typeof value.status === 'string' &&
    orderStatuses.some((status) => status === value.status) &&
    Array.isArray(value.items) &&
    value.items.every(isDemoOrderItem) &&
    typeof value.subtotal === 'number' &&
    Number.isFinite(value.subtotal) &&
    value.subtotal >= 0 &&
    typeof value.deliveryAddress === 'string' &&
    typeof value.customerName === 'string'
  )
}

function isCustomerDemoStore(value: unknown): value is CustomerDemoStore {
  return (
    isRecord(value) &&
    value.version === 1 &&
    Array.isArray(value.cart) &&
    value.cart.every(isCartItem) &&
    Array.isArray(value.wishlist) &&
    value.wishlist.every((slug) => typeof slug === 'string') &&
    Array.isArray(value.orders) &&
    value.orders.every(isDemoOrder) &&
    (value.profile === null || isCustomerProfile(value.profile))
  )
}

export function readCustomerStore(): CustomerDemoStore {
  let serialized: string | null

  try {
    serialized = window.localStorage.getItem(storageKey)
  } catch (error) {
    if (error instanceof DOMException) {
      throw new CustomerStoreError(
        'Browser storage is unavailable. Enable local storage to use the customer demo.',
      )
    }

    throw error
  }

  if (serialized === null) {
    return createEmptyCustomerStore()
  }

  let parsed: unknown

  try {
    parsed = JSON.parse(serialized)
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new CustomerStoreError(
        'Saved customer demo data is invalid. Clear the VEYA demo storage to continue.',
      )
    }

    throw error
  }

  if (!isCustomerDemoStore(parsed)) {
    throw new CustomerStoreError(
      'Saved customer demo data has an unsupported format. Clear the VEYA demo storage to continue.',
    )
  }

  return parsed
}

export function writeCustomerStore(store: CustomerDemoStore) {
  if (!isCustomerDemoStore(store)) {
    throw new CustomerStoreError(
      'Customer demo data failed validation and was not saved.',
    )
  }

  try {
    window.localStorage.setItem(storageKey, JSON.stringify(store))
  } catch (error) {
    if (error instanceof DOMException) {
      if (error.name === 'QuotaExceededError') {
        throw new CustomerStoreError(
          'Browser storage is full. Remove saved demo orders or free storage, then try again.',
        )
      }

      throw new CustomerStoreError(
        'Browser storage is unavailable. Your changes were not saved.',
      )
    }

    throw error
  }
}
