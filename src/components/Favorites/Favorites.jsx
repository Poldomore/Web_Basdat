import { useState } from 'react'
import Icon from '../Icon'
import { shopProducts } from '../../data/shop'
import { productHref, viewHref } from '../../navigation'
import '../Shop/Shop.css'
import './Favorites.css'

const LEAVE_MS = 320
const heart = <Icon><path d="M12 20s-7-4.5-7-10a4 4 0 017-2.5A4 4 0 0119 10c0 5.5-7 10-7 10z" /></Icon>

export default function Favorites({ hidden, products = shopProducts, liked, onWish, onNavigate }) {
  const [sort, setSort] = useState('recent')
  const [leaving, setLeaving] = useState([])

  const items = products.filter((p) => liked[p.img])
  if (sort === 'recent') items.sort((a, b) => liked[b.img] - liked[a.img])
  if (sort === 'price-asc') items.sort((a, b) => a.price - b.price)
  if (sort === 'price-desc') items.sort((a, b) => b.price - a.price)
  if (sort === 'rating') items.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))

  function remove(img) {
    setLeaving((current) => [...current, img])
    // Let the card play its exit before it leaves the list.
    setTimeout(() => {
      onWish(img)
      setLeaving((current) => current.filter((i) => i !== img))
    }, LEAVE_MS)
  }

  function back(event) {
    if (window.history.length > 1) {
      event.preventDefault()
      window.history.back()
    } else {
      onNavigate(event)
    }
  }

  return (
    <div className="shop-page fav-page" hidden={hidden}>
      <header className="fav-hero">
        <img src="/assets/favorites-banner.webp" srcSet="/assets/favorites-banner-840.webp 840w, /assets/favorites-banner.webp 1672w"
          sizes="100vw" width={1672} height={250} fetchPriority="high" alt="My Favorites. Your saved items in one place." />
      </header>

      <section className="catalog">
        <main className="fav-main" id="shop-collection" tabIndex={-1}>
          <div className="shop-head fav-head">
            <a className="fav-back" href="/" onClick={back} aria-label="Back">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m6-6-6 6 6 6" /></svg>
            </a>
            <h1>
              <svg className="fav-bolt" viewBox="0 0 12 20" aria-hidden="true"><path d="M7 0 0 12h4.5L3 20l9-12.5H7.2z" /></svg>
              My Favorites
            </h1>
            <small key={items.length}>{items.length} {items.length === 1 ? 'item' : 'items'}</small>
            {items.length > 1 && (
              <label className="sort">
                Sort By
                <select value={sort} onChange={(e) => setSort(e.target.value)}>
                  <option value="recent">Recently Added</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="rating">Top Rated</option>
                </select>
              </label>
            )}
          </div>

          {items.length ? (
            <div className="fav-grid" key={sort}>
              {items.map((p, i) => (
                <article key={p.img} className={leaving.includes(p.img) ? 'card fav-card leaving' : 'card fav-card'} style={{ '--i': i }}>
                  <a className="card-link" href={productHref(p)} onClick={onNavigate} aria-label={`${p.brand} ${p.model}`} />
                  <div className="card-img"><img src={p.img} alt="" loading="lazy" decoding="async" /></div>
                  <div className="card-info">
                    <b>{p.brand}</b>
                    <span className="card-model">{p.model}</span>
                    <span className="card-price">${p.price}</span>
                    {p.reviews > 0
                      ? (
                        <span className="fav-rating" aria-label={`Rated ${p.rating} out of 5, ${p.reviews} reviews`}>
                          <span className="fav-stars" style={{ '--fill': `${(p.rating / 5) * 100}%` }} aria-hidden="true" />
                          <em aria-hidden="true">{p.rating} ({p.reviews})</em>
                        </span>
                      )
                      : <small>No reviews yet</small>}
                  </div>
                  <button type="button" className="card-heart on" aria-label={`Remove ${p.brand} ${p.model} from favorites`}
                    onClick={() => remove(p.img)}>{heart}</button>
                </article>
              ))}
            </div>
          ) : (
            <div className="fav-empty">
              <span className="fav-empty-heart" aria-hidden="true">{heart}</span>
              <b>No favorites yet</b>
              <p>Tap the heart on any sneaker to save it here.</p>
              <a href={viewHref('Shop')} onClick={onNavigate}>Shop Now →</a>
            </div>
          )}
        </main>
      </section>
    </div>
  )
}
