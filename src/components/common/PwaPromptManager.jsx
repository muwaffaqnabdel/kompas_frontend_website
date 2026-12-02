import React, { useState, useEffect } from 'react';
import { Download, WifiOff, Wifi, X, Share } from 'lucide-react';
import kompasLogo from '../../assets/kompas-logo.png';

const DISMISS_STORAGE_KEY = 'kompas_pwa_install_dismissed_at';
const DISMISS_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000; // 7 hari

function isRunningStandalone() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
}

function isIosSafariBrowser() {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent || '';
  const isIos = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isWebkit = /WebKit/i.test(ua);
  const isNotOtherIosBrowser = !/CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua);
  return isIos && isWebkit && isNotOtherIosBrowser;
}

function isDismissedRecently() {
  try {
    const raw = window.localStorage.getItem(DISMISS_STORAGE_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    return Number.isFinite(ts) && Date.now() - ts < DISMISS_COOLDOWN_MS;
  } catch {
    return false;
  }
}

function rememberDismissal() {
  try {
    window.localStorage.setItem(DISMISS_STORAGE_KEY, String(Date.now()));
  } catch {}
}

export default function PwaPromptManager() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showInstallCard, setShowInstallCard] = useState(false);
  const [showIosCard, setShowIosCard] = useState(false);
  const [showIosGuideModal, setShowIosGuideModal] = useState(false);
  const [installing, setInstalling] = useState(false);

  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [reconnectedBanner, setReconnectedBanner] = useState(false);

  // 1. Pantau status koneksi offline / kembali online (penting untuk lapangan/GOR)
  useEffect(() => {
    let reconnectTimer = null;

    const handleOffline = () => {
      setIsOffline(true);
      setReconnectedBanner(false);
    };

    const handleOnline = () => {
      setIsOffline(false);
      setReconnectedBanner(true);
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      reconnectTimer = window.setTimeout(() => {
        setReconnectedBanner(false);
      }, 3500);
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);

    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
    };
  }, []);

  // 2. Tangkap event beforeinstallprompt (Android Chrome, Edge, Desktop) & deteksi iOS Safari
  useEffect(() => {
    if (isRunningStandalone()) return;

    let showTimer = null;

    const onBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      if (!isDismissedRecently()) {
        showTimer = window.setTimeout(() => {
          setShowInstallCard(true);
        }, 2400);
      }
    };

    const onAppInstalled = () => {
      setDeferredPrompt(null);
      setShowInstallCard(false);
      setShowIosCard(false);
      setShowIosGuideModal(false);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onAppInstalled);

    // Tampilkan panduan pasang ringan untuk iPhone/iPad Safari
    if (isIosSafariBrowser() && !isDismissedRecently()) {
      showTimer = window.setTimeout(() => {
        setShowIosCard(true);
      }, 3200);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
      if (showTimer) window.clearTimeout(showTimer);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    setInstalling(true);
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice?.outcome === 'accepted') {
        setShowInstallCard(false);
        setDeferredPrompt(null);
      } else {
        rememberDismissal();
        setShowInstallCard(false);
      }
    } catch {
      setShowInstallCard(false);
    } finally {
      setInstalling(false);
    }
  };

  const handleDismiss = () => {
    rememberDismissal();
    setShowInstallCard(false);
    setShowIosCard(false);
    setShowIosGuideModal(false);
  };

  return (
    <>
      {/* Status Koneksi Offline / Kembali Online */}
      {(isOffline || reconnectedBanner) && (
        <div
          role="status"
          aria-live="polite"
          style={{
            position: 'fixed',
            bottom: 'max(14px, env(safe-area-inset-bottom))',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 99990,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.55rem',
            padding: '0.6rem 1.05rem',
            borderRadius: '999px',
            backgroundColor: isOffline ? '#172033' : '#065F46',
            color: '#FFFFFF',
            fontSize: '0.8rem',
            fontWeight: 600,
            fontFamily: 'var(--font-sans)',
            boxShadow: '0 14px 34px -8px rgba(15, 23, 42, 0.38)',
            border: '1px solid rgba(255, 255, 255, 0.14)',
            maxWidth: 'calc(100vw - 24px)',
          }}
        >
          {isOffline ? <WifiOff size={15} color="#FCA5A5" /> : <Wifi size={15} color="#6EE7B7" />}
          <span>
            {isOffline
              ? 'Koneksi terputus — menunggu sinyal internet kembali'
              : 'Koneksi internet kembali normal'}
          </span>
        </div>
      )}

      {/* Floating Install App Card (Android / Desktop / iOS Safari) */}
      {(showInstallCard || showIosCard) && !isOffline && (
        <div
          className="kompas-pwa-install-card"
          role="dialog"
          aria-label="Pasang Aplikasi KOMPAS"
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', minWidth: 0 }}>
            <img
              src={kompasLogo}
              alt="KOMPAS"
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '11px',
                flexShrink: 0,
                objectFit: 'cover',
                boxShadow: '0 4px 12px rgba(0, 22, 57, 0.18)',
              }}
            />
            <div style={{ minWidth: 0, flex: 1 }}>
              <div
                style={{
                  fontFamily: 'var(--font-heading)',
                  fontSize: '0.88rem',
                  fontWeight: 800,
                  color: 'var(--pub-ink)',
                  lineHeight: 1.25,
                }}
              >
                Pasang Aplikasi KOMPAS
              </div>
              <div style={{ fontSize: '0.76rem', color: 'var(--pub-muted)', lineHeight: 1.4, marginTop: '0.15rem' }}>
                Akses lebih cepat layar penuh di HP & tablet Anda.
              </div>
            </div>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Tutup tawaran pasang aplikasi"
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--pub-muted)',
                cursor: 'pointer',
                padding: '0.25rem',
                display: 'inline-flex',
                flexShrink: 0,
              }}
            >
              <X size={16} />
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', marginTop: '0.85rem' }}>
            <button
              type="button"
              onClick={showInstallCard ? handleInstallClick : () => setShowIosGuideModal(true)}
              disabled={installing}
              className="pub-btn-coral"
              style={{
                flex: 1,
                fontSize: '0.8rem',
                padding: '0.55rem 0.9rem',
                borderRadius: '10px',
              }}
            >
              {showInstallCard ? <Download size={14} /> : <Share size={14} />}
              <span>
                {installing
                  ? 'Memasang...'
                  : showInstallCard
                    ? 'Pasang Sekarang'
                    : 'Lihat Cara Pasang'}
              </span>
            </button>
            <button
              type="button"
              onClick={handleDismiss}
              style={{
                padding: '0.55rem 0.85rem',
                borderRadius: '10px',
                border: '1px solid var(--pub-line)',
                backgroundColor: 'var(--pub-canvas)',
                color: 'var(--pub-ink-soft)',
                fontSize: '0.78rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Nanti
            </button>
          </div>
        </div>
      )}

      {/* Panduan 2 Langkah Khusus iPhone / iPad Safari */}
      {showIosGuideModal && (
        <div
          onClick={() => setShowIosGuideModal(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Cara Pasang KOMPAS di iPhone dan iPad"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99995,
            backgroundColor: 'rgba(15, 23, 42, 0.48)',
            backdropFilter: 'blur(10px)',
            WebkitBackdropFilter: 'blur(10px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
            fontFamily: 'var(--font-sans)',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '380px',
              backgroundColor: 'var(--pub-surface)',
              borderRadius: '20px',
              border: '1px solid var(--pub-line)',
              padding: '1.5rem',
              boxShadow: '0 24px 60px -12px rgba(15, 23, 42, 0.35)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
              <h3 className="pub-heading" style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--pub-ink)', margin: 0 }}>
                Pasang KOMPAS di iPhone / iPad
              </h3>
              <button
                type="button"
                onClick={() => setShowIosGuideModal(false)}
                aria-label="Tutup panduan"
                style={{ background: 'none', border: 'none', color: 'var(--pub-muted)', cursor: 'pointer', padding: '0.2rem' }}
              >
                <X size={18} />
              </button>
            </div>
            <ol style={{ margin: '0 0 1.25rem 1.15rem', padding: 0, display: 'flex', flexDirection: 'column', gap: '0.65rem', fontSize: '0.87rem', color: 'var(--pub-ink-soft)', lineHeight: 1.55 }}>
              <li>
                Ketuk tombol <strong>Bagikan (Share)</strong> di bilah bawah Safari.
              </li>
              <li>
                Gulir lalu pilih <strong>Tambahkan ke Layar Utama (Add to Home Screen)</strong>, kemudian ketuk <strong>Tambah</strong>.
              </li>
            </ol>
            <button
              type="button"
              onClick={handleDismiss}
              className="pub-btn-coral"
              style={{ width: '100%', fontSize: '0.85rem', padding: '0.65rem 1rem' }}
            >
              Mengerti
            </button>
          </div>
        </div>
      )}

      <style>{`
        .kompas-pwa-install-card {
          position: fixed;
          right: max(16px, env(safe-area-inset-right));
          bottom: max(16px, env(safe-area-inset-bottom));
          z-index: 99980;
          width: min(350px, calc(100vw - 28px));
          padding: 1rem 1.05rem;
          border-radius: 18px;
          background-color: rgba(255, 255, 255, 0.96);
          backdrop-filter: blur(14px);
          -webkit-backdrop-filter: blur(14px);
          border: 1px solid var(--pub-line);
          box-shadow: 0 20px 48px -12px rgba(15, 29, 51, 0.24);
          font-family: var(--font-sans);
          animation: kompasPwaSlideUp 0.42s cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        @keyframes kompasPwaSlideUp {
          0% {
            opacity: 0;
            transform: translateY(18px) scale(0.97);
          }
          100% {
            opacity: 1;
            transform: none;
          }
        }

        @media (max-width: 520px) {
          .kompas-pwa-install-card {
            left: 14px;
            right: 14px;
            width: auto;
          }
        }
      `}</style>
    </>
  );
}

