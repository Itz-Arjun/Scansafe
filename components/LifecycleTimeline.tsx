import React from 'react';
import { Factory, Store, UserCheck, ShieldCheck, Clock, CheckCircle2 } from 'lucide-react';
import { Product, RetailTransaction, OwnershipRecord, QRItem } from '@/types';

interface LifecycleTimelineProps {
  product?: Product | null;
  unit?: QRItem | null;
  retailTx?: RetailTransaction | null;
  ownershipHistory?: OwnershipRecord[];
  isPublicView?: boolean;
}

export const LifecycleTimeline: React.FC<LifecycleTimelineProps> = ({
  product,
  unit,
  retailTx,
  ownershipHistory = [],
  isPublicView = false,
}) => {
  const isManufactured = Boolean(product && unit);
  const isRetailCompleted = Boolean(retailTx);
  const isCustomerOwned = Boolean(unit?.currentOwnerId || (ownershipHistory && ownershipHistory.length > 0));

  return (
    <div className="card" style={{ marginTop: '1.75rem', position: 'relative' }}>
      <h3 style={{
        fontSize: '1.25rem',
        fontWeight: 850,
        marginBottom: '1.5rem',
        display: 'flex',
        alignItems: 'center',
        gap: '0.6rem',
        letterSpacing: '-0.02em',
      }}>
        <Clock size={22} color="var(--primary-brand)" />
        Supply-Chain Traceability & Product Lifecycle
      </h3>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {/* Stage 1: Manufacturing */}
        <div style={{
          display: 'flex',
          gap: '1.25rem',
          padding: '1.25rem',
          backgroundColor: 'var(--bg-surface)',
          borderRadius: '14px',
          border: `1px solid ${isManufactured ? 'var(--brand-border)' : 'var(--border)'}`,
          boxShadow: isManufactured ? '0 2px 10px rgba(132, 204, 22, 0.12)' : 'none',
        }}>
          <div style={{
            width: '46px',
            height: '46px',
            borderRadius: '14px',
            backgroundColor: 'var(--green-bg)',
            color: 'var(--green)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            boxShadow: '0 4px 12px rgba(132, 204, 22, 0.22)',
          }}>
            <Factory size={24} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <h4 style={{ fontSize: '1rem', fontWeight: 800 }}>Stage 1: Manufacturing & Authentication</h4>
              <span className="badge badge-olive">HMAC Verified</span>
            </div>
            <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '0.45rem', lineHeight: 1.6 }}>
              <div><strong>Manufacturer:</strong> {product?.manufacturerName || 'Verified Manufacturer'}</div>
              <div>
                <strong>Batch:</strong> <span style={{ fontFamily: 'var(--font-mono)' }}>{product?.batchId || 'N/A'}</span> &bull;{' '}
                <strong>SKU:</strong> <span style={{ fontFamily: 'var(--font-mono)' }}>{product?.sku || 'N/A'}</span>
              </div>
              <div><strong>Date of Manufacturing:</strong> {product?.manufacturingDate || 'N/A'}</div>
              <div>
                <strong>Unit Serial:</strong> <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--secondary-accent)' }}>{unit?.serialNumber || 'N/A'}</span>
              </div>
              <div><strong>Signature Engine:</strong> Deterministic HMAC-SHA256 (Zero AI/ML)</div>
            </div>
          </div>
        </div>

        {/* Stage 2: Retail */}
        <div style={{
          display: 'flex',
          gap: '1.25rem',
          padding: '1.25rem',
          backgroundColor: 'var(--bg-surface)',
          borderRadius: '14px',
          border: `1px solid ${isRetailCompleted ? 'var(--blue-border)' : 'var(--border)'}`,
          opacity: isRetailCompleted ? 1 : 0.65,
        }}>
          <div style={{
            width: '46px',
            height: '46px',
            borderRadius: '14px',
            backgroundColor: isRetailCompleted ? 'var(--blue-bg)' : 'var(--bg-input)',
            color: isRetailCompleted ? 'var(--blue)' : 'var(--text-muted)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}>
            <Store size={24} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <h4 style={{ fontSize: '1rem', fontWeight: 800 }}>Stage 2: Retail Distribution</h4>
              {isRetailCompleted ? (
                <span className="badge badge-blue">Stocked & Verified</span>
              ) : (
                <span className="badge" style={{ backgroundColor: 'var(--bg-input)', color: 'var(--text-muted)' }}>
                  Pending Retail
                </span>
              )}
            </div>
            {isRetailCompleted && retailTx ? (
              <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '0.45rem', lineHeight: 1.6 }}>
                <div><strong>Retail Outlet:</strong> {retailTx.shopName}</div>
                <div><strong>Physical Address:</strong> {retailTx.shopAddress}</div>
                <div><strong>Received Date:</strong> {retailTx.purchaseDate}</div>
                {retailTx.sellingPrice ? <div><strong>Retail Selling Price:</strong> ₹{retailTx.sellingPrice.toFixed(2)}</div> : null}
                {retailTx.locationNotes && <div><strong>Location Notes:</strong> {retailTx.locationNotes}</div>}
              </div>
            ) : (
              <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.45rem' }}>
                Unit has not yet been checked into an authorized retail partner's inventory.
              </div>
            )}
          </div>
        </div>

        {/* Stage 3: Customer Ownership */}
        <div style={{
          display: 'flex',
          gap: '1.25rem',
          padding: '1.25rem',
          backgroundColor: 'var(--bg-surface)',
          borderRadius: '14px',
          border: `1px solid ${isCustomerOwned ? 'var(--green-border)' : 'var(--border)'}`,
          opacity: isCustomerOwned ? 1 : 0.65,
        }}>
          <div style={{
            width: '46px',
            height: '46px',
            borderRadius: '14px',
            backgroundColor: isCustomerOwned ? 'var(--green-bg)' : 'var(--bg-input)',
            color: isCustomerOwned ? 'var(--green)' : 'var(--text-muted)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}>
            <UserCheck size={24} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <h4 style={{ fontSize: '1rem', fontWeight: 800 }}>Stage 3: Customer Ownership & Warranty</h4>
              {isCustomerOwned ? (
                <span className="badge badge-green">Ownership Registered</span>
              ) : (
                <span className="badge" style={{ backgroundColor: 'var(--bg-input)', color: 'var(--text-muted)' }}>
                  Unclaimed
                </span>
              )}
            </div>

            {isCustomerOwned ? (
              <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '0.45rem', lineHeight: 1.6 }}>
                {isPublicView ? (
                  <div>
                    <strong>Status:</strong> Registered to Verified Customer{' '}
                    <span style={{ color: 'var(--green)', fontWeight: 600 }}>(Privacy Protected)</span>
                  </div>
                ) : (
                  <div>
                    <strong>Current Registered Owner:</strong> {unit?.currentOwnerName || 'Verified Customer'}
                  </div>
                )}

                {/* Ownership transfer history (if customer view) */}
                {!isPublicView && ownershipHistory.length > 0 && (
                  <div style={{ marginTop: '0.75rem', borderTop: '1px solid var(--border)', paddingTop: '0.75rem' }}>
                    <div style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.35rem' }}>
                      Permanent Ownership Ledger ({ownershipHistory.length} Record{ownershipHistory.length > 1 ? 's' : ''}):
                    </div>
                    {ownershipHistory.map((rec, i) => (
                      <div key={rec.id} style={{ fontSize: '0.825rem', color: 'var(--text-secondary)', marginBottom: '0.3rem' }}>
                        &bull; {new Date(rec.requestedAt).toLocaleDateString()}:{' '}
                        {rec.fromCustomerName ? (
                          <span><strong>{rec.fromCustomerName}</strong> ➔ </span>
                        ) : (
                          <span>Initial Claim ➔ </span>
                        )}
                        <strong style={{ color: 'var(--text-primary)' }}>{rec.toCustomerName}</strong> ({rec.status})
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.45rem' }}>
                Unit is available for customer registration. The purchasing customer can scan and claim ownership to activate warranty protection.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
