import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { shopApi, type Cart, type Order, type CheckoutDetails } from '../api/shopApi'
import { playDrop, playSuccess } from '../hooks/useSoundFeedback'

export type ShopView = 'home' | 'cart' | 'checkout' | 'track' | 'account' | 'product' | 'policy'

interface NavState {
  view: ShopView
  productId: string | null
  policyKey: string | null
}

interface CartContextValue {
  toast: { message: string; visible: boolean }
  showToast: (message: string) => void
  cart: Cart
  loading: boolean
  addToCart: (variantId: number, name: string, price: number, sizeMl?: number, qty?: number) => Promise<void>
  setQty: (variantId: number, qty: number) => void
  removeItem: (variantId: number) => void
  /** Kitchen Reserve subscription flag — 10% off at checkout when true. */
  subscribe: boolean
  setSubscribe: (subscribe: boolean) => void
  refresh: () => void
  drawerOpen: boolean
  setDrawerOpen: (open: boolean) => void
  view: ShopView
  productId: string | null
  policyKey: string | null
  setView: (view: ShopView) => void
  openProduct: (id: string) => void
  openPolicy: (key: string) => void
  lastOrder: Order | null
  setLastOrder: (order: Order | null) => void
  placeOrder: (details: CheckoutDetails) => Promise<Order>
  payOrder: (orderCode: string) => Promise<Order>
}

const EMPTY_CART: Cart = { lines: [], subTotal: 0, gstTotal: 0, grandTotal: 0, itemCount: 0, subscribe: false }

// View ↔ URL hash mapping so cart/checkout/track are real, linkable destinations
// with working back-button behavior (e-commerce norm). Section anchors (#collection
// etc.) are left to the home view and never treated as views. Product pages use
// '#product/<id>' (ADR-0024) so each oil is a linkable destination too.
const HASH_TO_VIEW: Record<string, ShopView> = { cart: 'cart', checkout: 'checkout', track: 'track', account: 'account' }
const VIEW_TO_HASH: Record<ShopView, string> = { home: '', cart: '#cart', checkout: '#checkout', track: '#track', account: '#account', product: '', policy: '' }

const navFromHash = (): NavState => {
  const hash = window.location.hash.slice(1)
  if (hash.startsWith('product/')) return { view: 'product', productId: hash.slice('product/'.length), policyKey: null }
  if (hash.startsWith('policy/')) return { view: 'policy', productId: null, policyKey: hash.slice('policy/'.length) }
  return { view: HASH_TO_VIEW[hash] ?? 'home', productId: null, policyKey: null }
}

const CartContext = createContext<CartContextValue | null>(null)

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<Cart>(EMPTY_CART)
  const [loading, setLoading] = useState(true)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [view, setViewState] = useState<ShopView>(() => navFromHash().view)
  const [productId, setProductId] = useState<string | null>(() => navFromHash().productId)
  const [policyKey, setPolicyKey] = useState<string | null>(() => navFromHash().policyKey)
  const [lastOrder, setLastOrder] = useState<Order | null>(null)
  const [toast, setToast] = useState({ message: '', visible: false })
  const toastTimer = useRef<number | undefined>(undefined)

  const applyNav = useCallback((next: NavState) => {
    setViewState(next.view)
    setProductId(next.productId)
    setPolicyKey(next.policyKey)
    const hash =
      next.view === 'product' ? `#product/${next.productId}`
      : next.view === 'policy' ? `#policy/${next.policyKey}`
      : VIEW_TO_HASH[next.view]
    if (hash !== window.location.hash) {
      window.history.pushState(null, '', hash || window.location.pathname)
    }
  }, [])

  const setView = useCallback((next: ShopView) => applyNav({ view: next, productId: null, policyKey: null }), [applyNav])

  const openProduct = useCallback((id: string) => applyNav({ view: 'product', productId: id, policyKey: null }), [applyNav])

  const openPolicy = useCallback((key: string) => applyNav({ view: 'policy', productId: null, policyKey: key }), [applyNav])

  // Back/forward and manual hash edits restore the matching view
  useEffect(() => {
    const sync = () => {
      const nav = navFromHash()
      setViewState(nav.view)
      setProductId(nav.productId)
      setPolicyKey(nav.policyKey)
    }
    window.addEventListener('popstate', sync)
    window.addEventListener('hashchange', sync)
    return () => {
      window.removeEventListener('popstate', sync)
      window.removeEventListener('hashchange', sync)
    }
  }, [])

  const showToast = useCallback((message: string) => {
    setToast({ message, visible: true })
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(
      () => setToast(t => ({ ...t, visible: false })),
      2600,
    )
  }, [])

  const refresh = useCallback(() => {
    shopApi
      .getCart()
      .then(setCart)
      .catch(() => setCart(EMPTY_CART))
      .finally(() => setLoading(false))
  }, [])

  useEffect(refresh, [refresh])

  const addToCart = useCallback(
    (variantId: number, name: string, price: number, sizeMl?: number, qty = 1) =>
      shopApi
        .addItem(variantId, qty)
        .then(next => {
          setCart(next)
          const label = sizeMl ? `${name} · ${sizeMl} ml` : name
          showToast(`Added to cart — ${label} · ₹${Number(price).toLocaleString('en-IN')}`)
          playDrop() // auditory confirmation — the drop the eye can't see
        })
        .catch((e: unknown) => showToast(e instanceof Error ? e.message : 'Could not add to cart')),
    [showToast],
  )

  const setQty = useCallback((variantId: number, qty: number) => {
    shopApi
      .setQty(variantId, qty)
      .then(setCart)
      .catch((e: unknown) => showToast(e instanceof Error ? e.message : 'Could not update quantity'))
  }, [showToast])

  const removeItem = useCallback((variantId: number) => {
    shopApi.removeItem(variantId).then(setCart).catch(() => undefined)
  }, [])

  const subscribe = cart.subscribe ?? false
  const setSubscribe = useCallback((next: boolean) => {
    // Optimistic: the switch answers the tap instantly even while the backend
    // is cold-starting; the server cart reconciles (or reverts + explains) after.
    setCart(c => ({ ...c, subscribe: next }))
    shopApi
      .setSubscription(next)
      .then(setCart)
      .catch(() => {
        setCart(c => ({ ...c, subscribe: !next }))
        showToast('Could not save your subscription preference — please try again')
      })
  }, [showToast])

  const placeOrder = useCallback(async (details: CheckoutDetails) => {
    const order = await shopApi.checkout(details)
    setLastOrder(order)
    setCart(EMPTY_CART)
    localStorage.removeItem('feldnstein.cartToken')
    playSuccess() // the order's auditory peak — remembered with the purchase
    return order
  }, [])

  const payOrder = useCallback(async (orderCode: string) => {
    const paid = await shopApi.demoPay(orderCode)
    setLastOrder(paid)
    return paid
  }, [])

  const value: CartContextValue = {
    toast, showToast, cart, loading,
    addToCart, setQty, removeItem, subscribe, setSubscribe, refresh,
    drawerOpen, setDrawerOpen,
    view, productId, policyKey, setView, openProduct, openPolicy,
    lastOrder, setLastOrder,
    placeOrder, payOrder,
  }
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used within CartProvider')
  return ctx
}
