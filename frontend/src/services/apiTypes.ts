import type { ProductCategory } from '../types/marketplace'

export type ApiCategory = {
  id: number
  name: ProductCategory
  slug: string
}

export type ApiProduct = {
  id: string
  farmer_id: string
  name: string
  slug: string
  category: ApiCategory
  price: string
  unit: string
  available_quantity: number
  location: string
  description: string
  photo_url: string | null
  is_active: boolean
  created_at: string
}

export type ApiCartLine = {
  product_id: string
  name: string
  category: ApiCategory
  price: string
  unit: string
  quantity: number
  available_quantity: number
  subtotal: string
  photo_url: string | null
  is_active: boolean
}

export type ApiWishlistItem = {
  product_id: string
  name: string
  category: ApiCategory
  price: string
  unit: string
  available_quantity: number
  photo_url: string | null
  is_active: boolean
}

export type ApiOrderItem = {
  product_id: string
  product_name: string
  farm_name: string
  quantity: number
  unit: string
  unit_price: string
}

export type ApiOrder = {
  id: string
  farmer_id: string
  status:
    | 'awaiting_payment'
    | 'placed'
    | 'accepted'
    | 'preparing'
    | 'ready'
    | 'delivered'
    | 'rejected'
    | 'cancelled'
  payment_status: string
  subtotal: string
  delivery_address: string
  delivery_city: string
  delivery_postal_code: string
  created_at: string
  items: ApiOrderItem[]
}

export type ApiReview = {
  id: string
  order_id: string
  product_id: string
  rating: number
  comment: string
  created_at: string
}

export type ApiCheckoutResponse = {
  orders: ApiOrder[]
  payment_notice: string
}

export type ApiCustomerProfile = {
  full_name: string
  phone: string | null
  address: string | null
  city: string | null
  postal_code: string | null
}

export type ApiFarmerProfile = {
  farm_name: string
  location: string
  phone: string | null
}

export type ApiAdminUser = {
  id: string
  email: string
  role: 'customer' | 'farmer' | 'admin'
  is_active: boolean
  created_at: string
}

export type ApiAdminReport = {
  total_customers: number
  active_customers: number
  total_farmers: number
  active_farmers: number
  total_products: number
  active_products: number
  total_orders: number
  delivered_orders: number
  delivered_order_subtotal: string
  orders_by_status: Record<string, number>
}

export type FairPriceResult = {
  status: 'ready' | 'insufficient_data'
  category_slug: string
  unit: string
  suggested_price: string | null
  lower_bound: string | null
  upper_bound: string | null
  listing_comparables: number
  completed_sale_comparables: number
  local_listing_comparables: number
  available_supply: number
  completed_units_last_30_days: number
  demand_to_supply_ratio: number | null
  suggestion_basis: string
  data_sources: string[]
  explanation: string[]
}

export type DemandForecastResult = {
  status: 'ready' | 'insufficient_data'
  product_id: string
  product_name: string
  history_window_days: number
  observed_sale_days: number
  delivered_units_last_30_days: number
  forecast_days: number
  predicted_units: number | null
  high_demand: boolean | null
  daily_forecast: { day: string; predicted_units: number }[]
  recommendation: string
  methodology: string
}

export type SurplusResult = {
  assessment_basis: string
  products: {
    product_id: string
    product_name: string
    unit: string
    available_quantity: number
    delivered_units_last_30_days: number
    observed_sale_days: number
    coverage_days: number | null
    risk: 'high' | 'watch' | 'low' | 'no_stock' | 'insufficient_data'
    suggested_discount_percent: number | null
    recommendation: string
  }[]
}

export type FarmerRecommendationsResult = {
  status: 'ready' | 'no_matching_farmers'
  location_basis: string
  ranking_basis: string
  recommendations: {
    farmer_id: string
    farm_name: string
    location: string
    product_id: string
    product_name: string
    price: string
    unit: string
    available_quantity: number
    average_rating: number | null
    review_count: number
    score: number
    reasons: string[]
  }[]
}

export function categoryFromApiName(value: string): ProductCategory | null {
  if (value === 'Vegetables' || value === 'Fruits' || value === 'Greens') {
    return value
  }
  return null
}
