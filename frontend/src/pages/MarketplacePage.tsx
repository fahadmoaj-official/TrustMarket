import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Lock,
  Package,
  Plus,
  Search,
  ShoppingBag,
  Star,
  Store,
  Truck,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { OrderModal } from '../components/OrderModal'
import { VerifiedBadge } from '../components/VerifiedBadge'
import { useApp } from '../context/useApp'
import { CATEGORIES, formatBDT } from '../data/seed'
import type { OrderStatus, Product } from '../types'

type MarketTab = 'browse' | 'orders' | 'seller'

function orderStatusPill(status: OrderStatus) {
  if (status === 'completed') return <span className="pill pill-green">Completed · Released</span>
  if (status === 'inspection') return <span className="pill pill-gold">48h Inspection Slot</span>
  if (status === 'disputed') return <span className="pill pill-danger">Disputed · Escrow Frozen</span>
  if (status === 'refunded') return <span className="pill pill-neutral">Refunded to Buyer</span>
  if (status === 'shipped') return <span className="pill pill-green">In Transit</span>
  return <span className="pill pill-gold">Escrow Held · Dispatching</span>
}

const IMAGE_CHOICES = [
  { label: 'Jamdani Textile', src: '/products/jamdani.jpg' },
  { label: 'Leather Bag', src: '/products/leather-bag.jpg' },
  { label: 'Ceramic Tea Set', src: '/products/ceramic-set.jpg' },
  { label: 'Sundarbans Honey', src: '/products/honey-jar.jpg' },
  { label: 'Wireless Headphones', src: '/products/headphones.jpg' },
  { label: 'Walnut Desk Lamp', src: '/products/desk-lamp.jpg' },
]

export function MarketplacePage() {
  const {
    products,
    orders,
    user,
    navigate,
    advanceOrderToInspection,
    confirmOrderDelivery,
    addSellerProduct,
  } = useApp()

  const [tab, setTab] = useState<MarketTab>('browse')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<string>('All')
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc'>('featured')
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)

  // Seller listing form
  const [newTitle, setNewTitle] = useState('')
  const [newCategory, setNewCategory] = useState<string>(CATEGORIES[1])
  const [newPrice, setNewPrice] = useState('')
  const [newStock, setNewStock] = useState('10')
  const [newDelivery, setNewDelivery] = useState('2–3 days')
  const [newDesc, setNewDesc] = useState('')
  const [newImage, setNewImage] = useState(IMAGE_CHOICES[0].src)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = products.filter((p) => {
      const catOk = category === 'All' || p.category === category
      const qOk =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.sellerName.toLowerCase().includes(q) ||
        p.location.toLowerCase().includes(q)
      return catOk && qOk
    })
    if (sortBy === 'price_asc') return [...list].sort((a, b) => a.price - b.price)
    if (sortBy === 'price_desc') return [...list].sort((a, b) => b.price - a.price)
    return list
  }, [products, search, category, sortBy])

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault()
    const price = Number(newPrice)
    const stock = Number(newStock)
    if (!newTitle.trim() || !price || price <= 0) return
    addSellerProduct({
      title: newTitle.trim(),
      category: newCategory,
      price,
      stock: stock > 0 ? stock : 1,
      description: newDesc.trim() || 'Authentic product sold by a TrustMarket Verified Seller.',
      deliveryDays: newDelivery,
      image: newImage,
    })
    setNewTitle('')
    setNewPrice('')
    setNewDesc('')
    setTab('browse')
  }

  return (
    <section className="section" style={{ paddingTop: 42 }}>
      <div className="container">
        {/* Header + Tabs */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: 18,
            marginBottom: 24,
          }}
        >
          <div>
            <span className="eyebrow">
              <VerifiedBadge size={14} variant="seller" /> Verified Digital Marketplace
            </span>
            <h1 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.3rem)', marginBottom: 6 }}>
              Shop Verified Entrepreneurs
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.94rem' }}>
              Every purchase is protected by TrustMarket Escrow until you confirm delivery.
            </p>
          </div>

          <div className="tabs" role="tablist">
            <button
              type="button"
              role="tab"
              className={`tab-btn ${tab === 'browse' ? 'active' : ''}`}
              onClick={() => setTab('browse')}
            >
              <ShoppingBag size={15} /> Browse ({products.length})
            </button>
            <button
              type="button"
              role="tab"
              className={`tab-btn ${tab === 'orders' ? 'active' : ''}`}
              onClick={() => setTab('orders')}
            >
              <Package size={15} /> Orders &amp; Escrow ({orders.length})
            </button>
            <button
              type="button"
              role="tab"
              className={`tab-btn ${tab === 'seller' ? 'active' : ''}`}
              onClick={() => setTab('seller')}
            >
              <Store size={15} /> Seller Shop
            </button>
          </div>
        </div>

        {/* Unverified Notice */}
        {user.verificationStatus !== 'verified' && tab === 'browse' && (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              padding: '12px 18px',
              borderRadius: 14,
              background: 'var(--gold-50)',
              border: '1px solid var(--gold-200)',
              marginBottom: 22,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.86rem', color: 'var(--gold-700)' }}>
              <Lock size={17} />
              <span>
                <strong>Browse-Only Mode:</strong> You can explore listings now, and unlock escrow checkout or selling once your identity is verified.
              </span>
            </div>
            <button
              type="button"
              className="btn btn-gold btn-sm"
              onClick={() =>
                navigate(user.verificationStatus === 'pending' ? 'dashboard' : 'verify')
              }
            >
              {user.verificationStatus === 'pending'
                ? 'Demo: Approve in Admin'
                : 'Verify Identity →'}
            </button>
          </div>
        )}

        {/* TAB 1: Browse Products */}
        {tab === 'browse' && (
          <>
            <div
              className="card"
              style={{
                padding: 14,
                display: 'flex',
                flexWrap: 'wrap',
                gap: 12,
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 20,
              }}
            >
              <div style={{ position: 'relative', flex: '1 1 260px' }}>
                <Search
                  size={16}
                  color="var(--text-muted)"
                  style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}
                />
                <input
                  className="input"
                  style={{ paddingLeft: 36 }}
                  placeholder="Search verified products, shops, or cities..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <select
                className="select"
                style={{ width: 'auto', minWidth: 170 }}
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'featured' | 'price_asc' | 'price_desc')}
              >
                <option value="featured">Sort: Featured</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 24 }}>
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`pill ${category === cat ? 'pill-green' : 'pill-neutral'}`}
                  style={{
                    cursor: 'pointer',
                    padding: '6px 14px',
                    fontSize: '0.82rem',
                    fontWeight: category === cat ? 700 : 500,
                  }}
                  onClick={() => setCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>

            {filtered.length === 0 ? (
              <div className="card card-pad" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                No verified products matched your search. Try clearing the filters.
              </div>
            ) : (
              <div className="grid-3">
                {filtered.map((product) => (
                  <article key={product.id} className="product-card">
                    <div
                      className="product-img-wrap"
                      style={{ cursor: 'pointer' }}
                      onClick={() => setSelectedProduct(product)}
                    >
                      <img src={product.image} alt={product.title} loading="lazy" />
                      <span className="product-img-badge">
                        <VerifiedBadge size={14} variant="seller" />
                        Verified Seller
                      </span>
                    </div>
                    <div className="product-body">
                      <div className="product-seller">
                        <span>{product.sellerName}</span>
                        <VerifiedBadge size={14} variant="seller" />
                      </div>
                      <h3
                        className="product-title"
                        style={{ cursor: 'pointer' }}
                        onClick={() => setSelectedProduct(product)}
                      >
                        {product.title}
                      </h3>
                      <div className="product-meta">
                        <span>{product.location}</span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                          <Star size={13} color="#D97706" fill="#F59E0B" />
                          {product.rating.toFixed(1)} ({product.reviewCount})
                        </span>
                      </div>
                      <div className="product-footer">
                        <div>
                          <span className="price">{formatBDT(product.price)}</span>
                          {product.originalPrice && (
                            <span className="price-old">{formatBDT(product.originalPrice)}</span>
                          )}
                        </div>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => setSelectedProduct(product)}
                        >
                          Buy Safe
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        )}

        {/* TAB 2: Orders & Escrow Tracking */}
        {tab === 'orders' && (
          <div style={{ display: 'grid', gap: 18 }}>
            {orders.map((order) => (
              <div key={order.id} className="card card-pad">
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                    paddingBottom: 14,
                    borderBottom: '1px solid var(--border)',
                    marginBottom: 16,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <img
                      src={order.productImage}
                      alt={order.productTitle}
                      style={{ width: 64, height: 64, borderRadius: 12, objectFit: 'cover', border: '1px solid var(--border)' }}
                    />
                    <div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                        <strong style={{ fontSize: '1rem' }}>{order.productTitle}</strong>
                        {orderStatusPill(order.status)}
                      </div>
                      <div className="mono" style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 3 }}>
                        {order.id} · {order.transactionId} · Tracking: {order.trackingCode}
                      </div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                        Seller: <strong>{order.sellerName}</strong> <VerifiedBadge size={13} variant="seller" /> · Courier: {order.courierName}
                      </div>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div className="price">{formatBDT(order.totalAmount)}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--green-700)', fontWeight: 600 }}>
                      Qty {order.quantity} · Escrow Protected
                    </div>
                  </div>
                </div>

                {/* Timeline */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
                    gap: 10,
                    marginBottom: 16,
                  }}
                >
                  {order.timeline.map((step) => (
                    <div
                      key={step.label}
                      style={{
                        padding: 10,
                        borderRadius: 10,
                        border: '1px solid',
                        borderColor: step.active
                          ? 'var(--gold-200)'
                          : step.done
                            ? 'var(--green-200)'
                            : 'var(--border)',
                        background: step.active
                          ? 'var(--gold-50)'
                          : step.done
                            ? 'var(--green-50)'
                            : 'var(--bg-soft)',
                        fontSize: '0.76rem',
                      }}
                    >
                      <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 5, marginBottom: 3, color: step.done ? 'var(--green-900)' : step.active ? 'var(--gold-700)' : 'var(--text-muted)' }}>
                        {step.done ? <CheckCircle2 size={13} /> : step.active ? <Clock size={13} /> : <Truck size={13} />}
                        {step.label}
                      </div>
                      <span style={{ color: 'var(--text-muted)' }}>{step.time}</span>
                    </div>
                  ))}
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'flex-end' }}>
                  {order.status === 'escrow_held' && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => advanceOrderToInspection(order.id)}
                    >
                      <Truck size={15} /> Demo: Simulate Courier Delivery
                    </button>
                  )}
                  {order.status === 'inspection' && (
                    <>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => navigate('disputes')}
                      >
                        <AlertTriangle size={15} /> Report Issue / Dispute
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => confirmOrderDelivery(order.id)}
                      >
                        <CheckCircle2 size={15} /> Confirm Delivery &amp; Release {formatBDT(order.totalAmount)}
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 3: Seller Shop Studio */}
        {tab === 'seller' && (
          <div className="card card-pad">
            {user.sellerStatus !== 'verified' ? (
              <div style={{ textAlign: 'center', padding: '28px 16px', display: 'grid', gap: 14, justifyItems: 'center' }}>
                <div className="icon-box gold" style={{ width: 58, height: 58, borderRadius: 18, margin: 0 }}>
                  <Store size={28} />
                </div>
                <h2 style={{ fontSize: '1.4rem' }}>
                  {user.verificationStatus !== 'verified'
                    ? 'Complete Buyer Verification First'
                    : 'One Extra Step to Open Your Verified Shop'}
                </h2>
                <p style={{ maxWidth: 520, color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                  {user.verificationStatus !== 'verified'
                    ? 'Every TrustMarket seller must first complete live NID + face liveness verification, followed by a quick storefront verification step.'
                    : user.sellerStatus === 'pending'
                      ? `Your storefront request for "${user.shopName}" is awaiting admin approval.`
                      : 'Since your identity is verified, submit your shop details & anti-fraud pledge to earn your gold-ringed Verified Seller badge and list products.'}
                </p>
                <button
                  type="button"
                  className="btn btn-gold"
                  onClick={() =>
                    navigate(user.sellerStatus === 'pending' ? 'dashboard' : 'verify')
                  }
                >
                  {user.sellerStatus === 'pending'
                    ? 'Demo: Approve Shop in Admin →'
                    : 'Go to Verification Center →'}
                </button>
              </div>
            ) : (
              <form onSubmit={handleAddProduct} style={{ display: 'grid', gap: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <VerifiedBadge size={26} variant="seller" />
                    <div>
                      <h2 style={{ fontSize: '1.25rem' }}>{user.shopName} — List a Product</h2>
                      <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                        Published immediately with your Verified Seller badge &amp; Escrow protection.
                      </p>
                    </div>
                  </div>
                  <span className="pill pill-green">Seller Verified</span>
                </div>

                <div className="grid-2" style={{ gap: 14 }}>
                  <div className="field">
                    <label htmlFor="p-title">Product Title</label>
                    <input
                      id="p-title"
                      className="input"
                      placeholder="e.g., Hand-Stitched Nakshi Kantha"
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      required
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="p-cat">Category</label>
                    <select
                      id="p-cat"
                      className="select"
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value)}
                    >
                      {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="p-price">Price (BDT ৳)</label>
                    <input
                      id="p-price"
                      type="number"
                      min="1"
                      className="input"
                      placeholder="2500"
                      value={newPrice}
                      onChange={(e) => setNewPrice(e.target.value)}
                      required
                    />
                  </div>
                  <div className="grid-2" style={{ gap: 12 }}>
                    <div className="field">
                      <label htmlFor="p-stock">Stock Qty</label>
                      <input
                        id="p-stock"
                        type="number"
                        min="1"
                        className="input"
                        value={newStock}
                        onChange={(e) => setNewStock(e.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="p-del">Delivery ETA</label>
                      <input
                        id="p-del"
                        className="input"
                        value={newDelivery}
                        onChange={(e) => setNewDelivery(e.target.value)}
                      />
                    </div>
                  </div>
                </div>

                <div className="field">
                  <label htmlFor="p-desc">Description</label>
                  <textarea
                    id="p-desc"
                    className="textarea"
                    placeholder="Describe material, authenticity details, warranty..."
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                  />
                </div>

                <div className="field">
                  <label>Select Sample Studio Photo</label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))', gap: 10 }}>
                    {IMAGE_CHOICES.map((img) => (
                      <button
                        key={img.src}
                        type="button"
                        onClick={() => setNewImage(img.src)}
                        style={{
                          padding: 4,
                          borderRadius: 10,
                          border: newImage === img.src ? '2px solid var(--green-600)' : '1px solid var(--border)',
                          background: '#fff',
                          overflow: 'hidden',
                        }}
                      >
                        <img
                          src={img.src}
                          alt={img.label}
                          style={{ width: '100%', aspectRatio: '1/1', objectFit: 'cover', borderRadius: 6 }}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <button type="submit" className="btn btn-primary" style={{ justifySelf: 'start' }}>
                  <Plus size={16} /> Publish Verified Listing
                </button>
              </form>
            )}
          </div>
        )}
      </div>

      {selectedProduct && (
        <OrderModal
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
          onOrderCreated={() => setTab('orders')}
        />
      )}
    </section>
  )
}
