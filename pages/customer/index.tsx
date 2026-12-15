import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import {
  UserCheck,
  QrCode,
  Camera,
  Search,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  ArrowRightLeft,
  Calendar,
  Award,
  Package,
  Clock,
  Send,
  AlertCircle,
  X,
  Lock,
} from 'lucide-react';
import { Layout } from '@/components/Layout';
import { QRScannerModal } from '@/components/QRScannerModal';
import { LifecycleTimeline } from '@/components/LifecycleTimeline';
import { UserRole } from '@/types';

export default function CustomerDashboard() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any | null>(null);
  const [activeTab, setActiveTab] = useState<'owned' | 'verify'>('owned');

  // Verify and Claim States
  const [tokenInput, setTokenInput] = useState<string>('');
  const [isScannerOpen, setIsScannerOpen] = useState<boolean>(false);
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [verificationResult, setVerificationResult] = useState<any | null>(null);
  const [verificationError, setVerificationError] = useState<string | null>(null);
  const [claimLoading, setClaimLoading] = useState<boolean>(false);
  const [claimMessage, setClaimMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Owned products list
  const [ownedProducts, setOwnedProducts] = useState<any[]>([]);
  const [loadingOwned, setLoadingOwned] = useState<boolean>(false);

  // Transfer Ownership Modal State
  const [transferTargetProduct, setTransferTargetProduct] = useState<any | null>(null);
  const [recipientEmail, setRecipientEmail] = useState<string>('');
  const [transferNotes, setTransferNotes] = useState<string>('');
  const [transferConfirmed, setTransferConfirmed] = useState<boolean>(false);
  const [transferLoading, setTransferLoading] = useState<boolean>(false);
  const [transferMessage, setTransferMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => {
        if (!res.ok) throw new Error('Unauthenticated');
        return res.json();
      })
      .then((data) => {
        if (data?.authenticated && data?.user) {
          if (data.user.role !== 'customer') {
            router.replace(`/${data.user.role}`);
          } else {
            setCurrentUser(data.user);
            fetchOwnedProducts();
          }
        } else {
          router.replace('/login');
        }
      })
      .catch(() => {
        router.replace('/login');
      });
  }, [router]);

  const fetchOwnedProducts = async () => {
    setLoadingOwned(true);
    try {
      const res = await fetch('/api/customer/products');
      const data = await res.json();
      if (res.ok && data.ownedProducts) {
        setOwnedProducts(data.ownedProducts);
      }
    } catch (e) {
      console.error('Error fetching owned products:', e);
    } finally {
      setLoadingOwned(false);
    }
  };

  const handleVerifyProduct = async (tokenStr: string) => {
    if (!tokenStr.trim()) return;

    setIsVerifying(true);
    setVerificationResult(null);
    setVerificationError(null);
    setClaimMessage(null);

    try {
      const res = await fetch('/api/customer/verify-and-claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: tokenStr.trim(), claimOwnership: false }),
      });

      const data = await res.json();

      if (!res.ok || !data.valid) {
        setVerificationError(data.error || 'Failed to verify product.');
      } else {
        setVerificationResult(data);
      }
    } catch (err: any) {
      setVerificationError(err.message || 'Network error during verification.');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleClaimOwnership = async () => {
    if (!verificationResult?.unit?.id) return;

    setClaimLoading(true);
    setClaimMessage(null);

    try {
      const res = await fetch('/api/customer/verify-and-claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: verificationResult.unit.qrToken,
          claimOwnership: true,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setClaimMessage({ type: 'error', text: data.error || 'Failed to claim ownership.' });
      } else {
        setClaimMessage({
          type: 'success',
          text: 'Congratulations! Official product ownership registered to your account.',
        });
        fetchOwnedProducts();
        setVerificationResult({
          ...verificationResult,
          unit: {
            ...verificationResult.unit,
            status: 'claimed',
            currentOwnerId: currentUser?.id,
            currentOwnerName: currentUser?.fullName,
            isOwnedByCaller: true,
          },
        });
      }
    } catch (err: any) {
      setClaimMessage({ type: 'error', text: err.message || 'Error claiming ownership.' });
    } finally {
      setClaimLoading(false);
    }
  };

  const handleInitiateTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferTargetProduct?.unit?.id) return;

    setTransferLoading(true);
    setTransferMessage(null);

    try {
      const res = await fetch('/api/customer/transfer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          unitId: transferTargetProduct.unit.id,
          recipientEmail,
          notes: transferNotes,
          confirmed: transferConfirmed,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setTransferMessage({ type: 'error', text: data.error || 'Transfer failed.' });
      } else {
        setTransferMessage({
          type: 'success',
          text: data.message || 'Ownership successfully transferred.',
        });
        fetchOwnedProducts();
        setTimeout(() => {
          setTransferTargetProduct(null);
          setRecipientEmail('');
          setTransferNotes('');
          setTransferConfirmed(false);
          setTransferMessage(null);
        }, 1800);
      }
    } catch (err: any) {
      setTransferMessage({ type: 'error', text: err.message || 'Error executing transfer.' });
    } finally {
      setTransferLoading(false);
    }
  };

  return (
    <Layout currentUser={currentUser} title="Customer Ownership Vault – ScanSafe">
      <div className="container" style={{ paddingBottom: '4rem' }}>
        {/* Header Card */}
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
                color: 'var(--green)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <UserCheck size={24} />
              </div>
              <h2 style={{ fontSize: '1.6rem', fontWeight: 850, letterSpacing: '-0.02em' }}>
                Customer Ownership Vault
              </h2>
            </div>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: '0.35rem' }}>
              Logged in: <strong style={{ color: 'var(--text-primary)' }}>{currentUser?.fullName}</strong> ({currentUser?.email})
            </p>
          </div>

          <button
            onClick={() => setActiveTab('verify')}
            className="btn btn-primary"
            style={{ gap: '0.5rem', padding: '0.75rem 1.4rem' }}
          >
            <QrCode size={18} />
            <span>Scan & Claim New Product</span>
          </button>
        </div>

        {/* Tab Navigation */}
        <div style={{
          display: 'flex',
          gap: '0.85rem',
          borderBottom: '1px solid var(--border)',
          marginBottom: '1.75rem',
        }}>
          <button
            onClick={() => setActiveTab('owned')}
            style={{
              padding: '0.85rem 1.35rem',
              fontWeight: 700,
              fontSize: '0.95rem',
              color: activeTab === 'owned' ? 'var(--secondary-accent)' : 'var(--text-secondary)',
              borderBottom: activeTab === 'owned' ? '2.5px solid var(--secondary-accent)' : '2.5px solid transparent',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              transition: 'all 0.2s',
            }}
          >
            <Package size={18} />
            My Registered Products ({ownedProducts.length})
          </button>

          <button
            onClick={() => setActiveTab('verify')}
            style={{
              padding: '0.85rem 1.35rem',
              fontWeight: 700,
              fontSize: '0.95rem',
              color: activeTab === 'verify' ? 'var(--secondary-accent)' : 'var(--text-secondary)',
              borderBottom: activeTab === 'verify' ? '2.5px solid var(--secondary-accent)' : '2.5px solid transparent',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              transition: 'all 0.2s',
            }}
          >
            <QrCode size={18} />
            Verify & Claim Product
          </button>
        </div>

        {/* TAB 1: OWNED PRODUCTS */}
        {activeTab === 'owned' && (
          <div>
            {loadingOwned ? (
              <div style={{ textAlign: 'center', padding: '3.5rem 0', color: 'var(--text-secondary)' }}>
                Loading your registered products...
              </div>
            ) : ownedProducts.length === 0 ? (
              <div className="card" style={{ textAlign: 'center', padding: '4rem 2rem' }}>
                <ShieldCheck size={48} color="var(--text-muted)" style={{ marginBottom: '1rem' }} />
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>No Products in Your Vault</h3>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: '0.35rem', marginBottom: '1.5rem', maxWidth: '480px', margin: '0.35rem auto 1.5rem auto' }}>
                  Verify a product QR code and register ownership to activate your official warranty protection and track provenance.
                </p>
                <button onClick={() => setActiveTab('verify')} className="btn btn-primary btn-sm">
                  Verify & Claim Product
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.35rem' }}>
                {ownedProducts.map((item) => (
                  <div key={item.unit.id} className="card" style={{ padding: '1.75rem 2rem' }}>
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
                      <div style={{ display: 'flex', gap: '1.25rem', alignItems: 'center' }}>
                        {item.product?.imageUrl ? (
                          <img
                            src={item.product.imageUrl}
                            alt={item.product.name}
                            style={{ width: '84px', height: '84px', objectFit: 'cover', borderRadius: '12px', border: '1px solid var(--border)' }}
                          />
                        ) : (
                          <div style={{
                            width: '84px',
                            height: '84px',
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
                            <span className="badge badge-green">Ownership Active</span>
                            <span className="badge badge-sky">{item.product?.category}</span>
                          </div>
                          <h3 style={{ fontSize: '1.4rem', fontWeight: 850 }}>{item.product?.name}</h3>
                          <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                            Serial: <strong style={{ color: 'var(--secondary-accent)', fontFamily: 'var(--font-mono)' }}>{item.unit.serialNumber}</strong> &bull; SKU: {item.product?.sku} &bull; Batch: {item.product?.batchId}
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={() => {
                          setTransferTargetProduct(item);
                          setTransferConfirmed(false);
                          setTransferMessage(null);
                        }}
                        className="btn btn-outline btn-sm"
                        style={{ gap: '0.45rem', padding: '0.55rem 1rem' }}
                      >
                        <ArrowRightLeft size={16} />
                        <span>Transfer Ownership</span>
                      </button>
                    </div>

                    {/* Metadata specs */}
                    <div className="grid-3" style={{ fontSize: '0.875rem', marginBottom: '1.25rem' }}>
                      <div style={{ backgroundColor: 'var(--bg-surface)', padding: '0.9rem 1rem', borderRadius: '10px', border: '1px solid var(--border)' }}>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 700 }}>MANUFACTURER</div>
                        <div style={{ fontWeight: 700, marginTop: '0.25rem' }}>{item.product?.manufacturerName}</div>
                      </div>

                      <div style={{ backgroundColor: 'var(--bg-surface)', padding: '0.9rem 1rem', borderRadius: '10px', border: '1px solid var(--border)' }}>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 700 }}>WARRANTY EXPIRATION</div>
                        <div style={{ fontWeight: 700, marginTop: '0.25rem', color: 'var(--green)' }}>
                          {item.warrantyExpiresAt ? `${item.warrantyExpiresAt} (${item.product?.warrantyMonths} mos)` : 'N/A'}
                        </div>
                      </div>

                      <div style={{ backgroundColor: 'var(--bg-surface)', padding: '0.9rem 1rem', borderRadius: '10px', border: '1px solid var(--border)' }}>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 700 }}>RETAIL OUTLET & STOCK DATE</div>
                        <div style={{ fontWeight: 700, marginTop: '0.25rem' }}>
                          {item.retail ? item.retail.shopName : 'Direct Factory Distribution'}
                        </div>
                        {item.retail?.purchaseDate && (
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                            Stocked: <strong>{item.retail.purchaseDate}</strong>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Ownership Transfer Ledger */}
                    {item.history && item.history.length > 0 && (
                      <div style={{
                        backgroundColor: 'var(--bg-surface)',
                        padding: '1rem 1.25rem',
                        borderRadius: '12px',
                        border: '1px solid var(--border)',
                      }}>
                        <div style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
                          Chronological Ownership Ledger:
                        </div>
                        {item.history.map((record: any, idx: number) => (
                          <div key={record.id} style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
                            &bull; {new Date(record.requestedAt).toLocaleString()}:{' '}
                            {record.fromCustomerName ? (
                              <span>Transferred from <strong>{record.fromCustomerName}</strong> ➔ </span>
                            ) : (
                              <span>Initial Registration ➔ </span>
                            )}
                            <strong style={{ color: 'var(--text-primary)' }}>{record.toCustomerName}</strong> ({record.status})
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: VERIFY & CLAIM PRODUCT */}
        {activeTab === 'verify' && (
          <div style={{ maxWidth: '820px', margin: '0 auto' }}>
            <div className="card" style={{ marginBottom: '1.75rem', padding: '2rem' }}>
              <h3 style={{ fontSize: '1.35rem', fontWeight: 850, marginBottom: '0.45rem' }}>
                Verify & Claim Product Ownership
              </h3>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '1.5rem', lineHeight: 1.6 }}>
                Scan the product QR code with your camera or enter the cryptographic token string to verify authenticity and register it under your account.
              </p>

              <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
                <input
                  type="text"
                  placeholder="Paste QR Token string or enter Serial Number..."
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
                  onClick={() => handleVerifyProduct(tokenInput)}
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

            {/* Verification Result Display */}
            {verificationResult && (
              <div>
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
                        <span className="badge badge-green">Authentic Product</span>
                        <span className="badge badge-sky">{verificationResult.product.category}</span>
                      </div>
                      <h3 style={{ fontSize: '1.5rem', fontWeight: 850 }}>{verificationResult.product.name}</h3>
                      <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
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

                  {/* Manufacturer & Retailer Info */}
                  <div className="grid-2" style={{ marginBottom: '1.25rem' }}>
                    <div style={{ backgroundColor: 'var(--bg-surface)', padding: '1rem', borderRadius: '10px', border: '1px solid var(--border)' }}>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 700 }}>MANUFACTURER</div>
                      <div style={{ fontWeight: 750, marginTop: '0.25rem' }}>{verificationResult.product.manufacturerName}</div>
                      <div style={{ fontSize: '0.825rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>Mfg Date: {verificationResult.product.manufacturingDate}</div>
                    </div>

                    <div style={{ backgroundColor: 'var(--bg-surface)', padding: '1rem', borderRadius: '10px', border: '1px solid var(--border)' }}>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 700 }}>RETAIL DISTRIBUTION</div>
                      <div style={{ fontWeight: 750, marginTop: '0.25rem' }}>
                        {verificationResult.retailer ? verificationResult.retailer.shopName : 'Pending Retail Distribution'}
                      </div>
                      {verificationResult.retailer && (
                        <div style={{ fontSize: '0.825rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                          {verificationResult.retailer.shopAddress} &bull; Registered:{' '}
                          <strong style={{ color: 'var(--text-primary)' }}>{verificationResult.retailer.purchaseDate}</strong>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Claim Status or Action */}
                  <div style={{ borderTop: '1px solid var(--border)', paddingTop: '1.25rem', marginTop: '1.25rem' }}>
                    {claimMessage && (
                      <div className={`alert-box ${claimMessage.type === 'success' ? 'alert-success' : 'alert-error'}`}>
                        {claimMessage.type === 'success' ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
                        <div>{claimMessage.text}</div>
                      </div>
                    )}

                    {verificationResult.unit.isOwnedByCaller ? (
                      <div className="alert-box alert-success">
                        <CheckCircle2 size={20} style={{ flexShrink: 0, marginTop: '2px' }} />
                        <div>You are already the verified owner of this product.</div>
                      </div>
                    ) : verificationResult.unit.currentOwnerId ? (
                      <div className="alert-box alert-warning">
                        <AlertTriangle size={20} style={{ flexShrink: 0, marginTop: '2px' }} />
                        <div>
                          This product is currently registered to another owner ({verificationResult.unit.currentOwnerName || 'Private'}).
                          To transfer ownership, please ask the current owner to initiate a transfer to your email ({currentUser?.email}).
                        </div>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                        <div>
                          <div style={{ fontWeight: 800, fontSize: '1.05rem' }}>Ownership Available</div>
                          <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                            Register official ownership under your account to activate warranty protection.
                          </div>
                        </div>

                        <button
                          onClick={handleClaimOwnership}
                          disabled={claimLoading}
                          className="btn btn-primary"
                          style={{ gap: '0.5rem', opacity: claimLoading ? 0.75 : 1, padding: '0.75rem 1.6rem' }}
                        >
                          <UserCheck size={18} />
                          <span>{claimLoading ? 'Claiming Ownership...' : 'Register Ownership Now'}</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Lifecycle Timeline */}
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
                    currentOwnerId: verificationResult.unit.currentOwnerId,
                    currentOwnerName: verificationResult.unit.currentOwnerName,
                    createdAt: new Date().toISOString(),
                    scanCount: verificationResult.unit.scanCount,
                  }}
                  retailTx={verificationResult.retailer}
                  ownershipHistory={verificationResult.ownershipHistory || []}
                />
              </div>
            )}
          </div>
        )}

        {/* MODAL: TRANSFER OWNERSHIP */}
        {transferTargetProduct && (
          <div className="modal-backdrop">
            <div className="modal-content" style={{ maxWidth: '560px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: '1rem', marginBottom: '1.5rem' }}>
                <h3 style={{ fontSize: '1.3rem', fontWeight: 850, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <ArrowRightLeft size={20} color="var(--secondary-accent)" />
                  Transfer Product Ownership
                </h3>
                <button
                  onClick={() => setTransferTargetProduct(null)}
                  style={{ color: 'var(--text-secondary)' }}
                >
                  <X size={22} />
                </button>
              </div>

              <div style={{ backgroundColor: 'var(--bg-surface)', padding: '1rem', borderRadius: '10px', marginBottom: '1.5rem', border: '1px solid var(--border)' }}>
                <div style={{ fontWeight: 800 }}>{transferTargetProduct.product?.name}</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                  Serial: <strong style={{ color: 'var(--secondary-accent)', fontFamily: 'var(--font-mono)' }}>{transferTargetProduct.unit?.serialNumber}</strong> &bull; SKU: {transferTargetProduct.product?.sku}
                </div>
              </div>

              {transferMessage && (
                <div className={`alert-box ${transferMessage.type === 'success' ? 'alert-success' : 'alert-error'}`}>
                  {transferMessage.type === 'success' ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
                  <div>{transferMessage.text}</div>
                </div>
              )}

              <form onSubmit={handleInitiateTransfer}>
                <div className="form-group">
                  <label className="form-label">Recipient Customer Email Address *</label>
                  <input
                    type="email"
                    required
                    placeholder="recipient@example.com"
                    value={recipientEmail}
                    onChange={(e) => setRecipientEmail(e.target.value)}
                    className="form-input"
                  />
                  <span style={{ fontSize: '0.775rem', color: 'var(--text-muted)' }}>
                    Recipient must be a registered Customer account on ScanSafe.
                  </span>
                </div>

                <div className="form-group">
                  <label className="form-label">Transfer Notes / Reason</label>
                  <input
                    type="text"
                    placeholder="e.g. Resale, Gift, Second-hand transfer"
                    value={transferNotes}
                    onChange={(e) => setTransferNotes(e.target.value)}
                    className="form-input"
                  />
                </div>

                <div style={{ margin: '1.25rem 0', display: 'flex', alignItems: 'flex-start', gap: '0.65rem' }}>
                  <input
                    type="checkbox"
                    id="transfer-confirm-box"
                    required
                    checked={transferConfirmed}
                    onChange={(e) => setTransferConfirmed(e.target.checked)}
                    style={{ marginTop: '0.25rem', cursor: 'pointer', width: '16px', height: '16px' }}
                  />
                  <label htmlFor="transfer-confirm-box" style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', cursor: 'pointer', lineHeight: 1.5 }}>
                    I confirm that I am transferring ownership of this verified product. All past ownership history will remain permanently recorded in the ledger.
                  </label>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '1.5rem' }}>
                  <button
                    type="button"
                    onClick={() => setTransferTargetProduct(null)}
                    className="btn btn-secondary"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={transferLoading || !transferConfirmed || !recipientEmail}
                    className="btn btn-primary"
                    style={{ opacity: transferLoading || !transferConfirmed ? 0.75 : 1, padding: '0.75rem 1.6rem' }}
                  >
                    {transferLoading ? 'Authorizing Transfer...' : 'Authorize & Transfer'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* QR Scanner Modal */}
        <QRScannerModal
          isOpen={isScannerOpen}
          onClose={() => setIsScannerOpen(false)}
          onScanSuccess={(decoded) => {
            setTokenInput(decoded);
            handleVerifyProduct(decoded);
          }}
        />
      </div>
    </Layout>
  );
}
