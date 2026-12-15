import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import {
  Store,
  QrCode,
  Camera,
  Search,
  CheckCircle2,
  AlertTriangle,
  History,
  Building,
  DollarSign,
  Calendar,
  Layers,
  MapPin,
  AlertCircle,
  ShieldCheck,
  Package,
} from 'lucide-react';
import { Layout } from '@/components/Layout';
import { QRScannerModal } from '@/components/QRScannerModal';
import { LifecycleTimeline } from '@/components/LifecycleTimeline';
import { UserRole } from '@/types';

export default function RetailerDashboard() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any | null>(null);
  const [activeTab, setActiveTab] = useState<'scan' | 'history'>('scan');

  // Scanner & Verification
  const [tokenInput, setTokenInput] = useState<string>('');
  const [isScannerOpen, setIsScannerOpen] = useState<boolean>(false);
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [verificationResult, setVerificationResult] = useState<any | null>(null);
  const [verificationError, setVerificationError] = useState<string | null>(null);

  // Retail Transaction recording form
  const [purchaseDate, setPurchaseDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [purchasePrice, setPurchasePrice] = useState<number>(0);
  const [sellingPrice, setSellingPrice] = useState<number>(0);
  const [quantity, setQuantity] = useState<number>(1);
  const [locationNotes, setLocationNotes] = useState<string>('');
  const [shopName, setShopName] = useState<string>('');
  const [shopAddress, setShopAddress] = useState<string>('');

  const [recordingSubmitting, setRecordingSubmitting] = useState<boolean>(false);
  const [recordMessage, setRecordMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // History state
  const [transactions, setTransactions] = useState<any[]>([]);
  const [historyLoading, setHistoryLoading] = useState<boolean>(false);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => {
        if (!res.ok) throw new Error('Unauthenticated');
        return res.json();
      })
      .then((data) => {
        if (data?.authenticated && data?.user) {
          if (data.user.role !== 'retailer') {
            router.replace(`/${data.user.role}`);
          } else {
            setCurrentUser(data.user);
            setShopName(data.user.shopName || '');
            setShopAddress(data.user.shopAddress || '');
            fetchHistory();
          }
        } else {
          router.replace('/login');
        }
      })
      .catch(() => {
        router.replace('/login');
      });
  }, [router]);

  const fetchHistory = async () => {
    setHistoryLoading(true);
    try {
      const res = await fetch('/api/retailer/transaction');
      const data = await res.json();
      if (res.ok && data.transactions) {
        setTransactions(data.transactions);
      }
    } catch (e) {
      console.error('Error fetching retail history:', e);
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleVerifyScan = async (tokenStr: string) => {
    if (!tokenStr.trim()) return;

    setIsVerifying(true);
    setVerificationResult(null);
    setVerificationError(null);
    setRecordMessage(null);

    try {
      const res = await fetch('/api/retailer/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: tokenStr.trim() }),
      });

      const data = await res.json();

      if (!res.ok || !data.valid) {
        setVerificationError(data.error || 'Failed to verify scanned QR code.');
        setVerificationResult(null);
      } else {
        setVerificationResult(data);
      }
    } catch (err: any) {
      setVerificationError(err.message || 'Network error during scanning verification.');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleRecordTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verificationResult?.unit?.id) return;

    setRecordingSubmitting(true);
    setRecordMessage(null);

    try {
      const res = await fetch('/api/retailer/transaction', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          unitId: verificationResult.unit.id,
          purchaseDate,
          purchasePrice,
          sellingPrice,
          quantity,
          locationNotes,
          shopName,
          shopAddress,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setRecordMessage({ type: 'error', text: data.error || 'Failed to record transaction.' });
      } else {
        setRecordMessage({
          type: 'success',
          text: 'Retail transaction successfully recorded into the supply-chain ledger!',
        });
        fetchHistory();
        setVerificationResult({
          ...verificationResult,
          unit: { ...verificationResult.unit, status: 'in_retail' },
          existingRetail: data.transaction,
        });
      }
    } catch (err: any) {
      setRecordMessage({ type: 'error', text: err.message || 'Error recording retail transaction.' });
    } finally {
      setRecordingSubmitting(false);
    }
  };

  return (
    <Layout currentUser={currentUser} title="Retailer Distribution Hub – ScanSafe">
      <div className="container" style={{ paddingBottom: '4rem' }}>
        {/* Header Banner */}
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
                background: 'var(--blue-bg)',
                color: 'var(--blue)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <Store size={24} />
              </div>
              <h2 style={{ fontSize: '1.6rem', fontWeight: 850, letterSpacing: '-0.02em' }}>
                Retailer Distribution Hub
              </h2>
            </div>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: '0.35rem' }}>
              Shop: <strong style={{ color: 'var(--text-primary)' }}>{currentUser?.shopName}</strong> &bull; Location: {currentUser?.shopAddress}
            </p>
          </div>

          <div className="badge badge-yellow" style={{ padding: '0.45rem 0.95rem' }}>
            Authorized Retail Partner
          </div>
        </div>

        {/* Tab Navigation */}
        <div style={{
          display: 'flex',
          gap: '0.85rem',
          borderBottom: '1px solid var(--border)',
          marginBottom: '1.75rem',
        }}>
          <button
            onClick={() => setActiveTab('scan')}
            style={{
              padding: '0.85rem 1.35rem',
              fontWeight: 700,
              fontSize: '0.95rem',
              color: activeTab === 'scan' ? 'var(--secondary-accent)' : 'var(--text-secondary)',
              borderBottom: activeTab === 'scan' ? '2.5px solid var(--secondary-accent)' : '2.5px solid transparent',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              transition: 'all 0.2s',
            }}
          >
            <QrCode size={18} />
            Scan & Verify Product
          </button>

          <button
            onClick={() => setActiveTab('history')}
            style={{
              padding: '0.85rem 1.35rem',
              fontWeight: 700,
              fontSize: '0.95rem',
              color: activeTab === 'history' ? 'var(--secondary-accent)' : 'var(--text-secondary)',
              borderBottom: activeTab === 'history' ? '2.5px solid var(--secondary-accent)' : '2.5px solid transparent',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              transition: 'all 0.2s',
            }}
          >
            <History size={18} />
            Retail Transaction History ({transactions.length})
          </button>
        </div>

        {/* TAB 1: SCAN & VERIFY PRODUCT */}
        {activeTab === 'scan' && (
          <div style={{ maxWidth: '820px', margin: '0 auto' }}>
            {/* Scan Box */}
            <div className="card" style={{ marginBottom: '1.75rem', padding: '2rem' }}>
              <h3 style={{ fontSize: '1.35rem', fontWeight: 850, marginBottom: '0.45rem' }}>
                Verify Manufacturer QR Code
              </h3>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '1.5rem', lineHeight: 1.6 }}>
                Scan the manufacturer's QR code using your device camera or enter the cryptographic token to verify authenticity before stocking or selling.
              </p>

              <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
                <input
                  type="text"
                  placeholder="Paste QR Token string or Serial Number..."
                  value={tokenInput}
                  onChange={(e) => setTokenInput(e.target.value)}
                  className="form-input"
                  style={{ flex: 1, minWidth: '240px' }}
                />

                <button
                  type="button"
                  onClick={() => setIsScannerOpen(true)}
                  className="btn btn-secondary"
                  title="Open Camera Scanner"
                >
                  <Camera size={18} color="var(--secondary-accent)" />
                  <span>Camera</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleVerifyScan(tokenInput)}
                  disabled={isVerifying || !tokenInput.trim()}
                  className="btn btn-primary"
                  style={{ opacity: isVerifying ? 0.75 : 1 }}
                >
                  <Search size={18} />
                  <span>{isVerifying ? 'Verifying...' : 'Verify Product'}</span>
                </button>
              </div>

              {verificationError && (
                <div className="alert-box alert-error" style={{ marginTop: '1.25rem' }}>
                  <AlertCircle size={20} style={{ flexShrink: 0, marginTop: '2px' }} />
                  <div>{verificationError}</div>
                </div>
              )}
            </div>

            {/* Verification Result Card */}
            {verificationResult && (
              <div>
                {/* Fraud Alert if present */}
                {verificationResult.fraudWarning && (
                  <div className="alert-box alert-warning">
                    <AlertTriangle size={20} style={{ flexShrink: 0, marginTop: '2px' }} />
                    <div>
                      <strong>Heuristic Alert:</strong> {verificationResult.fraudWarning}
                    </div>
                  </div>
                )}

                <div className="card" style={{ marginBottom: '1.75rem' }}>
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    flexWrap: 'wrap',
                    gap: '1.25rem',
                    borderBottom: '1px solid var(--border)',
                    paddingBottom: '1.25rem',
                    marginBottom: '1.25rem',
                  }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.45rem' }}>
                        <span className="badge badge-green">Cryptographically Authentic</span>
                        <span className="badge badge-sky">{verificationResult.product.category}</span>
                      </div>
                      <h3 style={{ fontSize: '1.5rem', fontWeight: 850 }}>{verificationResult.product.name}</h3>
                      <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                        SKU: <strong style={{ color: 'var(--text-primary)' }}>{verificationResult.product.sku}</strong> &bull; Batch: <strong style={{ color: 'var(--text-primary)' }}>{verificationResult.product.batchId}</strong> &bull; Serial: <strong style={{ color: 'var(--secondary-accent)', fontFamily: 'var(--font-mono)' }}>{verificationResult.unit.serialNumber}</strong>
                      </div>
                    </div>

                    {verificationResult.product.imageUrl && (
                      <img
                        src={verificationResult.product.imageUrl}
                        alt={verificationResult.product.name}
                        style={{ width: '84px', height: '84px', objectFit: 'cover', borderRadius: '12px', border: '1px solid var(--border)' }}
                      />
                    )}
                  </div>

                  {/* Manufacturer Provenance Info */}
                  <div style={{
                    backgroundColor: 'var(--bg-surface)',
                    padding: '1.25rem',
                    borderRadius: '12px',
                    marginBottom: '1.5rem',
                    border: '1px solid var(--border)',
                  }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em', fontWeight: 700, marginBottom: '0.5rem' }}>
                      Manufacturer Provenance (Protected & Immutable)
                    </div>
                    <div style={{ fontSize: '0.9rem', color: 'var(--text-primary)', display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.65rem' }}>
                      <div><strong>Manufacturer:</strong> {verificationResult.product.manufacturerName}</div>
                      <div><strong>Manufacturing Date:</strong> {verificationResult.product.manufacturingDate}</div>
                      <div><strong>Retail Registration:</strong> {verificationResult.existingRetail ? verificationResult.existingRetail.purchaseDate : 'Pending'}</div>
                      <div><strong>Warranty Duration:</strong> {verificationResult.product.warrantyMonths} Months</div>
                      <div><strong>Unit Status:</strong> <span style={{ textTransform: 'uppercase', color: 'var(--primary-brand)', fontWeight: 700 }}>{verificationResult.unit.status}</span></div>
                    </div>
                  </div>

                  {/* Record Retail Transaction Form */}
                  {verificationResult.existingRetail ? (
                    <div className="alert-box alert-info">
                      <CheckCircle2 size={20} style={{ flexShrink: 0, marginTop: '2px' }} />
                      <div>
                        This product is already recorded in retail inventory for <strong>{verificationResult.existingRetail.shopName}</strong> on {verificationResult.existingRetail.purchaseDate} (Selling Price: ₹{verificationResult.existingRetail.sellingPrice}).
                      </div>
                    </div>
                  ) : (
                    <div>
                      <h4 style={{ fontSize: '1.15rem', fontWeight: 800, marginBottom: '0.85rem' }}>
                        Record Retail Inventory Details
                      </h4>

                      {recordMessage && (
                        <div className={`alert-box ${recordMessage.type === 'success' ? 'alert-success' : 'alert-error'}`}>
                          {recordMessage.type === 'success' ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
                          <div>{recordMessage.text}</div>
                        </div>
                      )}

                      <form onSubmit={handleRecordTransaction}>
                        <div className="grid-2">
                          <div className="form-group">
                            <label className="form-label">Purchase / Stock Date *</label>
                            <input
                              type="date"
                              required
                              value={purchaseDate}
                              onChange={(e) => setPurchaseDate(e.target.value)}
                              className="form-input"
                            />
                          </div>

                          <div className="form-group">
                            <label className="form-label">Quantity Received *</label>
                            <input
                              type="number"
                              min="1"
                              required
                              value={quantity}
                              onChange={(e) => setQuantity(parseInt(e.target.value, 10) || 1)}
                              className="form-input"
                            />
                          </div>
                        </div>

                        <div className="grid-2">
                          <div className="form-group">
                            <label className="form-label">Purchase Cost (₹) *</label>
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              required
                              placeholder="0.00"
                              value={purchasePrice}
                              onChange={(e) => setPurchasePrice(parseFloat(e.target.value) || 0)}
                              className="form-input"
                            />
                          </div>

                          <div className="form-group">
                            <label className="form-label">Retail Selling Price (₹) *</label>
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              required
                              placeholder="0.00"
                              value={sellingPrice}
                              onChange={(e) => setSellingPrice(parseFloat(e.target.value) || 0)}
                              className="form-input"
                            />
                          </div>
                        </div>

                        <div className="grid-2">
                          <div className="form-group">
                            <label className="form-label">Shop Name *</label>
                            <input
                              type="text"
                              required
                              value={shopName}
                              onChange={(e) => setShopName(e.target.value)}
                              className="form-input"
                            />
                          </div>

                          <div className="form-group">
                            <label className="form-label">Storage / Location Notes</label>
                            <input
                              type="text"
                              placeholder="e.g. Aisle 3, Shelf B or Front Display"
                              value={locationNotes}
                              onChange={(e) => setLocationNotes(e.target.value)}
                              className="form-input"
                            />
                          </div>
                        </div>

                        <div className="form-group">
                          <label className="form-label">Shop Address *</label>
                          <textarea
                            rows={2}
                            required
                            value={shopAddress}
                            onChange={(e) => setShopAddress(e.target.value)}
                            className="form-textarea"
                          />
                        </div>

                        <div style={{ marginTop: '1.25rem', display: 'flex', justifyContent: 'flex-end' }}>
                          <button
                            type="submit"
                            disabled={recordingSubmitting}
                            className="btn btn-primary"
                            style={{ opacity: recordingSubmitting ? 0.75 : 1, padding: '0.75rem 1.6rem' }}
                          >
                            {recordingSubmitting ? 'Recording on Ledger...' : 'Record Retail Transaction'}
                          </button>
                        </div>
                      </form>
                    </div>
                  )}
                </div>

                {/* Lifecycle Preview */}
                <LifecycleTimeline
                  product={{
                    id: '',
                    manufacturerId: '',
                    manufacturerName: verificationResult.product.manufacturerName,
                    name: verificationResult.product.name,
                    category: verificationResult.product.category,
                    sku: verificationResult.product.sku,
                    description: verificationResult.product.description,
                    batchId: verificationResult.product.batchId,
                    manufacturingDate: verificationResult.product.manufacturingDate,
                    warrantyMonths: verificationResult.product.warrantyMonths,
                    quantity: 1,
                    createdAt: verificationResult.product.manufacturingDate,
                  }}
                  unit={{
                    id: verificationResult.unit.id,
                    productId: '',
                    serialNumber: verificationResult.unit.serialNumber,
                    unitCode: verificationResult.unit.unitCode,
                    qrToken: verificationResult.unit.qrToken,
                    qrCodeDataUrl: '',
                    status: verificationResult.unit.status,
                    createdAt: verificationResult.unit.lastScannedAt,
                    scanCount: verificationResult.unit.scanCount,
                  }}
                  retailTx={verificationResult.existingRetail}
                />
              </div>
            )}
          </div>
        )}

        {/* TAB 2: TRANSACTION HISTORY */}
        {activeTab === 'history' && (
          <div>
            <div className="card" style={{ marginBottom: '1.5rem', padding: '1.5rem 1.75rem' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Retail Distribution Ledger</h3>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                Immutable historical record of all products verified and stocked by your retail store.
              </p>
            </div>

            {historyLoading ? (
              <div style={{ textAlign: 'center', padding: '3.5rem 0', color: 'var(--text-secondary)' }}>
                Loading transaction ledger...
              </div>
            ) : transactions.length === 0 ? (
              <div className="card" style={{ textAlign: 'center', padding: '3.5rem 2rem' }}>
                <Store size={44} color="var(--text-muted)" style={{ marginBottom: '1rem' }} />
                <h4 style={{ fontSize: '1.2rem', fontWeight: 750 }}>No Retail Transactions Recorded</h4>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '0.35rem', marginBottom: '1.25rem' }}>
                  Scan a manufacturer QR code to verify and stock your first product.
                </p>
                <button onClick={() => setActiveTab('scan')} className="btn btn-primary btn-sm">
                  Scan Product
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {transactions.map((tx) => (
                  <div key={tx.id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1.25rem', padding: '1.5rem 1.75rem' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                        <span className="badge badge-blue">Stocked Unit</span>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          Stock Date: {tx.purchaseDate}
                        </span>
                      </div>
                      <h4 style={{ fontSize: '1.2rem', fontWeight: 850 }}>
                        {tx.productName} ({tx.serialNumber})
                      </h4>
                      <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                        Store: <strong>{tx.shopName}</strong> &bull; Purchase Price: ₹{tx.purchasePrice} &bull; Selling Price: <strong style={{ color: 'var(--primary-brand)' }}>₹{tx.sellingPrice}</strong>
                      </div>
                    </div>

                    <div style={{ textAlign: 'right', fontSize: '0.825rem', color: 'var(--text-muted)' }}>
                      <div>Units: <strong>{tx.quantity}</strong></div>
                      {tx.locationNotes && <div>Loc: {tx.locationNotes}</div>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* QR Scanner Modal */}
        <QRScannerModal
          isOpen={isScannerOpen}
          onClose={() => setIsScannerOpen(false)}
          onScanSuccess={(decoded) => {
            setTokenInput(decoded);
            handleVerifyScan(decoded);
          }}
        />
      </div>
    </Layout>
  );
}
