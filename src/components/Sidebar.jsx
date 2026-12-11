import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Calendar,
  Users,
  GitCommit,
  Award,
  Clock,
  FileText,
  Activity,
  UserCheck,
  CheckCircle,
  LogOut,
  Loader2,
  Video,
  Bell,
  X,
} from 'lucide-react';

export default function Sidebar({
  currentRole,
  activeTab,
  onSelectTab,
  unreadNotifCount = 0,
  onOpenNotificationsPanel,
  onCloseMobileDrawer,
}) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  // Menu item berdasarkan Role per PRD UI/UX
  const getNavItems = () => {
    switch (currentRole) {
      case 'SUPER_ADMIN':
        return [
          { id: 'overview', label: 'Global Overview', icon: LayoutDashboard },
          { id: 'events', label: 'Daftar Seluruh Event', icon: Calendar },
          { id: 'admins', label: 'Admin Panitia', icon: Users },
          { id: 'monitoring', label: 'Monitoring Lapangan', icon: Activity },
          { id: 'audit', label: 'Audit Trail & Log', icon: FileText },
        ];
      case 'ADMIN_PANITIA':
        return [
          { id: 'dashboard', label: 'Dashboard Event', icon: LayoutDashboard },
          { id: 'participants', label: 'Peserta & Berkas', icon: Users },
          { id: 'flow-dp', label: 'Daerah Persiapan', icon: GitCommit },
          { id: 'judges', label: 'Dewan Juri', icon: UserCheck },
          { id: 'criteria', label: 'Kriteria & Nilai', icon: Award },
          { id: 'schedule', label: 'Technical Meeting', icon: Video },
          { id: 'live-dp', label: 'Monitoring Hari H', icon: Activity },
          { id: 'results', label: 'Hasil & Publikasi', icon: CheckCircle },
        ];
      case 'PANITIA_DP':
        return [
          { id: 'workstation', label: 'Antrean Pasukan', icon: Users },
          { id: 'logs', label: 'Riwayat Transisi', icon: Clock },
        ];
      case 'JURI':
        return [
          { id: 'scoring', label: 'Penjurian Lapangan', icon: Award },
        ];
      case 'PESERTA':
      default:
        return [
          { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { id: 'events', label: 'Event', icon: Calendar },
          { id: 'profile', label: 'Profil Kontingen', icon: Users },
          { id: 'registration', label: 'Data Tim & Berkas', icon: FileText },
          { id: 'schedule', label: 'Jadwal & Agenda TM', icon: Clock },
          { id: 'results', label: 'Nilai & Evaluasi Juri', icon: Award },
        ];
    }
  };

  const navItems = getNavItems();

  return (
    <aside
      className="kompas-sidebar-aside"
      style={{
        backgroundColor: 'var(--pub-navy)',
        color: '#F8FAFC',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        borderRight: '1px solid rgba(255, 255, 255, 0.08)',
        height: '100%',
        flexShrink: 0,
        padding: '1.25rem 0.85rem',
        fontFamily: 'var(--font-sans)',
        boxSizing: 'border-box',
      }}
    >
      {/* Top and Nav Items Section (Scrollable if navigation gets long) */}
      <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0, flex: 1, overflowY: 'auto', paddingRight: '0.2rem' }}>
        {/* Role Badge + Lonceng Notifikasi (khusus Peserta di samping kanan tulisan PESERTA) */}
        <div
          style={{
            padding: '0 0.25rem 0.85rem 0.25rem',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
            marginBottom: '0.85rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.5rem',
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '0.6875rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--pub-sand)' }}>
              Peran Aktif
            </div>
            <div style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#FFFFFF', marginTop: '0.2rem', display: 'flex', alignItems: 'center', gap: '0.4rem', fontFamily: 'var(--font-heading)' }}>
              <span
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  backgroundColor: currentRole === 'SUPER_ADMIN' ? 'var(--pub-coral)' : 'var(--pub-teal)',
                  flexShrink: 0,
                }}
              />
              <span>{currentRole.replace('_', ' ')}</span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexShrink: 0 }}>
            {currentRole === 'PESERTA' && onOpenNotificationsPanel && (
              <button
                type="button"
                onClick={onOpenNotificationsPanel}
                aria-label="Buka Notifikasi Peserta"
                title="Notifikasi Peserta"
                className="kompas-mobile-sidebar-notif"
                style={{
                  position: 'relative',
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  border: unreadNotifCount > 0 ? '1px solid rgba(201, 75, 60, 0.45)' : '1px solid rgba(255, 255, 255, 0.16)',
                  backgroundColor: unreadNotifCount > 0 ? 'rgba(201, 75, 60, 0.18)' : 'rgba(255, 255, 255, 0.08)',
                  color: '#FFFFFF',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                <Bell size={17} />
                {unreadNotifCount > 0 && (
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
                      fontSize: '0.68rem',
                      fontWeight: 800,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      border: '2px solid var(--pub-navy)',
                      lineHeight: 1,
                    }}
                  >
                    {unreadNotifCount > 9 ? '9+' : unreadNotifCount}
                  </span>
                )}
              </button>
            )}

            {onCloseMobileDrawer && (
              <button
                type="button"
                onClick={onCloseMobileDrawer}
                aria-label="Tutup menu"
                title="Tutup menu"
                style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '10px',
                  border: '1px solid rgba(255, 255, 255, 0.14)',
                  backgroundColor: 'rgba(255, 255, 255, 0.08)',
                  color: '#CBD5E1',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                <X size={16} />
              </button>
            )}
          </div>
        </div>

        {/* Navigation Links */}
        <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '0.625rem 0.75rem',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: isActive ? 'rgba(201, 75, 60, 0.16)' : 'transparent',
                  color: isActive ? '#FFFFFF' : '#94A3B8',
                  border: 'none',
                  fontSize: '0.85rem',
                  fontWeight: isActive ? 600 : 500,
                  cursor: 'pointer',
                  textAlign: 'left',
                  width: '100%',
                  transition: 'all 0.15s ease',
                  borderLeft: isActive ? '3px solid var(--pub-coral)' : '3px solid transparent',
                }}
              >
                <Icon size={16} color={isActive ? 'var(--pub-coral)' : '#94A3B8'} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Locked Section (Pinned at Bottom-Left, Never scrolls away) */}
      <div
        style={{
          flexShrink: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: '0.65rem',
          paddingTop: '0.85rem',
          borderTop: '1px solid rgba(255, 255, 255, 0.08)',
          marginTop: '0.5rem',
        }}
      >
        {/* Tombol Logout Pinned di Bawah Kiri (No Scroll Needed!) */}
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.6rem',
            width: '100%',
            padding: '0.65rem 0.85rem',
            borderRadius: 'var(--radius-md)',
            backgroundColor: 'rgba(239, 68, 68, 0.12)',
            color: '#FCA5A5',
            border: '1px solid rgba(239, 68, 68, 0.25)',
            fontSize: '0.8125rem',
            fontWeight: 700,
            cursor: loggingOut ? 'wait' : 'pointer',
            opacity: loggingOut ? 0.75 : 1,
            transition: 'all 0.15s ease',
          }}
          onMouseEnter={(e) => {
            if (loggingOut) return;
            e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.25)';
            e.currentTarget.style.color = '#FFFFFF';
            e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.5)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.12)';
            e.currentTarget.style.color = '#FCA5A5';
            e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.25)';
          }}
          title="Keluar dari akun Anda"
        >
          {loggingOut ? <Loader2 size={15} className="spin" /> : <LogOut size={15} />}
          <span>{loggingOut ? 'Mengeluarkan Akun...' : 'Keluar dari Akun'}</span>
        </button>
      </div>
    </aside>
  );
}
