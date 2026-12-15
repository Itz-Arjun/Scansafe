import React from 'react';
import Head from 'next/head';
import { Navbar } from './Navbar';
import { UserRole } from '@/types';
import { Lock, Cpu } from 'lucide-react';

interface LayoutProps {
  title?: string;
  description?: string;
  children: React.ReactNode;
  currentUser?: {
    id: string;
    fullName: string;
    email: string;
    role: UserRole;
  } | null;
}

export const Layout: React.FC<LayoutProps> = ({
  title = 'ScanSafe – QR-Based Product Authentication & Traceability',
  description = 'Cryptographically secure QR-based product verification, anti-counterfeit protection, and lifecycle traceability.',
  children,
  currentUser,
}) => {
  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/logo.jpg" />
      </Head>

      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <Navbar currentUser={currentUser} />

        <main style={{ flex: 1, padding: '2.5rem 0' }}>
          {children}
        </main>

        <footer style={{
          backgroundColor: 'var(--bg-surface)',
          backdropFilter: 'var(--glass-blur)',
          WebkitBackdropFilter: 'var(--glass-blur)',
          borderTop: '1px solid var(--border)',
          padding: '2rem 0',
          marginTop: 'auto',
          fontSize: '0.85rem',
          color: 'var(--text-muted)',
          transition: 'background-color 0.25s ease, border-color 0.25s ease',
        }}>
          <div className="container" style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <img
                src="/logo.jpg"
                alt="ScanSafe Logo"
                style={{
                  width: '26px',
                  height: '26px',
                  borderRadius: '6px',
                  objectFit: 'cover',
                  border: '1px solid var(--border)',
                  filter: 'contrast(0.95) saturate(0.85) brightness(0.95)',
                }}
              />
              <div>
                <strong style={{ color: 'var(--text-primary)' }}>ScanSafe</strong> &bull; Authenticity &bull; Traceability &bull; Ownership
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', fontSize: '0.8rem' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--primary-brand)' }}>
                <Lock size={14} /> HMAC-SHA256 Cryptography
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--sky-blue)' }}>
                <Cpu size={14} /> Zero AI/ML Deterministic Rules
              </span>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
};
