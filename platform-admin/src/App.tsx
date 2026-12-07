import { useState, useEffect, type ReactElement } from 'react'
import { Button, ToastProvider } from './ui'
import { getAuth, saveAuth, clearAuth, currentUsername, verifyCredentials, setUnauthorizedHandler, navEvents } from './api/client'
import { DashboardScreen } from './screens/dashboard'
import { ProductsScreen } from './screens/products'
import { BatchesScreen } from './screens/batches'
import { YieldClaimsScreen } from './screens/yield-claims'
import { QualityScreen } from './screens/quality'
import { StockScreen } from './screens/stock'
import { MovementsScreen } from './screens/movements'
import { PricesScreen } from './screens/prices'
import { ProcurementScreen } from './screens/procurement'
import { WarehousesScreen } from './screens/warehouses'
import { OrdersScreen } from './screens/orders'
import { BullPressScreen } from './screens/bull-press'
import { TransferScreen } from './screens/transfer'
import { AdjustmentScreen } from './screens/adjustment'
import { GrnScreen } from './screens/grn'
import { AlertsScreen, SettingsScreen, AuditLogScreen, HoldReleaseScreen } from './screens/alerts'
import { CountsScreen } from './screens/counts'
import { MediaScreen } from './screens/media'
import { SiteContentScreen } from './screens/content'
import { AgentRunsScreen } from './screens/agent-runs'
import { ReportsScreen } from './screens/reports'
import { MarketingScreen } from './screens/marketing'
import { LoyaltyScreen } from './screens/loyalty'
import { B2BScreen } from './screens/b2b'
import { CustomersScreen } from './screens/customers'

type NavItem = { id: string; icon: string; label: string; Component: () => ReactElement | null; title: ReactElement; sub: string }
type NavGroup = { section: string; icon: string; items: NavItem[] }

const N = (id: string, icon: string, label: string, Component: NavItem['Component'], title: ReactElement, sub: string): NavItem =>
  ({ id, icon, label, Component, title, sub })

const NAV: NavGroup[] = [
  {
    section: 'Dashboard', icon: '📊',
    items: [
      N('g-dashboard', '📊', 'Inventory Dashboard', DashboardScreen,
        <>Operations <em>dashboard</em></>,
        'Stock, batches, QC queue, expiry radar — the first screen of the day.'),
    ],
  },
  {
    section: 'Stock', icon: '📦',
    items: [
      N('g-stock', '📦', 'Stock Levels', StockScreen,
        <>Stock <em>levels</em></>,
        'On hand, reserved, on hold, available — per SKU, batch, warehouse.'),
    ],
  },
  {
    section: 'Production', icon: '🏭',
    items: [
      N('g-batches', '🏭', 'Batches', BatchesScreen,
        <><em>Production</em> batches</>,
        'Every pressing session, from seed to release gate.'),
      N('g-yield-claims', '⚖️', 'Yield Claims', YieldClaimsScreen,
        <>Yield <em>claims</em></>,
        'Seed → oil figures gate: nothing reaches the storefront without admin approval.'),
      N('g-bullpress', '🐂', 'Bull & Press', BullPressScreen,
        <>Bull &amp; <em>press</em> management</>,
        'Bulls, operators, work logs (4-hour welfare limit), press condition.'),
    ],
  },
  {
    section: 'Warehouses', icon: '🏢',
    items: [
      N('g-warehouses', '🏢', 'Warehouses', WarehousesScreen,
        <><em>Warehouse</em> network</>,
        'Production unit, fulfilment hubs — with per-warehouse stock views.'),
    ],
  },
  {
    section: 'Movements', icon: '🔄',
    items: [
      N('g-movements', '📒', 'Transaction Ledger', MovementsScreen,
        <>Movement <em>ledger</em></>,
        'Immutable audit trail of every unit in and out.'),
      N('g-transfer', '🔁', 'Transfer Stock', TransferScreen,
        <>Stock <em>transfer</em></>,
        'Move units between warehouses — writes paired ledger entries.'),
      N('g-adjustment', '⚖️', 'Stock Adjustment', AdjustmentScreen,
        <>Stock <em>adjustment</em></>,
        'Correct system stock to physical count — damage, spoilage, expiry, theft.'),
      N('g-grn', '📥', 'Goods Receipt (GRN)', GrnScreen,
        <>Goods <em>receipt</em></>,
        'Record packaging deliveries against purchase orders.'),
    ],
  },
  {
    section: 'Procurement', icon: '🌾',
    items: [
      N('g-procurement', '🌾', 'Procurement', ProcurementScreen,
        <><em>Seed</em> &amp; packaging procurement</>,
        'Seed purchases from farmers, packaging POs, supplier directory.'),
    ],
  },
  {
    section: 'Orders', icon: '🛒',
    items: [
      N('g-orders', '🛒', 'Orders', OrdersScreen,
        <>Customer <em>orders</em></>,
        'Storefront orders — confirm, ship, deliver, cancel & refund.'),
    ],
  },
  {
    section: 'Quality', icon: '✅',
    items: [
      N('g-quality', '🧪', 'QC Dashboard', QualityScreen,
        <>Quality <em>checks</em></>,
        'FSSAI panel — aflatoxin, temperature, pass/fail.'),
      N('g-holdrelease', '🚦', 'Hold & Release', HoldReleaseScreen,
        <>Stock hold &amp; <em>release</em></>,
        'Quarantine and release units at a stock position.'),
    ],
  },
  {
    section: 'Alerts', icon: '🔔',
    items: [
      N('g-alerts', '🔔', 'Alerts', AlertsScreen,
        <>Active <em>alerts</em> &amp; rules</>,
        'Low stock, near expiry, QC overdue — raised automatically from your threshold rules.'),
    ],
  },
  {
    section: 'Counts', icon: '📋',
    items: [
      N('g-counts', '📋', 'Stock Counts', CountsScreen,
        <>Stock <em>counts</em></>,
        'Count plans, execution, and reconciliation to the ledger.'),
    ],
  },
  {
    section: 'Reports', icon: '📈',
    items: [
      N('g-reports', '📈', 'Reports', ReportsScreen,
        <><em>Reports</em></>,
        'Analytics overview, standard reports, custom builder, schedules.'),
    ],
  },
  {
    section: 'Catalog', icon: '🫙',
    items: [
      N('g-products', '🫙', 'Oils', ProductsScreen,
        <>Oil <em>catalog</em></>,
        'Cold-pressed oils and their SKU variants.'),
      N('g-prices', '🏷️', 'Prices', PricesScreen,
        <>Price <em>configurations</em></>,
        'MRP, selling and cost prices per SKU — history preserved.'),
    ],
  },
  {
    section: 'Growth', icon: '🤝',
    items: [
      N('g-loyalty', '⭐', 'Loyalty', LoyaltyScreen,
        <>Loyalty <em>points</em></>,
        'Points earned on delivered orders — view balances, adjust with a reason (ADMIN).'),
      N('g-b2b', '🤝', 'B2B', B2BScreen,
        <>B2B <em>wholesale</em></>,
        'Seller directory and wholesale orders — draft, confirm, dispatch, deliver.'),
      N('g-customers', '👥', 'Customers', CustomersScreen,
        <>Customer <em>CRM</em></>,
        'Customer 360 — orders, spend, loyalty ledger, and subscription status by email.'),
    ],
  },
  {
    section: 'Marketing', icon: '✨',
    items: [
      N('g-marketing', '✨', 'Marketing', MarketingScreen,
        <>AI <em>marketing</em></>,
        'Copy assistant powered by the provider-fallback AI engine, plus newsletter subscribers.'),
    ],
  },
  {
    section: 'Agents', icon: '🤖',
    items: [
      N('g-agent-runs', '🤖', 'Agent Runs', AgentRunsScreen,
        <>Agent <em>runs</em></>,
        'Pipeline history — perception audits, TRAP evaluations: spans, verdicts, payloads.'),
    ],
  },
  {
    section: 'Settings', icon: '⚙️',
    items: [
      N('g-settings', '⚙️', 'Settings', SettingsScreen,
        <><em>Settings</em></>,
        'General, reorder rules, expiry policy, bull & press config, permissions.'),
    ],
  },
  {
    section: 'Audit', icon: '🔍',
    items: [
      N('g-audit', '🔍', 'Audit Log', AuditLogScreen,
        <>Audit <em>log</em></>,
        'Who changed what — transfers, adjustments, counts, QC. ADMIN-only.'),
    ],
  },
  {
    section: 'Media', icon: '🖼️',
    items: [
      N('g-media', '🖼️', 'Media Library', MediaScreen,
        <>Media <em>library</em></>,
        'Upload photos — auto-cropped to card, hero, banner, and thumb specs.'),
      N('g-site-content', '📝', 'Site Content', SiteContentScreen,
        <>Site <em>content</em></>,
        'Hero, banners, testimonials, ticker, and per-oil descriptions that power the storefront.'),
    ],
  },
]

const FLAT: NavItem[] = NAV.flatMap((g) => g.items)

type NavId = (typeof FLAT)[number]['id']

export default function App() {
  const [authed, setAuthed] = useState<boolean>(() => !!getAuth())
  useEffect(() => setUnauthorizedHandler(() => setAuthed(false)), [])
  return (
    <ToastProvider>
      {authed ? (
        <Shell onLogout={() => { clearAuth(); setAuthed(false) }} />
      ) : (
        <Login onSuccess={() => setAuthed(true)} />
      )}
    </ToastProvider>
  )
}

/* ---------- login ---------- */
function Login({ onSuccess }: { onSuccess: () => void }) {
  const [user, setUser] = useState('')
  const [pass, setPass] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const submit = async () => {
    setBusy(true); setError(null)
    try {
      saveAuth(user, pass)
      await verifyCredentials()
      onSuccess()
    } catch {
      clearAuth()
      setError('Sign-in failed. Check the username and password.')
      setBusy(false)
    }
  }
  return (
    <div className="login-wrap">
      <div className="login-card">
        <div className="brand">FELD·N·STEIN</div>
        <div className="brand-sub">Platform Admin · RBAC</div>
        <input className="input" placeholder="Username" value={user} autoFocus aria-label="Username"
          onChange={(e) => setUser(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && pass && submit()} />
        <input className="input" placeholder="Password" type="password" value={pass} aria-label="Password"
          onChange={(e) => setPass(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && user && submit()} />
        <Button variant="primary" disabled={!user || !pass || busy} onClick={submit}>
          {busy ? 'Signing in…' : 'Sign in'}
        </Button>
        {error && <p className="login-error">{error}</p>}
        <div className="login-hint">
          Demo accounts — <code>admin / admin123</code> <code>ops / ops123</code> <code>cust / cust123</code>
        </div>
      </div>
    </div>
  )
}

/* ---------- shell ---------- */
// Role-based nav: the demo realm maps username → role (ADR-0005). OPERATOR gets daily
// ops but not reports, settings, or audit (matches the settings permissions matrix);
// the server enforces the same boundaries — this keeps the UI honest about them.
const ADMIN_ONLY_SECTIONS = new Set(['Reports', 'Marketing', 'Settings', 'Audit'])

function Shell({ onLogout }: { onLogout: () => void }) {
  const [tab, setTab] = useState<NavId>('g-dashboard')
  const [navOpen, setNavOpen] = useState<boolean>(() => typeof window !== 'undefined' && window.innerWidth > 860)
  useEffect(() => {
    const handler = (e: Event) => setTab((e as CustomEvent<string>).detail as NavId)
    navEvents.addEventListener('nav', handler)
    return () => navEvents.removeEventListener('nav', handler)
  }, [])
  const isAdmin = currentUsername() === 'admin'
  const visibleNav = isAdmin ? NAV : NAV.filter((g) => !ADMIN_ONLY_SECTIONS.has(g.section))
  const active = FLAT.find((n) => n.id === tab)!
  return (
    <div className="shell">
      <header className="topbar">
        <button className="hamburger" aria-label="Toggle navigation" aria-expanded={navOpen}
          onClick={() => setNavOpen((o) => !o)}>☰</button>
        <div className="topbar-brand">FELD·N·<em>STEIN</em></div>
        <div className="topbar-sub">Platform Admin</div>
      </header>
      <div className="shell-body">
        {navOpen && window.innerWidth <= 860 && (
          <div className="nav-overlay" onClick={() => setNavOpen(false)} />
        )}
        <aside className={`sidebar${navOpen ? ' open' : ' closed'}`}>
          <nav className="nav" aria-label="Sections">
            {visibleNav.map((g) => (
              <div key={g.section} className="nav-group" role="group" aria-label={g.section}>
                {g.items.map((n) => (
                  <button key={n.id} className={n.id === tab ? 'active' : ''}
                    title={n.label} aria-label={n.label}
                    onClick={() => { setTab(n.id); if (window.innerWidth <= 860) setNavOpen(false) }}>
                    <span aria-hidden="true">{n.icon}</span>
                  </button>
                ))}
              </div>
            ))}
          </nav>
          <div className="sidebar-footer">
            <button className="signout" title="Sign out" aria-label="Sign out" onClick={onLogout}>⏻</button>
          </div>
        </aside>
        <main className="content">
          <h1 className="page-title">{active.title}</h1>
          <p className="page-sub">{active.sub}</p>
          <active.Component />
        </main>
      </div>
    </div>
  )
}
