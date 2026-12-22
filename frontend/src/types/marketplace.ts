export type ProductCategory = 'Vegetables' | 'Fruits' | 'Greens'

export type DemoProduct = {
  slug: string
  name: string
  category: ProductCategory
  price: number
  unit: string
  availableQuantity: number
  location: string
  farmName: string
  description: string
  imageUrl: string
  featured: boolean
}

export type DemoFarmer = {
  slug: string
  farmName: string
  location: string
  focus: string
  imageUrl: string
  featured: boolean
}
