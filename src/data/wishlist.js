const storageKey = 'last-surprise-wishlist-v1'

// Shape: { [product.img]: addedAtTimestamp }. Truthy lookup works as "is liked".
export function loadWishlist() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey))
    if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
      return Object.fromEntries(Object.entries(saved).filter(([, at]) => Number.isFinite(at)))
    }
  } catch {
    // Favorites stay usable in memory if browser storage is unavailable.
  }
  return {}
}

export function saveWishlist(liked) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(liked))
  } catch {
    // Ignore quota / privacy-mode failures.
  }
}

export function toggleWishlist(liked, img) {
  const next = { ...liked }
  if (next[img]) delete next[img]
  else next[img] = Date.now()
  return next
}
