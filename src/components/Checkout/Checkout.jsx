import { useEffect, useState } from 'react'
import { apiCreateAddress, apiCreateOrder, apiUpdateAddress, fetchAddresses } from '../../api/client'
import { cartItemKey } from '../../data/cart'
import { viewHref } from '../../navigation'
import './Checkout.css'

const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const money = (cents) => dollars.format(cents / 100)

const shippingOptions = [
  { id: 'regular', name: 'Regular Shipping', eta: 'Est. 2 – 4 days', cents: 500 },
  { id: 'express', name: 'Express Shipping', eta: 'Est. 1 – 2 days', cents: 1000 },
]
const paymentOptions = [
  { id: 'card', name: 'Credit / Debit Card' },
  { id: 'wallet', name: 'E-Wallet' },
  { id: 'bank', name: 'Bank Transfer' },
]
const steps = ['Cart', 'Checkout', 'Payment', 'Confirmation']
const orderNumber = () => `LS-${Date.now().toString().slice(-6)}`
const addressKey = 'last-surprise-address-v1'
const defaultAddress = {
  id: null,
  name: 'Demo Customer',
  phone: '+62 000-0000-0000',
  street: 'Sample Street 01',
  city: 'Demo City',
}

function loadAddress() {
  try {
    const saved = JSON.parse(localStorage.getItem(addressKey))
    if (saved && ['name', 'phone', 'street', 'city'].every((k) => typeof saved[k] === 'string')) {
      return { id: null, ...saved }
    }
  } catch {
    // fall back to the sample address
  }
  return defaultAddress
}

const svg = (d, extra) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...extra}><path d={d} /></svg>
)
const icons = {
  pin: 'M12 22s7-6.2 7-12a7 7 0 10-14 0c0 5.8 7 12 7 12zm0-9a3 3 0 110-6 3 3 0 010 6z',
  truck: 'M2 6h11v10H2zM13 9h4l4 4v3h-8M6 19a2 2 0 100-4 2 2 0 000 4zm11 0a2 2 0 100-4 2 2 0 000 4z',
  card: 'M3 6h18v12H3zM3 10h18M6 15h4',
  wallet: 'M4 7h14a2 2 0 012 2v9H4a1 1 0 01-1-1V6a2 2 0 012-2h11v3M16 13h4',
  bank: 'M3 10l9-6 9 6M5 10v8m4-8v8m6-8v8m4-8v8M3 21h18',
  bag: 'M5 8h14l-1 13H6zM9 8V6a3 3 0 016 0v2',
  trash: 'M4 7h16M10 7V4h4v3m4 0-1 14H7L6 7m4 4v6m4-6v6',
  lock: 'M6 11h12v10H6zM8 11V8a4 4 0 018 0v3',
  cart: 'M3 4h2l2.5 11h10L20 8H7M9 20a1 1 0 100-2 1 1 0 000 2zm8 0a1 1 0 100-2 1 1 0 000 2z',
  check: 'M5 12l5 5 9-10',
  x: 'M7 7l10 10M17 7 7 17',
}

function Stepper({ current }) {
  return (
    <ol className="co-steps" aria-label="Checkout progress">
      {steps.map((step, i) => {
        const state = i < current ? 'done' : i === current ? 'current' : 'todo'
        return (
          <li key={step} className={`co-step ${state}`} aria-current={state === 'current' ? 'step' : undefined}>
            <span className="co-step-dot">
              {i === 0 && svg(icons.cart)}
              {i === 1 && <span className="co-ring" />}
              {i === 2 && svg(state === 'done' ? icons.check : icons.x)}
              {i === 3 && svg(icons.check)}
            </span>
            <span className="co-step-label">{step}</span>
          </li>
        )
      })}
    </ol>
  )
}

function PayBadges({ id }) {
  if (id === 'card') return (
    <span className="co-badges" aria-hidden="true">
      <span className="co-visa">VISA</span>
      <span className="co-mc"><i /><i /></span>
      <span className="co-amex">AMEX</span>
    </span>
  )
  if (id === 'wallet') return (
    <span className="co-badges" aria-hidden="true">
      <span className="co-paypal"><b>Pay</b>Pal</span>
      <span className="co-apay">Apple Pay</span>
    </span>
  )
  return null
}

export default function Checkout({ hidden, user = null, items, onUpdateQty, onRemove, onOpenAccount, onNavigate, onPlaced }) {
  const [address, setAddress] = useState(loadAddress)
  const [editing, setEditing] = useState(false)
  const [shipping, setShipping] = useState('regular')
  const [payment, setPayment] = useState('card')
  const [placed, setPlaced] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    if (!user) return undefined

    let cancelled = false
    fetchAddresses()
      .then((rows) => {
        if (cancelled || !Array.isArray(rows) || rows.length === 0) return
        const primary = rows.find((row) => row.is_default) || rows[0]
        setAddress({
          id: primary.id,
          name: primary.recipient_name,
          phone: primary.phone,
          street: primary.street,
          city: primary.city,
        })
      })
      .catch(() => {})

    return () => { cancelled = true }
  }, [user])

  const ship = shippingOptions.find((o) => o.id === shipping)
  const count = items.reduce((t, i) => t + i.quantity, 0)
  const subtotal = items.reduce((t, { product, quantity }) => t + Math.round(product.price * 100) * quantity, 0)
  const total = items.length ? subtotal + ship.cents : 0

  function changeQty(key, delta) {
    onUpdateQty(key, delta)
    setErrorMessage('')
  }

  function remove(key) {
    onRemove([key])
    setErrorMessage('')
  }

  async function saveAddress(event) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const next = {
      id: address.id,
      name: String(formData.get('name') || '').trim(),
      phone: String(formData.get('phone') || '').trim(),
      street: String(formData.get('street') || '').trim(),
      city: String(formData.get('city') || '').trim(),
    }

    setErrorMessage('')

    if (user) {
      try {
        const payload = {
          recipient_name: next.name,
          phone: next.phone,
          street: next.street,
          city: next.city,
          is_default: true,
        }
        const saved = next.id
          ? await apiUpdateAddress(next.id, payload)
          : await apiCreateAddress(payload)
        setAddress({
          id: saved.id,
          name: saved.recipient_name,
          phone: saved.phone,
          street: saved.street,
          city: saved.city,
        })
        setEditing(false)
      } catch (err) {
        setErrorMessage(err.message || 'Unable to save address.')
      }
      return
    }

    setAddress(next)
    setEditing(false)
    try {
      localStorage.setItem(addressKey, JSON.stringify({
        name: next.name,
        phone: next.phone,
        street: next.street,
        city: next.city,
      }))
    } catch { /* in-memory only */ }
  }

  async function proceed() {
    if (!user) {
      setErrorMessage('Please log in to place an order.')
      onOpenAccount?.()
      return
    }

    setSubmitting(true)
    setErrorMessage('')

    try {
      let addressId = address.id
      if (!addressId) {
        const createdAddress = await apiCreateAddress({
          recipient_name: address.name,
          phone: address.phone,
          street: address.street,
          city: address.city,
          is_default: true,
        })
        addressId = createdAddress.id
        setAddress((prev) => ({ ...prev, id: addressId }))
      }

      const order = await apiCreateOrder({
        address_id: addressId,
        shipping_method: shipping,
        payment_method: payment,
      })

      setPlaced({
        number: order.order_number || orderNumber(),
        total: Math.round(Number(order.total) * 100),
        count,
        payment,
        ship,
      })
      onPlaced(items, true)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      setErrorMessage(err.message || 'Unable to place order.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="co-page" hidden={hidden}>
      <header className="co-hero">
        <img className="co-title" src="/assets/checkout-title.webp" width={560} height={160} alt="Checkout" fetchPriority="high" />
        <Stepper current={placed ? 3 : 1} />
      </header>

      <div className="co-body">
        {placed ? (
          <section className="co-panel co-done" aria-live="polite">
            <span className="co-done-badge">{svg(icons.check)}</span>
            <h1>Order placed!</h1>
            <p>Thanks, {address.name.split(' ')[0]}. Your order <b>{placed.number}</b> ({placed.count} {placed.count === 1 ? 'item' : 'items'}) is on its way.</p>
            <dl>
              <div><dt>Total paid</dt><dd>{money(placed.total)}</dd></div>
              <div><dt>Payment</dt><dd>{paymentOptions.find((o) => o.id === placed.payment).name}</dd></div>
              <div><dt>Shipping</dt><dd>{placed.ship.name} · {placed.ship.eta.replace('Est. ', '')}</dd></div>
            </dl>
            <p className="co-note">Order saved to your account in MySQL.</p>
            <a className="co-cta" href={viewHref('Shop')} onClick={onNavigate}>Continue Shopping →</a>
          </section>
        ) : (
          <>
            <div className="co-left">
              <section className="co-panel" aria-labelledby="co-ship-info">
                <div className="co-panel-head">
                  <h2 id="co-ship-info">{svg(icons.pin, { className: 'co-ico' })}Shipping Information</h2>
                  {!editing && <button type="button" className="co-link" onClick={() => setEditing(true)}>Change</button>}
                </div>
                {editing ? (
                  <form className="co-address-form" onSubmit={saveAddress}>
                    <label>Full name<input name="name" defaultValue={address.name} required autoComplete="name" /></label>
                    <label>Phone<input name="phone" defaultValue={address.phone} required autoComplete="tel" /></label>
                    <label className="wide">Street<input name="street" defaultValue={address.street} required autoComplete="street-address" /></label>
                    <label className="wide">City / Region / Postal code<input name="city" defaultValue={address.city} required /></label>
                    <div className="wide co-form-actions">
                      <button type="button" className="co-link" onClick={() => setEditing(false)}>Cancel</button>
                      <button type="submit" className="co-save">Save address</button>
                    </div>
                  </form>
                ) : (
                  <address className="co-address">
                    <b>{address.name}</b>
                    <span>{address.phone}</span>
                    <span>{address.street}</span>
                    <span>{address.city}</span>
                    <span className="co-map" aria-hidden="true">{svg(icons.pin)}</span>
                  </address>
                )}
              </section>

              <section className="co-panel" aria-labelledby="co-ship-method">
                <h2 id="co-ship-method">{svg(icons.truck, { className: 'co-ico' })}Shipping Method</h2>
                <div className="co-options" role="radiogroup" aria-labelledby="co-ship-method">
                  {shippingOptions.map((o) => (
                    <label key={o.id} className={shipping === o.id ? 'co-option on' : 'co-option'}>
                      <input type="radio" name="shipping" value={o.id} checked={shipping === o.id} onChange={() => setShipping(o.id)} />
                      <span className="co-radio" aria-hidden="true" />
                      <span className="co-option-text"><b>{o.name}</b><small>{o.eta}</small></span>
                      <span className="co-option-price">{money(o.cents)}</span>
                    </label>
                  ))}
                </div>
              </section>

              <section className="co-panel" aria-labelledby="co-pay-method">
                <h2 id="co-pay-method">{svg(icons.card, { className: 'co-ico' })}Payment Method</h2>
                <div className="co-options" role="radiogroup" aria-labelledby="co-pay-method">
                  {paymentOptions.map((o) => (
                    <label key={o.id} className={payment === o.id ? 'co-option slim on' : 'co-option slim'}>
                      <input type="radio" name="payment" value={o.id} checked={payment === o.id} onChange={() => setPayment(o.id)} />
                      <span className="co-radio" aria-hidden="true" />
                      <span className="co-option-text co-row">{svg(icons[o.id], { className: 'co-pay-ico' })}<b>{o.name}</b></span>
                      <PayBadges id={o.id} />
                    </label>
                  ))}
                </div>
              </section>
            </div>

            <aside className="co-panel co-summary" aria-labelledby="co-summary-title">
              <div className="co-panel-head">
                <h2 id="co-summary-title">{svg(icons.bag, { className: 'co-ico' })}Order Summary</h2>
                <span className="co-count">{count} {count === 1 ? 'item' : 'items'}</span>
              </div>

              {items.length ? (
                <ul className="co-lines">
                  {items.map((item, i) => {
                    const { product: p, size, quantity } = item
                    const key = cartItemKey(item)
                    const name = `${p.brand} ${p.model}`
                    return (
                      <li key={key} className="co-line" style={{ '--i': i }}>
                        <span className="co-thumb"><img src={p.img} alt="" decoding="async" /></span>
                        <span className="co-line-copy"><b>{name}</b><small>{p.cat} · Size {size}</small></span>
                        <span className="co-qty">
                          <button type="button" aria-label={`Decrease ${name}`} disabled={quantity === 1} onClick={() => changeQty(key, -1)}>−</button>
                          <output aria-label={`Quantity of ${name}`}>{quantity}</output>
                          <button type="button" aria-label={`Increase ${name}`} onClick={() => changeQty(key, 1)}>+</button>
                        </span>
                        <span className="co-line-price">{money(Math.round(p.price * 100) * quantity)}</span>
                        <button type="button" className="co-trash" aria-label={`Remove ${name}`} onClick={() => remove(key)}>{svg(icons.trash)}</button>
                      </li>
                    )
                  })}
                </ul>
              ) : (
                <div className="co-empty">
                  <p>Your checkout is empty.</p>
                  <a className="co-link" href={viewHref('Shop')} onClick={onNavigate}>Browse sneakers →</a>
                </div>
              )}

              <dl className="co-totals">
                <div><dt>Subtotal</dt><dd>{money(subtotal)}</dd></div>
                <div><dt>Shipping</dt><dd>{items.length ? money(ship.cents) : money(0)}</dd></div>
                <div className="co-total"><dt>Total</dt><dd key={total}>{money(total)}</dd></div>
              </dl>

              {errorMessage && <p className="co-error" role="alert">{errorMessage}</p>}

              <button type="button" className="co-pay" disabled={!items.length || editing || submitting} onClick={proceed}>
                {svg(icons.lock)}<span>{submitting ? 'Placing order...' : 'Proceed to Payment'}</span><span aria-hidden="true" className="co-pay-arrow">›</span>
              </button>
              {editing && <p className="co-hint">Save your address to continue.</p>}
              {!user && items.length > 0 && (
                <p className="co-hint">
                  Log in required to save orders.{' '}
                  <button type="button" className="co-link" onClick={onOpenAccount}>Log in now</button>
                </p>
              )}
            </aside>
          </>
        )}
      </div>
    </div>
  )
}
