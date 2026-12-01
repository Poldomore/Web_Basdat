import { shopProducts } from './data/shop'
import { navLinks } from './data/store'

function productSlug({ brand, model }) {
  return `${brand}-${model}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

const productsBySlug = new Map(shopProducts.map((product) => [productSlug(product), product]))

export const collectionHref = '/?view=shop#shop-collection'

export function viewHref(tab) {
  return tab === 'Home' ? '/' : `/?view=${tab.toLowerCase()}`
}

export function productHref(product) {
  return `/?product=${productSlug(product)}`
}

export function readRoute() {
  const query = new URLSearchParams(window.location.search)
  const product = productsBySlug.get(query.get('product'))
  const tab = product ? 'Shop' : navLinks.find((name) => name.toLowerCase() === query.get('view')) ?? 'Home'
  return { product, tab, hash: window.location.hash, scrollY: window.history.state?.storefrontScroll }
}
