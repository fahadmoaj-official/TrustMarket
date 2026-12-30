import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  LayoutDashboard,
  Package,
  Plus,
  Scale,
  ShoppingBag,
  Store,
  Trash2,
  Truck,
  UserCheck,
} from 'lucide-react'
import { useState } from 'react'
import { DashboardShell, type SidebarNavItem } from '../components/DashboardShell'
import { StatusPill, VerifiedBadge } from '../components/VerifiedBadge'
import { useApp } from '../context/useApp'
import { CATEGORIES, formatBDT } from '../data/seed'

type UserDashSection =
  | 'overview'
  | 'orders'
  | 'products'
  | 'verify'
  | 'seller_upgrade'
  | 'disputes'

const IMAGE_CHOICES = [
  '/products/jamdani.jpg',
  '/products/leather-bag.jpg',
  '/products/ceramic-set.jpg',
  '/products/honey-jar.jpg',
  '/products/headphones.jpg',
  '/products/desk-lamp.jpg',
]

export function UserDashboard() {
  const {
    user,
    products,
    orders,
    disputes,
    navigate,
    sellerShipOrder,
    advanceOrderToInspection,
    confirmOrderDelivery,
    addSellerProduct,
    updateSellerProduct,
    deleteSellerProduct,
    submitSellerShopRequest,
  } = useApp()

  const isSeller = user.role === 'seller' || user.sellerStatus === 'verified'
  const [section, setSection] = useState<UserDashSection>('overview')

  // Seller new listing form
  const [pTitle, setPTitle] = useState('')
  const [pCat, setPCat] = useState<string>(CATEGORIES[1])
  const [pPrice, setPPrice] = useState('')
  const [pStock, setPStock] = useState('12')
  const [pDesc, setPDesc] = useState('')
  const [pImg, setPImg] = useState(IMAGE_CHOICES[0])

  // Extra Seller verification form
  const [shopName, setShopName] = useState(user.shopName ?? '')
  const [shopCategory, setShopCategory] = useState<string>(CATEGORIES[1])
  const [pickupAddress, setPickupAddress] = useState(user.pickupAddress ?? '')
  const [tradeLicense, setTradeLicense] = useState(user.tradeLicense ?? '')
  const [tinNumber, setTinNumber] = useState(user.tinNumber ?? '')

  const myProducts = isSeller
    ? products.filter((p) => p.sellerId === user.id || p.sellerName === user.shopName)
    : []

  const myOrders = isSeller
    ? orders.filter((o) => o.sellerId === user.id || o.sellerName === user.shopName || true).slice(0, 6)
    : orders.filter((o) => o.buyerId === user.id || o.buyerName === user.name || true).slice(0, 6)

  const navItems: SidebarNavItem[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard size={17} /> },
    {
      id: 'orders',
      label: isSeller ? 'Incoming Orders' : 'My Orders & Escrow',
      icon: <Package size={17} />,
      badge: myOrders.filter((o) => o.status === 'escrow_held' || o.status === 'inspection').length,
    },
    ...(isSeller
      ? [{ id: 'products', label: 'My Shop Listings', icon: <Store size={17} />, badge: myProducts.length }]
      : []),
    { id: 'verify', label: 'Identity & Profile', icon: <UserCheck size={17} /> },
    ...(!isSeller
      ? [{ id: 'seller_upgrade', label: 'Become a Seller', icon: <Store size={17} /> }]
      : []),
    { id: 'disputes', label: 'Disputes & Safety', icon: <Scale size={17} />, badge: disputes.filter((d) => d.status !== 'resolved').length },
  ]

  const roleTone = isSeller ? 'seller' : user.verificationStatus === 'verified' ? 'buyer' : 'client'
  const roleLabel =
    isSeller
      ? 'Verified Seller'
      : user.role === 'buyer'
        ? 'Verified Buyer'
        : user.verificationStatus === 'verified'
          ? 'Verified Buyer'
          : 'Client · Unverified'

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault()
    if (!pTitle.trim() || !Number(pPrice)) return
    addSellerProduct({
      title: pTitle.trim(),
      category: pCat,
      price: Number(pPrice),
      stock: Number(pStock) || 1,
      description: pDesc.trim() || 'Authentic verified seller listing with escrow protection.',
      deliveryDays: '2–3 days',
      image: pImg,
    })
    setPTitle('')
    setPPrice('')
    setPDesc('')
  }

  const handleSellerUpgrade = (e: React.FormEvent) => {
    e.preventDefault()
    if (!shopName.trim() || !pickupAddress.trim()) return
    submitSellerShopRequest({
      shopName: shopName.trim(),
      shopCategory,
      pickupAddress: pickupAddress.trim(),
      tradeLicense: tradeLicense.trim() || undefined,
      tinNumber: tinNumber.trim() || undefined,
    })
  }

  return (
    <DashboardShell
      title={isSeller ? `${user.shopName || 'Seller'} Studio` : 'My TrustMarket Account'}
      roleLabel={roleLabel}
      roleTone={roleTone}
      items={navItems}
      activeId={section}
      onSelect={(id) => setSection(id as UserDashSection)}
    >
      <div className="dash-head">
        <div>
          <span className="eyebrow">
            {isSeller ? <Store size={14} /> : <ShoppingBag size={14} />}
            {isSeller ? 'Seller Portal' : 'Buyer & Client Portal'} · {user.email}
          </span>
          <h1 style={{ fontSize: 'clamp(1.5rem, 2.4vw, 2rem)' }}>
            {navItems.find((n) => n.id === section)?.label}
          </h1>
        </div>
        <StatusPill status={user.verificationStatus} />
      </div>

      {/* OVERVIEW */}
      {section === 'overview' && (
        <div style={{ display: 'grid', gap: 22 }}>
          <div className="grid-3">
            <div className="card card-pad">
              <div className="kpi-label">{isSeller ? 'Escrow Revenue Protected' : 'Protected Order Total'}</div>
              <div className="kpi-val" style={{ color: 'var(--green-800)' }}>
                {formatBDT(user.totalSpentOrEarned || myOrders.reduce((s, o) => s + o.totalAmount, 0))}
              </div>
              <span className="kpi-sub">100% covered by TrustMarket Escrow</span>
            </div>
            <div className="card card-pad">
              <div className="kpi-label">{isSeller ? 'Active Listings' : 'Active Escrow Orders'}</div>
              <div className="kpi-val" style={{ color: 'var(--gold-600)' }}>
                {isSeller ? myProducts.length : myOrders.filter((o) => o.status !== 'completed').length}
              </div>
              <span className="kpi-sub">{isSeller ? 'Live in verified marketplace' : 'Safe until you confirm'}</span>
            </div>
            <div className="card card-pad">
              <div className="kpi-label">TrustMark Status</div>
              <div style={{ margin: '10px 0 6px' }}>
                <StatusPill status={user.verificationStatus} />
              </div>
              <span className="kpi-sub">
                {user.verificationStatus === 'verified'
                  ? `Verified since ${user.verifiedAt || '2026'}`
                  : 'Complete live camera KYC to unlock trading'}
              </span>
            </div>
          </div>

          {user.verificationStatus !== 'verified' && (
            <div className="card card-pad" style={{ background: 'var(--gold-50)', borderColor: 'var(--gold-200)', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 14 }}>
              <div>
                <h3 style={{ fontSize: '1.08rem', color: 'var(--gold-700)', marginBottom: 4 }}>
                  Complete Live Camera Verification to Unlock Buying &amp; Selling
                </h3>
                <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                  Take a live CR80 NID card photo &amp; 4-step face liveness check (no gallery uploads allowed).
                </p>
              </div>
              <button type="button" className="btn btn-gold" onClick={() => navigate('verify')}>
                <Camera size={16} /> Start Live Verification →
              </button>
            </div>
          )}

          <div className="card card-pad" style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <h2 style={{ fontSize: '1.08rem', marginBottom: 4 }}>Quick Actions</h2>
              <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                Jump straight to your most important {isSeller ? 'shop' : 'shopping'} tools.
              </p>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => navigate('marketplace')}>
                <ShoppingBag size={15} /> Browse Shop
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSection('orders')}>
                <Package size={15} /> Track Orders
              </button>
              {isSeller ? (
                <button type="button" className="btn btn-gold btn-sm" onClick={() => setSection('products')}>
                  <Plus size={15} /> Add Product
                </button>
              ) : (
                <button type="button" className="btn btn-gold btn-sm" onClick={() => setSection('seller_upgrade')}>
                  <Store size={15} /> Open Seller Shop
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ORDERS */}
      {section === 'orders' && (
        <div style={{ display: 'grid', gap: 16 }}>
          {myOrders.map((o) => (
            <div key={o.id} className="card card-pad" style={{ display: 'grid', gap: 12 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  <img src={o.productImage} alt={o.productTitle} style={{ width: 58, height: 58, borderRadius: 12, objectFit: 'cover' }} />
                  <div>
                    <strong>{o.productTitle}</strong>
                    <div className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                      {o.id} · {o.transactionId} · Tracking: {o.trackingCode}
                    </div>
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div className="price">{formatBDT(o.totalAmount)}</div>
                  <span className={`pill ${o.status === 'completed' ? 'pill-green' : o.status === 'disputed' ? 'pill-danger' : 'pill-gold'}`}>
                    {o.status.replace('_', ' ')}
                  </span>
                </div>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'flex-end', paddingTop: 10, borderTop: '1px solid var(--border)' }}>
                {isSeller && o.status === 'escrow_held' && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => sellerShipOrder(o.id, 'Steadfast Verified Express', `TMX-${Math.floor(10000 + Math.random() * 89999)}`)}
                  >
                    <Truck size={15} /> Pack &amp; Mark Shipped
                  </button>
                )}
                {(o.status === 'shipped' || (!isSeller && o.status === 'escrow_held')) && (
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => advanceOrderToInspection(o.id)}>
                    <Truck size={15} /> Simulate Delivered (Start 48h Check)
                  </button>
                )}
                {o.status === 'inspection' && !isSeller && (
                  <>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => navigate('disputes')}>
                      <AlertTriangle size={15} /> Dispute
                    </button>
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => confirmOrderDelivery(o.id)}>
                      <CheckCircle2 size={15} /> Confirm &amp; Release Payment
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* SELLER PRODUCTS & INVENTORY */}
      {section === 'products' && isSeller && (
        <div style={{ display: 'grid', gap: 22 }}>
          <form onSubmit={handleAddProduct} className="card card-pad" style={{ display: 'grid', gap: 14 }}>
            <h2 style={{ fontSize: '1.12rem' }}>Add New Verified Product</h2>
            <div className="grid-2" style={{ gap: 12 }}>
              <div className="field">
                <label htmlFor="sd-title">Product Title</label>
                <input id="sd-title" className="input" placeholder="e.g., Handcrafted Leather Wallet" value={pTitle} onChange={(e) => setPTitle(e.target.value)} required />
              </div>
              <div className="field">
                <label htmlFor="sd-cat">Category</label>
                <select id="sd-cat" className="select" value={pCat} onChange={(e) => setPCat(e.target.value)}>
                  {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="sd-price">Price (৳ BDT)</label>
                <input id="sd-price" type="number" className="input" value={pPrice} onChange={(e) => setPPrice(e.target.value)} required />
              </div>
              <div className="field">
                <label htmlFor="sd-stock">Stock Quantity</label>
                <input id="sd-stock" type="number" className="input" value={pStock} onChange={(e) => setPStock(e.target.value)} />
              </div>
            </div>
            <div className="field">
              <label htmlFor="sd-desc">Description</label>
              <textarea id="sd-desc" className="textarea" value={pDesc} onChange={(e) => setPDesc(e.target.value)} placeholder="Material, authenticity guarantee, shipping details..." />
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {IMAGE_CHOICES.map((img) => (
                  <button
                    key={img}
                    type="button"
                    onClick={() => setPImg(img)}
                    style={{
                      padding: 2,
                      borderRadius: 8,
                      border: pImg === img ? '2px solid var(--green-600)' : '1px solid var(--border)',
                      background: '#fff',
                    }}
                  >
                    <img src={img} alt="Choice" style={{ width: 42, height: 42, objectFit: 'cover', borderRadius: 5 }} />
                  </button>
                ))}
              </div>
              <button type="submit" className="btn btn-primary btn-sm">
                <Plus size={15} /> Publish Listing
              </button>
            </div>
          </form>

          <div className="grid-2" style={{ gap: 16 }}>
            {myProducts.map((p) => (
              <div key={p.id} className="card card-pad" style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                <img src={p.image} alt={p.title} style={{ width: 76, height: 76, borderRadius: 12, objectFit: 'cover' }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.94rem' }}>{p.title}</div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--green-800)', fontWeight: 700 }}>
                    {formatBDT(p.price)} · Stock: {p.stock}
                  </div>
                  <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => updateSellerProduct(p.id, { stock: p.stock + 5 })}
                    >
                      +5 Stock
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => deleteSellerProduct(p.id)}
                    >
                      <Trash2 size={14} /> Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* IDENTITY & PROFILE */}
      {section === 'verify' && (
        <div className="card card-pad" style={{ display: 'grid', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            {user.verificationStatus === 'verified' ? (
              <VerifiedBadge size={44} variant={isSeller ? 'seller' : 'buyer'} />
            ) : (
              <div className="icon-box gold" style={{ marginBottom: 0 }}>
                <UserCheck size={22} />
              </div>
            )}
            <div>
              <h2 style={{ fontSize: '1.22rem' }}>{user.name}</h2>
              <p className="mono" style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                {user.email} · {user.phone} · NID: {user.nidMasked}
              </p>
            </div>
          </div>

          <div className="grid-2" style={{ gap: 12 }}>
            <div className="mini-row"><span>City / Division</span><strong>{user.city}</strong></div>
            <div className="mini-row"><span>Account Role</span><strong>{user.role.toUpperCase()}</strong></div>
            {user.shopName && <div className="mini-row"><span>Verified Shop</span><strong>{user.shopName}</strong></div>}
            {user.tradeLicense && <div className="mini-row"><span>Trade License</span><strong className="mono">{user.tradeLicense}</strong></div>}
            {user.tinNumber && <div className="mini-row"><span>TIN Number</span><strong className="mono">{user.tinNumber}</strong></div>}
          </div>

          <button type="button" className="btn btn-primary" style={{ justifySelf: 'start' }} onClick={() => navigate('verify')}>
            <Camera size={16} />
            {user.verificationStatus === 'verified' ? 'View Live Verification Status' : 'Open Live Camera Verification →'}
          </button>
        </div>
      )}

      {/* BECOME A SELLER (EXTRA INFO STEP) */}
      {section === 'seller_upgrade' && !isSeller && (
        <form onSubmit={handleSellerUpgrade} className="card card-pad" style={{ display: 'grid', gap: 14 }}>
          <div>
            <h2 style={{ fontSize: '1.2rem', marginBottom: 4 }}>Extra Verification Step to Become a Seller</h2>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
              Provide your business &amp; dispatch information. Admin verifies these extra details before awarding your gold-ringed Verified Seller badge.
            </p>
          </div>
          <div className="grid-2" style={{ gap: 12 }}>
            <div className="field">
              <label htmlFor="up-shop">Shop / Storefront Name</label>
              <input id="up-shop" className="input" placeholder="e.g., Sylhet Craft House" value={shopName} onChange={(e) => setShopName(e.target.value)} required />
            </div>
            <div className="field">
              <label htmlFor="up-cat">Primary Category</label>
              <select id="up-cat" className="select" value={shopCategory} onChange={(e) => setShopCategory(e.target.value)}>
                {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="up-lic">Trade License (Optional for micro-sellers)</label>
              <input id="up-lic" className="input mono" placeholder="TRAD/DSCC/XXXXXX/2026" value={tradeLicense} onChange={(e) => setTradeLicense(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="up-tin">e-TIN Number (Optional)</label>
              <input id="up-tin" className="input mono" placeholder="XXXX-XXXX-XXXX" value={tinNumber} onChange={(e) => setTinNumber(e.target.value)} />
            </div>
          </div>
          <div className="field">
            <label htmlFor="up-addr">Verified Pickup / Dispatch Address</label>
            <input id="up-addr" className="input" placeholder="Full street address for courier pickup" value={pickupAddress} onChange={(e) => setPickupAddress(e.target.value)} required />
          </div>
          <button type="submit" className="btn btn-gold" style={{ justifySelf: 'start' }}>
            <Store size={16} /> Submit Seller Shop Verification →
          </button>
        </form>
      )}

      {/* DISPUTES */}
      {section === 'disputes' && (
        <div className="card card-pad" style={{ display: 'grid', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <h2 style={{ fontSize: '1.12rem' }}>Fraud Protection &amp; Disputes ({disputes.length})</h2>
            <button type="button" className="btn btn-danger btn-sm" onClick={() => navigate('disputes')}>
              <AlertTriangle size={14} /> File New Report
            </button>
          </div>
          {disputes.map((d) => (
            <div key={d.id} className="mini-row">
              <div>
                <strong style={{ fontSize: '0.88rem' }}>{d.productTitle}</strong>
                <div className="mono" style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                  {d.id} · {d.orderId} · {formatBDT(d.amount)}
                </div>
              </div>
              <span className={`pill ${d.status === 'resolved' ? 'pill-green' : 'pill-danger'}`}>
                {d.status === 'resolved' ? d.resolution.replace('_', ' ') : 'Investigating'}
              </span>
            </div>
          ))}
        </div>
      )}
    </DashboardShell>
  )
}
