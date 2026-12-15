const API_BASE = import.meta.env.VITE_API_URL || '/api'
const TOKEN_KEY = 'last-surprise-token-v1'

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    // Token stays unusable if storage is blocked, so auth requests fall back cleanly.
  }
}

export function clearToken() {
  setToken(null)
}

function extractErrorMessage(data, status) {
  if (data && typeof data === 'object') {
    if (data.errors && typeof data.errors === 'object') {
      const firstGroup = Object.values(data.errors).find((val) => Array.isArray(val) && val.length > 0)
      if (firstGroup) return String(firstGroup[0])
    }
    if (typeof data.message === 'string' && data.message.trim()) {
      return data.message
    }
  }
  return `Request failed (${status})`
}

export async function apiFetch(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { Accept: 'application/json' }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }
  const token = auth ? getToken() : null
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  let data = null
  const text = await res.text()
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = null
    }
  }

  if (!res.ok) {
    if (res.status === 401) clearToken()
    const error = new Error(extractErrorMessage(data, res.status))
    error.status = res.status
    error.data = data
    throw error
  }

  return data
}

export function normalizeProduct(p) {
  if (!p) return p
  return {
    id: p.id,
    brand: typeof p.brand === 'string' ? p.brand : (p.brand?.name ?? ''),
    model: p.model,
    audience: p.audience,
    cat: typeof p.cat === 'string' ? p.cat : (p.category?.name ?? ''),
    price: Number(p.price),
    rating: p.rating != null ? Number(p.rating) : undefined,
    reviews: Number(p.reviews_count ?? p.reviews ?? 0),
    img: p.image ?? p.img,
  }
}

export function normalizeCartItem(row) {
  return {
    id: row.id,
    product: normalizeProduct(row.product),
    size: row.size,
    quantity: row.quantity,
  }
}

export async function fetchProducts() {
  const res = await apiFetch('/products?per_page=100', { auth: false })
  const rows = Array.isArray(res?.data) ? res.data : []
  return rows.map(normalizeProduct)
}

export function fetchMe() {
  return apiFetch('/me')
}

export function loginUser(payload) {
  return apiFetch('/login', { method: 'POST', body: payload, auth: false })
}

export function registerUser(payload) {
  return apiFetch('/register', { method: 'POST', body: payload, auth: false })
}

export function logoutUser() {
  return apiFetch('/logout', { method: 'POST' })
}

export async function fetchCart() {
  const res = await apiFetch('/cart')
  return {
    items: Array.isArray(res?.items) ? res.items.map(normalizeCartItem) : [],
    subtotal: res?.subtotal ?? '0.00',
  }
}

export async function apiAddCartItem(payload) {
  const row = await apiFetch('/cart', { method: 'POST', body: payload })
  return normalizeCartItem(row)
}

export async function apiUpdateCartItem(id, quantity) {
  const row = await apiFetch(`/cart/${id}`, { method: 'PATCH', body: { quantity } })
  return normalizeCartItem(row)
}

export function apiDeleteCartItem(id) {
  return apiFetch(`/cart/${id}`, { method: 'DELETE' })
}

export function fetchWishlist() {
  return apiFetch('/wishlist')
}

export function apiAddWishlist(productId) {
  return apiFetch('/wishlist', { method: 'POST', body: { product_id: productId } })
}

export function apiRemoveWishlist(productId) {
  return apiFetch(`/wishlist/${productId}`, { method: 'DELETE' })
}

export function fetchAddresses() {
  return apiFetch('/addresses')
}

export function apiCreateAddress(payload) {
  return apiFetch('/addresses', { method: 'POST', body: payload })
}

export function apiUpdateAddress(id, payload) {
  return apiFetch(`/addresses/${id}`, { method: 'PATCH', body: payload })
}

export function fetchOrders() {
  return apiFetch('/orders')
}

export function apiCreateOrder(payload) {
  return apiFetch('/orders', { method: 'POST', body: payload })
}

export function apiCancelOrder(id) {
  return apiFetch(`/orders/${id}/cancel`, { method: 'PATCH' })
}
