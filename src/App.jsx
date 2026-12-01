import { lazy, Suspense, useEffect, useLayoutEffect, useState } from 'react'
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
import { readRoute } from './navigation'
import { addCartItem, loadCart, saveCart } from './data/cart'

const Account = lazy(() => import('./components/Account/Account'))
const Cart = lazy(() => import('./components/Cart/Cart'))

// ponytail: CSS co-located per component; switch to *.module.css when class names start colliding
export default function App() {
  const [route, setRoute] = useState(readRoute)
  const { tab, product } = route
  const [liked, setLiked] = useState({})
  const [activeDialog, setActiveDialog] = useState(null)
  const [cart, setCart] = useState(loadCart)
  const cartCount = cart.reduce((total, item) => total + item.quantity, 0)

  useEffect(() => { saveCart(cart) }, [cart])

  useEffect(() => {
    const restoreRoute = () => setRoute(readRoute())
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
    setRoute(readRoute())
  }

  function toggleWish(image) {
    setLiked((current) => ({ ...current, [image]: !current[image] }))
  }

  function addToCart(product, size) {
    setCart((current) => addCartItem(current, product, size))
  }
  function openDialog(event, name) {
    event.currentTarget.focus({ preventScroll: true })
    setActiveDialog(name)
  }

  function closeDialog() {
    setActiveDialog(null)
  }

  return (
    <>
      <Header active={tab} onNavigate={navigate} cartCount={cartCount}
        onCart={(event) => openDialog(event, 'cart')} onAccount={(event) => openDialog(event, 'account')} />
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
      ) : (
        <Shop key={tab} tab={tab} hidden={Boolean(product)} onNavigate={navigate} liked={liked} onWish={toggleWish} />
      )}
      {product && <ProductPage key={product.model} product={product} tab={tab} onNavigate={navigate}
        onAddToCart={addToCart} liked={liked} onWish={toggleWish} />}
      <Footer />
      <Suspense fallback={null}>
        {activeDialog === 'cart' && <Cart items={cart} onChange={setCart} onClose={closeDialog} />}
        {activeDialog === 'account' && <Account onClose={closeDialog} />}
      </Suspense>
    </>
  )
}
