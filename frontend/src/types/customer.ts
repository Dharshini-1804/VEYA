export type CartItem = {
  productSlug: string
  quantity: number
}

export type CustomerProfile = {
  name: string
  email: string
  phone: string
  address: string
  city: string
  postalCode: string
}

export type DemoOrderStatus =
  | 'placed'
  | 'accepted'
  | 'preparing'
  | 'ready'
  | 'delivered'
  | 'cancelled'

export type DemoOrderItem = {
  productSlug: string
  name: string
  farmName: string
  unit: string
  price: number
  quantity: number
}

export type DemoOrder = {
  id: string
  createdAt: string
  status: DemoOrderStatus
  items: DemoOrderItem[]
  subtotal: number
  deliveryAddress: string
  customerName: string
}

export type CustomerDemoStore = {
  version: 1
  cart: CartItem[]
  wishlist: string[]
  orders: DemoOrder[]
  profile: CustomerProfile | null
}
