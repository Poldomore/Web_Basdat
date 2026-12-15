import { belongsToCollection, isAudienceCollection, shopProducts } from './data/shop'
import { navLinks } from './data/store'

function productSlug({ brand, model }) {
  return `${brand}-${model}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

export function collectionHref(tab = 'Shop') {
  return `${viewHref(tab)}#shop-collection`
}

export function viewHref(tab) {
  return tab === 'Home' ? '/' : `/?view=${tab.toLowerCase()}`
}

export function productHref(product, tab) {
  const context = isAudienceCollection(tab) && belongsToCollection(product, tab) ? `view=${tab.toLowerCase()}&` : ''
  return `/?${context}product=${productSlug(product)}`
}

export function readRoute(products = shopProducts) {
  const query = new URLSearchParams(window.location.search)
  const slug = query.get('product')
  const product = slug ? products.find((item) => productSlug(item) === slug) : undefined
  const requestedTab = [...navLinks, 'Favorites', 'Checkout'].find((name) => name.toLowerCase() === query.get('view')) ?? 'Home'
  const tab = product && !(isAudienceCollection(requestedTab) && belongsToCollection(product, requestedTab)) ? 'Shop' : requestedTab
  return { product, tab, hash: window.location.hash, scrollY: window.history.state?.storefrontScroll }
}
