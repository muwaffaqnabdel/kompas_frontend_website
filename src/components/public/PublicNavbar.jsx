import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, ArrowRight } from 'lucide-react';
import kompasLogo from '../../assets/kompas-logo.png';

export default function PublicNavbar({ onOpenAuth }) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 20) {
        setScrolled(true);
      } else {
        setScrolled(false);
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Tutup otomatis saat pindah halaman
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // Tutup dengan tombol Escape & kunci scroll latar saat menu terbuka
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileMenuOpen]);

  const navLinks = [
    { label: 'Platform', path: '/platform' },
    { label: 'Cara Kerja', path: '/cara-kerja' },
    { label: 'Event', path: '/event' },
    { label: 'Untuk Penyelenggara', path: '/untuk-penyelenggara' },
    { label: 'FAQ', path: '/faq' },
  ];

  return (
    <>
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 60,
        transition: 'background-color 0.3s ease, border-color 0.3s ease',
        backgroundColor: mobileMenuOpen
          ? 'rgba(247, 245, 240, 0.78)'
          : scrolled
            ? 'rgba(247, 245, 240, 0.94)'
            : 'var(--pub-canvas)',
        backdropFilter: scrolled || mobileMenuOpen ? 'blur(14px)' : 'none',
        WebkitBackdropFilter: scrolled || mobileMenuOpen ? 'blur(14px)' : 'none',
        borderBottom: scrolled || mobileMenuOpen ? '1px solid var(--pub-line)' : '1px solid transparent',
      }}
    >
      <div className="pub-container" style={{ height: '76px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        {/* Brand Logo */}
          <Link
            to="/"
            style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', textDecoration: 'none', border: 'none', outline: 'none' }}
            aria-label="KOMPAS Beranda"
          >
            <img
              src={kompasLogo}
              alt="KOMPAS"
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '9px',
                display: 'block',
                objectFit: 'cover',
                border: 'none',
                outline: 'none',
                boxShadow: '0 2px 8px rgba(0, 22, 57, 0.18)',
              }}
            />
            <span
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: '1.25rem',
                fontWeight: 800,
                color: 'var(--pub-ink)',
                letterSpacing: '-0.025em',
              }}
            >
              KOMPAS<span style={{ color: 'var(--pub-coral)' }}>.</span>
            </span>
          </Link>

          {/* Desktop Navigation Links */}
          <nav style={{ display: 'none', alignItems: 'center', gap: '1.75rem' }} className="pub-desktop-nav">
            {navLinks.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  style={{
                    fontFamily: 'var(--font-sans)',
                    fontSize: '0.925rem',
                    fontWeight: isActive ? 600 : 500,
                    color: isActive ? 'var(--pub-coral)' : 'var(--pub-ink-soft)',
                    textDecoration: 'none',
                    transition: 'color 0.15s ease',
                    position: 'relative',
                    padding: '0.25rem 0',
                  }}
                >
                  {item.label}
                  {isActive && (
                    <span
                      style={{
                        position: 'absolute',
                        bottom: '-2px',
                        left: 0,
                        right: 0,
                        height: '2px',
                        backgroundColor: 'var(--pub-coral)',
                        borderRadius: '2px',
                      }}
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right CTA Actions */}
          <div style={{ display: 'none', alignItems: 'center', gap: '0.85rem' }} className="pub-desktop-cta">
            <Link
              to="/login"
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: '0.875rem',
                fontWeight: 600,
                color: 'var(--pub-ink)',
                textDecoration: 'none',
                padding: '0.55rem 1rem',
                borderRadius: 'var(--pub-radius-pill)',
                transition: 'background-color 0.15s ease',
              }}
            >
              Masuk
            </Link>

            <Link to="/event" className="pub-btn-coral" style={{ fontSize: '0.875rem', padding: '0.55rem 1.25rem' }}>
              <span>Lihat Event</span>
              <ArrowRight size={15} />
            </Link>
          </div>

          {/* Mobile Hamburger Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="pub-mobile-toggle"
            aria-expanded={mobileMenuOpen}
            style={{
              background: mobileMenuOpen ? 'rgba(23, 32, 51, 0.08)' : 'transparent',
              border: '1px solid',
              borderColor: mobileMenuOpen ? 'rgba(23, 32, 51, 0.12)' : 'transparent',
              borderRadius: '11px',
              color: 'var(--pub-ink)',
              cursor: 'pointer',
              width: '40px',
              height: '40px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'background-color 0.25s ease, transform 0.25s ease',
            }}
            aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
          >
            <span
              style={{
                display: 'inline-flex',
                transition: 'transform 0.35s cubic-bezier(0.22, 1, 0.36, 1)',
                transform: mobileMenuOpen ? 'rotate(90deg)' : 'rotate(0deg)',
              }}
            >
              {mobileMenuOpen ? <X size={23} /> : <Menu size={24} />}
            </span>
          </button>
      </div>
    </header>

    {/* iOS Control Center Style Frosted Glass Overlay & Floating Menu Card */}
    <div
      className={`pub-mobile-overlay${mobileMenuOpen ? ' is-open' : ''}`}
      onClick={() => setMobileMenuOpen(false)}
      aria-hidden={!mobileMenuOpen}
    >
      <div
        className="pub-mobile-menu-card"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Menu Navigasi KOMPAS"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
          {navLinks.map((item, idx) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setMobileMenuOpen(false)}
                className="pub-mobile-menu-item"
                style={{
                  '--item-delay': `${60 + idx * 38}ms`,
                  fontFamily: 'var(--font-heading)',
                  fontSize: '1.02rem',
                  fontWeight: isActive ? 700 : 600,
                  color: isActive ? 'var(--pub-coral)' : 'var(--pub-ink)',
                  backgroundColor: isActive ? 'rgba(201, 75, 60, 0.1)' : 'transparent',
                  textDecoration: 'none',
                  padding: '0.72rem 0.95rem',
                  borderRadius: '13px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span>{item.label}</span>
                {isActive && (
                  <span
                    style={{
                      width: '7px',
                      height: '7px',
                      borderRadius: '50%',
                      backgroundColor: 'var(--pub-coral)',
                    }}
                  />
                )}
              </Link>
            );
          })}
        </div>

        <div style={{ height: '1px', backgroundColor: 'rgba(23, 32, 51, 0.09)', margin: '0.9rem 0' }} />

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
          <Link
            to="/login"
            onClick={() => setMobileMenuOpen(false)}
            className="pub-btn-outline"
            style={{ width: '100%', textAlign: 'center', borderRadius: '13px', padding: '0.7rem 1rem' }}
          >
            Masuk ke Akun
          </Link>
          <Link
            to="/event"
            onClick={() => setMobileMenuOpen(false)}
            className="pub-btn-coral"
            style={{ width: '100%', textAlign: 'center', borderRadius: '13px', padding: '0.72rem 1rem' }}
          >
            <span>Lihat Event Lomba</span>
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </div>

    {/* Inline styles for responsive toggling & iOS Frosted Glass Animation */}
    <style>{`
      .pub-mobile-overlay {
        position: fixed;
        inset: 0;
        z-index: 55;
        display: flex;
        justify-content: flex-end;
        align-items: flex-start;
        padding: calc(76px + 14px) 16px 16px 16px;
        background-color: rgba(15, 23, 42, 0);
        backdrop-filter: blur(0px) saturate(100%);
        -webkit-backdrop-filter: blur(0px) saturate(100%);
        opacity: 0;
        visibility: hidden;
        pointer-events: none;
        transition:
          opacity 0.42s cubic-bezier(0.22, 1, 0.36, 1),
          background-color 0.42s cubic-bezier(0.22, 1, 0.36, 1),
          backdrop-filter 0.44s cubic-bezier(0.22, 1, 0.36, 1),
          -webkit-backdrop-filter 0.44s cubic-bezier(0.22, 1, 0.36, 1),
          visibility 0.44s ease;
      }

      .pub-mobile-overlay.is-open {
        background-color: rgba(15, 23, 42, 0.28);
        backdrop-filter: blur(20px) saturate(165%);
        -webkit-backdrop-filter: blur(20px) saturate(165%);
        opacity: 1;
        visibility: visible;
        pointer-events: auto;
      }

      .pub-mobile-menu-card {
        width: min(390px, 100%);
        max-height: calc(100dvh - 106px);
        overflow-y: auto;
        padding: 1.1rem;
        border-radius: 22px;
        background-color: rgba(250, 248, 244, 0.9);
        backdrop-filter: blur(24px) saturate(180%);
        -webkit-backdrop-filter: blur(24px) saturate(180%);
        border: 1px solid rgba(255, 255, 255, 0.78);
        box-shadow: 0 24px 64px -12px rgba(15, 23, 42, 0.28), 0 0 0 1px rgba(23, 32, 51, 0.06);
        transform: translateY(-18px) scale(0.94);
        opacity: 0;
        transform-origin: top right;
        transition:
          transform 0.46s cubic-bezier(0.22, 1, 0.36, 1),
          opacity 0.38s cubic-bezier(0.22, 1, 0.36, 1);
      }

      .pub-mobile-overlay.is-open .pub-mobile-menu-card {
        transform: translateY(0) scale(1);
        opacity: 1;
      }

      .pub-mobile-menu-item {
        opacity: 0;
        transform: translateY(-6px);
        transition:
          opacity 0.34s cubic-bezier(0.22, 1, 0.36, 1) var(--item-delay, 0ms),
          transform 0.38s cubic-bezier(0.22, 1, 0.36, 1) var(--item-delay, 0ms),
          background-color 0.16s ease;
      }

      .pub-mobile-overlay.is-open .pub-mobile-menu-item {
        opacity: 1;
        transform: translateY(0);
      }

      .pub-mobile-menu-item:active {
        background-color: rgba(23, 32, 51, 0.06) !important;
      }

      @media (min-width: 900px) {
        .pub-desktop-nav { display: flex !important; }
        .pub-desktop-cta { display: flex !important; }
        .pub-mobile-toggle { display: none !important; }
        .pub-mobile-overlay { display: none !important; }
      }
    `}</style>
    </>
  );
}
