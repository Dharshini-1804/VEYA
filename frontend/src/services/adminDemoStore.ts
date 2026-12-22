import { demoFarmers, demoProducts } from '../data/demoCatalog'
import type {
  AdminCustomer,
  AdminDemoStore,
  AdminFarmer,
  AdminOrder,
  AdminOrderItem,
  AdminOrderStatus,
  AdminProduct,
} from '../types/admin'

const storageKey = 'veya.admin-demo.v1'
const orderStatuses: AdminOrderStatus[] = [
  'placed',
  'accepted',
  'preparing',
  'delivered',
  'cancelled',
]

export class AdminStoreError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AdminStoreError'
  }
}

function daysAgo(days: number) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString()
}

export function createSeededAdminStore(): AdminDemoStore {
  const customers: AdminCustomer[] = [
    {
      id: 'DEMO-C-001',
      displayLabel: 'Customer demo 001',
      area: 'Coimbatore district',
      accountStatus: 'active',
      orderCount: 2,
    },
    {
      id: 'DEMO-C-002',
      displayLabel: 'Customer demo 002',
      area: 'Tiruppur district',
      accountStatus: 'active',
      orderCount: 1,
    },
    {
      id: 'DEMO-C-003',
      displayLabel: 'Customer demo 003',
      area: 'Erode district',
      accountStatus: 'suspended',
      orderCount: 1,
    },
  ]

  const farmers: AdminFarmer[] = demoFarmers.map((farmer, index) => ({
    id: `DEMO-F-00${index + 1}`,
    displayLabel: farmer.farmName,
    area: farmer.location,
    verificationStatus: index === 1 ? 'review' : 'verified',
    productCount: demoProducts.filter(
      (product) => product.farmName === farmer.farmName,
    ).length,
  }))

  const products: AdminProduct[] = demoProducts.map((product) => ({
    slug: product.slug,
    name: product.name,
    farmName: product.farmName,
    category: product.category,
    price: product.price,
    unit: product.unit,
    quantity: product.availableQuantity,
    status: 'listed',
  }))

  const orders: AdminOrder[] = [
    {
      id: 'DEMO-A-1042',
      createdAt: daysAgo(1),
      customerLabel: 'Customer demo 001',
      farmerLabel: 'Green Basket Demo Farm',
      deliveryArea: 'Coimbatore district',
      status: 'placed',
      items: [
        {
          productName: 'Field tomatoes',
          quantity: 3,
          unit: 'kg',
          unitPrice: 48,
        },
      ],
    },
    {
      id: 'DEMO-A-1039',
      createdAt: daysAgo(2),
      customerLabel: 'Customer demo 002',
      farmerLabel: 'Green Basket Demo Farm',
      deliveryArea: 'Coimbatore district',
      status: 'accepted',
      items: [
        {
          productName: 'Garden cucumbers',
          quantity: 2,
          unit: 'kg',
          unitPrice: 36,
        },
      ],
    },
    {
      id: 'DEMO-A-1035',
      createdAt: daysAgo(4),
      customerLabel: 'Customer demo 003',
      farmerLabel: 'Sunrise Demo Orchard',
      deliveryArea: 'Tiruppur district',
      status: 'delivered',
      items: [
        {
          productName: 'Seasonal mangoes',
          quantity: 1,
          unit: 'kg',
          unitPrice: 160,
        },
      ],
    },
    {
      id: 'DEMO-A-1028',
      createdAt: daysAgo(7),
      customerLabel: 'Customer demo 001',
      farmerLabel: 'Riverbend Demo Farm',
      deliveryArea: 'Erode district',
      status: 'delivered',
      items: [
        {
          productName: 'Fresh spinach',
          quantity: 4,
          unit: 'bunch',
          unitPrice: 25,
        },
      ],
    },
  ]

  return { version: 1, customers, farmers, products, orders }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isAdminCustomer(value: unknown): value is AdminCustomer {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.displayLabel === 'string' &&
    typeof value.area === 'string' &&
    (value.accountStatus === 'active' ||
      value.accountStatus === 'suspended') &&
    Number.isInteger(value.orderCount) &&
    Number(value.orderCount) >= 0
  )
}

function isAdminFarmer(value: unknown): value is AdminFarmer {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.displayLabel === 'string' &&
    typeof value.area === 'string' &&
    (value.verificationStatus === 'review' ||
      value.verificationStatus === 'verified' ||
      value.verificationStatus === 'paused') &&
    Number.isInteger(value.productCount) &&
    Number(value.productCount) >= 0
  )
}

function isAdminProduct(value: unknown): value is AdminProduct {
  return (
    isRecord(value) &&
    typeof value.slug === 'string' &&
    typeof value.name === 'string' &&
    typeof value.farmName === 'string' &&
    (value.category === 'Vegetables' ||
      value.category === 'Fruits' ||
      value.category === 'Greens') &&
    typeof value.price === 'number' &&
    Number.isFinite(value.price) &&
    value.price >= 0 &&
    typeof value.unit === 'string' &&
    Number.isInteger(value.quantity) &&
    Number(value.quantity) >= 0 &&
    (value.status === 'listed' || value.status === 'hidden')
  )
}

function isAdminOrderItem(value: unknown): value is AdminOrderItem {
  return (
    isRecord(value) &&
    typeof value.productName === 'string' &&
    Number.isInteger(value.quantity) &&
    Number(value.quantity) > 0 &&
    typeof value.unit === 'string' &&
    typeof value.unitPrice === 'number' &&
    Number.isFinite(value.unitPrice) &&
    value.unitPrice >= 0
  )
}

function isAdminOrder(value: unknown): value is AdminOrder {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.createdAt === 'string' &&
    !Number.isNaN(Date.parse(value.createdAt)) &&
    typeof value.customerLabel === 'string' &&
    typeof value.farmerLabel === 'string' &&
    typeof value.deliveryArea === 'string' &&
    typeof value.status === 'string' &&
    orderStatuses.some((status) => status === value.status) &&
    Array.isArray(value.items) &&
    value.items.length > 0 &&
    value.items.every(isAdminOrderItem)
  )
}

function isAdminDemoStore(value: unknown): value is AdminDemoStore {
  return (
    isRecord(value) &&
    value.version === 1 &&
    Array.isArray(value.customers) &&
    value.customers.every(isAdminCustomer) &&
    Array.isArray(value.farmers) &&
    value.farmers.every(isAdminFarmer) &&
    Array.isArray(value.products) &&
    value.products.every(isAdminProduct) &&
    Array.isArray(value.orders) &&
    value.orders.every(isAdminOrder)
  )
}

export function readAdminStore(): AdminDemoStore {
  let serialized: string | null

  try {
    serialized = window.localStorage.getItem(storageKey)
  } catch (error) {
    if (error instanceof DOMException) {
      throw new AdminStoreError(
        'Browser storage is unavailable. Enable local storage to use the admin demo.',
      )
    }

    throw error
  }

  if (serialized === null) return createSeededAdminStore()

  let parsed: unknown

  try {
    parsed = JSON.parse(serialized)
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new AdminStoreError(
        'Saved admin demo data is invalid. Clear the VEYA admin demo storage to continue.',
      )
    }

    throw error
  }

  if (!isAdminDemoStore(parsed)) {
    throw new AdminStoreError(
      'Saved admin demo data has an unsupported format. Clear the VEYA admin demo storage to continue.',
    )
  }

  return parsed
}

export function writeAdminStore(store: AdminDemoStore) {
  if (!isAdminDemoStore(store)) {
    throw new AdminStoreError(
      'Admin demo data failed validation and was not saved.',
    )
  }

  try {
    window.localStorage.setItem(storageKey, JSON.stringify(store))
  } catch (error) {
    if (error instanceof DOMException) {
      if (error.name === 'QuotaExceededError') {
        throw new AdminStoreError(
          'Browser storage is full. Free storage, then try again.',
        )
      }

      throw new AdminStoreError(
        'Browser storage is unavailable. Your changes were not saved.',
      )
    }

    throw error
  }
}
