import { useEffect, useRef, useState } from 'react'
import { cartItemKey } from '../../data/cart'
import Icon from '../Icon'
import './Cart.css'

const cart = 'M2 4h3l3.5 12h11L23 7H6m5 13a1 1 0 1 1-2 0 1 1 0 0 1 2 0zm8 0a1 1 0 1 1-2 0 1 1 0 0 1 2 0z'
const trash = 'M3 6h18M9 6V3h6v3m4 0-1 15H6L5 6m5 4v7m4-7v7'
const tag = 'M20 3h-7L3 13l8 8 10-10V4zM16 8h.01'
const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const formatMoney = (cents) => dollars.format(cents / 100)
const countLabel = (count) => `${count} ${count === 1 ? 'item' : 'items'}`

function CartLine({ item, selected, onToggle, onQuantity, onRemove }) {
  const { product, size, quantity } = item
  const name = `${product.brand} ${product.model}`
  const label = `${name}, size ${size}`

  return (
    <li className="cart-line">
      <input className="cart-checkbox" type="checkbox" aria-label={`Select ${label}`}
        checked={selected} onChange={onToggle} />
      <div className="cart-product">
        <span className="cart-thumbnail"><img src={product.img} alt="" decoding="async" /></span>
        <span className="cart-product-copy"><strong>{name}</strong><small>Size {size}</small></span>
      </div>
      <div className="cart-quantity">
        <button type="button" data-quantity="minus" aria-label={`Decrease quantity of ${label}`}
          disabled={quantity === 1} onClick={() => onQuantity(-1)}>−</button>
        <output aria-label={`Quantity of ${label}`}>{quantity}</output>
        <button type="button" data-quantity="plus" aria-label={`Increase quantity of ${label}`}
          onClick={() => onQuantity(1)}>+</button>
      </div>
      <span className="cart-price">{formatMoney(Math.round(product.price * 100) * quantity)}</span>
      <button className="cart-delete cart-icon-button" type="button" aria-label={`Remove ${label}`} onClick={onRemove}>
        <Icon d={trash} />
      </button>
    </li>
  )
}

export default function Cart({ items, onChange, onClose }) {
  const dialog = useRef(null)
  const heading = useRef(null)
  const [excluded, setExcluded] = useState([])
  const [voucherOpen, setVoucherOpen] = useState(false)
  const [voucherApplied, setVoucherApplied] = useState(false)
  const [voucherMessage, setVoucherMessage] = useState('')
  const [checkoutMessage, setCheckoutMessage] = useState('')
  const selected = items.filter((item) => !excluded.includes(cartItemKey(item)))
  const allSelected = items.length > 0 && items.length === selected.length
  const totalQuantity = items.reduce((total, item) => total + item.quantity, 0)
  const selectedQuantity = selected.reduce((total, item) => total + item.quantity, 0)
  const subtotal = selected.reduce((total, { product, quantity }) => total + Math.round(product.price * 100) * quantity, 0)
  const discount = voucherApplied ? Math.round(subtotal * 0.1) : 0

  useEffect(() => {
    const modal = dialog.current
    modal.showModal()
    heading.current.focus({ preventScroll: true })
    return () => modal.close()
  }, [])

  function dismiss() {
    dialog.current.close()
    onClose()
  }

  function toggleItem(key) {
    setExcluded((current) => current.includes(key) ? current.filter((id) => id !== key) : [...current, key])
    setCheckoutMessage('')
  }

  function changeQuantity(key, change) {
    onChange((current) => current.map((item) => cartItemKey(item) === key
      ? { ...item, quantity: Math.max(1, item.quantity + change) }
      : item))
    setCheckoutMessage('')
  }

  function remove(keys) {
    onChange((current) => current.filter((item) => !keys.includes(cartItemKey(item))))
    setExcluded((current) => current.filter((key) => !keys.includes(key)))
    setCheckoutMessage('')
  }

  function applyVoucher(event) {
    event.preventDefault()
    const code = new FormData(event.currentTarget).get('code').trim().toUpperCase()
    const valid = code === 'DEMO10'
    setVoucherApplied(valid)
    setVoucherMessage(valid ? 'DEMO10 applied. Your preview total includes 10% off.' : 'That voucher is unavailable. Try DEMO10 for this preview.')
    setCheckoutMessage('')
  }

  return (
    <dialog ref={dialog} className="cart-dialog" aria-labelledby="cart-title" aria-describedby="cart-intro"
      onCancel={(event) => { event.preventDefault(); dismiss() }}
      onClick={(event) => { if (event.target === event.currentTarget) dismiss() }}>
      <div className="cart-scene">
        <header className="cart-mast">
          <Icon d={cart} />
          <div className="cart-heading">
            <h2 id="cart-title" ref={heading} tabIndex={-1}>Your <span>Cart</span></h2>
            <p id="cart-intro">Review your items before checkout.</p>
          </div>
        </header>
        <button className="cart-close cart-icon-button" type="button" aria-label="Close cart" onClick={dismiss}>
          <Icon d="m5 5 14 14M19 5 5 19" />
        </button>

        <div className="cart-body">
          <section aria-label="Cart items" className="cart-items">
            {items.length === 0 ? (
              <div className="cart-empty">
                <Icon d={cart} />
                <h3>Your cart is empty</h3>
                <button type="button" onClick={dismiss}>Continue shopping</button>
              </div>
            ) : (
              <>
                <ul className="cart-lines">
                  {items.map((item) => {
                    const key = cartItemKey(item)
                    return <CartLine key={key} item={item} selected={!excluded.includes(key)}
                      onToggle={() => toggleItem(key)} onQuantity={(change) => changeQuantity(key, change)}
                      onRemove={() => remove([key])} />
                  })}
                </ul>
                <div className="cart-bulk">
                  <label className="cart-select-all">
                    <input className="cart-checkbox" type="checkbox" checked={allSelected}
                      ref={(input) => { if (input) input.indeterminate = selected.length > 0 && !allSelected }}
                      onChange={() => { setExcluded(allSelected ? items.map(cartItemKey) : []); setCheckoutMessage('') }} />
                    Select All ({countLabel(totalQuantity)})
                  </label>
                  <button className="cart-remove-selected" type="button" disabled={!selected.length}
                    onClick={() => remove(selected.map(cartItemKey))}>
                    <Icon d={trash} /> Remove Selected
                  </button>
                </div>
              </>
            )}
          </section>

          <section className="cart-order" aria-labelledby="cart-summary-title">
            <div className="cart-summary">
              <h3 id="cart-summary-title">Order Summary</h3>
              <dl>
                <div><dt>Subtotal ({countLabel(selectedQuantity)})</dt><dd>{formatMoney(subtotal)}</dd></div>
                <div><dt>Shipping</dt><dd className="cart-shipping">Calculate later</dd></div>
                {voucherApplied && <div><dt>Demo voucher</dt><dd>−{formatMoney(discount)}</dd></div>}
                <div className="cart-total"><dt>Total</dt><dd data-cart-total>{formatMoney(subtotal - discount)}</dd></div>
              </dl>
            </div>

            <button className="cart-checkout" type="button" disabled={!selected.length}
              onClick={() => setCheckoutMessage('Checkout is a preview. No order was placed.')}>
              <Icon d={cart} /> <span>Proceed to Checkout</span> <span aria-hidden="true">→</span>
            </button>
            <button className="cart-voucher-toggle" type="button" aria-expanded={voucherOpen} aria-controls="cart-voucher"
              onClick={() => setVoucherOpen((open) => !open)}>
              <Icon d={tag} /> {voucherApplied ? 'Change Voucher' : 'Apply Voucher'}
            </button>

            <div id="cart-voucher" hidden={!voucherOpen}>
              <form className="cart-voucher-form" onSubmit={applyVoucher}>
                <label htmlFor="cart-voucher-code">Voucher code</label>
                <div>
                  <input id="cart-voucher-code" name="code" placeholder="DEMO10" autoComplete="off" required />
                  <button type="submit">Apply</button>
                </div>
              </form>
              <p className="cart-voucher-message" role="status">{voucherMessage}</p>
            </div>
            <p className="cart-message" role="status">{checkoutMessage}</p>
          </section>
        </div>

        <div className="cart-art" aria-hidden="true">
          <img src="/assets/account-poster.webp" alt="" decoding="async" />
        </div>
      </div>
    </dialog>
  )
}
