import type { TranslationKey } from '../i18n/translations'
import type { ProductCategory } from '../types/marketplace'

const categoryTranslationKeys: Record<ProductCategory, TranslationKey> = {
  Vegetables: 'categoryVegetables',
  Fruits: 'categoryFruits',
  Greens: 'categoryGreens',
}

export function translateCategory(
  category: ProductCategory,
  translate: (key: TranslationKey) => string,
) {
  return translate(categoryTranslationKeys[category])
}
