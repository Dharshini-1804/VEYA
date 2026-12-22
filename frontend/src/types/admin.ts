import type { ProductCategory } from './marketplace'

export type AdminCustomer = {
  id: string
  displayLabel: string
  area: string
  accountStatus: 'active' | 'suspended'
  orderCount: number
}

export type AdminFarmer = {
  id: string
  displayLabel: string
  area: string
  verificationStatus: 'review' | 'verified' | 'paused'
  productCount: number
}

export type AdminProduct = {
  slug: string
  name: string
  farmName: string
  category: ProductCategory
  price: number
  unit: string
  quantity: number
  status: 'listed' | 'hidden'
}

export type AdminOrderStatus =
  | 'placed'
  | 'accepted'
  | 'preparing'
  | 'delivered'
  | 'cancelled'

export type AdminOrderItem = {
  productName: string
  quantity: number
  unit: string
  unitPrice: number
}

export type AdminOrder = {
  id: string
  createdAt: string
  customerLabel: string
  farmerLabel: string
  deliveryArea: string
  status: AdminOrderStatus
  items: AdminOrderItem[]
}

export type AdminDemoStore = {
  version: 1
  customers: AdminCustomer[]
  farmers: AdminFarmer[]
  products: AdminProduct[]
  orders: AdminOrder[]
}
