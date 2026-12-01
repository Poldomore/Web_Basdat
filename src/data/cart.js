import { shopProducts } from './shop'

const storageKey = 'last-surprise-cart-v1'
const catalog = new Map(shopProducts.map((product) => [product.model, product]))
const demoRows = [
  { model: 'GEL-Kayano 14', size: '43', quantity: 1 },
  { model: '9060 "Sea Salt"', size: '42', quantity: 1 },
  { model: 'Chuck 70', size: '42', quantity: 1 },
]

function resolveRows(rows) {
  return rows.flatMap((row) => {
    const product = catalog.get(row?.model)
    return product && typeof row.size === 'string' && Number.isSafeInteger(row.quantity) && row.quantity > 0
      ? [{ product, size: row.size, quantity: row.quantity }]
      : []
  })
}

export function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey))
    if (Array.isArray(saved)) return resolveRows(saved)
  } catch {
    // The cart stays usable in memory if browser storage is unavailable.
  }
  return resolveRows(demoRows)
}

export function saveCart(items) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(items.map(({ product, size, quantity }) => ({
      model: product.model, size, quantity,
    }))))
  } catch {
    // The cart stays usable in memory if browser storage is unavailable.
  }
}

export function cartItemKey({ product, size }) {
  return JSON.stringify([product.model, size])
}

export function addCartItem(items, product, size) {
  const key = cartItemKey({ product, size })
  if (!items.some((item) => cartItemKey(item) === key)) return [...items, { product, size, quantity: 1 }]
  return items.map((item) => cartItemKey(item) === key
    ? { ...item, quantity: item.quantity + 1 }
    : item)
}
