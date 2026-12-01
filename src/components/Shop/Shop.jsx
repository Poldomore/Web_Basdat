import { useMemo, useState } from 'react'
import Icon from '../Icon'
import { belongsToCollection, collectionTitles, shopProducts } from '../../data/shop'
import { productHref } from '../../navigation'
import '../BestSellers/BestSellers.css'
import './Shop.css'

const PAGE_SIZE = 16
const bannerImage = {
  src: '/assets/shop-all-collection.webp',
  srcSet: '/assets/shop-all-collection-840.webp 840w, /assets/shop-all-collection-1440.webp 1440w, /assets/shop-all-collection.webp 2172w',
  sizes: '100vw',
  width: 2172,
  height: 724,
}

export default function Shop({ tab, hidden, onNavigate, liked, onWish }) {
  const title = collectionTitles[tab]
  const [sort, setSort] = useState('featured')
  const [page, setPage] = useState(1)

  const sorted = useMemo(() => {
    const arr = title ? shopProducts.filter((product) => belongsToCollection(product, tab)) : [...shopProducts]
    if (sort === 'price-asc') arr.sort((a, b) => a.price - b.price)
    if (sort === 'price-desc') arr.sort((a, b) => b.price - a.price)
    if (sort === 'rating') arr.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
    return arr
  }, [sort, tab, title])

  const pages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE))
  const visible = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  return (
    <div hidden={hidden}>
      {!title && (
        <div className="shop-banner">
          <img {...bannerImage} loading={hidden ? 'lazy' : undefined} fetchPriority="high" alt="Shop All. Sneakers for every style." />
          <a className="shop-banner-action" href="#shop-collection" aria-label="Explore Collection">
            <span className="shop-banner-sticker" aria-hidden="true">
              <span className="shop-banner-cutout"><img {...bannerImage} loading={hidden ? 'lazy' : undefined} alt="" /></span>
            </span>
          </a>
        </div>
      )}
      <main id="shop-collection" className={title ? 'wrap shop-category' : 'wrap'} tabIndex={-1}>
        <div className="shop-head">
          <div>
            <h1>{title ?? 'All Sneakers'}</h1>
            <small>{sorted.length} products</small>
          </div>
          <label className="sort">
            Sort By
            <select value={sort} onChange={(e) => { setSort(e.target.value); setPage(1) }}>
              <option value="featured">Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
            </select>
          </label>
        </div>
        <div className="shop-grid">
          {visible.map((p) => (
            <div key={p.model} className="product">
              <div className="pimg">
                <a className="pimg-click" href={productHref(p, tab)} onClick={onNavigate}>
                  <img src={p.img} alt={`${p.brand} ${p.model}`} loading="lazy" decoding="async" />
                </a>
                <button type="button" aria-label="wishlist" aria-pressed={Boolean(liked[p.img])}
                  className={liked[p.img] ? 'heart on' : 'heart'} onClick={() => onWish(p.img)}>
                  <Icon><path d="M12 20s-7-4.5-7-10a4 4 0 017-2.5A4 4 0 0119 10c0 5.5-7 10-7 10z" /></Icon>
                </button>
              </div>
              <b>{p.brand}</b>
              <span>{p.model}</span>
              <small>{p.cat}</small>
              <span className="price">${p.price}</span>
              {p.reviews > 0 ? <span className="stars">★★★★★ <em>{p.rating} ({p.reviews})</em></span> : <small>No reviews yet</small>}
            </div>
          ))}
        </div>
        {pages > 1 && (
          <div className="pager">
            <button disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="Previous">←</button>
            {Array.from({ length: pages }, (_, i) => (
              <button key={i + 1} className={page === i + 1 ? 'on' : ''} onClick={() => setPage(i + 1)}>{i + 1}</button>
            ))}
            <button disabled={page >= pages} onClick={() => setPage(page + 1)} aria-label="Next">→</button>
          </div>
        )}
      </main>
    </div>
  )
}
