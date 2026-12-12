import React, { useState, useEffect, useMemo } from 'react';
import { Download, Clock } from 'lucide-react';
import { ResultsSkeleton } from '../../common/Skeleton';
import ExpandableAiSummary from '../../common/ExpandableAiSummary';
import { formatDurationClock, formatDurationReadable, computeElapsedSeconds } from '../../../utils/formatDuration';

function formatTimeOnlyWib(val) {
  if (!val) return '';
  try {
    return (
      new Date(val).toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        timeZone: 'Asia/Jakarta',
      }) + ' WIB'
    );
  } catch {
    return '';
  }
}

function formatDateTimeId(val) {
  if (!val) return '';
  try {
    return new Date(val).toLocaleString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }) + ' WIB';
  } catch {
    return String(val);
  }
}

export default function PesertaResultsView({ activeRegistration = null, onGoToEvents }) {
  const [resultData, setResultData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeSubTab, setActiveSubTab] = useState('summary'); // 'summary' | 'breakdown' | 'leaderboard'
  const [leaderboardCategory, setLeaderboardCategory] = useState('ALL');
  const [timerNowMs, setTimerNowMs] = useState(() => Date.now());

  const participantId = activeRegistration?.id || '';
  const performanceTimer = resultData?.performanceTimer || null;

  useEffect(() => {
    if (performanceTimer?.status !== 'RUNNING' || !performanceTimer?.startedAt) return undefined;
    setTimerNowMs(Date.now());
    const intervalId = setInterval(() => {
      setTimerNowMs(Date.now());
    }, 1000);
    return () => clearInterval(intervalId);
  }, [performanceTimer?.status, performanceTimer?.startedAt]);

  useEffect(() => {
    let cancelled = false;
    const loadResults = async () => {
      if (!participantId) {
        setResultData(null);
        setLoading(false);
        return;
      }
      setLoading(true);
      setError('');
      try {
        const res = await fetch(
          `/api/peserta/results?participantId=${encodeURIComponent(participantId)}`,
          { credentials: 'include' }
        );
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.message || 'Gagal memuat hasil penilaian.');
        }
        if (!cancelled) {
          setResultData(data.result || null);
          setLeaderboardCategory('ALL');
        }
      } catch (err) {
        if (!cancelled) setError(err.message || 'Terjadi kendala koneksi saat memuat hasil.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    loadResults();
    return () => {
      cancelled = true;
    };
  }, [participantId]);

  // Klasemen yang terurut sesuai filter kategori (Variasi & Formasi digabung untuk Rekap Juara)
  const awardCategories = useMemo(
    () =>
      Array.isArray(resultData?.awardCategories) && resultData.awardCategories.length > 0
        ? resultData.awardCategories
        : Array.isArray(resultData?.categories)
        ? resultData.categories
        : [],
    [resultData?.awardCategories, resultData?.categories]
  );

  const filteredLeaderboard = useMemo(() => {
    const list = Array.isArray(resultData?.leaderboard) ? resultData.leaderboard : [];
    if (leaderboardCategory === 'ALL') return list;
    return [...list]
      .sort(
        (a, b) =>
          (b.awardCategoryScores?.[leaderboardCategory] ?? b.categoryScores?.[leaderboardCategory] ?? 0) -
          (a.awardCategoryScores?.[leaderboardCategory] ?? a.categoryScores?.[leaderboardCategory] ?? 0)
      )
      .map((item, idx) => ({
        ...item,
        displayRank: idx + 1,
        displayScore: item.awardCategoryScores?.[leaderboardCategory] ?? item.categoryScores?.[leaderboardCategory] ?? 0,
      }));
  }, [resultData?.leaderboard, leaderboardCategory]);

  // Grup rincian aba-aba per kategori
  const groupedDetailedScores = useMemo(() => {
    const list = Array.isArray(resultData?.detailedScores) ? resultData.detailedScores : [];
    const map = new Map();
    for (const item of list) {
      const cat = item.category || 'PBB';
      if (!map.has(cat)) map.set(cat, []);
      map.get(cat).push(item);
    }
    return [...map.entries()];
  }, [resultData?.detailedScores]);

  if (!activeRegistration) {
    return (
      <div
        style={{
          maxWidth: '760px',
          margin: '1.5rem auto',
          backgroundColor: 'var(--pub-surface)',
          borderRadius: '18px',
          border: '1px solid var(--pub-line)',
          padding: '2.5rem 1.75rem',
          textAlign: 'center',
          fontFamily: 'var(--font-sans)',
        }}
      >
        <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.25rem', fontWeight: 800, color: 'var(--pub-ink)', margin: '0 0 0.45rem 0' }}>
          Belum Ada Event yang Diikuti
        </h2>
        <p style={{ fontSize: '0.85rem', color: 'var(--pub-muted)', maxWidth: '460px', margin: '0 auto 1.25rem auto', lineHeight: 1.55 }}>
          Daftar ke event lomba terlebih dahulu untuk melihat hasil penilaian, klasemen resmi, dan rekaman suara evaluasi Dewan Juri.
        </p>
        {onGoToEvents && (
          <button
            type="button"
            onClick={onGoToEvents}
            className="pub-btn-coral"
            style={{ padding: '0.65rem 1.25rem', fontSize: '0.84rem', fontWeight: 700, cursor: 'pointer' }}
          >
            Cari & Daftar Event
          </button>
        )}
      </div>
    );
  }

  if (loading) {
    return <ResultsSkeleton />;
  }

  if (error) {
    return (
      <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '1rem 1.25rem', borderRadius: '12px', backgroundColor: '#FEF2F2', border: '1px solid #FECACA', color: '#991B1B', fontSize: '0.85rem', fontWeight: 600 }}>
        {error}
      </div>
    );
  }

  const eventInfo = resultData?.event || {};
  const participant = resultData?.participant || {};
  const isPublished = Boolean(resultData?.isPublished);
  const isScored = Boolean(resultData?.isScored);
  const feedbacks = Array.isArray(resultData?.feedbacks) ? resultData.feedbacks : [];
  const summary = resultData?.summary || null;
  const categories = Array.isArray(resultData?.categories) ? resultData.categories : [];

  const stageSegments = Array.isArray(performanceTimer?.segments)
    ? performanceTimer.segments.filter((seg) => seg.durationSeconds != null)
    : [];
  const recordedDurationSec =
    performanceTimer?.status === 'RUNNING' && performanceTimer?.startedAt
      ? computeElapsedSeconds(performanceTimer.startedAt, null, timerNowMs)
      : performanceTimer?.totalDurationSeconds ?? performanceTimer?.durationSeconds ?? null;

  const renderFeedbackSection = () => (
    <div
      style={{
        backgroundColor: 'var(--pub-surface)',
        borderRadius: '16px',
        padding: '1.5rem',
        border: '1px solid var(--pub-line)',
        boxShadow: 'var(--pub-shadow-card)',
        display: 'flex',
        flexDirection: 'column',
        gap: '1rem',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
        <div>
          <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#DC2626', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
            EVALUASI & REKAMAN SUARA ASLI DEWAN JURI
          </div>
          <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.12rem', fontWeight: 800, color: 'var(--pub-ink)', margin: '0.2rem 0 0 0' }}>
            Catatan Pembinaan Pasukan ({feedbacks.length} Evaluasi)
          </h2>
        </div>
      </div>

      {feedbacks.length === 0 ? (
        <div
          style={{
            padding: '1.65rem 1.25rem',
            borderRadius: '12px',
            backgroundColor: 'var(--pub-canvas)',
            border: '1px dashed var(--pub-line)',
            textAlign: 'center',
            color: 'var(--pub-muted)',
            fontSize: '0.84rem',
            lineHeight: 1.55,
          }}
        >
          Belum ada catatan evaluasi atau rekaman suara resmi yang dikirimkan oleh Dewan Juri untuk tim{' '}
          <strong style={{ color: 'var(--pub-ink)' }}>{participant.teamName}</strong>. Begitu Juri selesai menilai dan menekan submit, voice note dan ringkasan AI akan otomatis langsung tampil di sini.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {feedbacks.map((fb) => (
            <div
              key={fb.id}
              style={{
                backgroundColor: '#FFFBFB',
                border: '1px solid #FECACA',
                borderLeft: '4px solid #DC2626',
                borderRadius: '12px',
                padding: '1.1rem 1.25rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.75rem',
              }}
            >
              {/* Baris 1: Juri [Spesialisasi] : [Nama Juri] */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.45rem' }}>
                <div style={{ fontSize: '0.96rem', fontWeight: 800, color: '#0F172A' }}>
                  {fb.judgeDisplayHeader || `Juri : ${fb.judgeName}`}
                </div>
                {fb.sentAt && (
                  <span style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 600 }}>
                    {formatDateTimeId(fb.sentAt)}
                  </span>
                )}
              </div>

              {/* Baris 2: Voice Note Asli Juri (Retensi Aktif 7 Hari Sejak Publikasi) */}
              {fb.audioStorageUrl ? (
                <div
                  style={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: '10px',
                    padding: '0.7rem 0.85rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.45rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.4rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '0.45rem' }}>
                      <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#B91C1C' }}>
                        Voice Note Juri
                      </span>
                      {fb.audioExpiresAt && (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.25rem',
                            fontSize: '0.67rem',
                            fontWeight: 700,
                            padding: '0.14rem 0.5rem',
                            borderRadius: '999px',
                            backgroundColor: fb.audioRemainingDays <= 1 ? '#FEF3C7' : '#F1F5F9',
                            color: fb.audioRemainingDays <= 1 ? '#B45309' : '#475569',
                            border: fb.audioRemainingDays <= 1 ? '1px solid #FDE68A' : '1px solid #E2E8F0',
                          }}
                        >
                          <Clock size={10} />
                          <span>
                            {fb.audioRemainingHours > 0 && fb.audioRemainingHours < 24
                              ? `Berakhir ${fb.audioRemainingHours} jam lagi · segera unduh`
                              : `Tersedia ${fb.audioRemainingDays || 7} hari lagi (s.d. ${formatDateTimeId(fb.audioExpiresAt)})`}
                          </span>
                        </span>
                      )}
                    </div>
                    <a
                      href={fb.audioDownloadUrl || fb.audioStorageUrl}
                      target="_blank"
                      rel="noreferrer"
                      download
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.25rem',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        color: '#0F172A',
                        backgroundColor: '#F8FAFC',
                        border: '1px solid #CBD5E1',
                        borderRadius: '7px',
                        padding: '0.22rem 0.55rem',
                        textDecoration: 'none',
                      }}
                    >
                      <Download size={12} />
                      <span>Unduh Audio</span>
                    </a>
                  </div>
                  <audio controls src={fb.audioStorageUrl} style={{ width: '100%', height: '38px' }} />
                </div>
              ) : fb.audioExpired ? (
                <div
                  style={{
                    backgroundColor: '#F8FAFC',
                    border: '1px dashed #CBD5E1',
                    borderRadius: '10px',
                    padding: '0.65rem 0.85rem',
                    fontSize: '0.75rem',
                    color: '#64748B',
                    lineHeight: 1.5,
                  }}
                >
                  Masa simpan rekaman suara (7 hari setelah dipublikasikan) telah berakhir sehingga file audio otomatis terhapus untuk menghemat ruang penyimpanan. Ringkasan evaluasi AI tetap tersedia di bawah.
                </div>
              ) : null}

              {/* Baris 3: Ringkasan AI (Dapat Di-expand / Baca Selengkapnya) */}
              {fb.refinedText && <ExpandableAiSummary text={fb.refinedText} />}
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.35rem', maxWidth: '1000px', margin: '0 auto', fontFamily: 'var(--font-sans)' }}>
      {/* 1. Header Banner */}
      <div
        style={{
          backgroundColor: 'var(--pub-surface)',
          borderRadius: 'var(--pub-radius-card)',
          padding: '1.45rem 1.7rem',
          border: '1px solid var(--pub-line)',
          boxShadow: 'var(--pub-shadow-card)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.3rem', flexWrap: 'wrap' }}>
            <span
              style={{
                backgroundColor: isPublished ? 'var(--pub-teal-light)' : '#FEF3C7',
                color: isPublished ? 'var(--pub-teal)' : '#B45309',
                padding: '0.2rem 0.65rem',
                borderRadius: '9999px',
                fontSize: '0.7rem',
                fontWeight: 800,
                letterSpacing: '0.04em',
              }}
            >
              {isPublished ? 'HASIL RESMI DIPUBLIKASIKAN' : 'MENUNGGU PUBLIKASI HASIL'}
            </span>
            <span style={{ fontSize: '0.78rem', color: 'var(--pub-muted)', fontWeight: 600 }}>
              {eventInfo.name}
            </span>
          </div>

          <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.45rem', fontWeight: 800, color: 'var(--pub-ink)', margin: '0 0 0.2rem 0' }}>
            Nilai & Evaluasi Dewan Juri
          </h1>
          <p style={{ fontSize: '0.83rem', color: 'var(--pub-muted)', margin: 0 }}>
            Kontingen: <strong style={{ color: 'var(--pub-ink)' }}>{participant.schoolName}</strong> · Tim:{' '}
            <strong style={{ color: 'var(--pub-ink)' }}>{participant.teamName}</strong>
          </p>
        </div>

        {isPublished && (
          <button
            type="button"
            onClick={() => window.print()}
            className="pub-btn-outline"
            style={{ padding: '0.5rem 0.95rem', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}
          >
            Cetak / Simpan PDF
          </button>
        )}
      </div>

      {/* Kartu Timer / Durasi Penampilan Lapangan (DP 4) */}
      {performanceTimer && recordedDurationSec != null && (
        <div
          style={{
            backgroundColor: performanceTimer.status === 'RUNNING' ? '#FFFBEB' : '#ECFDF5',
            border: performanceTimer.status === 'RUNNING' ? '1px solid #FDE68A' : '1px solid #A7F3D0',
            borderRadius: '14px',
            padding: '1rem 1.35rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.85rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '10px',
                backgroundColor: '#FFFFFF',
                border: performanceTimer.status === 'RUNNING' ? '1px solid #FCD34D' : '1px solid #6EE7B7',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: performanceTimer.status === 'RUNNING' ? '#D97706' : '#059669',
                flexShrink: 0,
              }}
            >
              <Clock size={20} />
            </div>
            <div>
              <div
                style={{
                  fontSize: '0.7rem',
                  fontWeight: 800,
                  color: performanceTimer.status === 'RUNNING' ? '#B45309' : '#047857',
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                }}
              >
                {performanceTimer.status === 'RUNNING'
                  ? `TIMER PENAMPILAN SEDANG BERJALAN (${performanceTimer.activeLabel || 'ARENA'})`
                  : stageSegments.length > 1
                  ? 'TOTAL WAKTU PENAMPILAN (GABUNGAN PANGGUNG)'
                  : `CATATAN WAKTU PENAMPILAN (${performanceTimer.activeLabel || performanceTimer.segments?.[0]?.label || 'ARENA UTAMA'})`}
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--pub-ink)', marginTop: '0.15rem' }}>
                {stageSegments.length > 1 ? (
                  <span>
                    {stageSegments
                      .map((seg) => `${seg.label}: ${formatDurationClock(seg.durationSeconds)}`)
                      .join(' · ')}
                  </span>
                ) : (
                  <>
                    {performanceTimer.startedAt && (
                      <>
                        Mulai Timer: <strong>{formatTimeOnlyWib(performanceTimer.startedAt)}</strong>
                      </>
                    )}
                    {performanceTimer.completedAt && (
                      <>
                        {' '}· Stop Timer: <strong>{formatTimeOnlyWib(performanceTimer.completedAt)}</strong>
                      </>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>

          <div style={{ textAlign: 'right' }}>
            <div
              className="tabular-nums"
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '1.55rem',
                fontWeight: 900,
                color: performanceTimer.status === 'RUNNING' ? '#B45309' : '#065F46',
                lineHeight: 1.1,
              }}
            >
              {formatDurationClock(recordedDurationSec)}
            </div>
            <div style={{ fontSize: '0.73rem', fontWeight: 700, color: performanceTimer.status === 'RUNNING' ? '#92400E' : '#047857', marginTop: '0.15rem' }}>
              {formatDurationReadable(recordedDurationSec)}
            </div>
          </div>
        </div>
      )}

      {/* 2. Jika Hasil Akhir Belum Dipublikasikan oleh Admin Panitia */}
      {!isPublished ? (
        <>
          <div
            style={{
              backgroundColor: 'var(--pub-surface)',
              borderRadius: '16px',
              padding: '1.5rem 1.75rem',
              border: '1px solid var(--pub-line)',
              borderLeft: '5px solid var(--pub-amber)',
              boxShadow: 'var(--pub-shadow-card)',
            }}
          >
            <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#B45309', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Status Pengumuman Skor & Klasemen
            </div>
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.12rem', fontWeight: 800, color: 'var(--pub-ink)', margin: '0.3rem 0 0.45rem 0' }}>
              {isScored
                ? `Penilaian dari ${resultData.judgesCountScored} Dewan Juri Sudah Masuk`
                : 'Hasil & Peringkat Resmi Belum Dipublikasikan'}
            </h3>
            <p style={{ fontSize: '0.84rem', color: 'var(--pub-muted)', margin: 0, lineHeight: 1.6 }}>
              {isScored
                ? 'Nilai tim Anda sudah tercatat dan terkunci oleh Dewan Juri. Total skor akhir, rincian nilai per aba-aba, dan klasemen resmi akan terbuka otomatis begitu Admin Panitia mengaktifkan publikasi hasil lomba.'
                : 'Rincian nilai, gelar kejuaraan, dan klasemen resmi akan tampil otomatis di halaman ini setelah seluruh pasukan selesai tampil dan Admin Panitia mempublikasikan hasil resmi.'}
            </p>
          </div>

          {/* Evaluasi suara yang sudah SENT oleh Juri tetap dapat didengarkan & dibaca peserta */}
          {renderFeedbackSection()}
        </>
      ) : (
        <>
          {/* 3. Hasil Sudah Dipublikasikan: Sub-Tab Navigasi */}
          <div
            style={{
              display: 'flex',
              gap: '0.4rem',
              backgroundColor: 'var(--pub-surface)',
              padding: '0.4rem',
              borderRadius: '12px',
              border: '1px solid var(--pub-line)',
              width: 'fit-content',
              flexWrap: 'wrap',
            }}
          >
            {[
              { id: 'summary', label: 'Ringkasan & Evaluasi Juri' },
              { id: 'breakdown', label: 'Rincian Nilai Aba-Aba' },
              { id: 'leaderboard', label: `Klasemen Resmi (${resultData?.leaderboard?.length || 0} Tim)` },
            ].map((tab) => {
              const active = activeSubTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveSubTab(tab.id)}
                  style={{
                    padding: '0.52rem 1.05rem',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: active ? 'var(--pub-coral)' : 'transparent',
                    color: active ? '#FFFFFF' : 'var(--pub-muted)',
                    fontSize: '0.82rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* SUB-TAB 1: RINGKASAN, RAIHAN & EVALUASI AUDIO JURI */}
          {activeSubTab === 'summary' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {/* Kartu Peringkat & Total Skor */}
              <div
                style={{
                  backgroundColor: 'var(--pub-navy)',
                  color: '#FFFFFF',
                  borderRadius: '18px',
                  padding: '1.65rem 1.85rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '1.25rem',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--pub-sand)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                    PERINGKAT RESMI KONTINGEN
                  </div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.75rem', marginTop: '0.3rem', flexWrap: 'wrap' }}>
                    <span className="tabular-nums" style={{ fontFamily: 'var(--font-heading)', fontSize: '2.4rem', fontWeight: 900, color: '#FFFFFF', lineHeight: 1 }}>
                      {summary?.rank ? `#${summary.rank}` : '-'}
                    </span>
                    <span style={{ fontSize: '0.88rem', color: '#CBD5E1' }}>
                      {summary?.totalRankedTeams
                        ? `dari ${summary.totalRankedTeams} tim yang dinilai`
                        : 'Belum ada nilai masuk'}
                    </span>
                  </div>

                  {summary?.achievements?.length > 0 && (
                    <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginTop: '0.85rem' }}>
                      {summary.achievements.map((gelar) => (
                        <span
                          key={gelar}
                          style={{
                            backgroundColor: 'rgba(201, 75, 60, 0.25)',
                            border: '1px solid rgba(254, 202, 202, 0.45)',
                            color: '#FEE2E2',
                            padding: '0.24rem 0.7rem',
                            borderRadius: '9999px',
                            fontSize: '0.74rem',
                            fontWeight: 800,
                          }}
                        >
                          {gelar}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--pub-sand)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                    TOTAL SKOR AKHIR
                  </div>
                  <div className="tabular-nums" style={{ fontFamily: 'var(--font-heading)', fontSize: '2.3rem', fontWeight: 900, color: '#34D399', lineHeight: 1.1, marginTop: '0.25rem' }}>
                    {summary?.totalScore ?? 0}
                  </div>
                  {summary?.penaltyPoints > 0 && (
                    <div style={{ fontSize: '0.74rem', color: '#FCA5A5', fontWeight: 700, marginTop: '0.2rem' }}>
                      Bruto {summary.grossTotalScore} · Penalti -{summary.penaltyPoints} Poin
                    </div>
                  )}
                  <div style={{ fontSize: '0.76rem', color: '#94A3B8', marginTop: '0.15rem' }}>
                    Dinilai oleh {resultData.judgesCountScored} Dewan Juri
                  </div>
                </div>
              </div>

              {/* Rincian Pengurangan / Penalti Nilai (Jika Ada) */}
              {summary?.penaltyPoints > 0 && (
                <div
                  style={{
                    backgroundColor: '#FEF2F2',
                    border: '1px solid #FECACA',
                    borderLeft: '4px solid #DC2626',
                    borderRadius: '14px',
                    padding: '1rem 1.25rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.45rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <strong style={{ fontSize: '0.86rem', color: '#991B1B' }}>
                      Rincian Pengurangan / Penalti Nilai
                    </strong>
                    <span className="tabular-nums" style={{ fontSize: '0.86rem', fontWeight: 900, color: '#DC2626' }}>
                      Total Pengurangan: -{summary.penaltyPoints} Poin
                    </span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', fontSize: '0.8rem', color: '#7F1D1D' }}>
                    {summary?.penaltySummary?.timePenalty?.points > 0 && (
                      <div>
                        • Kelebihan Waktu Tampil: <strong>-{summary.penaltySummary.timePenalty.points} Poin</strong>
                        {summary.penaltySummary.timePenalty.overtimeSeconds > 0
                          ? ` (Lebih ${summary.penaltySummary.timePenalty.overtimeSeconds} detik dari batas)`
                          : ''}
                        {summary.penaltySummary.timePenalty.note ? ` · ${summary.penaltySummary.timePenalty.note}` : ''}
                      </div>
                    )}
                    {(summary?.penaltySummary?.otherPenalties || []).map((op, idx) => (
                      <div key={op.id || idx}>
                        • {op.label} {(op.qty || 1) > 1 ? `(${op.qty}×)` : ''}: <strong>-{op.subtotal ?? op.points} Poin</strong>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Grid Skor Per Kategori */}
              {summary?.categoryBreakdown?.length > 0 && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.9rem' }}>
                  {summary.categoryBreakdown.map((cat) => (
                    <div
                      key={cat.category}
                      style={{
                        backgroundColor: 'var(--pub-surface)',
                        borderRadius: '14px',
                        padding: '1.15rem 1.25rem',
                        border: '1px solid var(--pub-line)',
                        boxShadow: 'var(--pub-shadow-card)',
                      }}
                    >
                      <div style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--pub-muted)', textTransform: 'uppercase' }}>
                        {cat.category}
                      </div>
                      <div className="tabular-nums" style={{ fontFamily: 'var(--font-heading)', fontSize: '1.55rem', fontWeight: 800, color: 'var(--pub-ink)', marginTop: '0.3rem' }}>
                        {cat.score} Pts
                      </div>
                      <div style={{ fontSize: '0.74rem', color: cat.rank === 1 ? 'var(--pub-teal)' : 'var(--pub-muted)', fontWeight: 700, marginTop: '0.2rem' }}>
                        {cat.rank ? `Peringkat #${cat.rank} dari ${cat.totalTeamsInCategory} tim` : 'Belum ada skor'}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Evaluasi & Pemutar Audio Asli Dewan Juri */}
              {renderFeedbackSection()}
            </div>
          )}

          {/* SUB-TAB 2: RINCIAN NILAI PER ABA-ABA */}
          {activeSubTab === 'breakdown' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
              {groupedDetailedScores.length === 0 ? (
                <div style={{ backgroundColor: 'var(--pub-surface)', borderRadius: '16px', padding: '2rem', border: '1px solid var(--pub-line)', textAlign: 'center', color: 'var(--pub-muted)', fontSize: '0.85rem' }}>
                  Belum ada rincian nilai aba-aba yang tercatat untuk tim ini.
                </div>
              ) : (
                groupedDetailedScores.map(([categoryName, rows]) => {
                  const catSubtotal = rows.reduce((sum, r) => sum + (Number(r.subtotal) || 0), 0);
                  return (
                    <div
                      key={categoryName}
                      style={{
                        backgroundColor: 'var(--pub-surface)',
                        borderRadius: '16px',
                        border: '1px solid var(--pub-line)',
                        boxShadow: 'var(--pub-shadow-card)',
                        overflow: 'hidden',
                      }}
                    >
                      <div style={{ padding: '1rem 1.25rem', backgroundColor: 'var(--pub-canvas)', borderBottom: '1px solid var(--pub-line)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <strong style={{ fontSize: '0.92rem', color: 'var(--pub-ink)' }}>
                          Kategori: {categoryName}
                        </strong>
                        <span className="tabular-nums" style={{ fontSize: '0.86rem', fontWeight: 800, color: 'var(--pub-teal)' }}>
                          Total: {Number(catSubtotal.toFixed(2))} Pts
                        </span>
                      </div>

                      <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem', textAlign: 'left' }}>
                          <thead>
                            <tr style={{ borderBottom: '1px solid var(--pub-line)', color: 'var(--pub-muted)', fontSize: '0.74rem', textTransform: 'uppercase' }}>
                              <th style={{ padding: '0.7rem 1rem', width: '52px' }}>No</th>
                              <th style={{ padding: '0.7rem 1rem' }}>Aba-Aba / Kriteria</th>
                              <th style={{ padding: '0.7rem 1rem' }}>Nilai Per Juri</th>
                              <th style={{ padding: '0.7rem 1rem', textAlign: 'right' }}>Subtotal</th>
                            </tr>
                          </thead>
                          <tbody>
                            {rows.map((row, idx) => (
                              <tr key={row.criterionId} style={{ borderBottom: '1px solid #F1F5F9' }}>
                                <td className="tabular-nums" style={{ padding: '0.7rem 1rem', color: 'var(--pub-muted)', fontWeight: 700 }}>
                                  {idx + 1}
                                </td>
                                <td style={{ padding: '0.7rem 1rem', fontWeight: 700, color: 'var(--pub-ink)' }}>
                                  {row.name}
                                  {row.weight !== 1 && (
                                    <span style={{ fontSize: '0.72rem', color: 'var(--pub-muted)', marginLeft: '0.4rem' }}>
                                      (Bobot ×{row.weight})
                                    </span>
                                  )}
                                </td>
                                <td style={{ padding: '0.7rem 1rem' }}>
                                  <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                                    {row.judgeScores.map((js) => (
                                      <span
                                        key={js.judgeId}
                                        className="tabular-nums"
                                        style={{
                                          fontSize: '0.74rem',
                                          fontWeight: 700,
                                          backgroundColor: '#F8FAFC',
                                          border: '1px solid #E2E8F0',
                                          borderRadius: '6px',
                                          padding: '0.15rem 0.45rem',
                                          color: '#334155',
                                        }}
                                      >
                                        {js.judgeName}: <strong>{js.scoreValue}</strong>
                                      </span>
                                    ))}
                                  </div>
                                </td>
                                <td className="tabular-nums" style={{ padding: '0.7rem 1rem', textAlign: 'right', fontWeight: 800, color: 'var(--pub-ink)' }}>
                                  {row.subtotal}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* SUB-TAB 3: KLASEMEN RESMI (LEADERBOARD) */}
          {activeSubTab === 'leaderboard' && (
            <div
              style={{
                backgroundColor: 'var(--pub-surface)',
                borderRadius: '16px',
                padding: '1.35rem',
                border: '1px solid var(--pub-line)',
                boxShadow: 'var(--pub-shadow-card)',
                display: 'flex',
                flexDirection: 'column',
                gap: '1rem',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem' }}>
                <strong style={{ fontSize: '0.95rem', color: 'var(--pub-ink)' }}>
                  Klasemen Resmi — {eventInfo.name}
                </strong>
                <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => setLeaderboardCategory('ALL')}
                    style={{
                      padding: '0.35rem 0.75rem',
                      borderRadius: '9999px',
                      border: leaderboardCategory === 'ALL' ? '1px solid var(--pub-coral)' : '1px solid var(--pub-line)',
                      backgroundColor: leaderboardCategory === 'ALL' ? 'var(--pub-coral)' : 'var(--pub-canvas)',
                      color: leaderboardCategory === 'ALL' ? '#FFFFFF' : 'var(--pub-ink)',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Juara Umum
                  </button>
                  {awardCategories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setLeaderboardCategory(cat)}
                      style={{
                        padding: '0.35rem 0.75rem',
                        borderRadius: '9999px',
                        border: leaderboardCategory === cat ? '1px solid var(--pub-coral)' : '1px solid var(--pub-line)',
                        backgroundColor: leaderboardCategory === cat ? 'var(--pub-coral)' : 'var(--pub-canvas)',
                        color: leaderboardCategory === cat ? '#FFFFFF' : 'var(--pub-ink)',
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {filteredLeaderboard.length === 0 ? (
                <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--pub-muted)', fontSize: '0.84rem' }}>
                  Belum ada tim dengan skor masuk pada event ini.
                </div>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ backgroundColor: 'var(--pub-canvas)', borderBottom: '2px solid var(--pub-line)', fontSize: '0.74rem', textTransform: 'uppercase', color: 'var(--pub-muted)' }}>
                        <th style={{ padding: '0.75rem 0.9rem', width: '70px' }}>Peringkat</th>
                        <th style={{ padding: '0.75rem 0.9rem' }}>Kontingen & Pasukan</th>
                        <th style={{ padding: '0.75rem 0.9rem' }}>Jenjang</th>
                        <th style={{ padding: '0.75rem 0.9rem', textAlign: 'right' }}>
                          {leaderboardCategory === 'ALL' ? 'Total Skor' : `Skor ${leaderboardCategory}`}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredLeaderboard.map((row) => {
                        const rankNum = leaderboardCategory === 'ALL' ? row.rank : row.displayRank;
                        const scoreVal = leaderboardCategory === 'ALL' ? row.totalScore : row.displayScore;
                        return (
                          <tr
                            key={row.participantId}
                            style={{
                              borderBottom: '1px solid #F1F5F9',
                              backgroundColor: row.isCurrentTeam ? 'rgba(201, 75, 60, 0.08)' : 'transparent',
                            }}
                          >
                            <td className="tabular-nums" style={{ padding: '0.8rem 0.9rem', fontWeight: 900, color: rankNum <= 3 ? 'var(--pub-coral)' : 'var(--pub-ink)' }}>
                              #{rankNum}
                            </td>
                            <td style={{ padding: '0.8rem 0.9rem' }}>
                              <div style={{ fontWeight: 800, color: 'var(--pub-ink)', display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                                <span>{row.schoolName}</span>
                                {row.isCurrentTeam && (
                                  <span style={{ fontSize: '0.68rem', fontWeight: 800, backgroundColor: 'var(--pub-coral)', color: '#FFFFFF', padding: '0.1rem 0.45rem', borderRadius: '9999px' }}>
                                    Tim Anda
                                  </span>
                                )}
                              </div>
                              <div style={{ fontSize: '0.75rem', color: 'var(--pub-muted)' }}>{row.teamName}</div>
                            </td>
                            <td style={{ padding: '0.8rem 0.9rem', fontSize: '0.8rem', color: '#475569' }}>
                              {row.category}
                            </td>
                            <td className="tabular-nums" style={{ padding: '0.8rem 0.9rem', textAlign: 'right', fontWeight: 900, fontSize: '0.95rem', color: 'var(--pub-teal)' }}>
                              <div>{scoreVal} Pts</div>
                              {leaderboardCategory === 'ALL' && row.penaltyPoints > 0 && (
                                <div style={{ fontSize: '0.67rem', fontWeight: 700, color: '#DC2626' }}>
                                  (Penalti -{row.penaltyPoints})
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
