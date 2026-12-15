import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  QrCode,
  LogIn,
  ArrowRight,
  Lock,
  Layers,
  AlertTriangle,
  Smartphone,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { Layout } from '@/components/Layout';
import { UserRole } from '@/types';

export default function Home() {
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
  }, []);

  return (
    <Layout currentUser={currentUser}>
      <div className="container" style={{ paddingTop: '2.5rem', paddingBottom: '4.5rem' }}>
        
        {/* =========================================================
            HERO SECTION: 60/40 SPLIT LAYOUT
            ========================================================= */}
        <section style={{
          display: 'grid',
          gridTemplateColumns: '1.4fr 1fr',
          gap: '3rem',
          alignItems: 'center',
          marginBottom: '5rem',
        }} className="hero-split-grid">
          
          {/* Left Column (60% Width): Typography & Action CTAs */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            
            {/* Top Security Pill Badge */}
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.35rem 0.95rem',
              borderRadius: '9999px',
              backgroundColor: 'var(--secondary-accent-bg)',
              border: '1px solid var(--secondary-accent-border)',
              width: 'fit-content',
            }}>
              <ShieldCheck size={16} color="var(--secondary-accent)" />
              <span style={{
                fontSize: '0.8rem',
                fontWeight: 700,
                color: 'var(--secondary-accent)',
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
              }}>
                Enterprise Provenance Engine
              </span>
            </div>

            {/* Main Headline */}
            <h1 style={{
              fontSize: 'clamp(2.4rem, 4.5vw, 3.6rem)',
              fontWeight: 850,
              letterSpacing: '-0.035em',
              lineHeight: 1.12,
              color: 'var(--text-main)',
            }}>
              QR-Based Product Authentication
            </h1>

            {/* Sub-headline establishing visual hierarchy */}
            <p style={{
              fontSize: '1.25rem',
              fontWeight: 600,
              color: 'var(--text-muted)',
              lineHeight: 1.45,
              letterSpacing: '-0.01em',
            }}>
              Supply-Chain Integrity and Secure Ownership Management System
            </p>

            {/* Brief Description */}
            <p style={{
              fontSize: '1.05rem',
              color: 'var(--text-muted)',
              lineHeight: 1.65,
              maxWidth: '560px',
            }}>
              Prevent counterfeit goods and establish verifiable trust. ScanSafe mints
              cryptographically signed HMAC-SHA256 QR codes for every physical unit, tracking
              journey events from manufacturing to retail distribution and customer ownership.
            </p>

            {/* Side-by-Side Call to Action Buttons */}
            <div style={{
              display: 'flex',
              gap: '1.15rem',
              flexWrap: 'wrap',
              alignItems: 'center',
              marginTop: '0.75rem',
            }}>
              {/* Primary CTA: Solid Primary Brand Color with High-Contrast Text */}
              <Link
                href="/verify"
                className="btn btn-primary btn-lg"
                style={{ gap: '0.65rem' }}
              >
                <QrCode size={20} />
                <span>Verify Product</span>
              </Link>

              {/* Secondary CTA: Outline Button */}
              {currentUser ? (
                <Link
                  href={`/${currentUser.role}`}
                  className="btn btn-outline btn-lg"
                  style={{ gap: '0.65rem' }}
                >
                  <span>Open {currentUser.role} Hub</span>
                  <ArrowRight size={18} />
                </Link>
              ) : (
                <Link
                  href="/login"
                  className="btn btn-outline btn-lg"
                  style={{ gap: '0.65rem' }}
                >
                  <LogIn size={18} />
                  <span>Login / Register</span>
                </Link>
              )}
            </div>

            {/* Trust Micro-Indicators */}
            <div style={{
              display: 'flex',
              gap: '1.5rem',
              marginTop: '1rem',
              fontSize: '0.85rem',
              color: 'var(--text-muted)',
              flexWrap: 'wrap',
            }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <CheckCircle2 size={16} color="var(--primary-brand)" /> Zero App Installation Required
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <CheckCircle2 size={16} color="var(--secondary-accent)" /> 100% Cryptographic HMAC
              </span>
            </div>
          </div>

          {/* Right Column (40% Width): Live Interactive Holographic Scanner Mockup */}
          <div style={{
            position: 'relative',
            width: '100%',
            aspectRatio: '4 / 4.4',
            minHeight: '410px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            {/* Ambient Multi-Layer Glow Canvas */}
            <div style={{
              position: 'absolute',
              inset: '-15px',
              borderRadius: '32px',
              background: 'radial-gradient(circle at 65% 30%, var(--brand-glow) 0%, var(--secondary-accent-bg) 45%, transparent 75%)',
              filter: 'blur(35px)',
              zIndex: 0,
            }} />

            {/* Glass Container with Floating Verification Badges */}
            <div style={{
              position: 'relative',
              zIndex: 1,
              width: '100%',
              height: '100%',
              backgroundColor: 'var(--bg-card)',
              backdropFilter: 'var(--glass-blur)',
              WebkitBackdropFilter: 'var(--glass-blur)',
              border: '1.5px solid var(--border-glass)',
              borderRadius: '26px',
              boxShadow: 'var(--shadow-lg), 0 0 35px rgba(132, 204, 22, 0.12)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '2rem 1.75rem',
              overflow: 'hidden',
            }}>
              
              {/* Background Geometric Grid Accent */}
              <div style={{
                position: 'absolute',
                inset: 0,
                backgroundImage: 'radial-gradient(var(--border) 1px, transparent 1px)',
                backgroundSize: '22px 22px',
                opacity: 0.35,
                zIndex: 0,
              }} />

              {/* Floating Top-Left Micro Badge */}
              <div style={{
                position: 'absolute',
                top: '20px',
                left: '20px',
                zIndex: 3,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.35rem 0.75rem',
                borderRadius: '9999px',
                backgroundColor: 'var(--bg-input)',
                backdropFilter: 'blur(10px)',
                WebkitBackdropFilter: 'blur(10px)',
                border: '1px solid var(--border)',
                fontSize: '0.75rem',
                fontWeight: 700,
                color: 'var(--text-main)',
                boxShadow: 'var(--shadow-sm)',
              }}>
                <span style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--primary-brand)',
                  boxShadow: '0 0 8px var(--primary-brand)',
                  display: 'inline-block',
                }} />
                <span>Live Tamper Radar</span>
              </div>

              {/* Floating Bottom-Right Block Height Badge */}
              <div style={{
                position: 'absolute',
                bottom: '18px',
                right: '20px',
                zIndex: 3,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                padding: '0.35rem 0.75rem',
                borderRadius: '9999px',
                backgroundColor: 'var(--bg-input)',
                backdropFilter: 'blur(10px)',
                WebkitBackdropFilter: 'blur(10px)',
                border: '1px solid var(--secondary-accent-border)',
                fontSize: '0.725rem',
                fontWeight: 700,
                color: 'var(--secondary-accent)',
                boxShadow: 'var(--shadow-sm)',
              }}>
                <ShieldCheck size={14} color="var(--secondary-accent)" />
                <span>HMAC-SHA256 • #54 Blocks</span>
              </div>

              {/* Central Phone Device Mockup */}
              <div style={{
                position: 'relative',
                zIndex: 2,
                width: '190px',
                height: '275px',
                borderRadius: '28px',
                border: '2.5px solid var(--border-glass)',
                backgroundColor: 'var(--bg-main)',
                boxShadow: '0 20px 45px rgba(0,0,0,0.45), inset 0 0 18px rgba(255,255,255,0.03)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '1.25rem',
                animation: 'floatDevice 6s ease-in-out infinite',
              }}>
                {/* Speaker Grill / Notch */}
                <div style={{
                  position: 'absolute',
                  top: '12px',
                  width: '46px',
                  height: '4.5px',
                  borderRadius: '3px',
                  backgroundColor: 'var(--border)',
                }} />

                {/* Viewfinder Target Reticle with Animated Laser Scanner */}
                <div style={{
                  width: '118px',
                  height: '118px',
                  borderRadius: '16px',
                  border: '2px solid var(--secondary-accent-border)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  position: 'relative',
                  backgroundColor: 'var(--secondary-accent-bg)',
                  boxShadow: 'inset 0 0 16px rgba(56, 189, 248, 0.12)',
                  overflow: 'hidden',
                }}>
                  {/* Four Corner Reticle Brackets */}
                  <div style={{ position: 'absolute', top: '4px', left: '4px', width: '10px', height: '10px', borderTop: '2.5px solid var(--primary-brand)', borderLeft: '2.5px solid var(--primary-brand)', borderRadius: '2px' }} />
                  <div style={{ position: 'absolute', top: '4px', right: '4px', width: '10px', height: '10px', borderTop: '2.5px solid var(--primary-brand)', borderRight: '2.5px solid var(--primary-brand)', borderRadius: '2px' }} />
                  <div style={{ position: 'absolute', bottom: '4px', left: '4px', width: '10px', height: '10px', borderBottom: '2.5px solid var(--primary-brand)', borderLeft: '2.5px solid var(--primary-brand)', borderRadius: '2px' }} />
                  <div style={{ position: 'absolute', bottom: '4px', right: '4px', width: '10px', height: '10px', borderBottom: '2.5px solid var(--primary-brand)', borderRight: '2.5px solid var(--primary-brand)', borderRadius: '2px' }} />

                  {/* Animated Glowing Laser Scan Beam */}
                  <div style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    height: '2px',
                    backgroundColor: 'var(--primary-brand)',
                    boxShadow: '0 0 12px var(--primary-brand), 0 0 24px var(--primary-brand)',
                    animation: 'scanLaser 2.6s ease-in-out infinite alternate',
                  }} />

                  <QrCode size={56} color="var(--text-main)" strokeWidth={1.75} />
                </div>

                {/* Live Authenticated Status Pill */}
                <div style={{
                  marginTop: '1.25rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  padding: '0.4rem 0.85rem',
                  borderRadius: '9999px',
                  backgroundColor: 'var(--green-bg)',
                  border: '1px solid var(--green-border)',
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  color: 'var(--primary-brand)',
                  boxShadow: '0 2px 10px var(--brand-glow)',
                }}>
                  <Sparkles size={14} />
                  <span>100% Genuine Provenance</span>
                </div>
              </div>

              {/* Status Caption */}
              <div style={{
                position: 'relative',
                zIndex: 2,
                marginTop: '1.25rem',
                fontSize: '0.85rem',
                fontWeight: 700,
                color: 'var(--text-main)',
                letterSpacing: '-0.01em',
                textAlign: 'center',
              }}>
                Instant Micro-Verification Viewfinder
              </div>
            </div>
          </div>
        </section>


        {/* =========================================================
            FEATURE CARDS (BOTTOM 3 COLUMNS)
            ========================================================= */}
        <section>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '1.75rem',
            width: '100%',
          }} className="feature-cards-grid">
            
            {/* Card 1: Signed HMAC-SHA256 QRs */}
            <div className="card" style={{ padding: '32px' }}>
              <div style={{
                width: '48px',
                height: '48px',
                borderRadius: '12px',
                backgroundColor: 'var(--green-bg)',
                color: 'var(--primary-brand)',
                border: '1px solid var(--green-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '1.25rem',
              }}>
                <Lock size={24} />
              </div>
              <h3 style={{
                fontSize: '1.25rem',
                fontWeight: 800,
                marginBottom: '0.65rem',
                color: 'var(--text-main)',
                letterSpacing: '-0.02em',
              }}>
                Signed HMAC-SHA256 QRs
              </h3>
              <p style={{
                fontSize: '0.925rem',
                color: 'var(--text-muted)',
                lineHeight: 1.6,
              }}>
                Every single physical unit receives an unforgeable cryptographic signature. Tampered
                payloads, cloned tokens, and invalid identifiers are rejected in real-time.
              </p>
            </div>

            {/* Card 2: 3-Stage Traceability Journey */}
            <div className="card" style={{ padding: '32px' }}>
              <div style={{
                width: '48px',
                height: '48px',
                borderRadius: '12px',
                backgroundColor: 'var(--secondary-accent-bg)',
                color: 'var(--secondary-accent)',
                border: '1px solid var(--secondary-accent-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '1.25rem',
              }}>
                <Layers size={24} />
              </div>
              <h3 style={{
                fontSize: '1.25rem',
                fontWeight: 800,
                marginBottom: '0.65rem',
                color: 'var(--text-main)',
                letterSpacing: '-0.02em',
              }}>
                3-Stage Traceability
              </h3>
              <p style={{
                fontSize: '0.925rem',
                color: 'var(--text-muted)',
                lineHeight: 1.6,
              }}>
                Maintain an immutable chain of custody across Manufacturing, Retail Distribution,
                and Customer Ownership with permanent warranty audit trails.
              </p>
            </div>

            {/* Card 3: Duplicate Scan Heuristics */}
            <div className="card" style={{ padding: '32px' }}>
              <div style={{
                width: '48px',
                height: '48px',
                borderRadius: '12px',
                backgroundColor: 'var(--orange-bg)',
                color: 'var(--orange)',
                border: '1px solid var(--orange-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '1.25rem',
              }}>
                <AlertTriangle size={24} />
              </div>
              <h3 style={{
                fontSize: '1.25rem',
                fontWeight: 800,
                marginBottom: '0.65rem',
                color: 'var(--text-main)',
                letterSpacing: '-0.02em',
              }}>
                Duplicate Scan Heuristics
              </h3>
              <p style={{
                fontSize: '0.925rem',
                color: 'var(--text-muted)',
                lineHeight: 1.6,
              }}>
                Intelligent scanning patterns distinguish legitimate consumer checks from
                high-frequency automated scrapers and impossible geographic conflicts.
              </p>
            </div>
          </div>
        </section>

      </div>

      {/* Responsive Layout Media Styles & Micro-Animations */}
      <style jsx>{`
        @keyframes scanLaser {
          0% {
            top: 10%;
            opacity: 0.8;
          }
          50% {
            opacity: 1;
          }
          100% {
            top: 86%;
            opacity: 0.8;
          }
        }
        @keyframes floatDevice {
          0%, 100% {
            transform: translateY(0px) rotate(0deg);
          }
          50% {
            transform: translateY(-8px) rotate(0.4deg);
          }
        }
        @media (max-width: 960px) {
          .hero-split-grid {
            grid-template-columns: 1fr !important;
            gap: 2.5rem !important;
          }
          .feature-cards-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </Layout>
  );
}
