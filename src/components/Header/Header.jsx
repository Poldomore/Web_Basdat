import Icon from '../Icon'
import { navLinks } from '../../data/store'
import { viewHref } from '../../navigation'
import './Header.css'

export default function Header({ active = 'Home', user = null, onNavigate, onAccount, onCart, onSearch, cartCount = 0, wishCount = 0 }) {
  return (
    <>
      <div className="topbar">&nbsp; Free shipping on all orders over $100 &nbsp;|&nbsp; Easy 30-day returns</div>
      <header className="nav">
        <a className="logo" href="/" onClick={onNavigate}><img src="/assets/logo.webp?v=f1834fc5f6" width={480} height={160} alt="Last Surprise" /></a>
        <nav className="links" aria-label="Store navigation">
          {navLinks.map((l) => (
            <a key={l} href={viewHref(l)} onClick={onNavigate} aria-current={l === active ? 'page' : undefined} className={l === active ? 'active' : undefined}>{l}</a>
          ))}
        </nav>
        <div className="icons">
          <button type="button" aria-label="Search" aria-haspopup="dialog" onClick={onSearch}><Icon><circle cx="11" cy="11" r="6" /><path d="M16 16l4 4" /></Icon></button>
          <a href={viewHref('Favorites')} onClick={onNavigate} aria-label={`My Favorites, ${wishCount} items`}
            aria-current={active === 'Favorites' ? 'page' : undefined} className={active === 'Favorites' ? 'wish on' : 'wish'}>
            <Icon><path d="M12 20s-7-4.5-7-10a4 4 0 017-2.5A4 4 0 0119 10c0 5.5-7 10-7 10z" /></Icon>
            {wishCount > 0 && <span className="badge" key={wishCount}>{wishCount}</span>}
          </a>
          <button type="button" aria-label="Cart" aria-haspopup="dialog" className="cart" onClick={onCart}><Icon><path d="M3 4h2l2.5 11h10L20 8H7" /><circle cx="9" cy="19" r="1.5" /><circle cx="17" cy="19" r="1.5" /></Icon>{cartCount > 0 && <span className="badge">{cartCount}</span>}</button>
          <button type="button" className="account-btn"
            aria-label={user ? `Account (${user.username})` : 'Account'}
            title={user ? `Logged in as ${user.username}` : 'Log In / Sign Up'}
            aria-haspopup="dialog" onClick={onAccount}>
            <Icon><circle cx="12" cy="8" r="3.5" /><path d="M5 20a7 7 0 0114 0" /></Icon>
            {user && <span className="badge" aria-hidden="true">✓</span>}
          </button>
        </div>
      </header>
    </>
  )
}
