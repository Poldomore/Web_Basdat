import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import './styles/base.css'
import Header from './components/Header/Header'
import Hero from './components/Hero/Hero'
import BrandStrip from './components/BrandStrip/BrandStrip'
import CategorySection from './components/CategorySection/CategorySection'
import BestSellers from './components/BestSellers/BestSellers'
import SaleBanner from './components/SaleBanner/SaleBanner'
import Features from './components/Features/Features'
import Footer from './components/Footer/Footer'
import Shop from './components/Shop/Shop'
import ProductPage from './components/Shop/ProductPage'
import { readRoute, viewHref } from './navigation'
import { addCartItem, cartItemKey, loadCart, saveCart } from './data/cart'
import { shopProducts } from './data/shop'
import { loadWishlist, saveWishlist, toggleWishlist } from './data/wishlist'
import Favorites from './components/Favorites/Favorites'
import Checkout from './components/Checkout/Checkout'
import {
  apiAddCartItem,
  apiAddWishlist,
  apiDeleteCartItem,
  apiRemoveWishlist,
  apiUpdateCartItem,
  clearToken,
  fetchCart,
  fetchMe,
  fetchProducts,
  fetchWishlist,
  getToken,
  logoutUser,
} from './api/client'

const Account = lazy(() => import('./components/Account/Account'))
const Cart = lazy(() => import('./components/Cart/Cart'))
const Search = lazy(() => import('./components/Search/Search'))

// ponytail: CSS co-located per component; switch to *.module.css when class names start colliding
export default function App() {
  const [products, setProducts] = useState(shopProducts)
  const productsRef = useRef(products)
  const [route, setRoute] = useState(() => readRoute(shopProducts))
  const { tab, product } = route
  const [user, setUser] = useState(null)
  const [liked, setLiked] = useState(loadWishlist)
  const [activeDialog, setActiveDialog] = useState(null)
  const [cart, setCart] = useState(loadCart)
  // Keys picked in the cart drawer; null means "checkout everything" (e.g. after a reload).
  const [checkoutKeys, setCheckoutKeys] = useState(null)
  const checkoutItems = checkoutKeys ? cart.filter((item) => checkoutKeys.includes(cartItemKey(item))) : cart
  const cartCount = cart.reduce((total, item) => total + item.quantity, 0)

  useEffect(() => {
    productsRef.current = products
  }, [products])

  useEffect(() => {
    let cancelled = false
    fetchProducts()
      .then((list) => {
        if (!cancelled && list.length > 0) {
          setProducts(list)
          setRoute(readRoute(list))
        }
      })
      .catch(() => {
        // Keep static fallback catalog when backend is unavailable.
      })

    if (getToken()) {
      fetchMe()
        .then((me) => {
          if (!cancelled) setUser(me)
        })
        .catch(() => {
          clearToken()
        })
    }
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    if (!user) return undefined
    let cancelled = false

    fetchCart()
      .then((res) => {
        if (!cancelled) setCart(res.items)
      })
      .catch(() => {})

    fetchWishlist()
      .then((rows) => {
        if (cancelled || !Array.isArray(rows)) return
        const nextLiked = {}
        for (const row of rows) {
          const img = row.product?.image
          if (img) nextLiked[img] = Date.parse(row.created_at) || Date.now()
        }
        setLiked(nextLiked)
      })
      .catch(() => {})

    return () => { cancelled = true }
  }, [user])

  useEffect(() => { if (!user) saveCart(cart) }, [cart, user])
  useEffect(() => { if (!user) saveWishlist(liked) }, [liked, user])

  useEffect(() => {
    const restoreRoute = () => setRoute(readRoute(productsRef.current))
    const previous = window.history.scrollRestoration
    window.history.scrollRestoration = 'manual'
    window.addEventListener('popstate', restoreRoute)
    return () => {
      window.removeEventListener('popstate', restoreRoute)
      window.history.scrollRestoration = previous
    }
  }, [])

  useLayoutEffect(() => {
    if (route.scrollY !== undefined) {
      window.scrollTo(0, route.scrollY)
    } else if (!route.product && route.hash === '#shop-collection') {
      document.getElementById('shop-collection')?.scrollIntoView()
    } else {
      window.scrollTo(0, 0)
    }
    if (route.product) document.getElementById('product-title')?.focus({ preventScroll: true })
  }, [route])

  function navigate(event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    const href = event.currentTarget.href
    if (href === window.location.href) return
    const history = window.history
    history.replaceState({ ...history.state, storefrontScroll: window.scrollY }, '')
    history.pushState(null, '', href)
    setRoute(readRoute(productsRef.current))
  }

  function handleAuthSuccess(loggedInUser) {
    setUser(loggedInUser)
    setActiveDialog(null)
  }

  function handleLogout() {
    logoutUser().catch(() => {})
    clearToken()
    setUser(null)
    setCart(loadCart())
    setLiked(loadWishlist())
    setCheckoutKeys(null)
  }

  function toggleWish(image) {
    const wasLiked = Boolean(liked[image])
    setLiked((current) => toggleWishlist(current, image))
    if (!user) return

    const target = products.find((p) => p.img === image)
    if (!target?.id) return

    const request = wasLiked ? apiRemoveWishlist(target.id) : apiAddWishlist(target.id)
    request.catch(() => {
      setLiked((current) => toggleWishlist(current, image))
    })
  }

  function addToCart(targetProduct, size) {
    setCart((current) => addCartItem(current, targetProduct, size))
    if (!user || !targetProduct?.id) return

    apiAddCartItem({ product_id: targetProduct.id, size, quantity: 1 })
      .then((savedItem) => {
        const savedKey = cartItemKey(savedItem)
        setCart((current) => current.map((item) => (cartItemKey(item) === savedKey ? savedItem : item)))
      })
      .catch(() => {})
  }

  function updateCartQty(key, delta) {
    const target = cart.find((item) => cartItemKey(item) === key)
    if (!target) return
    const nextQty = Math.max(1, target.quantity + delta)

    setCart((current) => current.map((item) => (cartItemKey(item) === key
      ? { ...item, quantity: nextQty }
      : item)))

    if (user && target.id) {
      apiUpdateCartItem(target.id, nextQty).catch(() => {})
    }
  }

  function removeCartItems(keys) {
    const toRemove = cart.filter((item) => keys.includes(cartItemKey(item)))
    setCart((current) => current.filter((item) => !keys.includes(cartItemKey(item))))

    if (user) {
      toRemove.forEach((item) => {
        if (item.id) apiDeleteCartItem(item.id).catch(() => {})
      })
    }
  }

  function openDialog(event, name) {
    event.currentTarget.focus({ preventScroll: true })
    setActiveDialog(name)
  }

  function closeDialog() {
    setActiveDialog(null)
  }

  function startCheckout(keys) {
    setCheckoutKeys(keys)
    setActiveDialog(null)
    window.history.replaceState({ ...window.history.state, storefrontScroll: window.scrollY }, '')
    window.history.pushState(null, '', viewHref('Checkout'))
    setRoute(readRoute(productsRef.current))
  }

  function orderPlaced(items, syncedWithBackend = false) {
    if (syncedWithBackend) {
      setCart([])
    } else {
      const keys = items.map(cartItemKey)
      setCart((current) => current.filter((item) => !keys.includes(cartItemKey(item))))
    }
    setCheckoutKeys(null)
  }

  return (
    <>
      <Header active={tab} user={user} onNavigate={navigate} cartCount={cartCount} wishCount={Object.keys(liked).length}
        onCart={(event) => openDialog(event, 'cart')} onSearch={(event) => openDialog(event, 'search')} onAccount={(event) => openDialog(event, 'account')} />
      {tab === 'Home' ? (
        <>
          <Hero />
          <main className="wrap">
            <BrandStrip />
            <CategorySection />
            <BestSellers />
            <SaleBanner />
            <Features />
          </main>
        </>
      ) : tab === 'Checkout' ? (
        <Checkout key={user?.id ?? 'guest'} hidden={Boolean(product)} user={user} items={checkoutItems}
          onUpdateQty={updateCartQty} onRemove={removeCartItems}
          onOpenAccount={() => setActiveDialog('account')}
          onNavigate={navigate} onPlaced={orderPlaced} />
      ) : tab === 'Favorites' ? (
        <Favorites hidden={Boolean(product)} products={products} liked={liked} onWish={toggleWish} onNavigate={navigate} />
      ) : (
        <Shop key={tab} tab={tab} products={products} hidden={Boolean(product)} onNavigate={navigate} liked={liked} onWish={toggleWish} />
      )}
      {product && <ProductPage key={product.model} product={product} products={products} tab={tab} onNavigate={navigate}
        onAddToCart={addToCart} liked={liked} onWish={toggleWish} />}
      <Footer />
      <Suspense fallback={null}>
        {activeDialog === 'cart' && (
          <Cart items={cart} onUpdateQty={updateCartQty} onRemove={removeCartItems}
            onClose={closeDialog} onCheckout={startCheckout} />
        )}
        {activeDialog === 'account' && (
          <Account user={user} onAuthSuccess={handleAuthSuccess} onLogout={handleLogout} onClose={closeDialog} />
        )}
        {activeDialog === 'search' && <Search products={products} onClose={closeDialog} onNavigate={navigate} />}
      </Suspense>
    </>
  )
}
