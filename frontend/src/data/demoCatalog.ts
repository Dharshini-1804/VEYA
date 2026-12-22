import type { DemoFarmer, DemoProduct, ProductCategory } from '../types/marketplace'

export const categories: ProductCategory[] = [
  'Vegetables',
  'Fruits',
  'Greens',
]

export const demoProducts: DemoProduct[] = [
  {
    slug: 'field-tomatoes',
    name: 'Field tomatoes',
    category: 'Vegetables',
    price: 48,
    unit: 'kg',
    availableQuantity: 18,
    location: 'Coimbatore district',
    farmName: 'Green Basket Demo Farm',
    description:
      'Bright, ripe tomatoes from a sample local farm listing. This example is demonstration content, not a live offer.',
    imageUrl:
      'https://images.unsplash.com/photo-1546094096-0df4bcaaa337?auto=format&fit=crop&w=960&q=75',
    featured: true,
  },
  {
    slug: 'seasonal-mangoes',
    name: 'Seasonal mangoes',
    category: 'Fruits',
    price: 160,
    unit: 'kg',
    availableQuantity: 12,
    location: 'Tiruppur district',
    farmName: 'Sunrise Demo Orchard',
    description:
      'Seasonal mangoes shown as a sample listing. Availability and price are illustrative demo data.',
    imageUrl:
      'https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=960&q=75',
    featured: true,
  },
  {
    slug: 'fresh-spinach',
    name: 'Fresh spinach',
    category: 'Greens',
    price: 25,
    unit: 'bunch',
    availableQuantity: 24,
    location: 'Erode district',
    farmName: 'Riverbend Demo Farm',
    description:
      'Tender leafy greens in a fictional sample listing. No live stock information is connected yet.',
    imageUrl:
      'https://images.unsplash.com/photo-1576045057995-568f588f82fb?auto=format&fit=crop&w=960&q=75',
    featured: true,
  },
  {
    slug: 'crunchy-carrots',
    name: 'Crunchy carrots',
    category: 'Vegetables',
    price: 54,
    unit: 'kg',
    availableQuantity: 15,
    location: 'Salem district',
    farmName: 'Hillview Demo Farm',
    description:
      'A sample carrot listing for the VEYA marketplace preview. The quantity is not live inventory.',
    imageUrl:
      'https://images.unsplash.com/photo-1445282768818-728615cc910a?auto=format&fit=crop&w=960&q=75',
    featured: false,
  },
  {
    slug: 'ripe-bananas',
    name: 'Ripe bananas',
    category: 'Fruits',
    price: 48,
    unit: 'dozen',
    availableQuantity: 10,
    location: 'Namakkal district',
    farmName: 'Sunrise Demo Orchard',
    description:
      'A sample seasonal fruit listing. Prices and availability are illustrative demo content.',
    imageUrl:
      'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=960&q=75',
    featured: false,
  },
  {
    slug: 'garden-cucumbers',
    name: 'Garden cucumbers',
    category: 'Vegetables',
    price: 36,
    unit: 'kg',
    availableQuantity: 20,
    location: 'Coimbatore district',
    farmName: 'Green Basket Demo Farm',
    description:
      'A fictional sample listing to demonstrate product discovery and filtering.',
    imageUrl:
      'https://images.unsplash.com/photo-1604977042946-1eecc30f269e?auto=format&fit=crop&w=960&q=75',
    featured: false,
  },
]

export const demoFarmers: DemoFarmer[] = [
  {
    slug: 'green-basket-demo',
    farmName: 'Green Basket Demo Farm',
    location: 'Coimbatore district',
    focus: 'Seasonal vegetables',
    imageUrl:
      'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=960&q=75',
    featured: true,
  },
  {
    slug: 'sunrise-orchard-demo',
    farmName: 'Sunrise Demo Orchard',
    location: 'Tiruppur district',
    focus: 'Seasonal fruit',
    imageUrl:
      'https://images.unsplash.com/photo-1492496913980-501348b61469?auto=format&fit=crop&w=960&q=75',
    featured: true,
  },
  {
    slug: 'riverbend-demo',
    farmName: 'Riverbend Demo Farm',
    location: 'Erode district',
    focus: 'Leafy greens',
    imageUrl:
      'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=960&q=75',
    featured: true,
  },
]
