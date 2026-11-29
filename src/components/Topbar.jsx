import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Bell, X } from 'lucide-react';
import kompasLogo from '../assets/kompas-logo.png';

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

export default function Topbar({ onOpenAuth, currentRole, onOpenNotification }) {
  const { user } = useAuth();
  const isPeserta = currentRole === 'PESERTA' && Boolean(user?.id);

  const [notifications, setNotifications] = useState([]);
  const [readIds, setReadIds] = useState([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [liveToast, setLiveToast] = useState(null);

  const dropdownRef = useRef(null);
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

      // Deteksi notifikasi baru (Evaluasi Juri / Hasil Dipublikasikan / Revisi / Validasi) untuk toast halus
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
    const handleOutsideClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const unreadCount = notifications.filter((n) => !readIds.includes(n.id)).length;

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

  const handleClickNotificationItem = (item) => {
    markAsRead(item.id);
    setDropdownOpen(false);
    setLiveToast(null);
    if (onOpenNotification) {
      onOpenNotification(item);
    }
  };

  return (
    <header
      style={{
        backgroundColor: 'var(--pub-navy-dark)',
        color: '#FFFFFF',
        height: '60px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 1.5rem',
        borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
        position: 'sticky',
        top: 0,
        zIndex: 50,
        fontFamily: 'var(--font-sans)',
      }}
    >
      {/* Brand Logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <Link
          to="/"
          style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', textDecoration: 'none' }}
          aria-label="KOMPAS Beranda"
        >
          <img
            src={kompasLogo}
            alt="KOMPAS"
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              display: 'block',
              objectFit: 'cover',
              border: '1px solid rgba(255, 255, 255, 0.16)',
            }}
          />
          <span
            style={{
              fontFamily: 'var(--font-heading)',
              fontSize: '1.15rem',
              fontWeight: 800,
              color: '#FFFFFF',
              letterSpacing: '-0.02em',
            }}
          >
            KOMPAS<span style={{ color: 'var(--pub-coral)' }}>.</span>
          </span>
        </Link>
      </div>

      {/* Right Controls: Bell (Peserta) & User Profile */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        {/* Ikon Lonceng + Badge Angka (Role Peserta) */}
        {isPeserta && (
          <div ref={dropdownRef} style={{ position: 'relative' }}>
            <button
              type="button"
              onClick={() => setDropdownOpen((v) => !v)}
              aria-label="Notifikasi Peserta"
              style={{
                position: 'relative',
                width: '36px',
                height: '36px',
                borderRadius: '9px',
                border: '1px solid rgba(255, 255, 255, 0.16)',
                backgroundColor: dropdownOpen ? 'rgba(255, 255, 255, 0.16)' : 'rgba(255, 255, 255, 0.08)',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <Bell size={17} />
              {unreadCount > 0 && (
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
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    border: '2px solid var(--pub-navy-dark)',
                    lineHeight: 1,
                  }}
                >
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {dropdownOpen && (
              <div
                style={{
                  position: 'absolute',
                  top: '44px',
                  right: 0,
                  width: 'min(360px, calc(100vw - 1.5rem))',
                  maxHeight: '420px',
                  backgroundColor: '#FFFFFF',
                  color: '#0F172A',
                  borderRadius: '14px',
                  border: '1px solid #E2E8F0',
                  boxShadow: '0 20px 48px rgba(15, 23, 42, 0.28)',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  zIndex: 200,
                }}
              >
                <div
                  style={{
                    padding: '0.8rem 1rem',
                    borderBottom: '1px solid #E2E8F0',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    backgroundColor: '#F8FAFC',
                  }}
                >
                  <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0F172A' }}>
                    Notifikasi {unreadCount > 0 ? `(${unreadCount} Baru)` : ''}
                  </span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#C94B3C',
                        fontSize: '0.73rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      Tandai semua dibaca
                    </button>
                  )}
                </div>

                <div style={{ overflowY: 'auto', flex: 1 }}>
                  {notifications.length === 0 ? (
                    <div style={{ padding: '1.75rem 1rem', textAlign: 'center', fontSize: '0.8rem', color: '#64748B' }}>
                      Belum ada notifikasi masuk. Evaluasi Juri, panggilan DP 1, dan pengumuman hasil akan muncul di sini.
                    </div>
                  ) : (
                    notifications.map((item) => {
                      const isUnread = !readIds.includes(item.id);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleClickNotificationItem(item)}
                          style={{
                            width: '100%',
                            textAlign: 'left',
                            padding: '0.8rem 1rem',
                            border: 'none',
                            borderBottom: '1px solid #F1F5F9',
                            backgroundColor: isUnread ? '#FFF5F4' : '#FFFFFF',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: '0.6rem',
                          }}
                        >
                          <span
                            style={{
                              width: '8px',
                              height: '8px',
                              borderRadius: '50%',
                              marginTop: '5px',
                              flexShrink: 0,
                              backgroundColor: isUnread ? '#DC2626' : '#CBD5E1',
                            }}
                          />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#0F172A', lineHeight: 1.35 }}>
                              {item.title}
                            </div>
                            <div style={{ fontSize: '0.74rem', color: '#475569', marginTop: '0.18rem', lineHeight: 1.4 }}>
                              {item.message}
                            </div>
                            <div style={{ fontSize: '0.68rem', color: '#94A3B8', marginTop: '0.25rem', fontWeight: 600 }}>
                              {formatRelativeTimeId(item.createdAt)}
                            </div>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Toast Halus Saat Evaluasi Juri / Publikasi Hasil Baru Masuk */}
        {liveToast && (
          <div
            style={{
              position: 'fixed',
              top: '72px',
              right: '1rem',
              zIndex: 1150,
              maxWidth: '350px',
              width: 'calc(100vw - 2rem)',
              backgroundColor: '#FFFFFF',
              color: '#0F172A',
              border: '1px solid #E2E8F0',
              borderLeft: '4px solid #DC2626',
              borderRadius: '12px',
              padding: '0.85rem 1rem',
              boxShadow: '0 16px 36px rgba(15, 23, 42, 0.2)',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '0.65rem',
            }}
          >
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#0F172A' }}>{liveToast.title}</div>
              <div style={{ fontSize: '0.74rem', color: '#475569', marginTop: '0.2rem', lineHeight: 1.4 }}>
                {liveToast.message}
              </div>
              <button
                type="button"
                onClick={() => handleClickNotificationItem(liveToast)}
                style={{
                  marginTop: '0.45rem',
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  color: '#C94B3C',
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                Buka Sekarang →
              </button>
            </div>
            <button
              type="button"
              onClick={() => setLiveToast(null)}
              style={{ background: 'none', border: 'none', color: '#64748B', cursor: 'pointer', padding: '2px' }}
            >
              <X size={15} />
            </button>
          </div>
        )}

        {/* User Account Profile */}
        {user ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                backgroundColor: 'rgba(201, 75, 60, 0.25)',
                color: 'var(--pub-coral)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
                fontSize: '0.85rem',
                border: '1px solid rgba(201, 75, 60, 0.4)',
              }}
            >
              {user.fullName ? user.fullName.charAt(0).toUpperCase() : 'U'}
            </div>
            <div style={{ textAlign: 'left', lineHeight: 1.25 }}>
              <div style={{ fontSize: '0.8125rem', fontWeight: 700, color: '#FFFFFF' }}>{user.fullName}</div>
              <div style={{ fontSize: '0.6875rem', color: '#94A3B8' }}>{user.email}</div>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <button
              onClick={onOpenAuth}
              className="btn btn-primary"
              style={{ fontSize: '0.8125rem', padding: '0.4rem 0.9rem', backgroundColor: 'var(--pub-coral)' }}
            >
              <span>Login / Masuk</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
