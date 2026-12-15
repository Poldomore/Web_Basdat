import { useEffect, useMemo, useRef, useState } from 'react'
import Icon from '../Icon'
import { shopProducts } from '../../data/shop'
import { productHref } from '../../navigation'
import './Search.css'

const MAX_RESULTS = 6
const suggestions = ['Nike', 'adidas', 'New Balance', 'Running', 'Lifestyle']

function matches(product, terms) {
  const text = `${product.brand} ${product.model} ${product.cat} ${product.audience}`.toLowerCase()
  return terms.every((term) => text.includes(term))
}

export default function Search({ products = shopProducts, onClose, onNavigate }) {
  const dialog = useRef(null)
  const input = useRef(null)
  const [query, setQuery] = useState('')
  const terms = useMemo(() => query.trim().toLowerCase().split(/\s+/).filter(Boolean), [query])
  const results = useMemo(
    () => (terms.length ? products.filter((p) => matches(p, terms)).slice(0, MAX_RESULTS) : []),
    [products, terms],
  )

  useEffect(() => {
    const modal = dialog.current
    modal.showModal()
    input.current.focus()
    return () => modal.close()
  }, [])

  function dismiss() {
    dialog.current.close()
    onClose()
  }

  function open(event) {
    onNavigate(event)
    dismiss()
  }

  function submit(event) {
    event.preventDefault()
    // Enter jumps straight to the best match.
    dialog.current.querySelector('.search-result')?.click()
  }

  return (
    <dialog ref={dialog} className="search-dialog" aria-label="Search products"
      onCancel={(event) => { event.preventDefault(); dismiss() }}
      onClick={(event) => { if (event.target === event.currentTarget) dismiss() }}>
      <div className="search-scene">
        <form className="search-bar" role="search" onSubmit={submit}>
          <span className="search-slash search-slash-a" aria-hidden="true" />
          <span className="search-slash search-slash-b" aria-hidden="true" />
          <div className="search-field">
            <Icon><circle cx="11" cy="11" r="6" /><path d="M16 16l4 4" /></Icon>
            <input ref={input} type="search" value={query} onChange={(e) => setQuery(e.target.value)}
              placeholder="Search for sneakers, brands, or styles..." aria-label="Search for sneakers, brands, or styles"
              autoComplete="off" spellCheck="false" />
            <button type="submit" className="search-go">Search</button>
          </div>
        </form>

        <div className="search-panel" aria-live="polite">
          {!terms.length && (
            <div className="search-suggest">
              <span>Popular:</span>
              {suggestions.map((s, i) => (
                <button key={s} type="button" style={{ '--i': i }} onClick={() => { setQuery(s); input.current.focus() }}>{s}</button>
              ))}
            </div>
          )}
          {terms.length > 0 && results.length > 0 && (
            <ul className="search-results" key={query}>
              {results.map((p, i) => (
                <li key={p.model} style={{ '--i': i }}>
                  <a className="search-result" href={productHref(p)} onClick={open}>
                    <span className="search-thumb"><img src={p.img} alt="" decoding="async" /></span>
                    <span className="search-copy"><b>{p.brand}</b><span>{p.model}</span><small>{p.cat}</small></span>
                    <span className="search-price">${p.price}</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
          {terms.length > 0 && !results.length && (
            <p className="search-empty">No sneakers found for “{query.trim()}”.</p>
          )}
        </div>
        <button type="button" className="search-close" onClick={dismiss}>Esc to close</button>
      </div>
    </dialog>
  )
}
