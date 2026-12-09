import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Calendar,
  MapPin,
  CheckCircle2,
  AlertCircle,
  FileText,
  ChevronDown,
  ArrowRight,
  ArrowLeft,
  ExternalLink,
  Eye,
  Award,
  Video,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getStoredBanner } from '../../data/publicEvents';
import { DashboardSkeleton } from '../../components/common/Skeleton';
import DocumentPreviewModal from '../../components/common/DocumentPreviewModal';
import { evaluateEventRegistration } from '../../utils/eventRegistration';

const STATUS_META = {
  REGISTRATION_OPEN: { label: 'PENDAFTARAN DIBUKA', className: 'pub-badge-open', canRegister: true },
  DRAFT_SETUP: { label: 'PERSIAPAN / SEGERA DIBUKA', className: 'pub-badge-soon', canRegister: true },
  VALIDATION: { label: 'TAHAP VALIDASI BERKAS', className: 'pub-badge-soon', canRegister: true },
  TECHNICAL_MEETING: { label: 'TECHNICAL MEETING', className: 'pub-badge-soon', canRegister: false },
  SCHEDULING: { label: 'PENJADWALAN TAMPIL', className: 'pub-badge-soon', canRegister: false },
  LIVE: { label: 'SEDANG BERLANGSUNG', className: 'pub-badge-open', canRegister: false },
  SCORING_REVIEW: { label: 'REKAP PENILAIAN', className: 'pub-badge-soon', canRegister: false },
  PUBLISHED: { label: 'HASIL DIPUBLIKASI', className: 'pub-badge-closed', canRegister: false },
  ARCHIVED: { label: 'SELESAI / ARSIP', className: 'pub-badge-closed', canRegister: false },
};

const STANDARD_FAQS = [
  {
    q: 'Bagaimana cara mendaftarkan kontingen sekolah ke event ini?',
    a: 'Masuk atau daftar akun Peserta di portal KOMPAS, lengkapi profil pangkalan beserta daftar anggota pasukan, lalu pilih event ini di katalog dashboard dan unggah berkas persyaratan yang diminta panitia.',
  },
  {
    q: 'Di mana saya bisa melihat ketentuan lengkap dan Petunjuk Teknis (Juknis)?',
    a: 'Anda dapat langsung membaca file Juknis resmi melalui tombol "Lihat Juknis Resmi" di halaman ini tanpa perlu mengunduh file terlebih dahulu, serta melihat daftar persyaratan berkas di tab Persyaratan Berkas.',
  },
  {
    q: 'Bagaimana transparansi penilaian dan evaluasi dewan juri?',
    a: 'Dewan juri menginput nilai digital langsung per kriteria dan merekam catatan evaluasi suara (AI Voice Note) yang dikirim ke dashboard kontingen. Rekap nilai resmi terbuka setelah Admin Panitia mempublikasikan hasil akhir.',
  },
];

function formatDate(dateVal, includeTime = false) {
  if (!dateVal) return 'Jadwal menyusul';
  try {
    const opts = includeTime
      ? { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }
      : { day: 'numeric', month: 'long', year: 'numeric' };
    const formatted = new Date(dateVal).toLocaleDateString('id-ID', opts);
    return includeTime ? `${formatted} WIB` : formatted;
  } catch {
    return String(dateVal);
  }
}

export default function EventDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('about');
  const [openFaqIndex, setOpenFaqIndex] = useState(0);
  const [previewDoc, setPreviewDoc] = useState(null);

  const fetchEventDetail = async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/events/${encodeURIComponent(id)}`);
      const data = await res.json();
      if (!res.ok || !data.success || !data.event) {
        throw new Error(data.message || 'Event tidak ditemukan.');
      }
      setEvent(data.event);
    } catch (err) {
      setError(err.message || 'Gagal memuat detail event.');
      setEvent(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEventDetail();
  }, [id]);

  const groupedCriteria = useMemo(() => {
    const list = Array.isArray(event?.criteria) ? event.criteria : [];
    const groups = {};
    for (const item of list) {
      const cat = item.category || 'PBB';
      if (!groups[cat]) groups[cat] = [];
      groups[cat].push(item);
    }
    return Object.entries(groups);
  }, [event?.criteria]);

  if (loading) {
    return (
      <section style={{ padding: '3rem 0 5rem', backgroundColor: 'var(--pub-canvas)' }}>
        <div className="pub-container">
          <DashboardSkeleton maxWidth="100%" />
        </div>
      </section>
    );
  }

  if (error || !event) {
    return (
      <section style={{ padding: '5rem 0', backgroundColor: 'var(--pub-canvas)' }}>
        <div className="pub-container" style={{ maxWidth: '640px', textAlign: 'center' }}>
          <div className="pub-card" style={{ padding: '3.5rem 2rem', backgroundColor: 'var(--pub-surface)' }}>
            <AlertCircle size={38} color="var(--pub-coral)" style={{ marginBottom: '1rem' }} />
            <h1 className="pub-heading" style={{ fontSize: '1.65rem', color: 'var(--pub-ink)', marginBottom: '0.6rem' }}>
              Event Tidak Ditemukan
            </h1>
            <p style={{ fontSize: '0.925rem', color: 'var(--pub-muted)', marginBottom: '1.75rem' }}>
              {error || 'Event yang Anda cari mungkin telah dihapus atau tautannya tidak valid.'}
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <Link to="/event" className="pub-btn-coral" style={{ padding: '0.7rem 1.4rem' }}>
                <ArrowLeft size={16} />
                <span>Kembali ke Katalog Event</span>
              </Link>
              <button
                type="button"
                onClick={fetchEventDetail}
                className="pub-btn-outline"
                style={{ padding: '0.7rem 1.25rem', display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}
              >
                <RefreshCw size={15} />
                <span>Muat Ulang</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const statusInfo = STATUS_META[event.status] || {
    label: event.status || 'AKTIF',
    className: 'pub-badge-open',
    canRegister: true,
  };
  const bannerUrl =
    event.bannerUrl ||
    (event.slug ? getStoredBanner(event.slug) : null) ||
    (event.id ? getStoredBanner(event.id) : null);
  const totalTeams = event.totalParticipantsCount ?? event._count?.participants ?? 0;
  const validatedTeams = event.validatedParticipantsCount ?? 0;
  const validationProgress = totalTeams > 0 ? Math.min(100, Math.round((validatedTeams / totalTeams) * 100)) : 0;
  const docRequirements = Array.isArray(event.documentRequirements) ? event.documentRequirements : [];
  const timelineList = Array.isArray(event.timeline) ? event.timeline : [];
  const judgesList = Array.isArray(event.judges) ? event.judges : [];
  const criteriaList = Array.isArray(event.criteria) ? event.criteria : [];
  const categoriesLabel =
    Array.isArray(event.categories) && event.categories.length > 0
      ? event.categories.join(' · ')
      : 'Kompetisi Paskibra Resmi';
  const registerTarget = user ? '/dashboard' : '/login';
  const hasJuknis = Boolean(event.juknisUrl);
  const regState = evaluateEventRegistration(event);
  const canOpenRegister = statusInfo.canRegister && !regState.isRegistrationClosed;
  const heroBadgeLabel = regState.isQuotaFull
    ? 'KUOTA PENUH'
    : regState.isDeadlinePassed
      ? 'BATAS PENDAFTARAN BERAKHIR'
      : statusInfo.label;
  const heroBadgeClass =
    regState.isQuotaFull || regState.isDeadlinePassed
      ? 'pub-badge-closed'
      : statusInfo.className;

  const openJuknisPreview = () => {
    if (!event.juknisUrl) return;
    setPreviewDoc({
      url: event.juknisUrl,
      fileName: event.juknisName || `Juknis_${event.slug || 'event'}.pdf`,
      title: `Petunjuk Teknis (Juknis) — ${event.name}`,
    });
  };

  return (
    <div className="evt-detail-page" style={{ display: 'flex', flexDirection: 'column' }}>
      {/* Breadcrumb & Navigation */}
      <section className="evt-detail-enter evt-detail-delay-1" style={{ backgroundColor: 'var(--pub-canvas)', padding: '1.25rem 0', borderBottom: '1px solid var(--pub-line)' }}>
        <div className="pub-container">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8125rem', color: 'var(--pub-muted)', flexWrap: 'wrap' }}>
            <Link to="/" style={{ color: 'var(--pub-muted)', textDecoration: 'none' }}>Beranda</Link>
            <span>/</span>
            <Link to="/event" style={{ color: 'var(--pub-muted)', textDecoration: 'none' }}>Event</Link>
            <span>/</span>
            <span style={{ color: 'var(--pub-ink)', fontWeight: 600 }}>{event.name}</span>
          </div>
        </div>
      </section>

      {/* Event Hero Header */}
      <section className="evt-detail-enter evt-detail-delay-2" style={{ padding: '3.5rem 0', backgroundColor: 'var(--pub-surface)', borderBottom: '1px solid var(--pub-line)' }}>
        <div className="pub-container">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(285px, 1fr))',
              gap: '2.5rem',
              alignItems: 'center',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
                <span className={heroBadgeClass}>● {heroBadgeLabel}</span>
                <span style={{ fontSize: '0.8125rem', color: 'var(--pub-coral)', fontWeight: 600, fontFamily: 'var(--font-mono)' }}>
                  {categoriesLabel}
                </span>
              </div>

              <h1 className="pub-heading" style={{ fontSize: 'clamp(2rem, 3.8vw, 2.75rem)', color: 'var(--pub-ink)', lineHeight: 1.2, marginBottom: '0.75rem' }}>
                {event.name}
              </h1>

              <div style={{ fontSize: '0.9375rem', color: 'var(--pub-ink-soft)', marginBottom: '1.5rem' }}>
                Diselenggarakan oleh: <strong>{event.organizer || 'Panitia Pelaksana KOMPAS'}</strong>
              </div>

              {/* Event Metadata Strip */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                  gap: '1rem',
                  padding: '1.25rem',
                  backgroundColor: 'var(--pub-canvas)',
                  borderRadius: '12px',
                  border: '1px solid var(--pub-line)',
                  marginBottom: '2rem',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.6875rem', color: 'var(--pub-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Tanggal Lomba</div>
                  <div style={{ fontSize: '0.9375rem', fontWeight: 700, color: 'var(--pub-ink)', marginTop: '0.15rem' }}>
                    {formatDate(event.eventDate)}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.6875rem', color: 'var(--pub-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Lokasi / Venue</div>
                  <div style={{ fontSize: '0.9375rem', fontWeight: 700, color: 'var(--pub-ink)', marginTop: '0.15rem' }}>
                    {event.location || 'Lokasi menyusul'}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.6875rem', color: 'var(--pub-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Kontingen & Kuota</div>
                  <div style={{ fontSize: '0.9375rem', fontWeight: 700, color: 'var(--pub-coral)', marginTop: '0.15rem' }}>
                    {regState.maxQuota !== null
                      ? `${totalTeams} / ${regState.maxQuota} Tim ${regState.isQuotaFull ? '(Penuh)' : `(Sisa ${regState.remainingSlots})`}`
                      : `${totalTeams} Tim (${validatedTeams} Tervalidasi)`}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.6875rem', color: 'var(--pub-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                    {regState.deadlineLabel ? 'Batas Pendaftaran' : 'Sistem Penjurian'}
                  </div>
                  <div style={{ fontSize: '0.9375rem', fontWeight: 700, color: regState.isDeadlinePassed ? '#DC2626' : 'var(--pub-teal)', marginTop: '0.15rem' }}>
                    {regState.deadlineLabel
                      ? `${regState.deadlineLabel} ${regState.isDeadlinePassed ? '(Berakhir)' : '· 23:59 WIB'}`
                      : criteriaList.length > 0
                        ? `${criteriaList.length} Kriteria + AI Voice`
                        : 'Digital Real-Time'}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem' }}>
                {canOpenRegister ? (
                  <Link to={registerTarget} className="pub-btn-coral" style={{ padding: '0.75rem 1.6rem' }}>
                    <span>{user ? 'Buka Portal Pendaftaran' : 'Daftarkan Kontingen Tim'}</span>
                    <ArrowRight size={16} />
                  </Link>
                ) : (
                  <button
                    type="button"
                    disabled
                    style={{
                      padding: '0.75rem 1.5rem',
                      borderRadius: 'var(--pub-radius-pill)',
                      border: '1px solid var(--pub-line)',
                      backgroundColor: '#E2E8F0',
                      color: '#64748B',
                      fontFamily: 'var(--font-heading)',
                      fontSize: '0.9rem',
                      fontWeight: 700,
                      cursor: 'not-allowed',
                    }}
                  >
                    {regState.closeButtonText || 'Pendaftaran Ditutup'}
                  </button>
                )}
                {hasJuknis ? (
                  <button
                    type="button"
                    onClick={openJuknisPreview}
                    className="pub-btn-outline"
                    style={{ padding: '0.75rem 1.4rem' }}
                  >
                    <Eye size={15} />
                    <span>Lihat Juknis Resmi</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('requirements');
                      document.getElementById('detail-tabs-section')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="pub-btn-outline"
                    style={{ padding: '0.75rem 1.4rem' }}
                  >
                    <FileText size={15} />
                    <span>Lihat Persyaratan Berkas</span>
                  </button>
                )}
              </div>
            </div>

            {/* Right Column: Banner + Quick Summary Card */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {bannerUrl && (
                <div
                  style={{
                    borderRadius: '18px',
                    overflow: 'hidden',
                    height: '200px',
                    border: '1px solid var(--pub-line)',
                    backgroundColor: 'var(--pub-navy)',
                  }}
                >
                  <img
                    src={bannerUrl}
                    alt={event.name}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    onError={(e) => {
                      e.currentTarget.parentElement.style.display = 'none';
                    }}
                  />
                </div>
              )}

              <div
                className="pub-card"
                style={{
                  backgroundColor: 'var(--pub-canvas)',
                  border: '1px solid var(--pub-line)',
                  padding: '1.75rem',
                }}
              >
                <div style={{ fontFamily: 'var(--font-heading)', fontSize: '1.05rem', fontWeight: 700, color: 'var(--pub-ink)', marginBottom: '0.6rem' }}>
                  Ringkasan Operasional Event
                </div>
                <div style={{ fontSize: '0.85rem', color: 'var(--pub-ink-soft)', marginBottom: '1rem' }}>
                  {totalTeams > 0
                    ? `${validatedTeams} dari ${totalTeams} kontingen terdaftar telah terverifikasi oleh Admin Panitia.`
                    : 'Pendaftaran terbuka bagi kontingen sekolah melalui portal Peserta KOMPAS.'}
                </div>

                {/* Validation progress bar */}
                <div style={{ height: '8px', backgroundColor: 'var(--pub-sand)', borderRadius: '999px', overflow: 'hidden', marginBottom: '1.35rem' }}>
                  <div
                    style={{
                      height: '100%',
                      width: `${validationProgress}%`,
                      backgroundColor: 'var(--pub-coral)',
                      borderRadius: '999px',
                      transition: 'width 0.3s ease',
                    }}
                  />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', fontSize: '0.8125rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
                    <span style={{ color: 'var(--pub-muted)' }}>Kode Event:</span>
                    <strong style={{ fontFamily: 'var(--font-mono)', textTransform: 'uppercase' }}>{event.slug}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', alignItems: 'center' }}>
                    <span style={{ color: 'var(--pub-muted)' }}>Petunjuk Teknis (Juknis):</span>
                    {hasJuknis ? (
                      <button
                        type="button"
                        onClick={openJuknisPreview}
                        style={{
                          background: 'none',
                          border: 'none',
                          padding: 0,
                          color: 'var(--pub-coral)',
                          fontWeight: 700,
                          fontSize: '0.8125rem',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.3rem',
                          textDecoration: 'underline',
                        }}
                      >
                        <Eye size={13} />
                        <span>Lihat Langsung</span>
                      </button>
                    ) : (
                      <strong style={{ color: 'var(--pub-muted)' }}>Belum diunggah</strong>
                    )}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
                    <span style={{ color: 'var(--pub-muted)' }}>Dewan Juri Terdaftar:</span>
                    <strong style={{ color: 'var(--pub-teal)' }}>
                      {judgesList.length > 0 ? `${judgesList.length} Juri Resmi` : 'Segera diumumkan'}
                    </strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
                    <span style={{ color: 'var(--pub-muted)' }}>Persyaratan Berkas:</span>
                    <strong>{docRequirements.length > 0 ? `${docRequirements.length} Dokumen` : 'Standar Pendaftaran'}</strong>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Tabs Navigation */}
      <section id="detail-tabs-section" className="evt-detail-enter evt-detail-delay-3" style={{ backgroundColor: 'var(--pub-canvas)', padding: '4rem 0 6rem' }}>
        <div className="pub-container" style={{ maxWidth: '960px' }}>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.5rem',
              marginBottom: '2rem',
              borderBottom: '1px solid var(--pub-line)',
              paddingBottom: '0.75rem',
            }}
          >
            {[
              { id: 'about', label: 'Tentang & Dewan Juri' },
              { id: 'requirements', label: `Persyaratan Berkas (${docRequirements.length})` },
              { id: 'timeline', label: 'Linimasa & TM' },
              { id: 'criteria', label: `Kriteria Nilai (${criteriaList.length})` },
              { id: 'faq', label: 'FAQ Event' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                style={{
                  fontFamily: 'var(--font-heading)',
                  fontSize: '0.9rem',
                  fontWeight: 600,
                  padding: '0.6rem 1.2rem',
                  borderRadius: 'var(--pub-radius-pill)',
                  border: activeTab === tab.id ? '1px solid var(--pub-coral)' : '1px solid transparent',
                  backgroundColor: activeTab === tab.id ? 'var(--pub-surface)' : 'transparent',
                  color: activeTab === tab.id ? 'var(--pub-coral)' : 'var(--pub-ink-soft)',
                  cursor: 'pointer',
                  boxShadow: activeTab === tab.id ? 'var(--shadow-sm)' : 'none',
                  transition: 'all 0.15s ease',
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab 1: About & Judges */}
          {activeTab === 'about' && (
            <div className="pub-card pub-animate-fade" style={{ backgroundColor: 'var(--pub-surface)', padding: '2.5rem' }}>
              <h3 className="pub-heading" style={{ fontSize: '1.4rem', color: 'var(--pub-ink)', marginBottom: '1rem' }}>
                Deskripsi Lomba
              </h3>
              <p style={{ fontSize: '0.95rem', color: 'var(--pub-ink-soft)', lineHeight: 1.7, marginBottom: '2rem', whiteSpace: 'pre-line' }}>
                {event.description || 'Kompetisi Paskibra resmi yang dikelola terpusat menggunakan platform KOMPAS dengan penjurian digital yang objektif dan transparan.'}
              </p>

              {/* Dokumen Petunjuk Teknis (Juknis) Resmi — Langsung Baca Tanpa Unduh */}
              <div
                style={{
                  padding: '1.25rem 1.4rem',
                  borderRadius: '14px',
                  backgroundColor: 'var(--pub-canvas)',
                  border: '1px solid var(--pub-line)',
                  marginBottom: '2rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '1rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', minWidth: 0, flex: '1 1 260px' }}>
                  <div
                    style={{
                      width: '42px',
                      height: '42px',
                      borderRadius: '10px',
                      backgroundColor: hasJuknis ? 'rgba(201, 75, 60, 0.12)' : '#E2E8F0',
                      color: hasJuknis ? 'var(--pub-coral)' : '#64748B',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <FileText size={20} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontFamily: 'var(--font-heading)', fontSize: '0.975rem', fontWeight: 700, color: 'var(--pub-ink)' }}>
                      Petunjuk Teknis (Juknis) Resmi
                    </div>
                    <div style={{ fontSize: '0.8125rem', color: 'var(--pub-muted)', marginTop: '0.15rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {hasJuknis
                        ? event.juknisName || 'File Juknis tersedia — klik untuk membaca langsung tanpa mengunduh'
                        : 'Panitia pelaksana belum mengunggah file Juknis untuk event ini.'}
                    </div>
                  </div>
                </div>

                {hasJuknis && (
                  <button
                    type="button"
                    onClick={openJuknisPreview}
                    className="pub-btn-coral"
                    style={{ padding: '0.6rem 1.2rem', fontSize: '0.84rem' }}
                  >
                    <Eye size={15} />
                    <span>Baca Juknis Langsung</span>
                  </button>
                )}
              </div>

              <h4 className="pub-heading" style={{ fontSize: '1.15rem', color: 'var(--pub-ink)', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <MapPin size={17} color="var(--pub-coral)" />
                <span>Lokasi Pelaksanaan</span>
              </h4>
              <p style={{ fontSize: '0.9rem', color: 'var(--pub-ink-soft)', lineHeight: 1.6, marginBottom: judgesList.length > 0 ? '2rem' : 0 }}>
                {event.location || 'Lokasi pelaksanaan akan diinformasikan oleh panitia.'}
              </p>

              {/* Dewan Juri */}
              {judgesList.length > 0 && (
                <div>
                  <h4 className="pub-heading" style={{ fontSize: '1.15rem', color: 'var(--pub-ink)', marginBottom: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <Award size={17} color="var(--pub-teal)" />
                    <span>Dewan Juri Resmi</span>
                  </h4>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.85rem' }}>
                    {judgesList.map((j) => (
                      <div
                        key={j.id}
                        style={{
                          padding: '1rem 1.15rem',
                          borderRadius: '10px',
                          backgroundColor: 'var(--pub-canvas)',
                          border: '1px solid var(--pub-line)',
                        }}
                      >
                        <div style={{ fontWeight: 700, fontSize: '0.925rem', color: 'var(--pub-ink)' }}>{j.name}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--pub-coral)', fontWeight: 600, marginTop: '0.15rem' }}>{j.role}</div>
                        <div style={{ fontSize: '0.775rem', color: 'var(--pub-muted)', marginTop: '0.2rem' }}>{j.institution}</div>
                        {Array.isArray(j.specialties) && j.specialties.length > 0 && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginTop: '0.5rem' }}>
                            {j.specialties.map((sp) => (
                              <span
                                key={sp}
                                style={{
                                  fontSize: '0.68rem',
                                  fontWeight: 700,
                                  padding: '0.15rem 0.45rem',
                                  borderRadius: '6px',
                                  backgroundColor: 'var(--pub-teal-light)',
                                  color: 'var(--pub-teal)',
                                }}
                              >
                                {sp}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Tab 2: Document Requirements */}
          {activeTab === 'requirements' && (
            <div id="dokumen-resmi" className="pub-card pub-animate-fade" style={{ backgroundColor: 'var(--pub-surface)', padding: '2.5rem' }}>
              <h3 className="pub-heading" style={{ fontSize: '1.4rem', color: 'var(--pub-ink)', marginBottom: '0.5rem' }}>
                Persyaratan & Berkas Pendaftaran
              </h3>
              <p style={{ fontSize: '0.875rem', color: 'var(--pub-muted)', marginBottom: '1.75rem' }}>
                Daftar berkas berikut dikonfigurasi langsung oleh Admin Panitia untuk diunggah melalui portal Peserta:
              </p>

              {docRequirements.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.75rem' }}>
                  {docRequirements.map((req, idx) => (
                    <div
                      key={req.id || idx}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '1rem',
                        padding: '1.25rem',
                        borderRadius: '12px',
                        backgroundColor: 'var(--pub-canvas)',
                        border: '1px solid var(--pub-line)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.85rem', flex: '1 1 280px' }}>
                        <CheckCircle2 size={19} color={req.isRequired ? 'var(--pub-coral)' : 'var(--pub-teal)'} style={{ flexShrink: 0, marginTop: '2px' }} />
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                            <span style={{ fontFamily: 'var(--font-heading)', fontSize: '0.95rem', fontWeight: 700, color: 'var(--pub-ink)' }}>
                              {req.title}
                            </span>
                            <span
                              style={{
                                fontSize: '0.68rem',
                                fontWeight: 700,
                                padding: '0.15rem 0.5rem',
                                borderRadius: '999px',
                                backgroundColor: req.isRequired ? '#FEE2E2' : '#E2E8F0',
                                color: req.isRequired ? '#B91C1C' : '#475569',
                              }}
                            >
                              {req.isRequired ? 'WAJIB' : 'OPSIONAL'}
                            </span>
                          </div>
                          {req.description && (
                            <p style={{ fontSize: '0.84rem', color: 'var(--pub-ink-soft)', margin: '0.3rem 0 0.35rem 0', lineHeight: 1.5 }}>
                              {req.description}
                            </p>
                          )}
                          <div style={{ fontSize: '0.75rem', color: 'var(--pub-muted)' }}>
                            Format: {req.allowedFormats || 'PDF, JPG, PNG'} · Maks. {req.maxSizeMb || 10} MB
                          </div>
                        </div>
                      </div>

                      {req.templateUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewDoc({
                              url: req.templateUrl,
                              fileName: req.templateName || req.title,
                              title: `Template — ${req.title}`,
                            })
                          }
                          className="pub-btn-outline"
                          style={{ fontSize: '0.8rem', padding: '0.45rem 0.95rem' }}
                        >
                          <Eye size={14} />
                          <span>Lihat Template</span>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div
                  style={{
                    padding: '1.75rem',
                    borderRadius: '10px',
                    backgroundColor: 'var(--pub-canvas)',
                    border: '1px dashed var(--pub-line)',
                    textAlign: 'center',
                    color: 'var(--pub-muted)',
                    fontSize: '0.9rem',
                    marginBottom: '1.75rem',
                  }}
                >
                  Admin Panitia belum menambahkan daftar persyaratan berkas khusus untuk event ini.
                </div>
              )}

              <div
                style={{
                  padding: '1.25rem',
                  backgroundColor: 'var(--pub-sand)',
                  borderRadius: '8px',
                  border: '1px solid #D6CEC3',
                  fontSize: '0.875rem',
                  color: 'var(--pub-ink)',
                }}
              >
                <strong>Ketentuan Unggah Berkas:</strong> Unggah seluruh dokumen langsung melalui dashboard Peserta sebelum penutupan pendaftaran agar dapat segera diverifikasi oleh Admin Panitia.
              </div>
            </div>
          )}

          {/* Tab 3: Timeline & TM */}
          {activeTab === 'timeline' && (
            <div className="pub-card pub-animate-fade" style={{ backgroundColor: 'var(--pub-surface)', padding: '2.5rem' }}>
              <h3 className="pub-heading" style={{ fontSize: '1.4rem', color: 'var(--pub-ink)', marginBottom: '1.5rem' }}>
                Agenda & Linimasa Kompetisi
              </h3>

              {/* Technical Meeting Highlight if configured */}
              {event.technicalMeeting && (
                <div
                  style={{
                    padding: '1.25rem 1.5rem',
                    borderRadius: '12px',
                    backgroundColor: 'var(--pub-canvas)',
                    border: '1px solid var(--pub-line)',
                    marginBottom: '1.75rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '1rem',
                  }}
                >
                  <div>
                    <div className="pub-mono" style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--pub-coral)', marginBottom: '0.25rem' }}>
                      TECHNICAL MEETING (TM)
                    </div>
                    <div style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--pub-ink)', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                      <Calendar size={16} color="var(--pub-coral)" />
                      <span>{formatDate(event.technicalMeeting.meetingDate, true)}</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                    {event.technicalMeeting.isPublished && event.technicalMeeting.zoomUrl && (
                      <a
                        href={event.technicalMeeting.zoomUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="pub-btn-coral"
                        style={{ fontSize: '0.8rem', padding: '0.5rem 1rem' }}
                      >
                        <Video size={14} />
                        <span>Tautan TM Daring</span>
                      </a>
                    )}
                    {event.technicalMeeting.isPublished && event.technicalMeeting.notulenUrl && (
                      <a
                        href={event.technicalMeeting.notulenUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="pub-btn-outline"
                        style={{ fontSize: '0.8rem', padding: '0.5rem 1rem' }}
                      >
                        <ExternalLink size={14} />
                        <span>Notulen TM</span>
                      </a>
                    )}
                  </div>
                </div>
              )}

              {timelineList.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  {timelineList.map((item, idx) => (
                    <div key={item.id || idx} style={{ display: 'flex', gap: '1.25rem' }}>
                      <div
                        className="pub-mono"
                        style={{
                          width: '140px',
                          flexShrink: 0,
                          fontSize: '0.8125rem',
                          fontWeight: 700,
                          color: 'var(--pub-coral)',
                          paddingTop: '2px',
                        }}
                      >
                        {item.date || `Tahap ${idx + 1}`}
                      </div>
                      <div style={{ borderLeft: '2px solid var(--pub-line)', paddingLeft: '1.25rem', paddingBottom: '0.5rem' }}>
                        <div style={{ fontFamily: 'var(--font-heading)', fontSize: '1rem', fontWeight: 700, color: 'var(--pub-ink)' }}>
                          {item.title}
                        </div>
                        {(item.description || item.desc) && (
                          <div style={{ fontSize: '0.85rem', color: 'var(--pub-ink-soft)', marginTop: '0.2rem', lineHeight: 1.55 }}>
                            {item.description || item.desc}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ display: 'flex', gap: '1.25rem' }}>
                  <div className="pub-mono" style={{ width: '140px', flexShrink: 0, fontSize: '0.8125rem', fontWeight: 700, color: 'var(--pub-coral)' }}>
                    {formatDate(event.eventDate)}
                  </div>
                  <div style={{ borderLeft: '2px solid var(--pub-line)', paddingLeft: '1.25rem' }}>
                    <div style={{ fontFamily: 'var(--font-heading)', fontSize: '1rem', fontWeight: 700, color: 'var(--pub-ink)' }}>
                      Hari H Pelaksanaan {event.name}
                    </div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--pub-ink-soft)', marginTop: '0.2rem' }}>
                      Bertempat di {event.location || 'Lokasi yang ditetapkan panitia'}. Rincian tahapan tambahan akan diperbarui oleh panitia pelaksana.
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Tab 4: Criteria */}
          {activeTab === 'criteria' && (
            <div className="pub-card pub-animate-fade" style={{ backgroundColor: 'var(--pub-surface)', padding: '2.5rem' }}>
              <h3 className="pub-heading" style={{ fontSize: '1.4rem', color: 'var(--pub-ink)', marginBottom: '0.5rem' }}>
                Kriteria & Rubrik Penilaian
              </h3>
              <p style={{ fontSize: '0.875rem', color: 'var(--pub-muted)', marginBottom: '1.75rem' }}>
                Daftar aspek penilaian yang digunakan Dewan Juri pada event ini:
              </p>

              {groupedCriteria.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  {groupedCriteria.map(([categoryName, items]) => (
                    <div key={categoryName}>
                      <div
                        className="pub-mono"
                        style={{
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          color: 'var(--pub-coral)',
                          letterSpacing: '0.08em',
                          textTransform: 'uppercase',
                          marginBottom: '0.65rem',
                        }}
                      >
                        {categoryName} ({items.length} Aspek)
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0.75rem' }}>
                        {items.map((crit) => (
                          <div
                            key={crit.id}
                            style={{
                              padding: '0.95rem 1.1rem',
                              borderRadius: '10px',
                              backgroundColor: 'var(--pub-canvas)',
                              border: '1px solid var(--pub-line)',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: '0.75rem',
                            }}
                          >
                            <div>
                              <div style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--pub-ink)' }}>
                                {crit.name}
                              </div>
                              {crit.description && (
                                <div style={{ fontSize: '0.775rem', color: 'var(--pub-muted)', marginTop: '0.15rem' }}>
                                  {crit.description}
                                </div>
                              )}
                            </div>
                            <span
                              className="pub-mono"
                              style={{
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                color: 'var(--pub-teal)',
                                backgroundColor: 'var(--pub-teal-light)',
                                padding: '0.2rem 0.55rem',
                                borderRadius: '6px',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {crit.minScore}–{crit.maxScore}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ color: 'var(--pub-muted)', fontSize: '0.9rem' }}>
                  Kriteria penilaian sedang disusun oleh Admin Panitia dan akan tampil otomatis setelah dikonfigurasi.
                </p>
              )}
            </div>
          )}

          {/* Tab 5: FAQ */}
          {activeTab === 'faq' && (
            <div className="pub-card pub-animate-fade" style={{ backgroundColor: 'var(--pub-surface)', padding: '2.5rem' }}>
              <h3 className="pub-heading" style={{ fontSize: '1.4rem', color: 'var(--pub-ink)', marginBottom: '1.5rem' }}>
                Pertanyaan Umum Seputar Kompetisi
              </h3>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {STANDARD_FAQS.map((faq, idx) => {
                  const isOpen = openFaqIndex === idx;
                  return (
                    <div
                      key={idx}
                      style={{
                        backgroundColor: 'var(--pub-canvas)',
                        borderRadius: '10px',
                        border: '1px solid var(--pub-line)',
                        padding: '1.25rem',
                        cursor: 'pointer',
                      }}
                      onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
                        <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 700, fontSize: '0.95rem', color: 'var(--pub-ink)' }}>
                          {faq.q}
                        </div>
                        <ChevronDown
                          size={18}
                          color="var(--pub-coral)"
                          style={{ transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s ease', flexShrink: 0 }}
                        />
                      </div>
                      {isOpen && (
                        <div style={{ marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid var(--pub-line)', fontSize: '0.875rem', color: 'var(--pub-ink-soft)', lineHeight: 1.6 }}>
                          {faq.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      <DocumentPreviewModal
        isOpen={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        url={previewDoc?.url || ''}
        fileName={previewDoc?.fileName || ''}
        title={previewDoc?.title || ''}
      />

      <style>{`
        .evt-detail-enter {
          animation: evtDetailGlide 0.56s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .evt-detail-delay-1 { animation-delay: 0ms; }
        .evt-detail-delay-2 { animation-delay: 65ms; }
        .evt-detail-delay-3 { animation-delay: 135ms; }

        @keyframes evtDetailGlide {
          0% {
            opacity: 0;
            transform: translateY(14px);
          }
          100% {
            opacity: 1;
            transform: none;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .evt-detail-enter {
            animation: none !important;
          }
        }
      `}</style>
    </div>
  );
}
