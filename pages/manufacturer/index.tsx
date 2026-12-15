import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import {
  Factory,
  PlusCircle,
  Package,
  AlertTriangle,
  Download,
  QrCode,
  Search,
  Filter,
  CheckCircle,
  AlertCircle,
  Eye,
  X,
  FileArchive,
  Calendar,
  Layers,
  Sparkles,
  ArrowRight,
} from 'lucide-react';
import { Layout } from '@/components/Layout';
import { Product, ProductCategory, QRItem, UserRole } from '@/types';

export default function ManufacturerDashboard() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'products' | 'register' | 'alerts'>('products');
  const [currentUser, setCurrentUser] = useState<{
    id: string;
    fullName: string;
    email: string;
    role: UserRole;
  } | null>(null);

  // Data states
  const [products, setProducts] = useState<(Product & { units: QRItem[]; unitsCount: number })[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Filter & Search states
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [batchFilter, setBatchFilter] = useState<string>('');

  // Selected product for QR viewing modal
  const [selectedProduct, setSelectedProduct] = useState<(Product & { units: QRItem[] }) | null>(null);

  // Registration Form state
  const [name, setName] = useState<string>('');
  const [category, setCategory] = useState<ProductCategory>('Electronics');
  const [sku, setSku] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [imageUrl, setImageUrl] = useState<string>('');
  const [batchId, setBatchId] = useState<string>('');
  const [manufacturingDate, setManufacturingDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [warrantyMonths, setWarrantyMonths] = useState<number>(12);
  const [quantity, setQuantity] = useState<number>(5);

  const [formSubmitting, setFormSubmitting] = useState<boolean>(false);
  const [formMessage, setFormMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => {
        if (!res.ok) throw new Error('Unauthenticated');
        return res.json();
      })
      .then((data) => {
        if (data?.authenticated && data?.user) {
          if (data.user.role !== 'manufacturer') {
            router.replace(`/${data.user.role}`);
          } else {
            setCurrentUser(data.user);
            fetchProducts();
            fetchAlerts();
          }
        } else {
          router.replace('/login');
        }
      })
      .catch(() => {
        router.replace('/login');
      });
  }, [router]);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/manufacturer/products');
      const data = await res.json();
      if (res.ok && data.products) {
        setProducts(data.products);
      }
    } catch (e) {
      console.error('Error fetching products:', e);
    } finally {
      setLoading(false);
    }
  };

  const fetchAlerts = async () => {
    try {
      const res = await fetch('/api/manufacturer/alerts');
      const data = await res.json();
      if (res.ok && data.alerts) {
        setAlerts(data.alerts);
      }
    } catch (e) {
      console.error('Error fetching alerts:', e);
    }
  };

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        alert('Image file size must be less than 2MB');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setImageUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRegisterProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormSubmitting(true);
    setFormMessage(null);

    try {
      const res = await fetch('/api/manufacturer/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          category,
          sku,
          description,
          imageUrl,
          batchId,
          manufacturingDate,
          warrantyMonths,
          quantity,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setFormMessage({ type: 'error', text: data.error || 'Failed to register product.' });
        setFormSubmitting(false);
        return;
      }

      setFormMessage({
        type: 'success',
        text: `Success! Registered "${name}" and minted ${quantity} HMAC-signed QR units.`,
      });

      setName('');
      setSku('');
      setDescription('');
      setImageUrl('');
      setBatchId('');
      setQuantity(5);

      fetchProducts();
      setTimeout(() => {
        setActiveTab('products');
        setFormMessage(null);
      }, 1500);
    } catch (err: any) {
      setFormMessage({ type: 'error', text: err.message || 'Error registering product.' });
    } finally {
      setFormSubmitting(false);
    }
  };

  const downloadSingleQR = (unit: QRItem) => {
    const link = document.createElement('a');
    link.href = unit.qrCodeDataUrl;
    link.download = `ScanSafe-${unit.serialNumber}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const downloadBulkZip = (productId: string) => {
    window.location.href = `/api/manufacturer/download-bulk?productId=${productId}`;
  };

  const totalUnitsCount = products.reduce((acc, p) => acc + (p.unitsCount || p.quantity || 0), 0);
  const totalBatches = new Set(products.map((p) => p.batchId)).size;

  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      !searchQuery ||
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCat = categoryFilter === 'ALL' || p.category === categoryFilter;
    const matchesBatch =
      !batchFilter || p.batchId.toLowerCase().includes(batchFilter.toLowerCase());
    return matchesSearch && matchesCat && matchesBatch;
  });

  return (
    <Layout currentUser={currentUser} title="Manufacturer Hub – ScanSafe">
      <div className="container" style={{ paddingBottom: '4rem' }}>
        {/* Top Header Card */}
        <div className="card" style={{
          marginBottom: '1.75rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1.25rem',
          padding: '1.75rem 2rem',
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <div style={{
                width: '40px',
                height: '40px',
                borderRadius: '10px',
                background: 'var(--green-bg)',
                color: 'var(--primary-brand)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <Factory size={24} />
              </div>
              <h2 style={{ fontSize: '1.6rem', fontWeight: 850, letterSpacing: '-0.02em' }}>
                Manufacturer Management Hub
              </h2>
            </div>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: '0.35rem' }}>
              Authenticated Company: <strong style={{ color: 'var(--text-primary)' }}>{currentUser?.fullName}</strong> ({currentUser?.email})
            </p>
          </div>

          <button
            onClick={() => setActiveTab('register')}
            className="btn btn-primary"
            style={{ gap: '0.5rem', padding: '0.75rem 1.4rem' }}
          >
            <PlusCircle size={18} />
            <span>Register New Product</span>
          </button>
        </div>

        {/* Real-time Metric Widgets */}
        <div className="grid-3" style={{ marginBottom: '1.75rem' }}>
          <div className="stat-widget">
            <div className="stat-icon">
              <Package size={24} />
            </div>
            <div>
              <div className="stat-val">{products.length}</div>
              <div className="stat-title">Registered Products</div>
            </div>
          </div>

          <div className="stat-widget">
            <div className="stat-icon" style={{ background: 'var(--blue-bg)', color: 'var(--blue)' }}>
              <QrCode size={24} />
            </div>
            <div>
              <div className="stat-val">{totalUnitsCount}</div>
              <div className="stat-title">Minted QR Units</div>
            </div>
          </div>

          <div className="stat-widget">
            <div className="stat-icon" style={{ background: 'var(--orange-bg)', color: 'var(--orange)' }}>
              <AlertTriangle size={24} />
            </div>
            <div>
              <div className="stat-val">{alerts.length}</div>
              <div className="stat-title">Suspicious Scan Alerts</div>
            </div>
          </div>
        </div>

        {/* Dashboard Tabs */}
        <div style={{
          display: 'flex',
          gap: '0.85rem',
          borderBottom: '1px solid var(--border)',
          marginBottom: '1.75rem',
        }}>
          <button
            onClick={() => setActiveTab('products')}
            style={{
              padding: '0.85rem 1.35rem',
              fontWeight: 700,
              fontSize: '0.95rem',
              color: activeTab === 'products' ? 'var(--primary-brand)' : 'var(--text-secondary)',
              borderBottom: activeTab === 'products' ? '2.5px solid var(--primary-brand)' : '2.5px solid transparent',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              transition: 'all 0.2s',
            }}
          >
            <Package size={18} />
            Registered Products ({products.length})
          </button>

          <button
            onClick={() => setActiveTab('register')}
            style={{
              padding: '0.85rem 1.35rem',
              fontWeight: 700,
              fontSize: '0.95rem',
              color: activeTab === 'register' ? 'var(--primary-brand)' : 'var(--text-secondary)',
              borderBottom: activeTab === 'register' ? '2.5px solid var(--primary-brand)' : '2.5px solid transparent',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              transition: 'all 0.2s',
            }}
          >
            <PlusCircle size={18} />
            Register Product
          </button>

          <button
            onClick={() => setActiveTab('alerts')}
            style={{
              padding: '0.85rem 1.35rem',
              fontWeight: 700,
              fontSize: '0.95rem',
              color: activeTab === 'alerts' ? 'var(--primary-brand)' : 'var(--text-secondary)',
              borderBottom: activeTab === 'alerts' ? '2.5px solid var(--primary-brand)' : '2.5px solid transparent',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              transition: 'all 0.2s',
            }}
          >
            <AlertTriangle size={18} />
            Suspicious Scan Alerts ({alerts.length})
          </button>
        </div>

        {/* TAB 1: REGISTERED PRODUCTS */}
        {activeTab === 'products' && (
          <div>
            {/* Search & Filter Bar */}
            <div className="card" style={{ padding: '1rem 1.25rem', marginBottom: '1.5rem', display: 'flex', gap: '0.85rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <div style={{ flex: 1, minWidth: '220px', position: 'relative' }}>
                <Search size={17} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  type="text"
                  placeholder="Search products by title or SKU..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="form-input"
                  style={{ paddingLeft: '38px' }}
                />
              </div>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="form-select"
                style={{ width: 'auto', minWidth: '160px' }}
              >
                <option value="ALL">All Categories</option>
                <option value="Electronics">Electronics</option>
                <option value="Clothing">Clothing</option>
                <option value="Cosmetics">Cosmetics</option>
                <option value="Home appliances">Home appliances</option>
                <option value="Accessories">Accessories</option>
                <option value="Other">Other</option>
              </select>

              <input
                type="text"
                placeholder="Filter Batch ID..."
                value={batchFilter}
                onChange={(e) => setBatchFilter(e.target.value)}
                className="form-input"
                style={{ width: 'auto', minWidth: '150px' }}
              />
            </div>

            {loading ? (
              <div style={{ textAlign: 'center', padding: '3.5rem 0', color: 'var(--text-secondary)' }}>
                Loading product repository...
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="card" style={{ textAlign: 'center', padding: '3.5rem 2rem' }}>
                <Package size={44} color="var(--text-muted)" style={{ marginBottom: '1rem' }} />
                <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>No Products Found</h3>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: '0.35rem', marginBottom: '1.25rem' }}>
                  {products.length === 0
                    ? 'Begin by registering your first manufacturing batch to automatically mint HMAC signed QR codes.'
                    : 'No products matched your search or category filter.'}
                </p>
                {products.length === 0 && (
                  <button onClick={() => setActiveTab('register')} className="btn btn-primary btn-sm">
                    Register Product Now
                  </button>
                )}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
                {filteredProducts.map((prod) => (
                  <div key={prod.id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1.25rem', padding: '1.5rem 1.75rem' }}>
                    <div style={{ display: 'flex', gap: '1.25rem', alignItems: 'center' }}>
                      {prod.imageUrl ? (
                        <img
                          src={prod.imageUrl}
                          alt={prod.name}
                          style={{ width: '80px', height: '80px', objectFit: 'cover', borderRadius: '12px', border: '1px solid var(--border)' }}
                        />
                      ) : (
                        <div style={{
                          width: '80px',
                          height: '80px',
                          borderRadius: '12px',
                          backgroundColor: 'var(--bg-input)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: 'var(--text-muted)',
                        }}>
                          <Package size={34} />
                        </div>
                      )}

                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                          <span className="badge badge-yellow">{prod.category}</span>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                            SKU: {prod.sku} &bull; Batch: {prod.batchId}
                          </span>
                        </div>
                        <h3 style={{ fontSize: '1.3rem', fontWeight: 850 }}>{prod.name}</h3>
                        <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.3rem' }}>
                          Mfg Date: <strong>{prod.manufacturingDate}</strong> &bull; Warranty: <strong>{prod.warrantyMonths} Months</strong> &bull; Total Units: <strong style={{ color: 'var(--primary-brand)' }}>{prod.quantity} Units</strong>
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
                      <button
                        onClick={() => setSelectedProduct(prod)}
                        className="btn btn-secondary btn-sm"
                        style={{ gap: '0.45rem', padding: '0.55rem 1rem' }}
                      >
                        <Eye size={16} />
                        <span>View QR Codes ({prod.unitsCount || prod.quantity})</span>
                      </button>

                      <button
                        onClick={() => downloadBulkZip(prod.id)}
                        className="btn btn-primary btn-sm"
                        style={{ gap: '0.45rem', padding: '0.55rem 1rem' }}
                        title="Download ZIP package with all high-resolution PNG QR images"
                      >
                        <FileArchive size={16} />
                        <span>Download ZIP</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: REGISTER NEW PRODUCT */}
        {activeTab === 'register' && (
          <div className="card" style={{ maxWidth: '780px', margin: '0 auto', padding: '2.25rem 2rem' }}>
            <h3 style={{ fontSize: '1.45rem', fontWeight: 850, letterSpacing: '-0.02em', marginBottom: '0.45rem' }}>
              Register Product & Mint Cryptographic QR Codes
            </h3>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '1.75rem' }}>
              Enter product specifications. ScanSafe will immediately generate tamper-resistant HMAC-SHA256 tokens and visual QR codes for each unit.
            </p>

            {formMessage && (
              <div className={`alert-box ${formMessage.type === 'success' ? 'alert-success' : 'alert-error'}`}>
                {formMessage.type === 'success' ? <CheckCircle size={20} /> : <AlertCircle size={20} />}
                <div>{formMessage.text}</div>
              </div>
            )}

            <form onSubmit={handleRegisterProduct}>
              {/* Product Name (Unrestricted Input) */}
              <div className="form-group">
                <label className="form-label">Product Name *</label>
                <input
                  type="text"
                  required
                  placeholder="Enter any product name (e.g. UltraSonic Studio Soundbar 500)"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="form-input"
                />
                <span style={{ fontSize: '0.775rem', color: 'var(--text-muted)' }}>
                  Product names are completely unrestricted. You can enter any custom name.
                </span>
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Category *</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ProductCategory)}
                    className="form-select"
                  >
                    <option value="Electronics">Electronics</option>
                    <option value="Clothing">Clothing</option>
                    <option value="Cosmetics">Cosmetics</option>
                    <option value="Home appliances">Home appliances</option>
                    <option value="Accessories">Accessories</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">SKU / Model Identifier *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. ELEC-SBAR-2026"
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    className="form-input"
                  />
                </div>
              </div>

              <div className="grid-3">
                <div className="form-group">
                  <label className="form-label">Batch ID *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. BATCH-A4"
                    value={batchId}
                    onChange={(e) => setBatchId(e.target.value)}
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Manufacturing Date *</label>
                  <input
                    type="date"
                    required
                    value={manufacturingDate}
                    onChange={(e) => setManufacturingDate(e.target.value)}
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Warranty (Months) *</label>
                  <input
                    type="number"
                    min="0"
                    max="120"
                    required
                    value={warrantyMonths}
                    onChange={(e) => setWarrantyMonths(parseInt(e.target.value, 10) || 0)}
                    className="form-input"
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Quantity (Unique QR Codes to Mint) *</label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(parseInt(e.target.value, 10) || 1)}
                  className="form-input"
                />
                <span style={{ fontSize: '0.775rem', color: 'var(--text-muted)' }}>
                  A unique unit serial and HMAC signature will be generated for every individual unit in this batch.
                </span>
              </div>

              <div className="form-group">
                <label className="form-label">Product Description</label>
                <textarea
                  rows={3}
                  placeholder="Detailed specifications, model features, safety compliance..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="form-textarea"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Product Image (File Upload)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageFileChange}
                  className="form-input"
                />
                {imageUrl && (
                  <div style={{ marginTop: '0.75rem' }}>
                    <img
                      src={imageUrl}
                      alt="Product preview"
                      style={{ width: '96px', height: '96px', objectFit: 'cover', borderRadius: '12px', border: '1px solid var(--border)' }}
                    />
                  </div>
                )}
              </div>

              <div style={{ marginTop: '1.75rem', display: 'flex', gap: '0.85rem', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setActiveTab('products')}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formSubmitting}
                  className="btn btn-primary"
                  style={{ opacity: formSubmitting ? 0.75 : 1, padding: '0.75rem 1.75rem' }}
                >
                  {formSubmitting ? 'Minting QR Codes...' : 'Register & Mint QR Codes'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* TAB 3: SUSPICIOUS SCAN ALERTS */}
        {activeTab === 'alerts' && (
          <div>
            <div className="card" style={{ marginBottom: '1.5rem', padding: '1.5rem 1.75rem' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Scanning Heuristic Monitoring & Anomaly Alerts</h3>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                Automated detection of irregular burst scans, geographic conflicts, and counterfeit token distribution.
              </p>
            </div>

            {alerts.length === 0 ? (
              <div className="card" style={{ textAlign: 'center', padding: '3.5rem 2rem' }}>
                <CheckCircle size={44} color="var(--green)" style={{ marginBottom: '1rem' }} />
                <h4 style={{ fontSize: '1.2rem', fontWeight: 750 }}>No Suspicious Scanning Detected</h4>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '0.35rem' }}>
                  All scans for your registered inventory follow standard consumer and retail distribution patterns.
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {alerts.map((alert) => (
                  <div key={alert.id} className="card" style={{ borderLeft: '5px solid var(--orange)', padding: '1.25rem 1.5rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.75rem' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span className="badge badge-orange">Heuristic Alert</span>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                            {new Date(alert.scannedAt).toLocaleString()}
                          </span>
                        </div>
                        <h4 style={{ fontSize: '1.1rem', fontWeight: 800, marginTop: '0.45rem' }}>
                          {alert.productName} ({alert.serialNumber || 'Unknown Serial'})
                        </h4>
                        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: '0.25rem', lineHeight: 1.5 }}>
                          {alert.suspicionReason}
                        </p>
                      </div>

                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'right', fontFamily: 'var(--font-mono)' }}>
                        <div>Role: <strong>{alert.role}</strong></div>
                        <div>IP: {alert.ipAddress || '127.0.0.1'}</div>
                        {alert.location && <div>Loc: {alert.location}</div>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* MODAL: VIEW GENERATED QR CODES */}
        {selectedProduct && (
          <div className="modal-backdrop">
            <div className="modal-content" style={{ maxWidth: '880px' }}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                borderBottom: '1px solid var(--border)',
                paddingBottom: '1.25rem',
                marginBottom: '1.5rem',
              }}>
                <div>
                  <h3 style={{ fontSize: '1.35rem', fontWeight: 850 }}>
                    Minted QR Units: {selectedProduct.name}
                  </h3>
                  <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                    SKU: <strong>{selectedProduct.sku}</strong> &bull; Batch: <strong>{selectedProduct.batchId}</strong> &bull; Total Units: <strong>{selectedProduct.units?.length || 0}</strong>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                  <button
                    onClick={() => downloadBulkZip(selectedProduct.id)}
                    className="btn btn-primary btn-sm"
                    style={{ gap: '0.45rem' }}
                  >
                    <Download size={14} />
                    <span>Download All ZIP</span>
                  </button>
                  <button
                    onClick={() => setSelectedProduct(null)}
                    style={{ color: 'var(--text-secondary)', padding: '0.35rem' }}
                  >
                    <X size={22} />
                  </button>
                </div>
              </div>

              {/* QR Units Grid */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))',
                gap: '1.25rem',
                maxHeight: '60vh',
                overflowY: 'auto',
                padding: '0.35rem',
              }}>
                {selectedProduct.units?.map((unit, index) => (
                  <div
                    key={unit.id}
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border)',
                      borderRadius: '14px',
                      padding: '1.25rem',
                      textAlign: 'center',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                    }}
                  >
                    <img
                      src={unit.qrCodeDataUrl}
                      alt={`QR code for ${unit.serialNumber}`}
                      style={{
                        width: '160px',
                        height: '160px',
                        backgroundColor: '#ffffff',
                        borderRadius: '10px',
                        padding: '6px',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
                      }}
                    />
                    <div style={{ fontSize: '0.85rem', fontWeight: 800, marginTop: '0.75rem', fontFamily: 'var(--font-mono)' }}>
                      #{index + 1}: {unit.serialNumber}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                      Status: <span style={{ textTransform: 'uppercase', color: 'var(--primary-brand)', fontWeight: 700 }}>{unit.status}</span>
                    </div>

                    <button
                      onClick={() => downloadSingleQR(unit)}
                      className="btn btn-secondary btn-sm"
                      style={{ width: '100%', marginTop: '0.85rem', fontSize: '0.8rem', gap: '0.35rem' }}
                    >
                      <Download size={13} />
                      Download PNG
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
