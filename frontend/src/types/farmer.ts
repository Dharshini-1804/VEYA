import type { ProductCategory } from './marketplace'

export type FarmerProduct = {
  slug: string
  name: string
  category: ProductCategory
  price: number
  unit: string
  availableQuantity: number
  location: string
  description: string
  imageUrl: string
}

export type FarmerProfile = {
  farmName: string
  ownerName: string
  location: string
  phone: string
  email: string
}

export type FarmerOrderStatus =
  | 'placed'
  | 'accepted'
  | 'preparing'
  | 'ready'
  | 'fulfilled'
  | 'rejected'

export type FarmerOrderItem = {
  productSlug: string
  name: string
  quantity: number
  unit: string
  unitPrice: number
}

export type FarmerOrder = {
  id: string
  createdAt: string
  customerLabel: string
  deliveryArea: string
  status: FarmerOrderStatus
  items: FarmerOrderItem[]
}

export type FarmerDemoStore = {
  version: 1
  profile: FarmerProfile
  products: FarmerProduct[]
  orders: FarmerOrder[]
}
