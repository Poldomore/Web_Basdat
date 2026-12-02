import { brands } from '../../data/store'
import './BrandStrip.css'

function LogoSet({ hidden }) {
  return (
    <div className="strip-set" aria-hidden={hidden || undefined}>
      {brands.map((b) => <img key={b.name} src={b.img} alt={hidden ? '' : b.name} loading="lazy" decoding="async" />)}
    </div>
  )
}

export default function BrandStrip() {
  return (
    <section className="strip">
      <b>TOP BRANDS</b>
      <div className="strip-logos">
        {/* Two identical sets; the track slides by one set width for a seamless loop. */}
        <div className="strip-track">
          <LogoSet />
          <LogoSet hidden />
        </div>
      </div>
      <a className="view" href="#">View all <span>→</span></a>
    </section>
  )
}
