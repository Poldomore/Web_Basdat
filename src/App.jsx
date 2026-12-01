import { lazy, Suspense, useEffect, useState } from 'react'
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
import { addCartItem, loadCart, saveCart } from './data/cart'

const Account = lazy(() => import('./components/Account/Account'))
const Cart = lazy(() => import('./components/Cart/Cart'))

// ponytail: CSS co-located per component; switch to *.module.css when class names start colliding
export default function App() {
  const [tab, setTab] = useState('Home')
  const [activeDialog, setActiveDialog] = useState(null)
  const [cart, setCart] = useState(loadCart)
  const cartCount = cart.reduce((total, item) => total + item.quantity, 0)

  useEffect(() => { saveCart(cart) }, [cart])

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
      <Header active={tab} onNav={setTab} cartCount={cartCount}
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
        <Shop onAddToCart={addToCart} />
      )}
      <Footer />
      <Suspense fallback={null}>
        {activeDialog === 'cart' && <Cart items={cart} onChange={setCart} onClose={closeDialog} />}
        {activeDialog === 'account' && <Account onClose={closeDialog} />}
      </Suspense>
    </>
  )
}
