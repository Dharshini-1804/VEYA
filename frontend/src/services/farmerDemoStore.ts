import { demoProducts } from '../data/demoCatalog'
import type {
  FarmerDemoStore,
  FarmerOrder,
  FarmerOrderItem,
  FarmerOrderStatus,
  FarmerProduct,
  FarmerProfile,
} from '../types/farmer'

const storageKey = 'veya.farmer-demo.v1'
const orderStatuses: FarmerOrderStatus[] = [
  'placed',
  'accepted',
  'preparing',
  'ready',
  'fulfilled',
  'rejected',
]

export class FarmerStoreError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'FarmerStoreError'
  }
}

function dateDaysAgo(days: number) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString()
}

export function createSeededFarmerStore(): FarmerDemoStore {
  const products = demoProducts
    .filter((product) => product.farmName === 'Green Basket Demo Farm')
    .map(({ slug, name, category, price, unit, availableQuantity, location, description, imageUrl }) => ({
      slug,
      name,
      category,
      price,
      unit,
      availableQuantity,
      location,
      description,
      imageUrl,
    }))

  return {
    version: 1,
    profile: {
      farmName: 'Green Basket Demo Farm',
      ownerName: 'Demo farmer',
      location: 'Coimbatore district',
      phone: '',
      email: '',
    },
    products,
    orders: [
      {
        id: 'DEMO-1042',
        createdAt: dateDaysAgo(1),
        customerLabel: 'Anonymous demo customer',
        deliveryArea: 'Coimbatore district',
        status: 'placed',
        items: [
          {
            productSlug: 'field-tomatoes',
            name: 'Field tomatoes',
            quantity: 3,
            unit: 'kg',
            unitPrice: 48,
          },
        ],
      },
      {
        id: 'DEMO-1039',
        createdAt: dateDaysAgo(2),
        customerLabel: 'Anonymous demo customer',
        deliveryArea: 'Coimbatore district',
        status: 'accepted',
        items: [
          {
            productSlug: 'garden-cucumbers',
            name: 'Garden cucumbers',
            quantity: 2,
            unit: 'kg',
            unitPrice: 36,
          },
        ],
      },
      {
        id: 'DEMO-1035',
        createdAt: dateDaysAgo(4),
        customerLabel: 'Anonymous demo customer',
        deliveryArea: 'Coimbatore district',
        status: 'fulfilled',
        items: [
          {
            productSlug: 'field-tomatoes',
            name: 'Field tomatoes',
            quantity: 5,
            unit: 'kg',
            unitPrice: 48,
          },
          {
            productSlug: 'garden-cucumbers',
            name: 'Garden cucumbers',
            quantity: 2,
            unit: 'kg',
            unitPrice: 36,
          },
        ],
      },
      {
        id: 'DEMO-1028',
        createdAt: dateDaysAgo(7),
        customerLabel: 'Anonymous demo customer',
        deliveryArea: 'Coimbatore district',
        status: 'fulfilled',
        items: [
          {
            productSlug: 'garden-cucumbers',
            name: 'Garden cucumbers',
            quantity: 4,
            unit: 'kg',
            unitPrice: 36,
          },
        ],
      },
    ],
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isFarmerProduct(value: unknown): value is FarmerProduct {
  return (
    isRecord(value) &&
    typeof value.slug === 'string' &&
    typeof value.name === 'string' &&
    (value.category === 'Vegetables' ||
      value.category === 'Fruits' ||
      value.category === 'Greens') &&
    typeof value.price === 'number' &&
    Number.isFinite(value.price) &&
    value.price >= 0 &&
    typeof value.unit === 'string' &&
    Number.isInteger(value.availableQuantity) &&
    Number(value.availableQuantity) >= 0 &&
    typeof value.location === 'string' &&
    typeof value.description === 'string' &&
    typeof value.imageUrl === 'string'
  )
}

function isFarmerProfile(value: unknown): value is FarmerProfile {
  return (
    isRecord(value) &&
    typeof value.farmName === 'string' &&
    typeof value.ownerName === 'string' &&
    typeof value.location === 'string' &&
    typeof value.phone === 'string' &&
    typeof value.email === 'string'
  )
}

function isFarmerOrderItem(value: unknown): value is FarmerOrderItem {
  return (
    isRecord(value) &&
    typeof value.productSlug === 'string' &&
    typeof value.name === 'string' &&
    Number.isInteger(value.quantity) &&
    Number(value.quantity) > 0 &&
    typeof value.unit === 'string' &&
    typeof value.unitPrice === 'number' &&
    Number.isFinite(value.unitPrice) &&
    value.unitPrice >= 0
  )
}

function isFarmerOrder(value: unknown): value is FarmerOrder {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.createdAt === 'string' &&
    !Number.isNaN(Date.parse(value.createdAt)) &&
    typeof value.customerLabel === 'string' &&
    typeof value.deliveryArea === 'string' &&
    typeof value.status === 'string' &&
    orderStatuses.some((status) => status === value.status) &&
    Array.isArray(value.items) &&
    value.items.length > 0 &&
    value.items.every(isFarmerOrderItem)
  )
}

function isFarmerDemoStore(value: unknown): value is FarmerDemoStore {
  return (
    isRecord(value) &&
    value.version === 1 &&
    isFarmerProfile(value.profile) &&
    Array.isArray(value.products) &&
    value.products.every(isFarmerProduct) &&
    Array.isArray(value.orders) &&
    value.orders.every(isFarmerOrder)
  )
}

export function readFarmerStore(): FarmerDemoStore {
  let serialized: string | null

  try {
    serialized = window.localStorage.getItem(storageKey)
  } catch (error) {
    if (error instanceof DOMException) {
      throw new FarmerStoreError(
        'Browser storage is unavailable. Enable local storage to use the farmer demo.',
      )
    }

    throw error
  }

  if (serialized === null) {
    return createSeededFarmerStore()
  }

  let parsed: unknown

  try {
    parsed = JSON.parse(serialized)
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new FarmerStoreError(
        'Saved farmer demo data is invalid. Clear the VEYA farmer demo storage to continue.',
      )
    }

    throw error
  }

  if (!isFarmerDemoStore(parsed)) {
    throw new FarmerStoreError(
      'Saved farmer demo data has an unsupported format. Clear the VEYA farmer demo storage to continue.',
    )
  }

  return parsed
}

export function writeFarmerStore(store: FarmerDemoStore) {
  if (!isFarmerDemoStore(store)) {
    throw new FarmerStoreError(
      'Farmer demo data failed validation and was not saved.',
    )
  }

  try {
    window.localStorage.setItem(storageKey, JSON.stringify(store))
  } catch (error) {
    if (error instanceof DOMException) {
      if (error.name === 'QuotaExceededError') {
        throw new FarmerStoreError(
          'Browser storage is full. Free storage, then try again.',
        )
      }

      throw new FarmerStoreError(
        'Browser storage is unavailable. Your changes were not saved.',
      )
    }

    throw error
  }
}
