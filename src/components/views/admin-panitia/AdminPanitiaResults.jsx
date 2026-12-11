import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { RefreshCw, Download, X, Search, Sliders, AlertTriangle } from 'lucide-react';
import { TableSkeleton } from '../../common/Skeleton';
import ExpandableAiSummary from '../../common/ExpandableAiSummary';
import { PenaltyConfigModal, ParticipantPenaltyModal } from './AdminPanitiaPenaltyModals';

function formatDateTimeId(val) {
  if (!val) return '-';
  try {
    return (
      new Date(val).toLocaleString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }) + ' WIB'
    );
  } catch {
    return String(val);
  }
}

function getRankBadgeStyle(rank) {
  if (rank === 1) return { bg: '#FEF3C7', color: '#92400E', border: '#FDE68A' };
  if (rank === 2) return { bg: '#E2E8F0', color: '#334155', border: '#CBD5E1' };
  if (rank === 3) return { bg: '#FFEDD5', color: '#C2410C', border: '#FED7AA' };
  if (rank && rank <= 6) return { bg: '#EFF6FF', color: '#1D4ED8', border: '#BFDBFE' };
  if (rank) return { bg: '#F8FAFC', color: '#475569', border: '#E2E8F0' };
  return { bg: '#F1F5F9', color: '#64748B', border: '#E2E8F0' };
}

export default function AdminPanitiaResults({ currentEvent, onPublishChanged }) {
  const eventId = currentEvent?.id || currentEvent?.slug || '';

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);

  const [resultsData, setResultsData] = useState(null);
  const [activeCategory, setActiveCategory] = useState('OVERALL');
  const [selectedLevel, setSelectedLevel] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [penaltyTeam, setPenaltyTeam] = useState(null);
  const [showPenaltyConfigModal, setShowPenaltyConfigModal] = useState(false);

  const fetchResults = useCallback(
    async ({ silent = false } = {}) => {
      if (!eventId) {
        setLoading(false);
        return;
      }
      if (!silent) setLoading(true);
      else setRefreshing(true);
      setError('');
      try {
        const res = await fetch(
          `/api/panitia/results?eventId=${encodeURIComponent(eventId)}`,
          { credentials: 'include' }
        );
        const json = await res.json();
        if (!res.ok || !json.success) {
          throw new Error(json.message || 'Gagal memuat rekap nilai event.');
        }
        setResultsData(json);
      } catch (err) {
        setError(err.message || 'Gagal terhubung ke server.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [eventId]
  );

  useEffect(() => {
    setActiveCategory('OVERALL');
    setSelectedLevel('ALL');
    setSelectedTeam(null);
    setPenaltyTeam(null);
    setShowPenaltyConfigModal(false);
    fetchResults({ silent: false });
  }, [fetchResults]);

  const handleSavePenaltyConfig = async (configPayload) => {
    try {
      const res = await fetch('/api/panitia/results/penalty', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          eventId,
          type: 'EVENT_CONFIG',
          config: configPayload,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || 'Gagal menyimpan pengaturan penalti event.');
      }
      if (json.results) setResultsData(json.results);
      setShowPenaltyConfigModal(false);
      showToast('success', json.message || 'Pengaturan penalti event berhasil disimpan.');
    } catch (err) {
      showToast('error', err.message || 'Gagal menyimpan aturan penalti.');
    }
  };

  const handleSaveParticipantPenalty = async (participantId, penaltyPayload) => {
    try {
      const res = await fetch('/api/panitia/results/penalty', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          eventId,
          type: 'PARTICIPANT_PENALTY',
          participantId,
          penalty: penaltyPayload,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || 'Gagal menyimpan penalti kontingen.');
      }
      if (json.results) setResultsData(json.results);
      setPenaltyTeam(null);
      showToast('success', json.message || 'Penalti kontingen berhasil diperbarui.');
    } catch (err) {
      showToast('error', err.message || 'Gagal menyimpan penalti kontingen.');
    }
  };

  const showToast = (type, text) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 5000);
  };

  const handleTogglePublish = async () => {
    if (!eventId || !resultsData?.event) return;
    const currentlyPublished = Boolean(resultsData.event.isPublished);
    const nextPublished = !currentlyPublished;

    const confirmMsg = nextPublished
      ? `Publikasikan hasil resmi "${resultsData.event.name}" ke seluruh peserta?\n\nSkor akhir, rincian aba-aba, dan klasemen akan langsung terbuka di akun peserta dan notifikasi akan dikirim.`
      : `Tarik kembali publikasi hasil "${resultsData.event.name}" ke mode draft?\n\nSkor & klasemen akan kembali disembunyikan dari akun peserta (catatan VN & evaluasi AI tetap dapat diakses).`;

    if (!window.confirm(confirmMsg)) return;

    setPublishing(true);
    try {
      const res = await fetch('/api/panitia/results/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          eventId,
          resultsPublished: nextPublished,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || 'Gagal memperbarui status publikasi.');
      }
      showToast('success', json.message);
      await fetchResults({ silent: true });
      if (onPublishChanged) onPublishChanged();
    } catch (err) {
      showToast('error', err.message || 'Gagal memproses publikasi hasil.');
    } finally {
      setPublishing(false);
    }
  };

  const categories = useMemo(
    () => (Array.isArray(resultsData?.categories) ? resultsData.categories : []),
    [resultsData?.categories]
  );

  const awardCategories = useMemo(
    () =>
      Array.isArray(resultsData?.awardCategories) && resultsData.awardCategories.length > 0
        ? resultsData.awardCategories
        : categories,
    [resultsData?.awardCategories, categories]
  );

  // Daftar jenjang/kategori peserta unik (misal: SMA/SMK/MA, SMP/MTs, SD/MI)
  const availableLevels = useMemo(() => {
    const list = Array.isArray(resultsData?.participants) ? resultsData.participants : [];
    return [...new Set(list.map((p) => p.category).filter(Boolean))];
  }, [resultsData?.participants]);

  // Daftar tim yang diurutkan sesuai filter jenjang & tab kategori (Juara Umum vs Best Category)
  const displayedRows = useMemo(() => {
    const rawList = Array.isArray(resultsData?.participants) ? resultsData.participants : [];
    const levelFiltered =
      selectedLevel === 'ALL'
        ? rawList
        : rawList.filter((r) => r.category === selectedLevel);
    const q = searchQuery.trim().toLowerCase();

    const sorted =
      activeCategory === 'OVERALL'
        ? [...levelFiltered]
            .sort((a, b) => {
              if (a.hasScores !== b.hasScores) return a.hasScores ? -1 : 1;
              if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
              return (a.queueNumber ?? 999) - (b.queueNumber ?? 999);
            })
            .map((row, idx) => {
              const rankInView = row.hasScores ? idx + 1 : null;
              return {
                ...row,
                viewRank: rankInView,
                viewPredicate:
                  selectedLevel === 'ALL'
                    ? row.predicateTitle
                    : rankInView
                    ? `PERINGKAT ${rankInView} (${selectedLevel})`
                    : 'BELUM DINILAI',
              };
            })
        : [...levelFiltered]
            .sort((a, b) => {
              const scoreA = Number(a.awardCategoryScores?.[activeCategory] ?? a.categoryScores?.[activeCategory] ?? 0);
              const scoreB = Number(b.awardCategoryScores?.[activeCategory] ?? b.categoryScores?.[activeCategory] ?? 0);
              if (a.hasScores !== b.hasScores) return a.hasScores ? -1 : 1;
              if (scoreB !== scoreA) return scoreB - scoreA;
              return b.totalScore - a.totalScore;
            })
            .map((row, idx) => ({
              ...row,
              categoryRank: row.hasScores ? idx + 1 : null,
              categoryScoreValue: Number(row.awardCategoryScores?.[activeCategory] ?? row.categoryScores?.[activeCategory] ?? 0),
            }));

    if (!q) return sorted;
    return sorted.filter(
      (r) =>
        (r.teamName || '').toLowerCase().includes(q) ||
        (r.schoolName || '').toLowerCase().includes(q) ||
        (r.registrationNumber || '').toLowerCase().includes(q)
    );
  }, [resultsData?.participants, activeCategory, selectedLevel, searchQuery]);

  // Export CSV (UTF-8 BOM agar langsung rapi saat dibuka di Excel)
  const handleExportCsv = () => {
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const headers = [
      'Peringkat',
      'Predikat',
      'No Urut',
      'Nama Tim',
      'Sekolah / Pangkalan',
      'Jenjang',
      ...categories.map((c) => `Skor ${c.key}`),
      'Skor Bruto',
      'Total Penalti',
      'Total Skor Akhir',
      'Jumlah Juri Menilai',
      'Evaluasi VN/AI Terkirim',
    ];
    const rows = displayedRows.map((row) => {
      const rankNum = activeCategory === 'OVERALL' ? row.viewRank ?? row.rank ?? '-' : row.categoryRank ?? '-';
      const pred = activeCategory === 'OVERALL' ? row.viewPredicate || row.predicateTitle : rankNum !== '-' ? `PERINGKAT ${rankNum}` : 'BELUM DINILAI';
      const sentFb = (row.feedbacks || []).filter((f) => f.status === 'SENT').length;
      return [
        rankNum,
        pred,
        row.queueNumber != null ? String(row.queueNumber).padStart(2, '0') : '-',
        row.teamName,
        row.schoolName,
        row.category || '-',
        ...categories.map((c) => (row.hasScores ? row.categoryScores?.[c.key] ?? 0 : 0)),
        row.hasScores ? row.grossTotalScore ?? row.totalScore : 0,
        row.penaltyPoints || 0,
        row.hasScores ? row.totalScore : 0,
        row.judgesScoredCount || 0,
        sentFb,
      ];
    });
    const csv = '\uFEFF' + [headers, ...rows].map((r) => r.map(esc).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const slug = (resultsData?.event?.slug || 'event').replace(/[^a-z0-9-_]/gi, '_');
    a.href = url;
    a.download = `rekap-nilai-${slug}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!eventId) {
    return (
      <div
        style={{
          padding: '2rem',
          borderRadius: '14px',
          backgroundColor: 'var(--pub-surface)',
          border: '1px solid var(--pub-line)',
          textAlign: 'center',
          color: 'var(--pub-muted)',
        }}
      >
        Pilih event terlebih dahulu untuk melihat rekap nilai &amp; publikasi hasil.
      </div>
    );
  }

  if (loading) {
    return <TableSkeleton rows={5} showKpis={true} />;
  }

  if (error) {
    return (
      <div
        style={{
          padding: '1.15rem 1.35rem',
          borderRadius: '12px',
          backgroundColor: '#FEF2F2',
          border: '1px solid #FECACA',
          color: '#991B1B',
          fontSize: '0.85rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
        }}
      >
        <span>{error}</span>
        <button
          type="button"
          onClick={() => fetchResults({ silent: false })}
          style={{
            padding: '0.4rem 0.85rem',
            borderRadius: '8px',
            border: '1px solid #FCA5A5',
            backgroundColor: '#FFFFFF',
            color: '#991B1B',
            fontWeight: 700,
            fontSize: '0.78rem',
            cursor: 'pointer',
          }}
        >
          Coba Lagi
        </button>
      </div>
    );
  }

  const eventInfo = resultsData?.event || {};
  const summary = resultsData?.summary || {};
  const isPublished = Boolean(eventInfo.isPublished);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.35rem', fontFamily: 'var(--font-sans)' }}>
      {/* Toast Notifikasi */}
      {toast && (
        <div
          style={{
            padding: '0.85rem 1.15rem',
            borderRadius: '11px',
            backgroundColor: toast.type === 'error' ? '#FEF2F2' : '#ECFDF5',
            border: `1px solid ${toast.type === 'error' ? '#FECACA' : '#A7F3D0'}`,
            color: toast.type === 'error' ? '#991B1B' : '#065F46',
            fontSize: '0.84rem',
            fontWeight: 700,
          }}
        >
          {toast.text}
        </div>
      )}

      {/* 1. Panel Kontrol Publikasi Hasil */}
      <div
        style={{
          backgroundColor: 'var(--pub-surface)',
          borderRadius: 'var(--pub-radius-card)',
          padding: '1.45rem 1.65rem',
          border: isPublished ? '1.5px solid #059669' : '1px solid var(--pub-line)',
          boxShadow: 'var(--pub-shadow-card)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
        }}
      >
        <div style={{ flex: '1 1 360px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
            <span
              style={{
                fontSize: '0.7rem',
                fontWeight: 800,
                letterSpacing: '0.05em',
                padding: '0.22rem 0.65rem',
                borderRadius: '999px',
                backgroundColor: isPublished ? '#ECFDF5' : '#FEF3C7',
                color: isPublished ? '#047857' : '#B45309',
                border: `1px solid ${isPublished ? '#A7F3D0' : '#FDE68A'}`,
              }}
            >
              {isPublished ? 'HASIL RESMI DIPUBLIKASIKAN' : 'DRAFT PANITIA — SKOR BELUM DIPUBLIKASIKAN'}
            </span>
            <span style={{ fontSize: '0.76rem', color: 'var(--pub-muted)', fontWeight: 600 }}>
              {eventInfo.name}
            </span>
          </div>
          <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.25rem', fontWeight: 800, color: 'var(--pub-ink)', margin: '0 0 0.25rem 0' }}>
            Rekapitulasi Nilai, Klasemen &amp; Publikasi Resmi
          </h2>
          <p style={{ fontSize: '0.81rem', color: 'var(--pub-muted)', margin: 0, lineHeight: 1.5 }}>
            Rekaman suara (VN) &amp; ringkasan AI Juri otomatis terkirim ke peserta setelah juri submit. Skor angka &amp; klasemen akhir hanya terbuka untuk peserta setelah Anda klik publikasi.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => fetchResults({ silent: true })}
            disabled={refreshing}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              padding: '0.58rem 0.9rem',
              borderRadius: '10px',
              border: '1px solid var(--pub-line)',
              backgroundColor: 'var(--pub-canvas)',
              color: 'var(--pub-ink)',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: refreshing ? 'wait' : 'pointer',
            }}
          >
            <RefreshCw size={14} style={{ animation: refreshing ? 'spin 1s linear infinite' : 'none' }} />
            <span>{refreshing ? 'Menyegarkan...' : 'Segarkan'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowPenaltyConfigModal(true)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              padding: '0.58rem 0.9rem',
              borderRadius: '10px',
              border: '1px solid #FECACA',
              backgroundColor: '#FFF5F5',
              color: '#B91C1C',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <Sliders size={14} />
            <span>Atur Penalti Event</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={displayedRows.length === 0}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              padding: '0.58rem 0.9rem',
              borderRadius: '10px',
              border: '1px solid var(--pub-line)',
              backgroundColor: '#FFFFFF',
              color: 'var(--pub-ink)',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: displayedRows.length === 0 ? 'not-allowed' : 'pointer',
              opacity: displayedRows.length === 0 ? 0.5 : 1,
            }}
          >
            <Download size={14} />
            <span>Ekspor Excel (CSV)</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            style={{
              padding: '0.58rem 0.95rem',
              borderRadius: '10px',
              border: '1px solid var(--pub-line)',
              backgroundColor: '#FFFFFF',
              color: 'var(--pub-ink)',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Cetak / PDF
          </button>

          <button
            type="button"
            disabled={publishing}
            onClick={handleTogglePublish}
            style={{
              padding: '0.62rem 1.2rem',
              borderRadius: '10px',
              border: isPublished ? '1px solid #DC2626' : 'none',
              backgroundColor: isPublished ? '#FFFFFF' : '#C94B3C',
              color: isPublished ? '#DC2626' : '#FFFFFF',
              fontSize: '0.82rem',
              fontWeight: 800,
              cursor: publishing ? 'wait' : 'pointer',
              opacity: publishing ? 0.7 : 1,
            }}
          >
            {publishing
              ? 'Memproses...'
              : isPublished
              ? 'Tarik Publikasi Hasil'
              : 'Publikasikan Hasil ke Peserta'}
          </button>
        </div>
      </div>

      {/* 2. Ringkasan Metrik Nyata dari DB */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '0.9rem' }}>
        {[
          {
            label: 'TIM DINILAI',
            value: `${summary.scoredParticipants || 0} / ${summary.totalParticipants || 0}`,
            sub: 'Kontingen terdaftar pada event ini',
          },
          {
            label: 'DEWAN JURI AKTIF',
            value: `${summary.totalJudges || 0} Juri`,
            sub: `${summary.totalCriteria || 0} butir aba-aba / kriteria aktif`,
          },
          {
            label: 'EVALUASI VN & AI TERKIRIM',
            value: `${summary.totalFeedbackSent || 0} Catatan`,
            sub: 'Langsung tampil di akun peserta',
          },
          {
            label: 'PERINGKAT 1 SEMENTARA',
            value: summary.topTeam ? summary.topTeam.teamName : 'Belum ada skor',
            sub: summary.topTeam ? `${summary.topTeam.totalScore} Poin · ${summary.topTeam.schoolName}` : 'Menunggu input nilai juri',
          },
        ].map((card, i) => (
          <div
            key={i}
            style={{
              backgroundColor: 'var(--pub-surface)',
              borderRadius: '14px',
              padding: '1.05rem 1.2rem',
              border: '1px solid var(--pub-line)',
            }}
          >
            <div style={{ fontSize: '0.68rem', fontWeight: 800, color: 'var(--pub-muted)', letterSpacing: '0.06em' }}>
              {card.label}
            </div>
            <div
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: '1.15rem',
                fontWeight: 800,
                color: 'var(--pub-ink)',
                marginTop: '0.3rem',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {card.value}
            </div>
            <div style={{ fontSize: '0.73rem', color: 'var(--pub-muted)', marginTop: '0.18rem' }}>
              {card.sub}
            </div>
          </div>
        ))}
      </div>

      {/* 3. Filter Kategori Klasemen & Pencarian */}
      <div
        style={{
          backgroundColor: 'var(--pub-surface)',
          borderRadius: 'var(--pub-radius-card)',
          border: '1px solid var(--pub-line)',
          boxShadow: 'var(--pub-shadow-card)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            padding: '1rem 1.35rem',
            borderBottom: '1px solid var(--pub-line)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.75rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setActiveCategory('OVERALL')}
              style={{
                padding: '0.42rem 0.85rem',
                borderRadius: '999px',
                border: activeCategory === 'OVERALL' ? '1px solid #C94B3C' : '1px solid var(--pub-line)',
                backgroundColor: activeCategory === 'OVERALL' ? '#C94B3C' : 'var(--pub-canvas)',
                color: activeCategory === 'OVERALL' ? '#FFFFFF' : 'var(--pub-ink)',
                fontSize: '0.76rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Juara Umum
            </button>
            {awardCategories.map((cat) => (
              <button
                key={cat.key}
                type="button"
                onClick={() => setActiveCategory(cat.key)}
                style={{
                  padding: '0.42rem 0.85rem',
                  borderRadius: '999px',
                  border: activeCategory === cat.key ? '1px solid #C94B3C' : '1px solid var(--pub-line)',
                  backgroundColor: activeCategory === cat.key ? '#C94B3C' : 'var(--pub-canvas)',
                  color: activeCategory === cat.key ? '#FFFFFF' : 'var(--pub-ink)',
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            {availableLevels.length > 1 && (
              <select
                value={selectedLevel}
                onChange={(e) => setSelectedLevel(e.target.value)}
                style={{
                  padding: '0.42rem 0.75rem',
                  borderRadius: '9px',
                  border: '1px solid var(--pub-line)',
                  backgroundColor: 'var(--pub-canvas)',
                  color: 'var(--pub-ink)',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <option value="ALL">Semua Jenjang</option>
                {availableLevels.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    Jenjang: {lvl}
                  </option>
                ))}
              </select>
            )}

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
                padding: '0.4rem 0.8rem',
                borderRadius: '9px',
                border: '1px solid var(--pub-line)',
                backgroundColor: 'var(--pub-canvas)',
                minWidth: '220px',
              }}
            >
              <Search size={14} color="var(--pub-muted)" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari tim atau sekolah..."
                style={{
                  border: 'none',
                  outline: 'none',
                  background: 'transparent',
                  fontSize: '0.8rem',
                  color: 'var(--pub-ink)',
                  width: '100%',
                }}
              />
            </div>
          </div>
        </div>

        {/* 4. Tabel Klasemen Nyata */}
        {displayedRows.length === 0 ? (
          <div style={{ padding: '2.5rem 1.5rem', textAlign: 'center', color: 'var(--pub-muted)', fontSize: '0.85rem' }}>
            Belum ada peserta terdaftar atau data nilai yang cocok untuk event ini.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.83rem' }}>
              <thead>
                <tr style={{ backgroundColor: 'var(--pub-canvas)', borderBottom: '1px solid var(--pub-line)', textAlign: 'left' }}>
                  <th style={{ padding: '0.85rem 1.1rem', fontWeight: 800, color: 'var(--pub-muted)', fontSize: '0.72rem' }}>PERINGKAT</th>
                  <th style={{ padding: '0.85rem 1rem', fontWeight: 800, color: 'var(--pub-muted)', fontSize: '0.72rem' }}>TIM &amp; SEKOLAH</th>
                  {activeCategory === 'OVERALL' ? (
                    categories.map((cat) => (
                      <th key={cat.key} style={{ padding: '0.85rem 0.85rem', fontWeight: 800, color: 'var(--pub-muted)', fontSize: '0.72rem', textAlign: 'right' }}>
                        {cat.key}
                      </th>
                    ))
                  ) : (
                    <th style={{ padding: '0.85rem 1rem', fontWeight: 800, color: 'var(--pub-muted)', fontSize: '0.72rem', textAlign: 'right' }}>
                      SKOR {activeCategory}
                    </th>
                  )}
                  <th style={{ padding: '0.85rem 0.85rem', fontWeight: 800, color: '#B91C1C', fontSize: '0.72rem', textAlign: 'right' }}>PENALTI</th>
                  <th style={{ padding: '0.85rem 1rem', fontWeight: 800, color: 'var(--pub-muted)', fontSize: '0.72rem', textAlign: 'right' }}>TOTAL SKOR</th>
                  <th style={{ padding: '0.85rem 1rem', fontWeight: 800, color: 'var(--pub-muted)', fontSize: '0.72rem', textAlign: 'center' }}>JURI / VN</th>
                  <th style={{ padding: '0.85rem 1.1rem', fontWeight: 800, color: 'var(--pub-muted)', fontSize: '0.72rem', textAlign: 'right' }}>AKSI</th>
                </tr>
              </thead>
              <tbody>
                {displayedRows.map((row) => {
                  const displayRank = activeCategory === 'OVERALL' ? (row.viewRank ?? row.rank) : row.categoryRank;
                  const badgeStyle = getRankBadgeStyle(displayRank);
                  const sentFeedbackCount = (row.feedbacks || []).filter((f) => f.status === 'SENT').length;

                  return (
                    <tr key={row.participantId} style={{ borderBottom: '1px solid var(--pub-line)' }}>
                      <td style={{ padding: '0.9rem 1.1rem', whiteSpace: 'nowrap' }}>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '0.24rem 0.65rem',
                            borderRadius: '999px',
                            backgroundColor: badgeStyle.bg,
                            color: badgeStyle.color,
                            border: `1px solid ${badgeStyle.border}`,
                            fontSize: '0.7rem',
                            fontWeight: 800,
                          }}
                        >
                          {activeCategory === 'OVERALL'
                            ? row.viewPredicate || row.predicateTitle
                            : displayRank
                            ? `PERINGKAT ${displayRank}`
                            : 'BELUM DINILAI'}
                        </span>
                      </td>
                      <td style={{ padding: '0.9rem 1rem' }}>
                        <div style={{ fontWeight: 800, color: 'var(--pub-ink)' }}>
                          {row.queueNumber != null && (
                            <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--pub-muted)', marginRight: '0.4rem' }}>
                              #{String(row.queueNumber).padStart(2, '0')}
                            </span>
                          )}
                          {row.teamName}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--pub-muted)', marginTop: '0.12rem' }}>
                          {row.schoolName} · {row.category}
                        </div>
                      </td>
                      {activeCategory === 'OVERALL' ? (
                        categories.map((cat) => (
                          <td
                            key={cat.key}
                            className="tabular-nums"
                            style={{ padding: '0.9rem 0.85rem', textAlign: 'right', fontWeight: 700, color: 'var(--pub-ink)' }}
                          >
                            {row.hasScores ? row.categoryScores?.[cat.key] ?? 0 : '—'}
                          </td>
                        ))
                      ) : (
                        <td
                          className="tabular-nums"
                          style={{ padding: '0.9rem 1rem', textAlign: 'right', fontWeight: 800, color: '#C94B3C', fontSize: '0.92rem' }}
                        >
                          {row.hasScores ? row.categoryScoreValue ?? 0 : '—'}
                        </td>
                      )}
                      <td
                        className="tabular-nums"
                        style={{ padding: '0.9rem 0.85rem', textAlign: 'right' }}
                      >
                        <button
                          type="button"
                          onClick={() => setPenaltyTeam(row)}
                          style={{
                            border: row.penaltyPoints > 0 ? '1px solid #FECACA' : '1px solid #E2E8F0',
                            backgroundColor: row.penaltyPoints > 0 ? '#FEF2F2' : '#F8FAFC',
                            color: row.penaltyPoints > 0 ? '#DC2626' : '#64748B',
                            borderRadius: '999px',
                            padding: '0.2rem 0.55rem',
                            fontSize: '0.74rem',
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                          title="Klik untuk atur / edit penalti waktu & non-waktu"
                        >
                          {row.penaltyPoints > 0 ? `-${row.penaltyPoints}` : '0'}
                        </button>
                      </td>
                      <td
                        className="tabular-nums"
                        style={{ padding: '0.9rem 1rem', textAlign: 'right', fontWeight: 900, color: 'var(--pub-ink)', fontSize: '0.95rem' }}
                      >
                        {row.hasScores ? row.totalScore : '—'}
                        {row.hasScores && row.penaltyPoints > 0 && (
                          <div style={{ fontSize: '0.67rem', fontWeight: 600, color: 'var(--pub-muted)' }}>
                            Bruto {row.grossTotalScore} − {row.penaltyPoints}
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '0.9rem 1rem', textAlign: 'center', fontSize: '0.75rem', color: 'var(--pub-muted)' }}>
                        <div>{row.judgesScoredCount} Juri</div>
                        <div style={{ color: sentFeedbackCount > 0 ? '#047857' : 'var(--pub-muted)', fontWeight: sentFeedbackCount > 0 ? 700 : 500 }}>
                          {sentFeedbackCount} Evaluasi
                        </div>
                      </td>
                      <td style={{ padding: '0.9rem 1.1rem', textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                          <button
                            type="button"
                            onClick={() => setPenaltyTeam(row)}
                            style={{
                              padding: '0.4rem 0.72rem',
                              borderRadius: '8px',
                              border: row.penaltyPoints > 0 ? '1px solid #DC2626' : '1px solid #FECACA',
                              backgroundColor: row.penaltyPoints > 0 ? '#FEF2F2' : '#FFFFFF',
                              color: '#DC2626',
                              fontSize: '0.75rem',
                              fontWeight: 800,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.28rem',
                            }}
                          >
                            <AlertTriangle size={13} />
                            <span>Penalti</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedTeam(row)}
                            style={{
                              padding: '0.4rem 0.78rem',
                              borderRadius: '8px',
                              border: '1px solid var(--pub-line)',
                              backgroundColor: '#FFFFFF',
                              color: 'var(--pub-ink)',
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            Rincian &amp; Evaluasi
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 5. Modal Rincian Nilai Per Aba-Aba & Evaluasi VN + AI Juri */}
      {selectedTeam && (
        <div
          onClick={() => setSelectedTeam(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            backgroundColor: 'rgba(15, 23, 42, 0.5)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '820px',
              maxHeight: '88vh',
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              border: '1px solid var(--pub-line)',
              boxShadow: '0 24px 60px rgba(15, 23, 42, 0.25)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            {/* Modal Header */}
            <div
              style={{
                padding: '1.15rem 1.4rem',
                borderBottom: '1px solid var(--pub-line)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '1rem',
              }}
            >
              <div>
                <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#C94B3C', letterSpacing: '0.05em' }}>
                  {selectedTeam.predicateTitle} · TOTAL {selectedTeam.totalScore} POIN
                </div>
                <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.15rem', fontWeight: 800, color: 'var(--pub-ink)', margin: '0.15rem 0 0 0' }}>
                  {selectedTeam.teamName} — {selectedTeam.schoolName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTeam(null)}
                style={{
                  background: 'var(--pub-canvas)',
                  border: '1px solid var(--pub-line)',
                  borderRadius: '8px',
                  padding: '0.35rem',
                  cursor: 'pointer',
                  color: 'var(--pub-ink)',
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '1.25rem 1.4rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {/* Rincian Penalti / Pengurangan Nilai (Jika Ada) */}
              {selectedTeam.penaltyPoints > 0 && (
                <div style={{ padding: '0.85rem 1rem', borderRadius: '10px', border: '1px solid #FECACA', backgroundColor: '#FEF2F2' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#991B1B', textTransform: 'uppercase' }}>
                      Akumulasi Penalti / Pengurangan Nilai
                    </span>
                    <strong className="tabular-nums" style={{ color: '#DC2626', fontSize: '0.86rem' }}>
                      -{selectedTeam.penaltyPoints} Poin (Bruto {selectedTeam.grossTotalScore} → Akhir {selectedTeam.totalScore})
                    </strong>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.28rem', fontSize: '0.78rem', color: '#7F1D1D' }}>
                    {selectedTeam.penaltySummary?.timePenalty?.points > 0 && (
                      <div>
                        • Kelebihan Waktu Tampil: <strong>-{selectedTeam.penaltySummary.timePenalty.points} poin</strong>{' '}
                        {selectedTeam.penaltySummary.timePenalty.note ? `(${selectedTeam.penaltySummary.timePenalty.note})` : ''}
                      </div>
                    )}
                    {(selectedTeam.penaltySummary?.otherPenalties || []).map((op, i) => (
                      <div key={op.id || i}>
                        • {op.label} {(op.qty || 1) > 1 ? `(${op.qty}×)` : ''}: <strong>-{op.subtotal ?? op.points} poin</strong>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Ringkasan Skor Per Juri */}
              <div>
                <div style={{ fontSize: '0.76rem', fontWeight: 800, color: 'var(--pub-muted)', textTransform: 'uppercase', marginBottom: '0.55rem' }}>
                  Kontribusi Nilai Per Dewan Juri
                </div>
                {selectedTeam.judgesBreakdown.length === 0 ? (
                  <div style={{ fontSize: '0.82rem', color: 'var(--pub-muted)' }}>
                    Belum ada nilai yang diinput oleh Dewan Juri untuk tim ini.
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.65rem' }}>
                    {selectedTeam.judgesBreakdown.map((jb) => (
                      <div
                        key={jb.judgeId}
                        style={{
                          padding: '0.75rem 0.9rem',
                          borderRadius: '10px',
                          border: '1px solid var(--pub-line)',
                          backgroundColor: 'var(--pub-canvas)',
                        }}
                      >
                        <div style={{ fontSize: '0.8rem', fontWeight: 800, color: 'var(--pub-ink)' }}>
                          {jb.judgeDisplayHeader}
                        </div>
                        <div className="tabular-nums" style={{ fontSize: '0.95rem', fontWeight: 900, color: '#C94B3C', marginTop: '0.2rem' }}>
                          {jb.total} Poin <span style={{ fontSize: '0.72rem', fontWeight: 500, color: 'var(--pub-muted)' }}>({jb.itemsCount} butir)</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Tabel Rincian Per Aba-Aba */}
              {selectedTeam.criterionBreakdown.length > 0 && (
                <div>
                  <div style={{ fontSize: '0.76rem', fontWeight: 800, color: 'var(--pub-muted)', textTransform: 'uppercase', marginBottom: '0.55rem' }}>
                    Rincian Skor Per Aba-Aba / Kriteria
                  </div>
                  <div style={{ border: '1px solid var(--pub-line)', borderRadius: '10px', overflow: 'hidden' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                      <thead>
                        <tr style={{ backgroundColor: 'var(--pub-canvas)', borderBottom: '1px solid var(--pub-line)', textAlign: 'left' }}>
                          <th style={{ padding: '0.6rem 0.85rem', color: 'var(--pub-muted)' }}>Kategori</th>
                          <th style={{ padding: '0.6rem 0.85rem', color: 'var(--pub-muted)' }}>Kriteria / Aba-Aba</th>
                          <th style={{ padding: '0.6rem 0.85rem', color: 'var(--pub-muted)' }}>Nilai Juri</th>
                          <th style={{ padding: '0.6rem 0.85rem', color: 'var(--pub-muted)', textAlign: 'right' }}>Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedTeam.criterionBreakdown.map((item) => (
                          <tr key={item.criterionId} style={{ borderBottom: '1px solid var(--pub-line)' }}>
                            <td style={{ padding: '0.55rem 0.85rem', fontWeight: 700, color: 'var(--pub-muted)' }}>{item.category}</td>
                            <td style={{ padding: '0.55rem 0.85rem', fontWeight: 700, color: 'var(--pub-ink)' }}>{item.name}</td>
                            <td style={{ padding: '0.55rem 0.85rem', fontSize: '0.75rem', color: 'var(--pub-muted)' }}>
                              {item.judgeEntries.map((je) => `${je.judgeName}: ${je.scoreValue}`).join(' · ')}
                            </td>
                            <td className="tabular-nums" style={{ padding: '0.55rem 0.85rem', textAlign: 'right', fontWeight: 800, color: 'var(--pub-ink)' }}>
                              {item.totalScore}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Catatan Pembinaan & Voice Note (Format 3 Baris) */}
              <div>
                <div style={{ fontSize: '0.76rem', fontWeight: 800, color: 'var(--pub-muted)', textTransform: 'uppercase', marginBottom: '0.55rem' }}>
                  Catatan Pembinaan &amp; Voice Note Dewan Juri ({selectedTeam.feedbacks.length})
                </div>
                {selectedTeam.feedbacks.length === 0 ? (
                  <div style={{ fontSize: '0.82rem', color: 'var(--pub-muted)' }}>
                    Belum ada rekaman suara atau catatan evaluasi dari Dewan Juri untuk tim ini.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                    {selectedTeam.feedbacks.map((fb) => (
                      <div
                        key={fb.id}
                        style={{
                          border: '1px solid #FECACA',
                          borderLeft: '4px solid #DC2626',
                          borderRadius: '11px',
                          padding: '0.95rem 1.05rem',
                          backgroundColor: '#FFFBFB',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '0.65rem',
                        }}
                      >
                        {/* Baris 1: Juri [Spesialisasi] : [Nama] */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.4rem' }}>
                          <div style={{ fontWeight: 800, fontSize: '0.9rem', color: '#0F172A' }}>
                            {fb.judgeDisplayHeader}
                          </div>
                          <span style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>
                            {fb.status === 'SENT' ? 'Terkirim ke Peserta' : fb.status} · {formatDateTimeId(fb.sentAt)}
                          </span>
                        </div>

                        {/* Baris 2: Voice Note (Retensi 7 Hari Sejak Publikasi) */}
                        {fb.audioStorageUrl ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.35rem' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748B' }}>Voice Note Asli Juri</span>
                                {fb.audioExpiresAt && (
                                  <span style={{ fontSize: '0.67rem', fontWeight: 700, color: fb.audioRemainingDays <= 1 ? '#B45309' : '#64748B' }}>
                                    · Aktif {fb.audioRemainingDays || 7} hari lagi
                                  </span>
                                )}
                              </div>
                              <a
                                href={fb.audioDownloadUrl || fb.audioStorageUrl}
                                target="_blank"
                                rel="noreferrer"
                                download
                                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.72rem', fontWeight: 700, color: '#475569', textDecoration: 'none' }}
                              >
                                <Download size={12} />
                                <span>Unduh Audio</span>
                              </a>
                            </div>
                            <audio controls src={fb.audioStorageUrl} style={{ width: '100%', height: '36px' }} />
                          </div>
                        ) : fb.audioExpired ? (
                          <div style={{ fontSize: '0.73rem', color: '#64748B', backgroundColor: '#F8FAFC', border: '1px dashed #CBD5E1', borderRadius: '8px', padding: '0.45rem 0.65rem' }}>
                            Voice note telah otomatis dihapus setelah melewati batas simpan 7 hari.
                          </div>
                        ) : null}

                        {/* Baris 3: Ringkasan AI (Dapat Di-expand / Baca Selengkapnya) */}
                        {fb.refinedText && <ExpandableAiSummary text={fb.refinedText} compact />}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Pengaturan Aturan Penalti Event */}
      {showPenaltyConfigModal && (
        <PenaltyConfigModal
          eventName={eventInfo.name}
          config={resultsData?.penaltyConfig || eventInfo.penaltyConfig}
          onClose={() => setShowPenaltyConfigModal(false)}
          onSave={handleSavePenaltyConfig}
        />
      )}

      {/* Modal 2-Card Penalti Per Kontingen */}
      {penaltyTeam && (
        <ParticipantPenaltyModal
          team={penaltyTeam}
          eventPenaltyConfig={resultsData?.penaltyConfig || eventInfo.penaltyConfig}
          onClose={() => setPenaltyTeam(null)}
          onSave={handleSaveParticipantPenalty}
        />
      )}

      {/* Print CSS khusus Berita Acara Rekap Resmi */}
      <style>{`
        @media print {
          header, aside, .dash-mobile-bar, button, select, input {
            display: none !important;
          }
          main, .dash-main-content {
            padding: 0 !important;
            overflow: visible !important;
            height: auto !important;
          }
        }
      `}</style>
    </div>
  );
}
