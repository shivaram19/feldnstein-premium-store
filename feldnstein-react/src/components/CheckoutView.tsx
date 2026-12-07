import { useEffect, useState, type FormEvent } from 'react'
import { useCart } from '../context/CartContext'
import { useCustomer } from '../context/CustomerContext'
import { shopApi, UPI_VPA, type CheckoutDetails } from '../api/shopApi'
import { useContent } from '../context/ContentContext'

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void }
  }
}

function loadRazorpayCheckout(): Promise<boolean> {
  return new Promise(resolve => {
    if (window.Razorpay) return resolve(true)
    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.onload = () => resolve(true)
    script.onerror = () => resolve(false)
    document.body.appendChild(script)
  })
}

const inr = (v: number) => `₹${Number(v).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`

type Step = 'details' | 'pay' | 'done'

const FIELDS: { key: keyof CheckoutDetails; label: string; placeholder: string; inputMode?: 'tel' | 'numeric'; maxLength?: number }[] = [
  { key: 'customerName', label: 'Full name', placeholder: 'Sita Raman' },
  { key: 'email', label: 'Email', placeholder: 'you@example.com' },
  { key: 'phone', label: 'Phone', placeholder: '98765 43210', inputMode: 'tel', maxLength: 14 },
  { key: 'address', label: 'Address', placeholder: 'Flat / street / landmark' },
  { key: 'city', label: 'City', placeholder: 'Vijayawada' },
  { key: 'state', label: 'State', placeholder: 'Andhra Pradesh' },
  { key: 'pincode', label: 'Pincode', placeholder: '520001', inputMode: 'numeric', maxLength: 6 },
]

/** Checkout: address form → demo payment → confirmation with order code. */
export default function CheckoutView() {
  // ADR-0038: the discount percent is displayed from the backend constant
  // that charged it — never re-typed here.
  const { subscribeDiscountPct } = useContent()
  const { cart, placeOrder, payOrder, lastOrder, setLastOrder, setView, showToast } = useCart()
  const { customer, profile, requestLink } = useCustomer()
  const [step, setStep] = useState<Step>('details')
  const [form, setForm] = useState<CheckoutDetails>({
    customerName: '', email: '', phone: '', address: '', city: '', state: '', pincode: '',
  })
  const [placing, setPlacing] = useState(false)
  const [paying, setPaying] = useState(false)
  const [error, setError] = useState('')
  const [points, setPoints] = useState('')
  const [claimSent, setClaimSent] = useState(false)

  // Signed-in repeat buyer: prefill empty fields from the last delivery address
  useEffect(() => {
    const last = profile?.lastAddress
    if (!last) return
    setForm(prev => ({
      customerName: prev.customerName || last.customerName,
      email: prev.email || profile.email,
      phone: prev.phone || last.phone,
      address: prev.address || last.address,
      city: prev.city || last.city,
      state: prev.state || last.state,
      pincode: prev.pincode || last.pincode,
    }))
  }, [profile])

  const phoneDigits = form.phone.replace(/\D/g, '')
  const phoneValid = /^[6-9]\d{9}$/.test(phoneDigits)
  const phoneError = phoneDigits.length > 0 && !phoneValid

  const emailValid = /.+@.+\..+/.test(form.email)
  const pointsNum = points.trim() === '' ? 0 : Number(points)
  const pointsValid = points.trim() === '' || (Number.isInteger(pointsNum) && pointsNum >= 0)
  const pointsError = !pointsValid

  const valid =
    form.customerName.trim().length >= 2 &&
    emailValid &&
    phoneValid &&
    form.address.trim().length >= 5 &&
    form.city.trim().length >= 2 &&
    form.state.trim().length >= 2 &&
    /^\d{6}$/.test(form.pincode) &&
    pointsValid

  const submitDetails = (e: FormEvent) => {
    e.preventDefault()
    if (!valid || placing) return
    setPlacing(true)
    setError('')
    placeOrder(pointsNum > 0 ? { ...form, pointsToRedeem: pointsNum } : form)
      .then(() => setStep('pay'))
      .catch((err: unknown) => {
        const message = err instanceof Error ? err.message : 'Checkout failed'
        setError(message)
        showToast(message)
      })
      .finally(() => setPlacing(false))
  }

  const pay = () => {
    if (!lastOrder || paying) return
    if (lastOrder.checkout?.provider === 'RAZORPAY') return payWithRazorpay()
    setPaying(true)
    setError('')
    payOrder(lastOrder.orderCode)
      .then(() => setStep('done'))
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Payment failed'))
      .finally(() => setPaying(false))
  }

  /** ADR-0030 move 3: UPI intent — the market's payment reflex (§C). Opens the
      buyer's UPI app with amount + order code pre-filled; confirmation still
      rides the existing (demo) payment flow. */
  const payWithUpi = () => {
    if (!lastOrder) return
    const link = `upi://pay?pa=${encodeURIComponent(UPI_VPA)}` +
      `&pn=${encodeURIComponent('Feld N Stein')}` +
      `&am=${lastOrder.grandTotal}` +
      `&cu=INR` +
      `&tn=${encodeURIComponent(`Order ${lastOrder.orderCode}`)}`
    window.location.href = link
  }

  const payWithRazorpay = () => {    const checkout = lastOrder?.checkout
    if (!checkout || !lastOrder) return
    setPaying(true)
    setError('')
    const pendingNotice = `We received your payment but confirmation is taking longer than usual. If this doesn't resolve shortly, contact support quoting order ${checkout.orderCode}.`
    loadRazorpayCheckout().then(loaded => {
      if (!loaded || !window.Razorpay) {
        setPaying(false)
        setError('Could not load the payment gateway — check your connection and try again.')
        return
      }
      const rzp = new window.Razorpay({
        key: checkout.keyId,
        order_id: checkout.orderId,
        amount: checkout.amountPaise,
        currency: checkout.currency,
        name: 'Feld·n·Stein',
        description: `Order ${checkout.orderCode}`,
        theme: { color: '#184e32' },
        prefill: { name: form.customerName, email: form.email, contact: form.phone },
        handler: (response: Record<string, string>) => {
          shopApi
            .verifyPayment(checkout.orderCode, response.razorpay_payment_id, response.razorpay_signature)
            .then(paid => {
              setLastOrder(paid)
              setStep('done')
            })
            .catch(() => {
              shopApi
                .track(checkout.orderCode, form.email)
                .then(order => {
                  if (order.status === 'PAID') {
                    setLastOrder(order)
                    setStep('done')
                  } else {
                    setError(pendingNotice)
                  }
                })
                .catch(() => setError(pendingNotice))
            })
            .finally(() => setPaying(false))
        },
        modal: {
          ondismiss: () => {
            setPaying(false)
            setError(`Payment cancelled — order ${checkout.orderCode} is still pending. You can retry payment below.`)
          },
        },
      })
      rzp.open()
    })
  }

  if (step === 'done' && lastOrder) {
    return (
      <section className="min-h-[70svh] flex items-center justify-center px-4 py-16" data-testid="order-confirmation">
        <div className="max-w-lg w-full bg-white rounded-2xl border border-brand-border shadow-xl p-8 text-center">
          <span className="material-symbols-outlined text-5xl text-brand-forest">check_circle</span>
          <h1 className="font-serif text-2xl font-bold text-brand-forest mt-3">Order placed — thank you!</h1>
          <p className="text-sm text-brand-charcoal/70 mt-2">
            Your order <strong data-testid="order-code">{lastOrder.orderCode}</strong> is confirmed.
            We press, pack and ship from Mothadaka — track it any time with your code and email.
          </p>
          <div className="mt-5 bg-brand-cream rounded-xl p-4 text-left text-sm flex flex-col gap-1">
            {lastOrder.lines.map(l => (
              <div key={l.variantId} className="flex justify-between">
                <span>{l.product} · {l.sizeMl} ml × {l.qty}</span>
                <span>{inr(l.lineTotal)}</span>
              </div>
            ))}
            <div className="flex justify-between font-bold text-brand-forest border-t border-brand-border pt-2 mt-1">
              <span>Paid ({lastOrder.payment?.provider ?? 'demo'})</span>
              <span>{inr(lastOrder.grandTotal)}</span>
            </div>
            {(lastOrder as { subscription?: boolean; discountTotal?: number }).subscription && (
              <p className="text-xs text-brand-herb mt-2" data-testid="subscription-discount">
                Kitchen Reserve subscription applied — you saved {inr((lastOrder as { discountTotal?: number }).discountTotal ?? 0)} ({subscribeDiscountPct ?? 10}% off).
              </p>
            )}
            {lastOrder.loyalty && lastOrder.loyalty.earned > 0 && (
              <p className="text-xs text-brand-charcoal/70 mt-2" data-testid="loyalty-earned">You earned {lastOrder.loyalty.earned} points</p>
            )}
            {lastOrder.loyalty && lastOrder.loyalty.redeemed > 0 && (
              <p className="text-xs text-brand-charcoal/70" data-testid="loyalty-redeemed">Redeemed {lastOrder.loyalty.redeemed} points</p>
            )}
          </div>
          {!customer && (
            <div className="mt-4 bg-brand-cream rounded-xl p-4 text-left" data-testid="claim-card">
              {!claimSent ? (
                <>
                  <p className="text-sm font-bold text-brand-forest">Get a sign-in link for instant tracking & reorder</p>
                  <p className="text-xs text-brand-charcoal/80 mt-1">
                    One email — no password. Your order history and loyalty points attach automatically.
                  </p>
                  <button
                    className="btn btn-gold w-full mt-3"
                    data-testid="claim-send"
                    onClick={() => {
                      requestLink(lastOrder.email)
                        .then(() => setClaimSent(true))
                        .catch((err: unknown) => showToast(err instanceof Error ? err.message : 'Could not send the link'))
                    }}
                  >
                    Email me a sign-in link
                  </button>
                </>
              ) : (
                <p className="text-sm text-brand-forest" data-testid="claim-sent">
                  <span className="material-symbols-outlined text-base align-middle mr-1">mark_email_read</span>
                  Link sent to <strong>{lastOrder.email}</strong> — open it on this device to sign in.
                </p>
              )}
            </div>
          )}
          <p className="mt-4 text-xs text-brand-charcoal/80" data-testid="review-hint">
            Once your oils arrive, sign in and open your order to leave a review — your order code earns a
            verified-buyer badge on the product page.
          </p>
          <div className="flex gap-3 mt-6">
            <button className="btn btn-ghost flex-1" onClick={() => setView('track')}>Track order</button>
            <button className="btn btn-primary flex-1" onClick={() => setView('home')}>Continue shopping</button>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="min-h-[70svh] px-4 py-16" data-testid="checkout">
      <div className="max-w-4xl mx-auto grid md:grid-cols-2 gap-8">
        <div>
          <h1 className="font-serif text-3xl font-bold text-brand-forest">Checkout</h1>
          <p className="text-sm text-brand-charcoal/80 mt-1">Guest checkout — no account needed.</p>

          {step === 'details' && (
            <form className="mt-6 flex flex-col gap-4" onSubmit={submitDetails}>
              {FIELDS.map(f => (
                <label key={f.key} className="flex flex-col gap-1">
                  <span className="text-[0.6875rem] font-bold uppercase tracking-wider text-brand-charcoal/80">{f.label}</span>
                  <input
                    className="input"
                    data-testid={`field-${f.key}`}
                    placeholder={f.placeholder}
                    inputMode={f.inputMode}
                    maxLength={f.maxLength}
                    value={form[f.key]}
                    onChange={e => setForm(prev => ({ ...prev, [f.key]: e.target.value }))}
                  />
                  {f.key === 'phone' && phoneError && (
                    <p className="text-xs text-red-700" data-testid="field-phone-error">Enter a valid 10-digit Indian mobile number.</p>
                  )}
                </label>
              ))}
              {emailValid && (
                <div className="bg-brand-cream rounded-xl p-4 flex flex-col gap-1" data-testid="rewards-block">
                  <span className="text-[0.6875rem] font-bold uppercase tracking-wider text-brand-charcoal/80">Feldnstein Rewards</span>
                  <input
                    className="input"
                    data-testid="field-points"
                    placeholder="Redeem points (₹1 per point)"
                    inputMode="numeric"
                    value={points}
                    onChange={e => setPoints(e.target.value)}
                  />
                  {pointsError && (
                    <p className="text-xs text-red-700" data-testid="field-points-error">Enter a whole number of points (0 or more).</p>
                  )}
                </div>
              )}
              {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
              <button className="btn btn-primary w-full" data-testid="place-order-btn" disabled={!valid || placing || cart.lines.length === 0}>
                {placing ? 'Placing order…' : cart.lines.length === 0 ? 'Your cart is empty' : `Place order · ${inr(cart.grandTotal)}`}
              </button>
            </form>
          )}

          {step === 'pay' && lastOrder && (
            <div className="mt-6 bg-white rounded-2xl border border-brand-border p-6" data-testid="payment-step">
              <h2 className="font-serif text-xl font-bold text-brand-forest">Payment</h2>
              <p className="text-sm text-brand-charcoal/70 mt-2">
                Order <strong>{lastOrder.orderCode}</strong> · {inr(lastOrder.grandTotal)} incl. GST.
              </p>
              <div className="mt-4 bg-brand-cream rounded-xl p-4 text-xs text-brand-charcoal/70 flex items-center gap-2">
                <span className="material-symbols-outlined text-base">lock</span>
                {lastOrder.checkout?.provider === 'RAZORPAY'
                  ? 'Secure payment via Razorpay — UPI, cards and netbanking supported.'
                  : 'Demo gateway — no real money moves. Razorpay goes live with one config change.'}
              </div>
              {error && <p className="text-sm text-red-700 mt-3" role="alert">{error}</p>}
              {lastOrder.checkout?.provider !== 'RAZORPAY' && (
                <div className="mt-4 rounded-xl border border-brand-border p-4" data-testid="upi-intent">
                  <p className="text-[0.6875rem] font-bold uppercase tracking-wider text-brand-charcoal/80">Pay by UPI</p>
                  <p className="mt-1 text-xs text-brand-charcoal/80 leading-relaxed">
                    Opens GPay, PhonePe or Paytm with the amount ({inr(lastOrder.grandTotal)}) and order code pre-filled.
                    After paying, tap the button below to confirm — the demo gateway confirms instantly.
                  </p>
                  <button className="btn btn-ghost w-full mt-3" data-testid="upi-pay-btn" onClick={payWithUpi}>
                    <span className="material-symbols-outlined text-base mr-1">smartphone</span>
                    Pay {inr(lastOrder.grandTotal)} via UPI app
                  </button>
                </div>
              )}
              <button className="btn btn-primary w-full mt-5" data-testid="pay-btn" disabled={paying} onClick={pay}>
                {paying ? 'Processing…' : lastOrder.checkout?.provider === 'RAZORPAY'
                  ? `Pay ${inr(lastOrder.grandTotal)} securely`
                  : `Pay ${inr(lastOrder.grandTotal)}`}
              </button>
            </div>
          )}
        </div>

        <aside className="bg-white rounded-2xl border border-brand-border p-6 h-fit">
          <h2 className="font-serif text-lg font-bold text-brand-forest">Order summary</h2>
          <div className="mt-4 flex flex-col gap-3">
            {cart.lines.map(l => (
              <div key={l.variantId} className="flex justify-between text-sm">
                <span>{l.product} · {l.sizeMl} ml × {l.qty}</span>
                <span>{inr(l.lineTotal)}</span>
              </div>
            ))}
            {cart.lines.length === 0 && (
              <p className="text-sm text-brand-charcoal/75">Your cart is empty.</p>
            )}
          </div>
          <div className="border-t border-brand-border mt-4 pt-3 flex flex-col gap-1 text-sm text-brand-charcoal/70">
            <div className="flex justify-between"><span>Subtotal</span><span>{inr(cart.subTotal)}</span></div>
            <div className="flex justify-between"><span>GST</span><span>{inr(cart.gstTotal)}</span></div>
            {cart.subscribe && (
              <div className="flex justify-between text-brand-herb font-semibold" data-testid="checkout-subscription-note">
                <span>Kitchen Reserve subscription −10%</span><span>applied on placing</span>
              </div>
            )}
            <div className="flex justify-between font-serif text-base font-bold text-brand-forest">
              <span>Total</span><span>{inr(cart.grandTotal)}</span>
            </div>
          </div>
        </aside>
      </div>
    </section>
  )
}
