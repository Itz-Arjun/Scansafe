import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import {
  Factory,
  Store,
  User,
  Lock,
  Mail,
  Phone,
  Building,
  AlertCircle,
  CheckCircle,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff,
} from 'lucide-react';
import { Layout } from '@/components/Layout';
import { UserRole } from '@/types';

export default function LoginPage() {
  const router = useRouter();
  const [isRegisterMode, setIsRegisterMode] = useState<boolean>(false);
  const [role, setRole] = useState<UserRole>('customer');

  // Form Fields
  const [fullName, setFullName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [shopName, setShopName] = useState<string>('');
  const [shopAddress, setShopAddress] = useState<string>('');

  // Status
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState<boolean>(false);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.authenticated && data?.user) {
          router.replace(`/${data.user.role}`);
        }
      })
      .catch(() => {});
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    setLoading(true);

    const endpoint = isRegisterMode ? '/api/auth/register' : '/api/auth/login';
    const payload = isRegisterMode
      ? { fullName, email, password, role, phone, shopName, shopAddress }
      : { email, password, role };

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      let data: any;
      try {
        data = await res.json();
      } catch {
        const text = await res.text().catch(() => '');
        setErrorMessage(
          res.status >= 500
            ? 'Server error (500). Please check server logs.'
            : text || `Request failed with status ${res.status}`
        );
        setLoading(false);
        return;
      }

      if (!res.ok) {
        setErrorMessage(data.error || 'Authentication failed. Please verify credentials.');
        setLoading(false);
        return;
      }

      setSuccessMessage(
        isRegisterMode
          ? 'Account successfully created! Redirecting to dashboard...'
          : 'Authenticated! Opening your dashboard...'
      );

      setTimeout(() => {
        const targetRole = data.user?.role || role;
        router.push(`/${targetRole}`);
      }, 700);
    } catch (err: any) {
      setErrorMessage(err.message || 'Network error. Please try again.');
      setLoading(false);
    }
  };

  return (
    <Layout>
      <div className="container" style={{ maxWidth: '540px', paddingTop: '1.5rem', paddingBottom: '4rem' }}>
        {/* Back to Previous Page / Home button */}
        <div style={{ marginBottom: '1.25rem' }}>
          <button
            type="button"
            onClick={() => router.back()}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              color: 'var(--text-secondary)',
              fontSize: '0.9rem',
              fontWeight: 700,
              padding: '0.5rem 0.85rem',
              borderRadius: '10px',
              backgroundColor: 'var(--bg-card-glass)',
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)',
              border: '1px solid var(--border)',
              transition: 'all 0.2s ease',
              cursor: 'pointer',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = 'var(--text-main)';
              e.currentTarget.style.borderColor = 'var(--secondary-accent)';
              e.currentTarget.style.transform = 'translateX(-3px)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = 'var(--text-secondary)';
              e.currentTarget.style.borderColor = 'var(--border)';
              e.currentTarget.style.transform = 'translateX(0)';
            }}
          >
            <ArrowLeft size={18} />
            <span>Back</span>
          </button>
        </div>

        <div className="card" style={{ padding: '2.25rem 2rem' }}>
          {/* Card Header with Official Logo */}
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <div style={{
              width: '64px',
              height: '64px',
              borderRadius: '16px',
              overflow: 'hidden',
              backgroundColor: 'var(--bg-surface)',
              border: '1.5px solid var(--secondary-accent-border)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 6px 20px rgba(56, 189, 248, 0.16)',
              marginBottom: '1rem',
            }}>
              <img
                src="/logo.jpg"
                alt="ScanSafe Logo"
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  transform: 'scale(1.3)',
                  filter: 'contrast(0.95) saturate(0.85) brightness(0.95)',
                }}
              />
            </div>
            <h2 style={{ fontSize: '1.75rem', fontWeight: 850, letterSpacing: '-0.025em' }}>
              {isRegisterMode ? 'Join ScanSafe Network' : 'Welcome Back'}
            </h2>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: '0.35rem' }}>
              {isRegisterMode
                ? 'Select your role to configure your verified account'
                : 'Sign in to access your role-specific dashboard'}
            </p>
          </div>

          {/* Role Selector Tabs */}
          <div className="role-tabs">
            <button
              type="button"
              onClick={() => setRole('manufacturer')}
              className={`role-tab-btn ${role === 'manufacturer' ? 'active' : ''}`}
            >
              <Factory size={20} />
              Manufacturer
            </button>

            <button
              type="button"
              onClick={() => setRole('retailer')}
              className={`role-tab-btn ${role === 'retailer' ? 'active' : ''}`}
            >
              <Store size={20} />
              Retailer
            </button>

            <button
              type="button"
              onClick={() => setRole('customer')}
              className={`role-tab-btn ${role === 'customer' ? 'active' : ''}`}
            >
              <User size={20} />
              Customer
            </button>
          </div>

          {/* Alert notifications */}
          {errorMessage && (
            <div className="alert-box alert-error">
              <AlertCircle size={20} style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>{errorMessage}</div>
            </div>
          )}

          {successMessage && (
            <div className="alert-box alert-success">
              <CheckCircle size={20} style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>{successMessage}</div>
            </div>
          )}

          {/* Auth Form */}
          <form onSubmit={handleSubmit}>
            {isRegisterMode && (
              <div className="form-group">
                <label className="form-label">
                  {role === 'manufacturer' ? 'Company / Manufacturer Name' : 'Full Name'}
                </label>
                <input
                  type="text"
                  required
                  placeholder={role === 'manufacturer' ? 'e.g. Apex Audio Technologies Ltd.' : 'e.g. Alice Walker'}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="form-input"
                />
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input
                type="email"
                required
                placeholder="name@organization.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="form-input"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="form-input"
                  style={{ paddingRight: '2.75rem' }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  title={showPassword ? 'Hide password' : 'Show password'}
                  style={{
                    position: 'absolute',
                    right: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--text-muted)',
                    padding: '4px',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    transition: 'color 0.2s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--text-main)')}
                  onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* Retailer Specific Inputs */}
            {isRegisterMode && role === 'retailer' && (
              <>
                <div className="form-group">
                  <label className="form-label">Retail Shop / Store Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Metro Mall Tech Outlet"
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    className="form-input"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone Number</label>
                  <input
                    type="tel"
                    placeholder="+91 98765 43210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="form-input"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Shop Physical Address</label>
                  <textarea
                    required
                    rows={2}
                    placeholder="Unit 14, Commercial Galleria Mall, City"
                    value={shopAddress}
                    onChange={(e) => setShopAddress(e.target.value)}
                    className="form-textarea"
                  />
                </div>
              </>
            )}

            {/* Customer optional phone */}
            {isRegisterMode && role === 'customer' && (
              <div className="form-group">
                <label className="form-label">Phone Number (Optional)</label>
                <input
                  type="tel"
                  placeholder="+91 98765 43210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="form-input"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary"
              style={{
                width: '100%',
                marginTop: '1.25rem',
                padding: '0.85rem',
                fontSize: '1rem',
                opacity: loading ? 0.75 : 1,
              }}
            >
              {loading ? (
                'Processing...'
              ) : isRegisterMode ? (
                `Register as ${role.charAt(0).toUpperCase() + role.slice(1)}`
              ) : (
                `Sign In as ${role.charAt(0).toUpperCase() + role.slice(1)}`
              )}
            </button>
          </form>

          {/* Mode Switcher */}
          <div style={{
            marginTop: '2rem',
            textAlign: 'center',
            fontSize: '0.9rem',
            color: 'var(--text-secondary)',
            borderTop: '1px solid var(--border)',
            paddingTop: '1.25rem',
          }}>
            {isRegisterMode ? (
              <span>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setIsRegisterMode(false);
                    setErrorMessage(null);
                    setSuccessMessage(null);
                  }}
                  style={{ color: 'var(--secondary-accent)', fontWeight: 750, marginLeft: '0.25rem' }}
                >
                  Sign In
                </button>
              </span>
            ) : (
              <span>
                Don't have an account yet?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setIsRegisterMode(true);
                    setErrorMessage(null);
                    setSuccessMessage(null);
                  }}
                  style={{ color: 'var(--secondary-accent)', fontWeight: 750, marginLeft: '0.25rem' }}
                >
                  Create Account
                </button>
              </span>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
