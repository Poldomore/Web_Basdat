import { useMemo, useState } from 'react'
import Icon from '../Icon'
import { belongsToCollection, collectionTitles, shopProducts } from '../../data/shop'
import { productHref } from '../../navigation'
import './Shop.css'

const PAGE_SIZE = 16
const banners = {
  all: {
    image: {
      src: '/assets/shop-all-collection.webp',
      srcSet: '/assets/shop-all-collection-840.webp 840w, /assets/shop-all-collection-1440.webp 1440w, /assets/shop-all-collection.webp 2172w',
      sizes: '100vw',
      width: 2172,
      height: 724,
    },
    alt: 'Shop All. Sneakers for every style.',
    action: 'Explore Collection',
    // Bounds of the printed button in the 2172×724 artwork.
    bounds: { x: 492, y: 514, width: 626, height: 166 },
    cutout: 'polygon(9% 33%, 93% 1%, 100% 28%, 94% 64%, 0 100%, 6% 61%)',
  },
  Men: {
    image: {
      src: '/assets/men-collection.webp',
      srcSet: '/assets/men-collection-840.webp 840w, /assets/men-collection-1440.webp 1440w, /assets/men-collection.webp 2172w',
      sizes: '100vw',
      width: 2172,
      height: 724,
    },
    alt: 'Men’s Shoes. Premium sneakers for modern men.',
    action: 'Explore Men’s Collection',
    bounds: { x: 475, y: 518, width: 650, height: 155 },
    cutout: 'polygon(7.7% 22%, 94.6% 2.6%, 98.9% 32%, 93% 59%, 0 98%, 3.8% 56%)',
  },
  Women: {
    image: {
      src: '/assets/women-collection.webp',
      srcSet: '/assets/women-collection-840.webp 840w, /assets/women-collection-1440.webp 1440w, /assets/women-collection.webp 2172w',
      sizes: '100vw',
      width: 2172,
      height: 724,
    },
    alt: 'Women’s Shoes. Stylish sneakers for every woman.',
    action: 'Explore Women’s Collection',
    bounds: { x: 465, y: 518, width: 660, height: 155 },
    cutout: 'polygon(7.6% 20.6%, 94.7% 2.6%, 99.2% 30%, 94.7% 56%, 0 98%, 3.8% 56%)',
  },
  Kids: {
    image: {
      src: '/assets/kids-collection.webp',
      srcSet: '/assets/kids-collection-840.webp 840w, /assets/kids-collection-1440.webp 1440w, /assets/kids-collection.webp 2172w',
      sizes: '100vw',
      width: 2172,
      height: 724,
    },
    alt: 'Kids’ Shoes. Comfy sneakers for active kids.',
    action: 'Explore Kids’ Collection',
    bounds: { x: 470, y: 530, width: 675, height: 155 },
    cutout: 'polygon(5.2% 21%, 93.3% 3%, 99.3% 32%, 93.3% 58%, 0 97%, 3% 58%)',
  },
}

function ShopBanner({ banner, hidden }) {
  const { image, alt, action, bounds, cutout } = banner
  const loading = hidden ? 'lazy' : undefined
  const style = {
    '--action-x': bounds.x,
    '--action-y': bounds.y,
    '--action-width': bounds.width,
    '--action-height': bounds.height,
    '--action-cutout': cutout,
  }
  return (
    <div className="shop-banner" style={style}>
      <img {...image} loading={loading} fetchPriority="high" alt={alt} />
      <a className="shop-banner-action" href="#shop-collection" aria-label={action}>
        <span className="shop-banner-sticker" aria-hidden="true">
          <span className="shop-banner-cutout"><img {...image} loading={loading} alt="" /></span>
        </span>
      </a>
    </div>
  )
}

const AUDIENCES = ['Men', 'Women', 'Kids', 'Unisex']
const BRANDS_SHOWN = 5
const PRICE_STEP = 10

function toggleIn(list, value) {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value]
}

function FilterGroup({ title, children }) {
  return (
    <details className="filter-group" open>
      <summary>{title}<span className="filter-chevron" aria-hidden="true" /></summary>
      <div className="filter-body">{children}</div>
    </details>
  )
}

function Check({ label, checked, onChange, count }) {
  return (
    <label className="filter-check">
      <input type="checkbox" checked={checked} onChange={onChange} />
      <span className="filter-box" aria-hidden="true" />
      <span className="filter-label">{label}</span>
      <span className="filter-count">{count}</span>
    </label>
  )
}

export default function Shop({ tab, hidden, products = shopProducts, onNavigate, liked, onWish }) {
  const title = collectionTitles[tab]
  const banner = title ? banners[tab] : banners.all
  const allBrands = useMemo(() => [...new Set(products.map((p) => p.brand))]
    .sort((a, b) => products.filter((p) => p.brand === b).length - products.filter((p) => p.brand === a).length || a.localeCompare(b)),
  [products])
  const priceCeil = useMemo(() => (products.length ? Math.ceil(Math.max(...products.map((p) => p.price)) / 50) * 50 : 250), [products])
  const [sort, setSort] = useState('featured')
  const [page, setPage] = useState(1)
  const [audiences, setAudiences] = useState([])
  const [brands, setBrands] = useState([])
  const [price, setPrice] = useState([0, priceCeil])
  const [moreBrands, setMoreBrands] = useState(false)
  const [filtersOpen, setFiltersOpen] = useState(false)

  const base = useMemo(
    () => (title ? products.filter((product) => belongsToCollection(product, tab)) : products),
    [products, tab, title],
  )

  const sorted = useMemo(() => {
    const arr = base.filter((p) =>
      (!audiences.length || audiences.includes(p.audience))
      && (!brands.length || brands.includes(p.brand))
      && p.price >= price[0] && p.price <= price[1])
    if (sort === 'price-asc') arr.sort((a, b) => a.price - b.price)
    if (sort === 'price-desc') arr.sort((a, b) => b.price - a.price)
    if (sort === 'rating') arr.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
    return arr
  }, [base, audiences, brands, price, sort])

  const brandList = allBrands.filter((b) => base.some((p) => p.brand === b))
  const shownBrands = moreBrands ? brandList : brandList.slice(0, BRANDS_SHOWN)
  const activeCount = audiences.length + brands.length + (price[0] > 0 || price[1] < priceCeil ? 1 : 0)
  const pages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE))
  const visible = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  // Changing this key re-mounts the grid so the cards replay their entrance.
  const gridKey = [sort, page, audiences.join(), brands.join(), price.join()].join('|')

  const update = (setter) => (value) => { setter(value); setPage(1) }
  const setAud = update(setAudiences)
  const setBr = update(setBrands)
  const setPr = update(setPrice)
  const clearAll = () => { setAudiences([]); setBrands([]); setPrice([0, priceCeil]); setPage(1) }
  const fill = { '--lo': `${(price[0] / priceCeil) * 100}%`, '--hi': `${(price[1] / priceCeil) * 100}%` }

  return (
    <div className="shop-page" hidden={hidden}>
      {banner && <ShopBanner key={tab} banner={banner} hidden={hidden} />}
      <section className="catalog">
        <div className="catalog-inner">
          <aside className={filtersOpen ? 'filters open' : 'filters'} aria-label="Filters">
            <button type="button" className="filters-title" aria-expanded={filtersOpen} onClick={() => setFiltersOpen(!filtersOpen)}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0" /><circle cx="16" cy="6" r="2" /><circle cx="10" cy="12" r="2" /><circle cx="18" cy="18" r="2" /></svg>
              Filters
              {activeCount > 0 && <span className="filters-badge">{activeCount}</span>}
            </button>
            <div className="filters-panel">
              {!title && (
                <FilterGroup title="Category">
                  {AUDIENCES.map((a) => (
                    <Check key={a} label={a} checked={audiences.includes(a)} onChange={() => setAud(toggleIn(audiences, a))}
                      count={base.filter((p) => p.audience === a).length} />
                  ))}
                </FilterGroup>
              )}
              <FilterGroup title="Brand">
                {shownBrands.map((b) => (
                  <Check key={b} label={b} checked={brands.includes(b)} onChange={() => setBr(toggleIn(brands, b))}
                    count={base.filter((p) => p.brand === b).length} />
                ))}
                {brandList.length > BRANDS_SHOWN && (
                  <button type="button" className={moreBrands ? 'see-more open' : 'see-more'} onClick={() => setMoreBrands(!moreBrands)}>
                    {moreBrands ? 'See Less' : 'See More'}<span className="filter-chevron" aria-hidden="true" />
                  </button>
                )}
              </FilterGroup>
              <FilterGroup title="Price">
                <div className="price-range" style={fill}>
                  <input type="range" min="0" max={priceCeil} step={PRICE_STEP} value={price[0]} aria-label="Minimum price"
                    onChange={(e) => setPr([Math.min(Number(e.target.value), price[1] - PRICE_STEP), price[1]])} />
                  <input type="range" min="0" max={priceCeil} step={PRICE_STEP} value={price[1]} aria-label="Maximum price"
                    onChange={(e) => setPr([price[0], Math.max(Number(e.target.value), price[0] + PRICE_STEP)])} />
                </div>
                <output className="price-out">${price[0]} – ${price[1]}</output>
              </FilterGroup>
              {activeCount > 0 && <button type="button" className="clear-filters" onClick={clearAll}>Clear all filters</button>}
            </div>
          </aside>

          <main id="shop-collection" className="catalog-main" tabIndex={-1}>
            <div className="shop-head">
              <h1>{title ?? 'All Sneakers'}</h1>
              <small key={sorted.length}>{sorted.length} {sorted.length === 1 ? 'product' : 'products'}</small>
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

            {visible.length ? (
              <div className="shop-grid" key={gridKey}>
                {visible.map((p, i) => (
                  <article key={p.model} className="card" style={{ '--i': i }}>
                    <a className="card-link" href={productHref(p, tab)} onClick={onNavigate} aria-label={`${p.brand} ${p.model}`} />
                    <div className="card-img">
                      <img src={p.img} alt="" loading="lazy" decoding="async" />
                    </div>
                    <button type="button" aria-label="wishlist" aria-pressed={Boolean(liked[p.img])}
                      className={liked[p.img] ? 'card-heart on' : 'card-heart'} onClick={() => onWish(p.img)}>
                      <Icon><path d="M12 20s-7-4.5-7-10a4 4 0 017-2.5A4 4 0 0119 10c0 5.5-7 10-7 10z" /></Icon>
                    </button>
                    <div className="card-info">
                      <b>{p.brand}</b>
                      <span className="card-model">{p.model}</span>
                      <small>{p.cat}</small>
                      <div className="card-foot">
                        <span className="card-price">${p.price}</span>
                        {p.reviews > 0
                          ? <span className="stars">★★★★★ <em>{p.rating} ({p.reviews})</em></span>
                          : <small>No reviews yet</small>}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="shop-empty">
                <b>No sneakers match those filters.</b>
                <button type="button" onClick={clearAll}>Clear filters</button>
              </div>
            )}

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
      </section>
    </div>
  )
}
