import { useEffect, useRef, useState } from 'react'
import { useCart } from '../context/CartContext'
import { useCustomer } from '../context/CustomerContext'
import { assetUrl } from '../api/shopApi'
import { useScrollSpy } from '../hooks/useScrollSpy'
import { useLanguage } from '../context/LanguageContext'
import SignInModal from './SignInModal'

const NAV_LINKS = [
  { href: '#collection', labelKey: 'nav.shop' },
  { href: '#matrix', labelKey: 'nav.standard' },
  { href: '#process', labelKey: 'nav.process' },
  { href: '#subscription', labelKey: 'nav.subscribe' },
]

const SECTION_IDS = ['collection', 'matrix', 'process', 'subscription']

export default function Header() {
  const { cart, setDrawerOpen, setView, view } = useCart()
  const { customer, signOut } = useCustomer()
  const cartItems = cart.itemCount
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [signInOpen, setSignInOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const menuBtnRef = useRef(null)
  const mobileMenuRef = useRef(null)
  const accountRef = useRef(null)
  const activeId = useScrollSpy(SECTION_IDS)
  const { lang, setLang, t } = useLanguage()

  // Hash links only exist in the home view's DOM; from track/checkout we switch back first.
  const goTo = (e, href) => {
    e.preventDefault()
    const id = href.slice(1)
    const scroll = () => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
    if (view !== 'home') {
      setView('home')
      requestAnimationFrame(() => requestAnimationFrame(scroll))
    } else {
      scroll()
    }
    window.history.replaceState(null, '', href)
    closeMenu()
  }

  // Sticky header shrink
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const closeMenu = () => {
    setMenuOpen(false)
    menuBtnRef.current?.setAttribute('aria-expanded', 'false')
    menuBtnRef.current?.setAttribute('aria-label', 'Menu')
  }

  // Escape closes the mobile menu and returns focus to the toggle
  useEffect(() => {
    const onKeyDown = e => {
      if (e.key === 'Escape' && menuOpen) {
        closeMenu()
        menuBtnRef.current?.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [menuOpen])

  // Outside click closes the mobile menu
  useEffect(() => {
    const onClick = e => {
      if (!menuOpen) return
      if (
        !mobileMenuRef.current?.contains(e.target) &&
        !menuBtnRef.current?.contains(e.target)
      ) {
        closeMenu()
      }
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [menuOpen])

  // Outside click closes the account menu
  useEffect(() => {
    const onClick = e => {
      if (accountOpen && !accountRef.current?.contains(e.target)) setAccountOpen(false)
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [accountOpen])

  const navClass = href => {
    const active = `#${activeId}` === href
    return `nav-link transition-colors ${
      active
        ? 'text-brand-forest'
        : 'text-brand-charcoal hover:text-brand-forest'
    }`
  }

  const navLinkProps = href =>
    `#${activeId}` === href ? { 'aria-current': 'location' } : {}

  return (
    <header
      id="siteHeader"
      className="sticky top-0 z-50 border-b transition-all duration-300 bg-brand-ivory/90 backdrop-blur-md border-brand-ochre/15"
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-12">
        <div
          className={`flex items-center justify-between transition-all duration-300 ${
            scrolled ? 'h-14 lg:h-16' : 'h-16 lg:h-20'
          }`}
          id="headerInner"
        >
          <a href="#hero" className="flex items-center gap-2.5 group min-h-[2.75rem]" aria-label="FELD·N·STEIN home" onClick={e => goTo(e, '#hero')}>
            <span className="w-9 h-9 lg:w-10 lg:h-10 rounded-full overflow-hidden border border-brand-forest/15 shadow-sm flex-none transition-transform duration-300 group-hover:scale-105">
              <img src={assetUrl('/assets/img/logo-green.jpg')} alt="" width="40" height="40" className="w-full h-full object-cover" />
            </span>
            <span className="font-serif text-base sm:text-xl lg:text-2xl font-medium text-brand-forest tracking-[0.12em]">FELD·N·STEIN</span>
          </a>
          <nav className="hidden lg:flex items-center gap-8 text-sm font-semibold" aria-label="Primary">
            {NAV_LINKS.map(({ href, labelKey }) => (
              <a key={href} href={href} className={navClass(href)} onClick={e => goTo(e, href)} {...navLinkProps(href)}>
                {t(labelKey)}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              data-testid="lang-toggle"
              onClick={() => setLang(lang === 'en' ? 'te' : 'en')}
              title={t('lang.note')}
              aria-label={lang === 'en' ? 'తెలుగు — switch language to Telugu' : 'English — switch language to English'}
              className="min-h-[2.75rem] h-9 px-2.5 rounded-full border border-brand-border text-[0.6875rem] font-bold tracking-wide text-brand-forest hover:bg-brand-warmCard transition-colors"
            >
              {t('lang.toggle')}
            </button>
            {customer ? (
              <div className="relative" ref={accountRef}>
                <button
                  className="w-10 h-10 rounded-full bg-brand-forest text-white text-xs font-bold flex items-center justify-center hover:bg-brand-forestDark transition-colors"
                  aria-label="Account menu"
                  aria-expanded={accountOpen}
                  onClick={() => setAccountOpen(open => !open)}
                >
                  {(customer.name || customer.email).slice(0, 1).toUpperCase()}
                </button>
                {accountOpen && (
                  <div className="absolute right-0 top-full mt-2 w-52 bg-white border border-brand-border rounded-xl shadow-2xl p-1.5 z-50" role="menu">
                    <p className="px-3 py-2 text-[0.6875rem] text-brand-charcoal/50 truncate border-b border-brand-border mb-1">{customer.email}</p>
                    <button
                      className="w-full text-left px-3 py-2 text-sm font-semibold text-brand-forest rounded-lg hover:bg-brand-warmCard"
                      role="menuitem"
                      onClick={() => { setAccountOpen(false); setView('account') }}
                    >
                      My orders
                    </button>
                    <button
                      className="w-full text-left px-3 py-2 text-sm text-brand-charcoal/70 rounded-lg hover:bg-brand-warmCard"
                      role="menuitem"
                      onClick={async () => { setAccountOpen(false); await signOut(); setView('home') }}
                    >
                      Sign out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                className="hidden sm:flex w-10 h-10 rounded-full items-center justify-center text-brand-forest hover:bg-brand-warmCard transition-colors"
                aria-label="Sign in"
                title="Sign in"
                onClick={() => setSignInOpen(true)}
              >
                <span className="material-symbols-outlined">person</span>
              </button>
            )}
            <button
              className="relative w-10 h-10 rounded-full flex items-center justify-center text-brand-forest hover:bg-brand-warmCard transition-colors"
              aria-label="Cart"
              onClick={() => setDrawerOpen(true)}
            >
              <span className="sr-only">Open cart</span>
              <span className="material-symbols-outlined">shopping_bag</span>
              <span
                id="cartCount"
                className={`absolute -top-0.5 -right-0.5 w-5 h-5 rounded-full bg-brand-ochre text-brand-forestDark text-[0.625rem] font-bold items-center justify-center ${
                  cartItems > 0 ? 'flex' : 'hidden'
                }`}
              >
                {cartItems}
              </span>
            </button>
            <button
              className="hidden sm:flex w-10 h-10 rounded-full items-center justify-center text-brand-forest hover:bg-brand-warmCard transition-colors"
              aria-label="Track order"
              title="Track order"
              onClick={() => setView('track')}
            >
              <span className="material-symbols-outlined">local_shipping</span>
            </button>
            <button
              ref={menuBtnRef}
              className="lg:hidden w-10 h-10 rounded-full flex items-center justify-center text-brand-forest"
              aria-label={menuOpen ? 'Close menu' : 'Menu'}
              aria-expanded={menuOpen}
              aria-controls="mobileMenu"
              onClick={() => {
                setMenuOpen(open => {
                  menuBtnRef.current?.setAttribute('aria-expanded', String(!open))
                  menuBtnRef.current?.setAttribute('aria-label', !open ? 'Close menu' : 'Menu')
                  return !open
                })
              }}
            >
              <span className="material-symbols-outlined">{menuOpen ? 'close' : 'menu'}</span>
            </button>
          </div>
        </div>
        <div
          ref={mobileMenuRef}
          id="mobileMenu"
          className={`lg:hidden ${menuOpen ? '' : 'hidden'} pb-4 flex flex-col gap-3 text-sm font-semibold`}
        >
          {NAV_LINKS.map(({ href, labelKey }) => (
            <a key={href} href={href} className={navClass(href)} onClick={e => goTo(e, href)} {...navLinkProps(href)}>
              {t(labelKey)}
            </a>
          ))}
        </div>
      </div>
      <SignInModal open={signInOpen} onClose={() => setSignInOpen(false)} />
    </header>
  )
}
