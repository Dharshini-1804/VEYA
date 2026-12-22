import type { CartItem } from '../types/customer'
import type { DemoProduct } from '../types/marketplace'
import { demoProducts } from '../data/demoCatalog'

export type ResolvedCartLine = {
  item: CartItem
  product: DemoProduct | null
}

export function resolveCartLines(cart: CartItem[]): ResolvedCartLine[] {
  return cart.map((item) => ({
    item,
    product:
      demoProducts.find((product) => product.slug === item.productSlug) ?? null,
  }))
}

export function calculateCartSubtotal(lines: ResolvedCartLine[]) {
  return lines.reduce((subtotal, line) => {
    if (!line.product) {
      return subtotal
    }

    return subtotal + line.product.price * line.item.quantity
  }, 0)
}
