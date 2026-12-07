import { useCart } from '../context/CartContext'

/**
 * MobileTabBar (ADR-0032) — segregation grammar extended to chrome: the
 * Amazon-mobile pattern (icon above label, persistent, bottom thumb zone)
 * speaking the same language as the collection rail. Deliberately absent on
 * the PDP (StickyATCBar owns the bottom there) and on checkout (commitment
 * gets zero escape chrome). Desktop is untouched (lg:hidden).
 */
const TABS = [
  { key: 'home', testid: 'tab-home', icon: 'home', label: 'Home' },
  { key: 'oils', testid: 'tab-oils', icon: 'oil_barrel', label: 'Oils' },
  { key: 'cart', testid: 'tab-cart', icon: 'shopping_cart', label: 'Cart' },
  { key: 'account', testid: 'tab-account', icon: 'person', label: 'Account' },
]

export default function MobileTabBar() {
  const { view, setView, cart } = useCart()

  if (view === 'product' || view === 'checkout') return null

  const go = key => {
    if (key === 'oils') {
      setView('home')
      window.setTimeout(() => {
        document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth' })
      }, 80)
      return
    }
    setView(key)
  }

  const activeKey = view === 'home' ? 'home' : view === 'cart' ? 'cart' : view === 'account' ? 'account' : null

  return (
    <>
      {/* Spacer so the fixed bar never covers footer content on mobile. */}
      <div className="h-16 lg:hidden" aria-hidden="true"></div>
      <nav
        className="fixed bottom-0 inset-x-0 z-40 lg:hidden bg-white/95 backdrop-blur-md border-t border-brand-border pb-[env(safe-area-inset-bottom)]"
        aria-label="Primary"
        data-testid="mobile-tab-bar"
      >
        <div className="grid grid-cols-4">
          {TABS.map(tab => {
            const active = activeKey === tab.key
            return (
              <button
                key={tab.key}
                data-testid={tab.testid}
                aria-current={active ? 'page' : undefined}
                onClick={() => go(tab.key)}
                className="relative flex flex-col items-center gap-0.5 py-2"
              >
                <span className="relative">
                  <span className={`material-symbols-outlined text-[1.375rem] transition-colors ${active ? 'text-brand-forest' : 'text-brand-charcoal/75'}`}>
                    {tab.icon}
                  </span>
                  {tab.key === 'cart' && cart.itemCount > 0 && (
                    <span className="absolute -top-1 -right-2 min-w-[16px] h-4 px-0.5 rounded-full bg-brand-ochre text-white text-[0.625rem] font-bold flex items-center justify-center" data-testid="tab-cart-badge">
                      {cart.itemCount}
                    </span>
                  )}
                </span>
                <span className={`text-[0.625rem] font-bold tracking-wide ${active ? 'text-brand-forest' : 'text-brand-charcoal/75'}`}>
                  {tab.label}
                </span>
                <span className={`absolute bottom-0 h-0.5 w-10 rounded-full ${active ? 'bg-brand-forest' : 'bg-transparent'}`}></span>
              </button>
            )
          })}
        </div>
      </nav>
    </>
  )
}
