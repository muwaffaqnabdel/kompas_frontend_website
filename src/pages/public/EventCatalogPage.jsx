import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  ArrowUpRight,
  MapPin,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { getStoredBanner } from '../../data/publicEvents';
import { CardGridSkeleton } from '../../components/common/Skeleton';
import { evaluateEventRegistration } from '../../utils/eventRegistration';

const STATUS_META = {
  REGISTRATION_OPEN: { label: 'PENDAFTARAN DIBUKA', group: 'OPEN', className: 'pub-badge-open' },
  DRAFT_SETUP: { label: 'SEGERA DIBUKA', group: 'OPEN', className: 'pub-badge-soon' },
  VALIDATION: { label: 'TAHAP VALIDASI', group: 'OPEN', className: 'pub-badge-soon' },
  TECHNICAL_MEETING: { label: 'TECHNICAL MEETING', group: 'LIVE', className: 'pub-badge-soon' },
  SCHEDULING: { label: 'PENJADWALAN', group: 'LIVE', className: 'pub-badge-soon' },
  LIVE: { label: 'SEDANG BERLANGSUNG', group: 'LIVE', className: 'pub-badge-open' },
  SCORING_REVIEW: { label: 'REKAP PENILAIAN', group: 'LIVE', className: 'pub-badge-soon' },
  PUBLISHED: { label: 'HASIL DIPUBLIKASI', group: 'CLOSED', className: 'pub-badge-closed' },
  ARCHIVED: { label: 'SELESAI / ARSIP', group: 'CLOSED', className: 'pub-badge-closed' },
};

const BANNER_GRADIENTS = [
  'linear-gradient(115deg, #0F1D33 0%, #1B3252 55%, #C94B3C 100%)',
  'linear-gradient(115deg, #1E3A5F 0%, #1F6F60 65%, #0F2922 100%)',
  'linear-gradient(115deg, #2A2438 0%, #5C3D46 60%, #C94B3C 100%)',
];

function formatEventDate(dateVal) {
  if (!dateVal) return 'Jadwal menyusul';
  try {
    return new Date(dateVal).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return String(dateVal);
  }
}

const EVENTS_LIST_CACHE_KEY = 'kompas_public_events_list_v1';

function readCachedEventsList() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(EVENTS_LIST_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export default function EventCatalogPage() {
  const [events, setEvents] = useState(() => readCachedEventsList() || []);
  const [loading, setLoading] = useState(() => !readCachedEventsList());
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('ALL');

  const fetchEvents = async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/events', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Gagal memuat daftar event dari server.');
      }
      const nextList = Array.isArray(data.events) ? data.events : [];
      setEvents(nextList);
      try {
        window.sessionStorage.setItem(EVENTS_LIST_CACHE_KEY, JSON.stringify(nextList));
      } catch {}
    } catch (err) {
      if (events.length === 0) {
        setError(err.message || 'Gagal terhubung ke server.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const hasCached = Boolean(readCachedEventsList());
    fetchEvents({ silent: hasCached });
    const handleUpdate = () => fetchEvents({ silent: true });
    window.addEventListener('kompas_event_updated', handleUpdate);
    return () => window.removeEventListener('kompas_event_updated', handleUpdate);
  }, []);

  const filteredEvents = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return events.filter((evt) => {
      const titleStr = (evt.name || '').toLowerCase();
      const locStr = (evt.location || '').toLowerCase();
      const orgStr = (evt.organizer || evt.adminPanitia?.fullName || '').toLowerCase();
      const descStr = (evt.description || '').toLowerCase();

      const matchesSearch =
        !query ||
        titleStr.includes(query) ||
        locStr.includes(query) ||
        orgStr.includes(query) ||
        descStr.includes(query);

      const meta = STATUS_META[evt.status] || { group: 'OPEN' };
      const matchesStatus = selectedStatus === 'ALL' || meta.group === selectedStatus;

      return matchesSearch && matchesStatus;
    });
  }, [events, searchQuery, selectedStatus]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      {/* Header Banner */}
      <section style={{ padding: '4.5rem 0 3rem', backgroundColor: 'var(--pub-surface)', borderBottom: '1px solid var(--pub-line)' }}>
        <div className="pub-container" style={{ maxWidth: '800px', textAlign: 'center' }}>
          <div
            className="pub-mono"
            style={{
              fontSize: '0.75rem',
              fontWeight: 600,
              color: 'var(--pub-coral)',
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              marginBottom: '0.75rem',
            }}
          >
            KATALOG RESMI KOMPAS
          </div>
          <h1 className="pub-heading" style={{ fontSize: 'clamp(2rem, 4vw, 2.75rem)', color: 'var(--pub-ink)', lineHeight: 1.2, marginBottom: '1rem' }}>
            Temukan Kompetisi Paskibra
          </h1>
          <p style={{ fontSize: '1rem', color: 'var(--pub-ink-soft)', lineHeight: 1.6 }}>
            Daftarkan pangkalan sekolah Anda ke ajang baris berbaris bergengsi dengan kepastian alur, transparansi penilaian, dan petunjuk teknis resmi.
          </p>
        </div>
      </section>

      {/* Catalog & Filter Controls */}
      <section style={{ padding: '3.5rem 0 5.5rem', backgroundColor: 'var(--pub-canvas)' }}>
        <div className="pub-container">
          {/* Filter Bar */}
          <div
            className="pub-card"
            style={{
              marginBottom: '2.5rem',
              backgroundColor: 'var(--pub-surface)',
              border: '1px solid var(--pub-line)',
              padding: '1.25rem 1.5rem',
            }}
          >
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '1rem',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              {/* Search Box */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.65rem',
                  backgroundColor: 'var(--pub-canvas)',
                  border: '1px solid var(--pub-line)',
                  borderRadius: 'var(--pub-radius-pill)',
                  padding: '0.55rem 1rem',
                  flex: '1 1 300px',
                  maxWidth: '450px',
                }}
              >
                <Search size={18} color="var(--pub-muted)" />
                <input
                  type="text"
                  placeholder="Cari nama lomba, lokasi, atau penyelenggara..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    fontFamily: 'var(--font-sans)',
                    fontSize: '0.875rem',
                    color: 'var(--pub-ink)',
                    outline: 'none',
                    width: '100%',
                  }}
                />
              </div>

              {/* Status Filter Tabs */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                {[
                  { id: 'ALL', label: `Semua Event (${events.length})` },
                  { id: 'OPEN', label: 'Pendaftaran Dibuka' },
                  { id: 'LIVE', label: 'Berlangsung' },
                  { id: 'CLOSED', label: 'Selesai / Arsip' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSelectedStatus(tab.id)}
                    style={{
                      fontFamily: 'var(--font-heading)',
                      fontSize: '0.8125rem',
                      fontWeight: 600,
                      padding: '0.45rem 0.9rem',
                      borderRadius: 'var(--pub-radius-pill)',
                      border: selectedStatus === tab.id ? '1px solid var(--pub-coral)' : '1px solid var(--pub-line)',
                      backgroundColor: selectedStatus === tab.id ? 'var(--pub-coral)' : 'transparent',
                      color: selectedStatus === tab.id ? '#FFFFFF' : 'var(--pub-ink)',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Loading State */}
          {loading ? (
            <CardGridSkeleton count={3} minWidth="320px" />
          ) : error ? (
            <div
              className="pub-card"
              style={{
                textAlign: 'center',
                padding: '3.5rem 2rem',
                backgroundColor: 'var(--pub-surface)',
              }}
            >
              <AlertCircle size={32} color="var(--pub-coral)" style={{ marginBottom: '0.75rem' }} />
              <h3 className="pub-heading" style={{ fontSize: '1.25rem', color: 'var(--pub-ink)', marginBottom: '0.5rem' }}>
                Gagal Memuat Katalog Event
              </h3>
              <p style={{ fontSize: '0.875rem', color: 'var(--pub-muted)', marginBottom: '1.25rem' }}>
                {error}
              </p>
              <button
                type="button"
                onClick={fetchEvents}
                className="pub-btn-outline"
                style={{ fontSize: '0.875rem', display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}
              >
                <RefreshCw size={15} />
                <span>Coba Muat Ulang</span>
              </button>
            </div>
          ) : filteredEvents.length > 0 ? (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(285px, 1fr))',
                gap: '2rem',
              }}
            >
              {filteredEvents.map((evt, index) => {
                const boardNumber = String(index + 1).padStart(2, '0');
                const statusInfo = STATUS_META[evt.status] || {
                  label: evt.status || 'TERBUKA',
                  className: 'pub-badge-open',
                };
                const bannerUrl =
                  evt.bannerUrl ||
                  (evt.slug ? getStoredBanner(evt.slug) : null) ||
                  (evt.id ? getStoredBanner(evt.id) : null);
                const fallbackGradient = BANNER_GRADIENTS[index % BANNER_GRADIENTS.length];
                const organizerName = evt.organizer || evt.adminPanitia?.fullName || 'Panitia Pelaksana KOMPAS';
                const totalTeams = evt.totalParticipantsCount ?? evt._count?.participants ?? 0;
                const regState = evaluateEventRegistration(evt);
                const categoryLabel =
                  Array.isArray(evt.categories) && evt.categories.length > 0
                    ? evt.categories.slice(0, 2).join(' · ')
                    : 'KOMPETISI PASKIBRA';
                const displayBadgeLabel = regState.isQuotaFull
                  ? 'KUOTA PENUH'
                  : regState.isDeadlinePassed
                    ? 'PENDAFTARAN DITUTUP'
                    : statusInfo.label;
                const displayBadgeClass =
                  regState.isQuotaFull || regState.isDeadlinePassed
                    ? 'pub-badge-closed'
                    : statusInfo.className;

                return (
                  <Link
                    key={evt.id}
                    to={`/event/${evt.slug || evt.id}`}
                    className="evt-catalog-card-link"
                    style={{
                      '--card-delay': `${Math.min(index, 6) * 55}ms`,
                      textDecoration: 'none',
                      color: 'inherit',
                      display: 'block',
                    }}
                  >
                    <div
                      className="pub-card pub-card-hover"
                      style={{
                        backgroundColor: '#FFFFFF',
                        borderRadius: '24px',
                        border: '1px solid var(--pub-line)',
                        padding: '1.5rem',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '1.25rem',
                        boxShadow: '0 4px 20px -2px rgba(23, 32, 51, 0.06)',
                        transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
                        cursor: 'pointer',
                        height: '100%',
                      }}
                    >
                      {/* 1. Header Board Tag + Status */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <span
                          className="pub-mono"
                          style={{
                            fontSize: '0.8125rem',
                            fontWeight: 800,
                            color: 'var(--pub-coral)',
                            letterSpacing: '0.12em',
                            textTransform: 'uppercase',
                          }}
                        >
                          EVENT BOARD / {boardNumber}
                        </span>
                        <span className={displayBadgeClass} style={{ fontSize: '0.675rem' }}>
                          {displayBadgeLabel}
                        </span>
                      </div>

                      {/* 2. Banner Inner Container with Title & Category */}
                      <div
                        style={{
                          borderRadius: '16px',
                          height: '175px',
                          position: 'relative',
                          overflow: 'hidden',
                          background: fallbackGradient,
                          padding: '1.35rem 1.5rem',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                        }}
                      >
                        {bannerUrl && (
                          <img
                            src={bannerUrl}
                            alt={evt.name}
                            style={{
                              position: 'absolute',
                              inset: 0,
                              width: '100%',
                              height: '100%',
                              objectFit: 'cover',
                              display: 'block',
                            }}
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                          />
                        )}

                        <div
                          style={{
                            position: 'absolute',
                            inset: 0,
                            background: 'linear-gradient(180deg, rgba(23, 32, 51, 0.22) 0%, rgba(23, 32, 51, 0.8) 100%)',
                            pointerEvents: 'none',
                          }}
                        />

                        <div style={{ position: 'relative', zIndex: 1 }}>
                          <span
                            className="pub-mono"
                            style={{
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              color: 'rgba(255, 255, 255, 0.92)',
                              letterSpacing: '0.1em',
                              textTransform: 'uppercase',
                              textShadow: '0 1px 3px rgba(0, 0, 0, 0.4)',
                            }}
                          >
                            {categoryLabel.toUpperCase()}
                          </span>
                        </div>

                        <div style={{ position: 'relative', zIndex: 1 }}>
                          <h2
                            className="pub-heading"
                            style={{
                              fontSize: '1.4rem',
                              fontWeight: 800,
                              color: '#FFFFFF',
                              lineHeight: 1.25,
                              margin: 0,
                              textShadow: '0 2px 8px rgba(0, 0, 0, 0.5)',
                            }}
                          >
                            {evt.name}
                          </h2>
                        </div>
                      </div>

                      {/* 3. Information Section */}
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '1fr 1fr',
                          gap: '1rem',
                          padding: '0.25rem 0.25rem',
                        }}
                      >
                        <div>
                          <div
                            className="pub-mono"
                            style={{
                              fontSize: '0.6875rem',
                              fontWeight: 700,
                              color: 'var(--pub-muted)',
                              letterSpacing: '0.1em',
                              textTransform: 'uppercase',
                              marginBottom: '0.3rem',
                            }}
                          >
                            TANGGAL
                          </div>
                          <div
                            style={{
                              fontFamily: 'var(--font-heading)',
                              fontSize: '1rem',
                              fontWeight: 800,
                              color: 'var(--pub-ink)',
                              lineHeight: 1.3,
                            }}
                          >
                            {formatEventDate(evt.eventDate)}
                          </div>
                        </div>

                        <div>
                          <div
                            className="pub-mono"
                            style={{
                              fontSize: '0.6875rem',
                              fontWeight: 700,
                              color: 'var(--pub-muted)',
                              letterSpacing: '0.1em',
                              textTransform: 'uppercase',
                              marginBottom: '0.3rem',
                            }}
                          >
                            PENYELENGGARA
                          </div>
                          <div
                            style={{
                              fontFamily: 'var(--font-heading)',
                              fontSize: '0.925rem',
                              fontWeight: 700,
                              color: 'var(--pub-ink)',
                              lineHeight: 1.3,
                            }}
                          >
                            {organizerName}
                          </div>
                        </div>
                      </div>

                      {evt.location && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.825rem', color: 'var(--pub-ink-soft)', padding: '0 0.25rem' }}>
                          <MapPin size={14} color="var(--pub-coral)" style={{ flexShrink: 0 }} />
                          <span>{evt.location}</span>
                        </div>
                      )}

                      {/* 4. Bottom Divider + Link Info + Circular Arrow Button */}
                      <div
                        style={{
                          borderTop: '1px solid var(--pub-line-subtle)',
                          paddingTop: '1rem',
                          marginTop: 'auto',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                        }}
                      >
                        <div
                          style={{
                            fontSize: '0.85rem',
                            fontWeight: 500,
                            color: regState.isQuotaFull ? 'var(--pub-coral)' : 'var(--pub-muted)',
                          }}
                        >
                          {regState.maxQuota !== null
                            ? `${totalTeams} / ${regState.maxQuota} tim terdaftar`
                            : totalTeams > 0
                              ? `${totalTeams} tim terdaftar`
                              : 'Lihat Detail & Persyaratan'}
                        </div>

                        <div
                          style={{
                            width: '42px',
                            height: '42px',
                            borderRadius: '50%',
                            backgroundColor: 'var(--pub-navy)',
                            color: '#FFFFFF',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            boxShadow: '0 2px 8px rgba(15, 23, 42, 0.18)',
                            transition: 'all 0.2s ease',
                          }}
                        >
                          <ArrowUpRight size={20} />
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div
              className="pub-card"
              style={{
                textAlign: 'center',
                padding: '4rem 2rem',
                backgroundColor: 'var(--pub-surface)',
              }}
            >
              <h3 className="pub-heading" style={{ fontSize: '1.35rem', color: 'var(--pub-ink)', marginBottom: '0.5rem' }}>
                {events.length === 0 ? 'Belum ada event terdaftar' : 'Tidak ada event yang sesuai pencarian'}
              </h3>
              <p style={{ fontSize: '0.875rem', color: 'var(--pub-muted)', marginBottom: '1.5rem' }}>
                {events.length === 0
                  ? 'Event kompetisi Paskibra resmi akan segera tampil di katalog ini.'
                  : 'Coba sesuaikan kata kunci pencarian atau ubah filter status di atas.'}
              </p>
              {events.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedStatus('ALL');
                  }}
                  className="pub-btn-outline"
                  style={{ fontSize: '0.875rem' }}
                >
                  Reset Semua Filter
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      <style>{`
        .evt-catalog-card-link {
          animation: evtCatalogCardRise 0.52s cubic-bezier(0.22, 1, 0.36, 1) var(--card-delay, 0ms) both;
          transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .evt-catalog-card-link:active {
          transform: scale(0.982);
        }

        @media (hover: hover) and (pointer: fine) {
          .evt-catalog-card-link:hover {
            transform: translateY(-4px);
          }
          .evt-catalog-card-link:active {
            transform: translateY(-1px) scale(0.985);
          }
        }

        @keyframes evtCatalogCardRise {
          0% {
            opacity: 0;
            transform: translateY(16px) scale(0.985);
          }
          100% {
            opacity: 1;
            transform: none;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .evt-catalog-card-link {
            animation: none !important;
            transition: none !important;
          }
        }
      `}</style>
    </div>
  );
}
