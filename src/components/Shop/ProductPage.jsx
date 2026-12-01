import { useEffect, useMemo, useRef, useState } from 'react'
import Icon from '../Icon'
import { shopProducts } from '../../data/shop'
import { collectionHref, productHref } from '../../navigation'
import './ProductPage.css'

const SIZES = ['40', '41', '42', '43', '44']
// ponytail: static demo reviews; ganti API reviews beneran kalau backend sudah ada
const REVIEWS = [
  { name: 'Alex Mathio', date: '13 Oct 2024', stars: 5, text: '“NextGen\u2019s dedication to sustainability and ethical practices resonates strongly with today\u2019s consumers, positioning the brand as a responsible choice in the fashion world.”' },
  { name: 'Sarah Wijaya', date: '28 Sep 2024', stars: 5, text: '“Super comfortable for daily wear. True to size, premium materials, and the quality is beyond expectation.”' },
  { name: 'Daniel Kurnia', date: '02 Sep 2024', stars: 4, text: '“Great design and fast shipping. Runs a bit narrow though — consider going half a size up.”' },
]
const CART = 'M3 4h2l2.5 11h10L20 8H7M9 19a1.5 1.5 0 100 .01M17 19a1.5 1.5 0 100 .01'
const transparentPixel = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'

const comma = (n) => n.toFixed(1).replace('.', ',')

export default function ProductPage({ product: p, onNavigate, onAddToCart, liked, onWish }) {
  const [size, setSize] = useState(null)
  const [added, setAdded] = useState(false)
  const [ri, setRi] = useState(0)
  const [start, setStart] = useState(0)
  const addedTimer = useRef(null)

  useEffect(() => () => window.clearTimeout(addedTimer.current), [])

  function addToCart() {
    onAddToCart(p, size)
    setAdded(true)
    window.clearTimeout(addedTimer.current)
    addedTimer.current = window.setTimeout(() => setAdded(false), 1500)
  }

  const others = useMemo(() => shopProducts.filter((x) => x.model !== p.model), [p.model])
  const cards = [0, 1, 2, 3].map((i) => others[(start + i) % others.length])
  const bars = useMemo(() => {
    const d5 = Math.round(p.reviews * 0.64), d4 = Math.round(p.reviews * 0.24)
    const d3 = Math.round(p.reviews * 0.08), d2 = Math.max(1, Math.round(p.reviews * 0.03))
    return [
      { s: 5, c: d5 }, { s: 4, c: d4 }, { s: 3, c: d3 }, { s: 2, c: d2 },
      { s: 1, c: Math.max(0, p.reviews - d5 - d4 - d3 - d2) },
    ]
  }, [p.reviews])
  const r = REVIEWS[ri % REVIEWS.length]

  return (
    <main className="pdp-page" aria-labelledby="product-title">
      <nav className="pdp-nav" aria-label="Shop navigation">
        <a className="pdp-back" href={collectionHref} onClick={onNavigate}>← Back to Shop</a>
      </nav>

      <section className="pdp-top" aria-labelledby="product-title">
        <picture className="pdp-art" aria-hidden="true">
          <source media="(min-width: 841px)" srcSet="/assets/pdp1.webp" />
          <img src={transparentPixel} width={1536} height={1024} fetchPriority="high" alt="" />
        </picture>
        <p className="pdp-caption pdp-eyebrow">Classic look, everyday fit.</p>
        <div className="ov-photo"><img src={p.img} fetchPriority="high" alt={`${p.brand} ${p.model}`} /></div>
        <div className="ov-buy">
          <span className="ov-pill">{p.cat} sneakers</span>
          <h1 id="product-title" tabIndex={-1}>{p.model}</h1>
          <small className="ov-brand"><span>★★★★★</span> ({p.reviews})</small>
          <div className="ov-price">${p.price}</div>
          <p className="ov-desc">Timeless design with premium materials and all-day comfort. Built for everyday wear with durable construction and classic style that never goes out of fashion.</p>
          <div className="ov-sizerow"><b>Size</b><span className="ov-guide">✎ Size Guide</span></div>
          <div className="ov-sizes" role="group" aria-label="Shoe size">
            {SIZES.map((s) => (
              <button type="button" key={s} className={size === s ? 'on' : ''} aria-pressed={size === s}
                onClick={() => { setSize(s); setAdded(false) }}>{s}</button>
            ))}
          </div>
          <button type="button" className="ov-cart" disabled={!size} onClick={addToCart}>
            {added ? 'Added to Cart ✓' : size ? <>Add to Cart <Icon><path d={CART} /></Icon></> : 'Select a size'}
          </button>
        </div>
        <ul className="pdp-caption pdp-perks" aria-label="Store benefits">
          <li>Free Shipping</li><li>100% Original</li><li>Easy Returns</li>
        </ul>
      </section>

      <section className="pdp-frame2" aria-labelledby="pdp-reviews-title">
        <picture className="pdp-art" aria-hidden="true">
          <source media="(min-width: 841px)" srcSet="/assets/pdp2.webp" />
          <img src={transparentPixel} width={1536} height={1024} loading="lazy" decoding="async" alt="" />
        </picture>
        <h2 id="pdp-reviews-title" className="pdp-caption pdp-section-title">Rating <span>&amp;</span> Reviews</h2>
        <div className="ov-rate">
          <div>
            <div className="ov-bignum">{comma(p.rating)}<small>/5</small></div>
            <div className="ov-count">({p.reviews} New Reviews)</div>
          </div>
          <div className="ov-bars">
            {bars.map((b) => (
              <div className="ov-barow" key={b.s}>
                <span className="ov-star">★</span><span>{b.s}</span>
                <span className="ov-bar"><i style={{ width: `${(b.c / bars[0].c) * 100}%` }} /></span>
                <span>{b.c}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="ov-say" aria-live="polite">
          <h3 className="pdp-caption pdp-review-title">What they say</h3>
          <div className="ov-sayhead">
            <span className="ov-ava">{r.name.split(' ').map((w) => w[0]).join('')}</span>
            <span className="ov-who"><b>{r.name}</b><span className="ov-rstars">{'★'.repeat(r.stars)}{'☆'.repeat(5 - r.stars)}</span></span>
            <span className="ov-date">{r.date}</span>
          </div>
          <p className="ov-quote">{r.text}</p>
          <div className="ov-dots">{REVIEWS.map((_, i) => <i key={i} className={i === ri % REVIEWS.length ? 'on' : ''} />)}</div>
        </div>
        <div className="ov-review-nav">
          <button type="button" className="ov-rnav prev" aria-label="Previous review" onClick={() => setRi((ri + REVIEWS.length - 1) % REVIEWS.length)}>‹</button>
          <button type="button" className="ov-rnav next" aria-label="Next review" onClick={() => setRi((ri + 1) % REVIEWS.length)}>›</button>
        </div>

        <section className="ov-related" aria-labelledby="pdp-related-title">
          <h2 id="pdp-related-title" className="pdp-caption pdp-section-title">You might <span>also</span> like</h2>
          <a className="ov-viewall" href={collectionHref} onClick={onNavigate} aria-label="View all products">
            <span className="pdp-caption">View All →</span>
          </a>
          <div className="ov-cards">
            {cards.map((c, i) => (
              <div key={c.model} className="ov-card">
                <a href={productHref(c)} onClick={onNavigate}>
                  <img src={c.img} alt="" loading="lazy" decoding="async" />
                  <b className="ov-nm">{c.brand} {c.model}</b>
                  <span className="ov-st">★★★★★ <em>{c.rating}/5</em></span>
                  <span className="ov-pr">${c.price}
                    {i % 2 === 0 && <><span className="ov-old">${Math.round(c.price * 1.25)}</span><span className="ov-off">{i === 0 ? '-20%' : '-18%'}</span></>}
                  </span>
                </a>
                <button type="button" aria-label={`Wishlist ${c.brand} ${c.model}`} aria-pressed={Boolean(liked[c.img])}
                  className={liked[c.img] ? 'ov-heart on' : 'ov-heart'} onClick={() => onWish(c.img)}>{liked[c.img] ? '♥' : '♡'}</button>
              </div>
            ))}
          </div>
          <div className="ov-related-nav">
            <button type="button" className="ov-cnav prev" aria-label="Previous products" onClick={() => setStart((start + others.length - 1) % others.length)}>‹</button>
            <button type="button" className="ov-cnav next" aria-label="Next products" onClick={() => setStart((start + 1) % others.length)}>›</button>
          </div>
        </section>
      </section>
    </main>
  )
}
