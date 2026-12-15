import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { QrCode, LogOut, Sun, Moon, User as UserIcon, ShieldCheck } from 'lucide-react';
import { UserRole } from '@/types';

interface NavbarProps {
  currentUser?: {
    id: string;
    fullName: string;
    email: string;
    role: UserRole;
  } | null;
}

export const Navbar: React.FC<NavbarProps> = ({ currentUser }) => {
  const router = useRouter();
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  useEffect(() => {
    const savedTheme = (localStorage.getItem('scansafe-theme') as 'dark' | 'light') || 'dark';
    setTheme(savedTheme);
    document.documentElement.setAttribute('data-theme', savedTheme);
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    localStorage.setItem('scansafe-theme', newTheme);
    document.documentElement.setAttribute('data-theme', newTheme);
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/login');
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  return (
    <nav style={{
      backgroundColor: 'var(--bg-surface)',
      backdropFilter: 'var(--glass-blur)',
      WebkitBackdropFilter: 'var(--glass-blur)',
      borderBottom: '1px solid var(--border)',
      position: 'sticky',
      top: 0,
      zIndex: 100,
      boxShadow: 'var(--shadow-sm)',
      transition: 'background-color 0.3s ease, border-color 0.3s ease',
    }}>
      <div className="container" style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        height: '74px',
      }}>
        {/* Left: Clean Brand Logo */}
        <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{
            height: '40px',
            width: '40px',
            borderRadius: '10px',
            overflow: 'hidden',
            backgroundColor: '#1E2022',
            border: '1.5px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}>
            <img
              src="/logo.jpg"
              alt="ScanSafe Logo"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                transform: 'scale(1.3)',
              }}
            />
          </div>
          <div style={{
            fontSize: '1.35rem',
            fontWeight: 850,
            letterSpacing: '-0.025em',
            color: 'var(--text-main)',
            display: 'flex',
            alignItems: 'center',
            lineHeight: 1,
          }}>
            <span>Scan<span style={{ color: 'var(--primary-brand)' }}>Safe</span></span>
          </div>
        </Link>

        {/* Right: Actions & Theme Toggle */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
          {/* Verify Product CTA */}
          <Link
            href="/verify"
            className="btn btn-outline btn-sm"
            style={{ gap: '0.45rem' }}
          >
            <QrCode size={16} />
            <span>Verify Product</span>
          </Link>

          {/* User Sign In / Profile state */}
          {currentUser ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
              <Link
                href={`/${currentUser.role}`}
                className="btn btn-primary btn-sm"
                style={{ textTransform: 'capitalize', gap: '0.4rem' }}
              >
                <UserIcon size={14} />
                <span>{currentUser.role} Hub</span>
              </Link>
              <button
                onClick={handleLogout}
                className="btn btn-outline btn-sm"
                title="Log out"
                style={{ padding: '0.5rem', color: 'var(--text-muted)' }}
              >
                <LogOut size={15} />
              </button>
            </div>
          ) : (
            <Link href="/login" className="btn btn-primary btn-sm">
              Sign In
            </Link>
          )}

          {/* Theme Toggle Icon */}
          <button
            onClick={toggleTheme}
            style={{
              padding: '0.5rem',
              borderRadius: '9px',
              border: '1px solid var(--border)',
              backgroundColor: 'var(--bg-main)',
              color: 'var(--text-main)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.2s ease',
            }}
            title={theme === 'dark' ? 'Switch to Light mode (Beige & Olive)' : 'Switch to Dark mode (Graphite & Tech)'}
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? (
              <Sun size={17} color="var(--primary-brand)" />
            ) : (
              <Moon size={17} color="var(--text-main)" />
            )}
          </button>
        </div>
      </div>
    </nav>
  );
};
