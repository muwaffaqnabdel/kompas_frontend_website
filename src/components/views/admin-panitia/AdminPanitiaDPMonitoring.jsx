import React, { useState, useEffect } from 'react';
import {
  GitCommit,
  Clock,
  Users,
  Shield,
  ArrowDown,
  Activity,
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
  const [isConnectedLive, setIsConnectedLive] = useState(true);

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
        <div style={{ width: '100%' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '0.4rem' }}>
            <span
              style={{
                backgroundColor: 'var(--pub-teal-light)',
                color: 'var(--pub-teal)',
                padding: '0.2rem 0.55rem',
                borderRadius: '6px',
                fontSize: '0.68rem',
                fontWeight: 700,
                letterSpacing: '0.03em',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                whiteSpace: 'nowrap',
              }}
            >
              <Activity size={12} />
              LIVE HARI H
            </span>
            {isConnectedLive ? (
              <span
                style={{
                  backgroundColor: '#ECFDF5',
                  color: '#047857',
                  border: '1px solid #A7F3D0',
                  padding: '0.2rem 0.55rem',
                  borderRadius: '6px',
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  letterSpacing: '0.02em',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  whiteSpace: 'nowrap',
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
                SYNC LIVE DP
              </span>
            ) : (
              <span
                style={{
                  backgroundColor: '#F1F5F9',
                  color: '#64748B',
                  border: '1px solid #CBD5E1',
                  padding: '0.2rem 0.55rem',
                  borderRadius: '6px',
                  fontSize: '0.68rem',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  whiteSpace: 'nowrap',
                }}
              >
                MODE LOKAL
              </span>
            )}
            <span style={{ fontSize: '0.76rem', color: 'var(--muted-slate)', fontWeight: 600 }}>
              Pos 01 &rarr; Pos 0{Math.max(1, dpData.length)}
            </span>
          </div>

          <h3
            style={{
              fontFamily: 'var(--font-heading)',
              fontSize: '1.18rem',
              fontWeight: 800,
              letterSpacing: '-0.015em',
              color: 'var(--pub-ink)',
              margin: '0 0 0.25rem 0',
              lineHeight: 1.25,
            }}
          >
            Monitoring Lapangan Pos DP
          </h3>
          <p style={{ fontSize: '0.8rem', color: 'var(--pub-muted)', margin: 0, lineHeight: 1.45 }}>
            Pantau posisi tim aktif dan antrean di tiap Pos DP secara real-time.
          </p>
        </div>
      </div>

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
                className="kompas-dp-monitor-row"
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
                  padding: '1.25rem 1.35rem',
                  transition: 'all 0.2s ease',
                }}
              >
                {/* KOLOM 1: IDENTITAS POS & OPERATOR */}
                <div className="kompas-dp-monitor-col-divider">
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

                    <div style={{ minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: '0.68rem',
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
                          fontSize: '0.95rem',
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

                  {/* Operator & Kapasitas Proteksi */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', fontSize: '0.73rem', marginTop: '0.35rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--slate-text)' }}>
                      <UserCheck size={13} style={{ color: 'var(--pub-coral)', flexShrink: 0 }} />
                      <span>{dp.operator}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--pub-muted)' }}>
                      <Shield size={13} style={{ color: 'var(--emerald)', flexShrink: 0 }} />
                      <span>Maks. <strong>1 Tim / Pos</strong></span>
                    </div>
                  </div>
                </div>

                {/* KOLOM 2: TIM YANG SEDANG AKTIF DI POS INI */}
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.5rem' }}>
                    <span
                      style={{
                        fontSize: '0.68rem',
                        fontWeight: 800,
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        color: hasActiveTeam ? 'var(--pub-navy)' : 'var(--pub-muted)',
                      }}
                    >
                      TIM AKTIF:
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
                      <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--emerald)' }}>
                        ✓ Pos Kosong — Siap Masuk
                      </div>
                      {dp.lastTeam && (
                        <div style={{ fontSize: '0.71rem', color: 'var(--pub-muted)', marginTop: '0.25rem' }}>
                          Terakhir: <strong>{dp.lastTeam.school} (#{dp.lastTeam.orderNumber})</strong> · {dp.lastTeam.time}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* KOLOM 3: ANTREAN MENUNGGU DI LUAR POS INI */}
                <div className="kompas-dp-monitor-col-queue" style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '0.68rem', fontWeight: 800, textTransform: 'uppercase', color: 'var(--pub-muted)', marginBottom: '0.45rem', letterSpacing: '0.05em' }}>
                    ANTREAN ({queueTeamsList.length} TIM):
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
                          fontSize: '0.74rem',
                          color: 'var(--pub-muted)',
                          textAlign: 'center',
                        }}
                      >
                        Tidak ada antrean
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
                    <span>Lanjut ke Pos Berikutnya</span>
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
