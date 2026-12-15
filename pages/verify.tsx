import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import {
  QrCode,
  Camera,
  Search,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  HelpCircle,
  ShieldCheck,
  Building,
  Store,
  Calendar,
  Layers,
  Award,
  Copy,
  Check,
  Cpu,
} from 'lucide-react';
import { Layout } from '@/components/Layout';
import { QRScannerModal } from '@/components/QRScannerModal';
import { LifecycleTimeline } from '@/components/LifecycleTimeline';
import { PublicVerificationResult, UserRole } from '@/types';

export default function VerifyPage() {
  const router = useRouter();
  const [tokenInput, setTokenInput] = useState<string>('');
  const [isScannerOpen, setIsScannerOpen] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [result, setResult] = useState<PublicVerificationResult | null>(null);
  const [copiedHash, setCopiedHash] = useState<boolean>(false);
  const [currentUser, setCurrentUser] = useState<{
    id: string;
    fullName: string;
    email: string;
    role: UserRole;
  } | null>(null);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.authenticated && data?.user) {
          setCurrentUser(data.user);
        }
      })
      .catch(() => {});

    if (router.query.token && typeof router.query.token === 'string') {
      const qToken = router.query.token;
      setTokenInput(qToken);
      performVerification(qToken);
    }
  }, [router.query.token]);

  const performVerification = async (tokenToVerify: string) => {
    if (!tokenToVerify.trim()) return;

    setLoading(true);
    setResult(null);

    try {
      const res = await fetch('/api/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: tokenToVerify.trim() }),
      });

      const data = await res.json();
      setResult(data);
    } catch (err: any) {
      console.error('Verification error:', err);
      setResult({
        status: 'invalid',
        message: 'Network error or server unreachable during verification.',
        lifecycle: {
          manufacturedDate: '',
          manufacturerName: '',
          ownershipStatus: '',
        },
        blockchain: {
          status: 'simulated',
          latestHash: '',
          blockNumber: 0,
          disclaimer: 'Connection error',
        },
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    performVerification(tokenInput);
  };

  const handleScanSuccess = (decoded: string) => {
    setTokenInput(decoded);
    performVerification(decoded);
  };

  const copyHashToClipboard = (hash: string) => {
    navigator.clipboard.writeText(hash);
    setCopiedHash(true);
    setTimeout(() => setCopiedHash(false), 2000);
  };

  return (
    <Layout currentUser={currentUser} title="Public Product Verification – ScanSafe">
      <div className="container" style={{ maxWidth: '860px', paddingTop: '2rem', paddingBottom: '4rem' }}>
        {/* Verification Input Box */}
        <div className="card" style={{ textAlign: 'center', marginBottom: '2.5rem', padding: '2.5rem 2rem' }}>
          {/* Centered Logo Asset Placeholder */}
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '72px',
            height: '72px',
            borderRadius: '20px',
            margin: '0 auto 1.25rem auto',
            backgroundColor: 'var(--bg-surface)',
            border: '1.5px solid var(--secondary-accent-border)',
            boxShadow: '0 8px 24px rgba(56, 189, 248, 0.16)',
            overflow: 'hidden',
          }}>
            <img
              src="/logo.jpg"
              alt="ScanSafe Shield"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                transform: 'scale(1.25)',
                filter: 'contrast(0.95) saturate(0.85) brightness(0.95)',
              }}
            />
          </div>

          <h2 style={{ fontSize: '2rem', fontWeight: 900, letterSpacing: '-0.03em' }}>
            Public Product Verification
          </h2>
          <p style={{
            fontSize: '0.95rem',
            color: 'var(--text-secondary)',
            maxWidth: '560px',
            margin: '0.5rem auto 1.75rem auto',
            lineHeight: 1.6,
          }}>
            Instantly authenticate genuine products and inspect complete supply-chain provenance.
            No sign-in or app installation required.
          </p>

          {/* Verification Search Bar */}
          <form onSubmit={handleSubmit} style={{ maxWidth: '680px', margin: '0 auto' }}>
            <div style={{
              display: 'flex',
              gap: '0.65rem',
              flexWrap: 'wrap',
              backgroundColor: 'var(--bg-input)',
              padding: '0.45rem',
              borderRadius: '14px',
              border: '1px solid var(--border)',
            }}>
              <input
                type="text"
                placeholder="Scan or paste cryptographic QR token..."
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                style={{
                  flex: 1,
                  minWidth: '240px',
                  backgroundColor: 'transparent',
                  border: 'none',
                  outline: 'none',
                  padding: '0.75rem 1rem',
                  color: 'var(--text-primary)',
                  fontSize: '0.95rem',
                }}
              />

              <button
                type="button"
                onClick={() => setIsScannerOpen(true)}
                className="btn btn-secondary"
                style={{ padding: '0.65rem 1.15rem' }}
                title="Open Camera Viewfinder"
              >
                <Camera size={18} color="var(--secondary-accent)" />
                <span>Camera</span>
              </button>

              <button
                type="submit"
                disabled={loading || !tokenInput.trim()}
                className="btn btn-primary"
                style={{ padding: '0.65rem 1.35rem', opacity: loading ? 0.75 : 1 }}
              >
                <Search size={18} />
                <span>{loading ? 'Verifying...' : 'Verify'}</span>
              </button>
            </div>
          </form>
        </div>

        {/* Verification Result Section */}
        {result && (
          <div>
            {/* Status Hero Card */}
            <div
              style={{
                borderRadius: '16px',
                padding: '1.5rem 1.75rem',
                marginBottom: '1.75rem',
                display: 'flex',
                alignItems: 'center',
                gap: '1.25rem',
                backgroundColor:
                  result.status === 'authentic'
                    ? 'var(--green-bg)'
                    : result.status === 'suspicious'
                    ? 'var(--orange-bg)'
                    : result.status === 'unregistered'
                    ? 'var(--blue-bg)'
                    : 'var(--red-bg)',
                border: `1px solid ${
                  result.status === 'authentic'
                    ? 'var(--green-border)'
                    : result.status === 'suspicious'
                    ? 'var(--orange-border)'
                    : result.status === 'unregistered'
                    ? 'var(--blue-border)'
                    : 'var(--red-border)'
                }`,
                boxShadow: 'var(--shadow-md)',
              }}
            >
              <div style={{ flexShrink: 0 }}>
                {result.status === 'authentic' && <CheckCircle2 size={46} color="var(--green)" />}
                {result.status === 'suspicious' && <AlertTriangle size={46} color="var(--orange)" />}
                {result.status === 'unregistered' && <HelpCircle size={46} color="var(--blue)" />}
                {result.status === 'invalid' && <XCircle size={46} color="var(--red)" />}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{
                  fontSize: '1.35rem',
                  fontWeight: 900,
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                  color:
                    result.status === 'authentic'
                      ? 'var(--green)'
                      : result.status === 'suspicious'
                      ? 'var(--orange)'
                      : result.status === 'unregistered'
                      ? 'var(--blue)'
                      : 'var(--red)',
                }}>
                  Result: {result.status}
                </div>
                <div style={{ fontSize: '0.95rem', color: 'var(--text-primary)', marginTop: '0.25rem', lineHeight: 1.5 }}>
                  {result.message}
                </div>
              </div>
            </div>

            {/* Suspicious details heuristic alert */}
            {result.suspicionDetails && (
              <div className="alert-box alert-warning">
                <AlertTriangle size={22} style={{ flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <strong>Heuristic Warning:</strong> {result.suspicionDetails.warning}
                  <div style={{ fontSize: '0.85rem', marginTop: '0.35rem', color: 'var(--text-secondary)' }}>
                    Total Scans Logged: <strong>{result.suspicionDetails.scanCount}</strong> &bull;{' '}
                    Last Scan Recorded:{' '}
                    {result.suspicionDetails.lastScannedAt
                      ? new Date(result.suspicionDetails.lastScannedAt).toLocaleString()
                      : 'Just now'}
                  </div>
                </div>
              </div>
            )}

            {/* Product Specifications Card */}
            {result.product && (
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
                    <span className="badge badge-sky" style={{ marginBottom: '0.5rem' }}>
                      {result.product.category}
                    </span>
                    <h3 style={{ fontSize: '1.6rem', fontWeight: 850, letterSpacing: '-0.02em' }}>
                      {result.product.name}
                    </h3>
                    <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                      SKU: <strong style={{ color: 'var(--text-primary)' }}>{result.product.sku}</strong> &bull; Batch:{' '}
                      <strong style={{ color: 'var(--text-primary)' }}>{result.product.batchId}</strong> &bull; Serial:{' '}
                      <strong style={{ color: 'var(--secondary-accent)', fontFamily: 'var(--font-mono)' }}>{result.product.unitSerial}</strong>
                    </div>
                  </div>

                  {result.product.imageUrl && (
                    <img
                      src={result.product.imageUrl}
                      alt={result.product.name}
                      style={{
                        width: '88px',
                        height: '88px',
                        objectFit: 'cover',
                        borderRadius: '12px',
                        border: '1px solid var(--border)',
                      }}
                    />
                  )}
                </div>

                {result.product.description && (
                  <p style={{ fontSize: '0.925rem', color: 'var(--text-secondary)', marginBottom: '1.25rem', lineHeight: 1.6 }}>
                    {result.product.description}
                  </p>
                )}

                {/* Specs Grid */}
                <div className="grid-2">
                  <div style={{ backgroundColor: 'var(--bg-surface)', padding: '1rem', borderRadius: '12px', border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 700 }}>VERIFIED MANUFACTURER</div>
                    <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.45rem', marginTop: '0.35rem', fontSize: '1rem' }}>
                      <Building size={18} color="var(--primary-brand)" />
                      {result.product.manufacturerName}
                    </div>
                  </div>

                  <div style={{ backgroundColor: 'var(--bg-surface)', padding: '1rem', borderRadius: '12px', border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 700 }}>MANUFACTURING DATE</div>
                    <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.45rem', marginTop: '0.35rem', fontSize: '1rem' }}>
                      <Calendar size={18} color="var(--primary-brand)" />
                      {result.product.manufacturingDate}
                    </div>
                  </div>

                  <div style={{ backgroundColor: 'var(--bg-surface)', padding: '1rem', borderRadius: '12px', border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 700 }}>OFFICIAL WARRANTY</div>
                    <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.45rem', marginTop: '0.35rem', fontSize: '1rem' }}>
                      <Award size={18} color="var(--primary-brand)" />
                      {result.product.warrantyMonths} Months Coverage
                    </div>
                  </div>

                  <div style={{ backgroundColor: 'var(--bg-surface)', padding: '1rem', borderRadius: '12px', border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 700 }}>CUSTOMER OWNERSHIP</div>
                    <div style={{ fontWeight: 700, marginTop: '0.35rem', fontSize: '1rem' }}>
                      {result.product.isOwned ? (
                        <span style={{ color: 'var(--green)' }}>Registered to Customer (Privacy Protected)</span>
                      ) : (
                        <span style={{ color: 'var(--secondary-accent)' }}>Available / Unclaimed</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Retailer Info */}
                {result.retailer && (
                  <div style={{
                    marginTop: '1.25rem',
                    padding: '1rem 1.25rem',
                    backgroundColor: 'var(--bg-surface)',
                    borderRadius: '12px',
                    border: '1px solid var(--border)',
                  }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', marginBottom: '0.35rem' }}>
                      Authorized Retail Distribution
                    </div>
                    <div style={{ fontWeight: 750, display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '1rem' }}>
                      <Store size={18} color="var(--blue)" />
                      {result.retailer.shopName}
                    </div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                      {result.retailer.shopAddress} &bull; Received on: <strong>{result.retailer.purchaseDate}</strong>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Lifecycle Timeline */}
            {result.product && (
              <LifecycleTimeline
                isPublicView={true}
                product={{
                  id: '',
                  manufacturerId: '',
                  manufacturerName: result.product.manufacturerName,
                  name: result.product.name,
                  category: result.product.category,
                  sku: result.product.sku,
                  description: result.product.description,
                  batchId: result.product.batchId,
                  manufacturingDate: result.product.manufacturingDate,
                  warrantyMonths: result.product.warrantyMonths,
                  quantity: 1,
                  createdAt: result.product.manufacturingDate,
                }}
                unit={{
                  id: '',
                  productId: '',
                  serialNumber: result.product.unitSerial,
                  unitCode: `SCANSAFE-${result.product.unitSerial}`,
                  qrToken: '',
                  qrCodeDataUrl: '',
                  status: result.product.unitStatus,
                  currentOwnerId: result.product.isOwned ? 'protected' : undefined,
                  currentOwnerName: result.product.isOwned ? 'Registered Customer' : undefined,
                  createdAt: result.product.manufacturingDate,
                  scanCount: 1,
                }}
                retailTx={
                  result.retailer
                    ? {
                        id: '',
                        unitId: '',
                        productId: '',
                        retailerId: '',
                        retailerName: 'Authorized Retail Partner',
                        shopName: result.retailer.shopName,
                        shopAddress: result.retailer.shopAddress,
                        purchaseDate: result.retailer.purchaseDate,
                        purchasePrice: 0,
                        sellingPrice: result.retailer.sellingPrice || 0,
                        quantity: 1,
                        createdAt: result.retailer.purchaseDate,
                      }
                    : null
                }
              />
            )}

            {/* Cryptographic & Blockchain Ledger Card */}
            <div className="card" style={{ marginTop: '1.75rem', backgroundColor: 'var(--bg-surface)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 800, fontSize: '0.95rem' }}>
                  <Cpu size={18} color="var(--secondary-accent)" />
                  Cryptographic Ledger & Blockchain State
                </div>
                <span className="badge badge-sky">
                  {result.blockchain.status === 'real' ? 'Live EVM Network' : 'Simulated Hash Chain'}
                </span>
              </div>

              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                <div><strong>Signature Verification:</strong> HMAC-SHA256 Secret Engine Verified</div>
                <div><strong>Block Height:</strong> #{result.blockchain.blockNumber}</div>

                <div style={{
                  marginTop: '0.75rem',
                  padding: '0.75rem',
                  backgroundColor: 'var(--bg-input)',
                  borderRadius: '8px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.775rem',
                  wordBreak: 'break-all',
                }}>
                  <span>Hash: {result.blockchain.latestHash}</span>
                  <button
                    onClick={() => copyHashToClipboard(result.blockchain.latestHash)}
                    style={{ marginLeft: '0.75rem', color: 'var(--secondary-accent)' }}
                    title="Copy Block Hash"
                  >
                    {copiedHash ? <Check size={16} /> : <Copy size={16} />}
                  </button>
                </div>

                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.6rem', fontStyle: 'italic' }}>
                  {result.blockchain.disclaimer}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* QR Camera Viewfinder Modal */}
        <QRScannerModal
          isOpen={isScannerOpen}
          onClose={() => setIsScannerOpen(false)}
          onScanSuccess={handleScanSuccess}
        />
      </div>
    </Layout>
  );
}
