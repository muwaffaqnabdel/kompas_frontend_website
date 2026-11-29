import React, { useState, useEffect } from 'react';
import {
  GitCommit,
  CheckCircle2,
  Clock,
  Users,
  Shield,
  ArrowDown,
  Activity,
  Play,
  RotateCcw,
  AlertTriangle,
  UserCheck,
  ChevronRight,
  Flame,
  Camera,
  FileCheck2,
  Tv,
} from 'lucide-react';
import { TableSkeleton } from '../../common/Skeleton';

// Helper Icon resolver berdasarkan ID Pos (Aman dari serialisasi JSON)
const getPosIcon = (posId) => {
  switch (posId) {
    case 1:
      return FileCheck2;
    case 2:
      return Camera;
    case 3:
      return Flame;
    case 4:
    default:
      return Tv;
  }
};

export default function AdminPanitiaDPMonitoring({ currentEvent }) {
  const eventId = currentEvent?.id || currentEvent?.slug || '';

  const [dpData, setDpData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [simulationToast, setSimulationToast] = useState(null);
  const [isConnectedLive, setIsConnectedLive] = useState(true);
  const [isAdvancing, setIsAdvancing] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  // Fungsi Fetch Status Pos DP nyata dari Backend DB
  const fetchDPStatus = async (isSilent = false) => {
    if (!eventId) {
      setLoading(false);
      return;
    }
    if (!isSilent) setLoading(true);
    try {
      const res = await fetch(
        `/api/dp/status?eventId=${encodeURIComponent(eventId)}`,
        { credentials: 'include' }
      );
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      if (data.success && Array.isArray(data.decisionPoints)) {
        setDpData(data.decisionPoints);
        setIsConnectedLive(true);
      }
    } catch (err) {
      if (!isSilent) console.warn('Koneksi status live DP backend:', err);
      setIsConnectedLive(false);
    } finally {
      if (!isSilent) setLoading(false);
    }
  };

  // Live polling dari backend setiap 4 detik & listener event perpindahan tim
  useEffect(() => {
    setDpData([]);
    fetchDPStatus(false);

    const intervalId = setInterval(() => {
      fetchDPStatus(true);
    }, 4000);

    const handleExternalMove = () => {
      fetchDPStatus(true);
    };

    window.addEventListener('kompas_dp_moved', handleExternalMove);
    window.addEventListener('storage', handleExternalMove);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener('kompas_dp_moved', handleExternalMove);
      window.removeEventListener('storage', handleExternalMove);
    };
  }, [eventId]);

  const showToast = (msg) => {
    setSimulationToast(msg);
    setTimeout(() => setSimulationToast(null), 3500);
  };

  // Simulasi Majukan Pasukan 1 Langkah (Langsung ke DB)
  const handleSimulateAdvance = async () => {
    setIsAdvancing(true);
    try {
      const res = await fetch('/api/dp/move', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          eventId,
          participantId: 'SIMULATE_NEXT',
          operatorName: 'Admin Panitia (Simulasi Maju)',
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast(data.message || 'Pasukan bergerak maju ke pos berikutnya.');
        await fetchDPStatus(true);
        window.dispatchEvent(new CustomEvent('kompas_dp_moved'));
      } else {
        showToast(data.message || 'Gagal memajukan alur pos DP.');
      }
    } catch (e) {
      showToast('Gagal terhubung ke server untuk memperbarui pos DP.');
    } finally {
      setIsAdvancing(false);
    }
  };

  const handleResetSimulation = async () => {
    setIsResetting(true);
    try {
      const res = await fetch('/api/dp/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ eventId }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast('Alur seluruh pos DP berhasil direset ke kondisi steril.');
        await fetchDPStatus(true);
        window.dispatchEvent(new CustomEvent('kompas_dp_moved'));
      } else {
        showToast(data.message || 'Gagal mereset alur pos DP.');
      }
    } catch (e) {
      showToast('Gagal terhubung ke server saat mereset alur DP.');
    } finally {
      setIsResetting(false);
    }
  };

  if (loading && dpData.length === 0) {
    return <TableSkeleton rows={4} showKpis={false} />;
  }

  return (
    <div
      style={{
        backgroundColor: 'var(--pub-surface)',
        borderRadius: 'var(--pub-radius-card)',
        padding: '1.75rem',
        border: '1px solid var(--pub-line)',
        boxShadow: 'var(--pub-shadow-card)',
        fontFamily: 'var(--font-sans)',
      }}
    >
      {/* Header Monitoring */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '1.5rem',
          flexWrap: 'wrap',
          gap: '1rem',
          borderBottom: '1px solid var(--pub-line)',
          paddingBottom: '1.15rem',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', marginBottom: '0.35rem' }}>
            <span
              style={{
                backgroundColor: 'var(--pub-teal-light)',
                color: 'var(--pub-teal)',
                padding: '0.2rem 0.65rem',
                borderRadius: '6px',
                fontSize: '0.725rem',
                fontWeight: 700,
                letterSpacing: '0.04em',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
              }}
            >
              <Activity size={13} />
              LIVE MONITORING HARI H
            </span>
            {isConnectedLive ? (
              <span
                style={{
                  backgroundColor: '#ECFDF5',
                  color: '#047857',
                  border: '1px solid #A7F3D0',
                  padding: '0.2rem 0.55rem',
                  borderRadius: '6px',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                }}
              >
                <span
                  style={{
                    width: '6px',
                    height: '6px',
                    borderRadius: '50%',
                    backgroundColor: '#10B981',
                    boxShadow: '0 0 6px #10B981',
                  }}
                />
                SYNC LIVE OPERATOR DP
              </span>
            ) : (
              <span
                style={{
                  backgroundColor: '#F1F5F9',
                  color: '#64748B',
                  border: '1px solid #CBD5E1',
                  padding: '0.2rem 0.55rem',
                  borderRadius: '6px',
                  fontSize: '0.7rem',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                }}
              >
                MODE LOKAL
              </span>
            )}
            <span style={{ fontSize: '0.8rem', color: 'var(--muted-slate)' }}>
              Format Banjar Operasional (Pos 01 &rarr; Pos 04)
            </span>
          </div>

          <h3
            style={{
              fontFamily: 'var(--font-heading)',
              fontSize: '1.25rem',
              fontWeight: 800,
              letterSpacing: '-0.015em',
              color: 'var(--pub-ink)',
              margin: '0 0 0.25rem 0',
            }}
          >
            Monitoring Alur Pos DP (Decision Points) Hari H
          </h3>
          <p style={{ fontSize: '0.825rem', color: 'var(--pub-muted)', margin: 0, maxWidth: '720px' }}>
            Pantau pergerakan nama sekolah dan tim yang sedang berada di setiap pos persiapan secara berurutan (banjar), lengkap dengan kapasitas atomic lock dan antrean peleton.
          </p>
        </div>

        {/* Demo Controls: Simulasi Majukan Tim */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={handleResetSimulation}
            disabled={isResetting || isAdvancing}
            className="pub-btn-outline"
            style={{
              fontSize: '0.775rem',
              padding: '0.45rem 0.85rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              fontWeight: 600,
              opacity: isResetting ? 0.7 : 1,
            }}
            title="Kembalikan posisi simulasi pasukan ke awal"
          >
            <RotateCcw size={13} className={isResetting ? 'animate-spin' : ''} />
            <span>{isResetting ? 'Mereset...' : 'Reset Pos'}</span>
          </button>

          <button
            type="button"
            onClick={handleSimulateAdvance}
            disabled={isAdvancing || isResetting}
            className="pub-btn-coral"
            style={{
              fontSize: '0.775rem',
              padding: '0.45rem 1rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              fontWeight: 700,
              boxShadow: '0 2px 4px rgba(201, 75, 60, 0.2)',
              opacity: isAdvancing ? 0.7 : 1,
            }}
            title="Simulasikan tim maju ke pos berikutnya"
          >
            <Play size={13} fill="currentColor" />
            <span>{isAdvancing ? 'Memajukan Tim...' : 'Simulasikan Pasukan Maju Pos'}</span>
          </button>
        </div>
      </div>

      {/* Toast Feedback */}
      {simulationToast && (
        <div
          style={{
            backgroundColor: 'var(--emerald-light)',
            color: 'var(--emerald-text)',
            border: '1px solid var(--emerald)',
            borderRadius: '8px',
            padding: '0.75rem 1rem',
            fontSize: '0.825rem',
            fontWeight: 600,
            marginBottom: '1.25rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
          }}
        >
          <CheckCircle2 size={16} />
          <span>{simulationToast}</span>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAMPILAN BERBANJAR (VERTIKAL: POS 1 -> POS 2 -> POS 3 -> POS 4) */}
      {/* ======================================================== */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0' }}>
        {dpData.map((dp, index) => {
          const Icon = getPosIcon(dp.id);
          const isLast = index === dpData.length - 1;
          const hasActiveTeam = !!dp.activeTeam;
          const badgeBg = dp.badgeColor?.bg || '#FEF3C7';
          const badgeText = dp.badgeColor?.text || '#B45309';
          const badgeBorder = dp.badgeColor?.border || '#FDE68A';
          const queueTeamsList = dp.queueTeams || [];

          return (
            <React.Fragment key={dp.id || index}>
              {/* CARD POS (BANJAR ROW) */}
              <div
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '14px',
                  border: hasActiveTeam ? '1.5px solid var(--pub-line)' : '1px dashed var(--pub-line)',
                  borderLeft: `5px solid ${
                    dp.status === 'PERFORMING'
                      ? 'var(--crimson)'
                      : hasActiveTeam
                      ? 'var(--pub-coral)'
                      : 'var(--emerald)'
                  }`,
                  boxShadow: hasActiveTeam
                    ? '0 4px 12px -2px rgba(15, 23, 42, 0.05)'
                    : 'none',
                  padding: '1.35rem 1.5rem',
                  display: 'grid',
                  gridTemplateColumns: 'minmax(220px, 1.1fr) minmax(280px, 1.8fr) minmax(220px, 1.1fr)',
                  gap: '1.5rem',
                  alignItems: 'center',
                  transition: 'all 0.2s ease',
                }}
              >
                {/* KOLOM 1: IDENTITAS POS & OPERATOR */}
                <div style={{ borderRight: '1px solid var(--pub-line)', paddingRight: '1.25rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.45rem' }}>
                    <div
                      style={{
                        width: '34px',
                        height: '34px',
                        borderRadius: '8px',
                        backgroundColor:
                          dp.status === 'PERFORMING'
                            ? '#FEE2E2'
                            : hasActiveTeam
                            ? 'var(--pub-coral-pale)'
                            : '#ECFDF5',
                        color:
                          dp.status === 'PERFORMING'
                            ? 'var(--crimson)'
                            : hasActiveTeam
                            ? 'var(--pub-coral-dark)'
                            : 'var(--emerald)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Icon size={18} />
                    </div>

                    <div>
                      <div
                        style={{
                          fontSize: '0.7rem',
                          fontWeight: 800,
                          color: 'var(--pub-coral)',
                          letterSpacing: '0.08em',
                          textTransform: 'uppercase',
                        }}
                      >
                        {dp.posCode}
                      </div>
                      <h4
                        style={{
                          fontFamily: 'var(--font-heading)',
                          fontSize: '0.975rem',
                          fontWeight: 800,
                          color: 'var(--pub-ink)',
                          margin: 0,
                          lineHeight: 1.25,
                        }}
                      >
                        {dp.name}
                      </h4>
                    </div>
                  </div>

                  <p
                    style={{
                      fontSize: '0.75rem',
                      color: 'var(--pub-muted)',
                      margin: '0.35rem 0 0.65rem 0',
                      lineHeight: 1.4,
                    }}
                  >
                    {dp.shortDesc}
                  </p>

                  {/* Operator & Kapasitas Proteksi */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', fontSize: '0.725rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--slate-text)' }}>
                      <UserCheck size={13} style={{ color: 'var(--pub-coral)' }} />
                      <span>{dp.operator}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--pub-muted)' }}>
                      <Shield size={13} style={{ color: 'var(--emerald)' }} />
                      <span>Kapasitas Proteksi: <strong>Maks. 1 Tim</strong></span>
                    </div>
                  </div>
                </div>

                {/* KOLOM 2: TIM YANG SEDANG AKTIF DI POS INI (NAMA SEKOLAH JELAS) */}
                <div style={{ paddingRight: '1rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                    <span
                      style={{
                        fontSize: '0.7rem',
                        fontWeight: 800,
                        textTransform: 'uppercase',
                        letterSpacing: '0.06em',
                        color: hasActiveTeam ? 'var(--pub-navy)' : 'var(--pub-muted)',
                      }}
                    >
                      TIM AKTIF DI POS INI:
                    </span>

                    <span
                      style={{
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        backgroundColor: badgeBg,
                        color: badgeText,
                        border: `1px solid ${badgeBorder}`,
                        padding: '0.15rem 0.55rem',
                        borderRadius: '6px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                      }}
                    >
                      {dp.status === 'PERFORMING' && (
                        <span
                          style={{
                            width: '6px',
                            height: '6px',
                            borderRadius: '50%',
                            backgroundColor: 'var(--crimson)',
                            display: 'inline-block',
                          }}
                        />
                      )}
                      {dp.statusLabel}
                    </span>
                  </div>

                  {hasActiveTeam && dp.activeTeam ? (
                    <div
                      style={{
                        backgroundColor: 'var(--pub-canvas)',
                        borderRadius: '10px',
                        padding: '0.85rem 1rem',
                        border: '1px solid var(--pub-line)',
                      }}
                    >
                      {/* Nama Sekolah & Pasukan Utama */}
                      <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <span
                          className="tabular-nums"
                          style={{
                            fontSize: '0.8rem',
                            fontWeight: 800,
                            backgroundColor: 'var(--pub-navy)',
                            color: '#FFFFFF',
                            padding: '0.15rem 0.45rem',
                            borderRadius: '4px',
                          }}
                        >
                          NO. {dp.activeTeam.orderNumber}
                        </span>
                        <span
                          style={{
                            fontSize: '1.05rem',
                            fontWeight: 800,
                            color: 'var(--pub-ink)',
                            fontFamily: 'var(--font-heading)',
                          }}
                        >
                          {dp.activeTeam.school}
                        </span>
                        <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--pub-coral)' }}>
                          ({dp.activeTeam.teamName})
                        </span>
                      </div>

                      {/* Detail Personel, Waktu Masuk, Danton */}
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.85rem',
                          fontSize: '0.75rem',
                          color: 'var(--slate-text)',
                          marginTop: '0.45rem',
                          flexWrap: 'wrap',
                        }}
                      >
                        <span>
                          Danton: <strong>{dp.activeTeam.danton}</strong>
                        </span>
                        <span>•</span>
                        <span>{dp.activeTeam.members} Personel</span>
                        <span>•</span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', color: 'var(--pub-muted)' }}>
                          <Clock size={12} />
                          Masuk: <strong>{dp.activeTeam.entryTime}</strong> ({dp.activeTeam.elapsedTime})
                        </span>
                      </div>

                      {/* Catatan Progres Pos */}
                      <div
                        style={{
                          fontSize: '0.725rem',
                          color: 'var(--pub-muted)',
                          marginTop: '0.35rem',
                          fontStyle: 'italic',
                          borderTop: '1px dashed var(--pub-line)',
                          paddingTop: '0.35rem',
                        }}
                      >
                        {dp.activeTeam.notes}
                      </div>
                    </div>
                  ) : (
                    /* Kondisi Pos Sedang Kosong / Tersedia */
                    <div
                      style={{
                        backgroundColor: '#F8FAFC',
                        borderRadius: '10px',
                        padding: '1rem',
                        border: '1px dashed #CBD5E1',
                        textAlign: 'center',
                      }}
                    >
                      <div style={{ fontSize: '0.825rem', fontWeight: 700, color: 'var(--emerald)' }}>
                        ✓ Pos Kosong — Siap Menerima Pasukan Berikutnya
                      </div>
                      {dp.lastTeam && (
                        <div style={{ fontSize: '0.725rem', color: 'var(--pub-muted)', marginTop: '0.25rem' }}>
                          Terakhir diproses: <strong>{dp.lastTeam.school} (No. {dp.lastTeam.orderNumber})</strong> — {dp.lastTeam.time}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* KOLOM 3: ANTREAN MENUNGGU DI LUAR POS INI */}
                <div style={{ borderLeft: '1px solid var(--pub-line)', paddingLeft: '1.25rem' }}>
                  <div style={{ fontSize: '0.7rem', fontWeight: 800, textTransform: 'uppercase', color: 'var(--pub-muted)', marginBottom: '0.45rem', letterSpacing: '0.06em' }}>
                    ANTREAN PASUKAN ({queueTeamsList.length} TIM):
                  </div>

                  {queueTeamsList.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                      {queueTeamsList.map((qt, qIdx) => (
                        <div
                          key={qIdx}
                          style={{
                            backgroundColor: 'var(--pub-canvas)',
                            padding: '0.5rem 0.65rem',
                            borderRadius: '8px',
                            border: '1px solid var(--pub-line)',
                            fontSize: '0.75rem',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                            <span
                              className="tabular-nums"
                              style={{
                                fontSize: '0.675rem',
                                fontWeight: 700,
                                backgroundColor: 'var(--pub-sand)',
                                color: 'var(--pub-navy)',
                                padding: '0.1rem 0.35rem',
                                borderRadius: '3px',
                              }}
                            >
                              #{qt.orderNumber}
                            </span>
                            <span style={{ fontWeight: 700, color: 'var(--pub-ink)' }}>
                              {qt.school}
                            </span>
                          </div>
                          <div style={{ fontSize: '0.675rem', color: 'var(--pub-muted)', marginTop: '0.15rem' }}>
                            {qt.status}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div
                      style={{
                        padding: '0.65rem 0.75rem',
                        backgroundColor: '#F8FAFC',
                        borderRadius: '8px',
                        border: '1px solid #E2E8F0',
                        fontSize: '0.75rem',
                        color: 'var(--pub-muted)',
                        textAlign: 'center',
                      }}
                    >
                      Tidak ada antrean menunggu
                    </div>
                  )}
                </div>
              </div>

              {/* VERTICAL FLOW CONNECTOR (TANDA ALUR BERBANJAR DARI POS SEBELUMNYA KE POS BERIKUTNYA) */}
              {!isLast && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '0.5rem 0',
                    position: 'relative',
                  }}
                >
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      backgroundColor: 'var(--pub-surface)',
                      border: '1px solid var(--pub-line)',
                      padding: '0.25rem 0.75rem',
                      borderRadius: '20px',
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      color: 'var(--pub-coral)',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.02)',
                      zIndex: 2,
                    }}
                  >
                    <ArrowDown size={13} style={{ color: 'var(--pub-coral)' }} />
                    <span>Lolos Verifikasi & Maju ke Pos Berikutnya</span>
                    <ArrowDown size={13} style={{ color: 'var(--pub-coral)' }} />
                  </div>
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
