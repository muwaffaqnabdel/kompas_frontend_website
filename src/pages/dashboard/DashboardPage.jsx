import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Menu, X, Bell } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Topbar from '../../components/Topbar';
import Sidebar from '../../components/Sidebar';
import SuperAdminView from '../../components/views/SuperAdminView';
import AdminPanitiaView from '../../components/views/AdminPanitiaView';
import PanitiaDPView from '../../components/views/PanitiaDPView';
import JuriView from '../../components/views/JuriView';
import PesertaView from '../../components/views/PesertaView';
import AuthModal from '../../components/AuthModal';
import { DashboardSkeleton } from '../../components/common/Skeleton';

function getReadStorageKey(userId) {
  return `kompas_peserta_read_notifs_${userId || 'guest'}`;
}

function readStoredIds(userId) {
  try {
    const raw = localStorage.getItem(getReadStorageKey(userId));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveStoredIds(userId, ids) {
  try {
    localStorage.setItem(getReadStorageKey(userId), JSON.stringify(ids.slice(-100)));
  } catch {}
}

function formatRelativeTimeId(val) {
  if (!val) return '';
  try {
    const diffSec = Math.max(0, Math.floor((Date.now() - new Date(val).getTime()) / 1000));
    if (diffSec < 60) return 'Baru saja';
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin} menit lalu`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr} jam lalu`;
    return new Date(val).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
  } catch {
    return '';
  }
}

function resolveDefaultTabForRole(role) {
  switch (role) {
    case 'SUPER_ADMIN':
      return 'overview';
    case 'PANITIA_DP':
      return 'workstation';
    case 'JURI':
      return 'scoring';
    case 'ADMIN_PANITIA':
    case 'PESERTA':
    default:
      return 'dashboard';
  }
}

export default function DashboardPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifPanelOpen, setNotifPanelOpen] = useState(false);

  // Resolusi Role ketat langsung dari sesi JWT terverifikasi (tanpa demo fallback ke Admin Panitia)
  const currentRole = user
    ? user.globalRole === 'SUPER_ADMIN'
      ? 'SUPER_ADMIN'
      : user.assignedEvents?.[0]?.role || 'PESERTA'
    : null;

  const isPeserta = currentRole === 'PESERTA' && Boolean(user?.id);

  // Single-source-of-truth Notifikasi Peserta (dibagikan ke Topbar desktop, tombol garis 3, & Sidebar drawer mobile)
  const [notifications, setNotifications] = useState([]);
  const [readIds, setReadIds] = useState([]);
  const [liveToast, setLiveToast] = useState(null);
  const initializedRef = useRef(false);
  const seenIdsRef = useRef(new Set());
  const toastTimerRef = useRef(null);

  useEffect(() => {
    if (!user?.id) {
      setReadIds([]);
      setNotifications([]);
      initializedRef.current = false;
      seenIdsRef.current = new Set();
      return;
    }
    setReadIds(readStoredIds(user.id));
  }, [user?.id]);

  const fetchNotifications = useCallback(async () => {
    if (!isPeserta) return;
    try {
      const res = await fetch('/api/peserta/notifications', { credentials: 'include' });
      if (!res.ok) return;
      const data = await res.json();
      if (!data.success || !Array.isArray(data.notifications)) return;

      const list = data.notifications;
      setNotifications(list);

      if (!initializedRef.current) {
        initializedRef.current = true;
        seenIdsRef.current = new Set(list.map((n) => n.id));
        return;
      }

      const newest = list.find(
        (n) =>
          !seenIdsRef.current.has(n.id) &&
          (n.type === 'FEEDBACK' ||
            n.type === 'RESULTS_PUBLISHED' ||
            n.type === 'REVISION_REQUIRED' ||
            n.type === 'VALIDATED')
      );
      for (const n of list) seenIdsRef.current.add(n.id);

      if (newest) {
        setLiveToast(newest);
        if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
        toastTimerRef.current = setTimeout(() => setLiveToast(null), 6500);
      }
    } catch {}
  }, [isPeserta]);

  useEffect(() => {
    if (!isPeserta) return;
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 5000);
    return () => clearInterval(interval);
  }, [isPeserta, fetchNotifications]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const unreadCount = isPeserta
    ? notifications.filter((n) => !readIds.includes(n.id)).length
    : 0;

  const markAsRead = (id) => {
    if (!user?.id || !id) return;
    setReadIds((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      saveStoredIds(user.id, next);
      return next;
    });
  };

  const handleMarkAllRead = () => {
    if (!user?.id) return;
    const allIds = Array.from(new Set([...readIds, ...notifications.map((n) => n.id)]));
    setReadIds(allIds);
    saveStoredIds(user.id, allIds);
  };

  // Redirect paksa ke halaman login jika sesi kosong/logout
  useEffect(() => {
    if (!loading && !user) {
      navigate('/login', { replace: true });
    }
  }, [loading, user, navigate]);

  // Set tab awal otomatis saat akun/role login teridentifikasi
  useEffect(() => {
    if (currentRole) {
      setActiveTab(resolveDefaultTabForRole(currentRole));
    }
  }, [user?.id, currentRole]);

  // Tutup drawer dengan tombol Escape
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  // Jangan render dashboard sebelum sesi selesai diverifikasi
  if (loading) {
    return (
      <div
        style={{
          minHeight: '100dvh',
          backgroundColor: 'var(--pub-canvas)',
          padding: '2.5rem 2rem',
          fontFamily: 'var(--font-sans)',
        }}
      >
        <DashboardSkeleton maxWidth="1200px" />
      </div>
    );
  }

  // Proteksi RBAC ketat: pengguna yang belum login wajib diarahkan ke halaman login
  if (!user || !currentRole) {
    return <Navigate to="/login" replace />;
  }

  const handleSelectTab = (tab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  const handleOpenNotification = (item) => {
    markAsRead(item?.id);
    setLiveToast(null);
    setNotifPanelOpen(false);
    if (item?.participantId) {
      try {
        sessionStorage.setItem('kompas_peserta_selected_reg_id', item.participantId);
        window.dispatchEvent(
          new CustomEvent('kompas_peserta_select_reg', { detail: { participantId: item.participantId } })
        );
      } catch {}
    }
    if (item?.targetTab) {
      setActiveTab(item.targetTab);
    }
    setMobileMenuOpen(false);
  };

  const renderActiveView = () => {
    switch (currentRole) {
      case 'SUPER_ADMIN':
        return <SuperAdminView activeTab={activeTab} />;
      case 'PANITIA_DP':
        return <PanitiaDPView activeTab={activeTab} />;
      case 'JURI':
        return <JuriView activeTab={activeTab} />;
      case 'ADMIN_PANITIA':
        return <AdminPanitiaView activeTab={activeTab} onSelectTab={handleSelectTab} />;
      case 'PESERTA':
      default:
        return <PesertaView activeTab={activeTab} onSelectTab={handleSelectTab} />;
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100dvh',
        overflow: 'hidden',
        backgroundColor: 'var(--pub-canvas)',
        fontFamily: 'var(--font-sans)',
      }}
    >
      {/* Topbar Navigation */}
      <Topbar
        currentRole={currentRole}
        onOpenAuth={() => setAuthModalOpen(true)}
        notifications={notifications}
        readIds={readIds}
        unreadCount={unreadCount}
        liveToast={liveToast}
        onDismissToast={() => setLiveToast(null)}
        onMarkAllRead={handleMarkAllRead}
        onClickNotificationItem={handleOpenNotification}
      />

      {/* Mobile / Tablet Portrait Menu Bar (hanya ikon strip 3 polos + badge angka notifikasi) */}
      <div className="dash-mobile-bar">
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
          style={{
            position: 'relative',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '38px',
            height: '38px',
            padding: 0,
            borderRadius: '9px',
            border: '1px solid var(--pub-line)',
            backgroundColor: '#FFFFFF',
            color: 'var(--pub-ink)',
            cursor: 'pointer',
          }}
        >
          {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          {isPeserta && unreadCount > 0 && !mobileMenuOpen && (
            <span
              style={{
                position: 'absolute',
                top: '-5px',
                right: '-5px',
                minWidth: '18px',
                height: '18px',
                padding: '0 4px',
                borderRadius: '999px',
                backgroundColor: '#DC2626',
                color: '#FFFFFF',
                fontSize: '0.65rem',
                fontWeight: 800,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '1.5px solid #FFFFFF',
                lineHeight: 1,
              }}
            >
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>
      </div>

      {/* Main Container: Responsive Sidebar + Scrollable Workspace */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden', position: 'relative' }}>
        {/* Desktop & Tablet Landscape Sidebar */}
        <div className="dash-sidebar-desktop">
          <Sidebar
            currentRole={currentRole}
            activeTab={activeTab}
            onSelectTab={handleSelectTab}
            unreadNotifCount={unreadCount}
            onOpenNotificationsPanel={() => setNotifPanelOpen(true)}
          />
        </div>

        {/* Mobile / Tablet Portrait Drawer Overlay (iOS Control Center Frosted Glass Blur) */}
        <div
          className={`dash-sidebar-mobile-overlay${mobileMenuOpen ? ' is-open' : ''}`}
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden={!mobileMenuOpen}
        >
          <div
            className="dash-sidebar-mobile-panel"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Menu Navigasi Dashboard"
          >
            <Sidebar
              currentRole={currentRole}
              activeTab={activeTab}
              onSelectTab={handleSelectTab}
              unreadNotifCount={unreadCount}
              onOpenNotificationsPanel={() => {
                setMobileMenuOpen(false);
                setNotifPanelOpen(true);
              }}
              onCloseMobileDrawer={() => setMobileMenuOpen(false)}
            />
          </div>
        </div>

        <main className="dash-main-content">
          <div style={{ maxWidth: '1440px', margin: '0 auto' }}>{renderActiveView()}</div>
        </main>
      </div>

      {/* Modal Panel Notifikasi Peserta (Dibuka dari tombol Lonceng di Sidebar Mobile/Tablet) */}
      {isPeserta && notifPanelOpen && (
        <div
          onClick={() => setNotifPanelOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1300,
            backgroundColor: 'rgba(15, 23, 42, 0.55)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '0.85rem',
            fontFamily: 'var(--font-sans)',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="kompas-modal-box"
            style={{
              width: '100%',
              maxWidth: '460px',
              maxHeight: '88dvh',
              backgroundColor: '#FFFFFF',
              color: '#0F172A',
              borderRadius: '16px',
              border: '1px solid #E2E8F0',
              boxShadow: '0 24px 60px rgba(15, 23, 42, 0.3)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                padding: '0.9rem 1.1rem',
                borderBottom: '1px solid #E2E8F0',
                backgroundColor: '#F8FAFC',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.6rem',
                flexShrink: 0,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Bell size={17} color="#C94B3C" />
                <span style={{ fontSize: '0.9rem', fontWeight: 800, color: '#0F172A' }}>
                  Notifikasi {unreadCount > 0 ? `(${unreadCount} Baru)` : ''}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#C94B3C',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      padding: 0,
                    }}
                  >
                    Tandai dibaca
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setNotifPanelOpen(false)}
                  aria-label="Tutup panel notifikasi"
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#64748B',
                    cursor: 'pointer',
                    padding: '4px',
                    display: 'inline-flex',
                    alignItems: 'center',
                  }}
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div style={{ overflowY: 'auto', flex: 1 }}>
              {notifications.length === 0 ? (
                <div style={{ padding: '2rem 1.25rem', textAlign: 'center', fontSize: '0.84rem', color: '#64748B' }}>
                  Belum ada pemberitahuan terbaru.
                </div>
              ) : (
                notifications.map((item) => {
                  const isUnread = !readIds.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleOpenNotification(item)}
                      style={{
                        width: '100%',
                        textAlign: 'left',
                        border: 'none',
                        borderBottom: '1px solid #F1F5F9',
                        padding: '0.85rem 1.1rem',
                        backgroundColor: isUnread ? '#FFF7F5' : '#FFFFFF',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.25rem',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                        <span
                          style={{
                            fontSize: '0.82rem',
                            fontWeight: isUnread ? 800 : 700,
                            color: '#0F172A',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.4rem',
                          }}
                        >
                          {isUnread && (
                            <span
                              style={{
                                width: '7px',
                                height: '7px',
                                borderRadius: '50%',
                                backgroundColor: '#DC2626',
                                flexShrink: 0,
                              }}
                            />
                          )}
                          {item.title}
                        </span>
                        <span style={{ fontSize: '0.7rem', color: '#94A3B8', whiteSpace: 'nowrap' }}>
                          {formatRelativeTimeId(item.createdAt)}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.78rem', color: '#475569', lineHeight: 1.45 }}>
                        {item.message}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />

      <style>{`
        .dash-mobile-bar {
          display: none;
          padding: 0.5rem max(0.9rem, env(safe-area-inset-left));
          background-color: var(--pub-surface);
          border-bottom: 1px solid var(--pub-line);
          flex-shrink: 0;
        }
        .dash-sidebar-desktop {
          display: flex;
          height: 100%;
          flex-shrink: 0;
        }
        .dash-sidebar-mobile-overlay {
          position: fixed;
          inset: 0;
          z-index: 120;
          display: flex;
          align-items: stretch;
          padding: max(14px, env(safe-area-inset-top)) 14px max(14px, env(safe-area-inset-bottom)) max(14px, env(safe-area-inset-left));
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
        .dash-sidebar-mobile-overlay.is-open {
          background-color: rgba(15, 23, 42, 0.3);
          backdrop-filter: blur(20px) saturate(165%);
          -webkit-backdrop-filter: blur(20px) saturate(165%);
          opacity: 1;
          visibility: visible;
          pointer-events: auto;
        }
        .dash-sidebar-mobile-panel {
          height: 100%;
          max-width: calc(100vw - 28px);
          border-radius: 22px;
          overflow: hidden;
          border: 1px solid rgba(255, 255, 255, 0.16);
          box-shadow: 0 26px 64px -12px rgba(15, 23, 42, 0.5), 0 0 0 1px rgba(15, 23, 42, 0.18);
          transform: translateX(-22px) scale(0.95);
          opacity: 0;
          transform-origin: left center;
          transition:
            transform 0.46s cubic-bezier(0.22, 1, 0.36, 1),
            opacity 0.38s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .dash-sidebar-mobile-overlay.is-open .dash-sidebar-mobile-panel {
          transform: translateX(0) scale(1);
          opacity: 1;
        }
        .dash-sidebar-mobile-panel .kompas-sidebar-aside {
          width: min(268px, calc(100vw - 28px)) !important;
          background-color: rgba(23, 42, 70, 0.9) !important;
          backdrop-filter: blur(24px) saturate(170%);
          -webkit-backdrop-filter: blur(24px) saturate(170%);
          border-right: none !important;
        }
        @media (min-width: 1024px) and (min-height: 501px) {
          .dash-sidebar-mobile-overlay {
            display: none !important;
          }
        }
        .dash-main-content {
          flex: 1;
          padding: 1.5rem 1.75rem;
          padding-left: max(1.25rem, env(safe-area-inset-left));
          padding-right: max(1.25rem, env(safe-area-inset-right));
          padding-bottom: max(1.75rem, env(safe-area-inset-bottom));
          overflow-y: auto;
          overflow-x: hidden;
          height: 100%;
          min-width: 0;
          box-sizing: border-box;
        }
        /* Tablet Portrait (<= 1023px) & HP Portrait: full-width workspace + drawer sidebar */
        @media (max-width: 1023px) {
          .dash-mobile-bar {
            display: flex;
            align-items: center;
          }
          .dash-sidebar-desktop {
            display: none;
          }
          .dash-main-content {
            padding: 1.15rem 1rem;
            padding-bottom: max(1.5rem, env(safe-area-inset-bottom));
          }
        }
        @media (max-width: 640px) {
          .dash-main-content {
            padding: 0.9rem 0.75rem;
            padding-bottom: max(1.5rem, env(safe-area-inset-bottom));
          }
        }
        /* HP Landscape (short height <= 500px): drawer sidebar + compact bars */
        @media (max-height: 500px) and (orientation: landscape) {
          .dash-mobile-bar {
            display: flex;
            align-items: center;
            padding: 0.35rem max(0.9rem, env(safe-area-inset-left));
          }
          .dash-sidebar-desktop {
            display: none;
          }
          .dash-sidebar-mobile-overlay {
            padding: max(10px, env(safe-area-inset-top)) 10px max(10px, env(safe-area-inset-bottom)) max(10px, env(safe-area-inset-left));
          }
          .dash-main-content {
            padding: 0.75rem max(1rem, env(safe-area-inset-right)) max(1rem, env(safe-area-inset-bottom)) max(1rem, env(safe-area-inset-left));
          }
        }
      `}</style>
    </div>
  );
}
