import React, { useState, useEffect } from 'react';
import { Bell, Check, Clock } from 'lucide-react';
import { formatDurationClock, formatDurationReadable, computeElapsedSeconds } from '../../../utils/formatDuration';

function formatTimeWib(val) {
  if (!val) return '';
  try {
    return (
      new Date(val).toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      }) + ' WIB'
    );
  } catch {
    return '';
  }
}

export default function PesertaLiveDPTracker({
  activeRegistration,
  dpStatus,
  notificationPermission = 'unsupported',
  pushSubscribed = false,
  pushBusy = false,
  pushFeedback = null,
  onRequestNotificationPermission,
  onSimulatePopup,
  onSimulateTopPush,
}) {
  const performanceTimer = dpStatus?.performanceTimer || null;
  const [timerNowMs, setTimerNowMs] = useState(() => Date.now());
  useEffect(() => {
    if (performanceTimer?.status !== 'RUNNING' || !performanceTimer?.startedAt) return undefined;
    setTimerNowMs(Date.now());
    const intervalId = setInterval(() => {
      setTimerNowMs(Date.now());
    }, 1000);
    return () => clearInterval(intervalId);
  }, [performanceTimer?.status, performanceTimer?.startedAt]);

  if (!activeRegistration) return null;

  const steps = Array.isArray(dpStatus?.steps) && dpStatus.steps.length > 0
    ? dpStatus.steps
    : [
      { orderIndex: 1, shortName: 'DP 1', label: 'Cek Dokumen', status: 'UPCOMING' },
      { orderIndex: 2, shortName: 'DP 2', label: 'Photoshoot', status: 'UPCOMING' },
      { orderIndex: 3, shortName: 'DP 3', label: 'Persiapan', status: 'UPCOMING' },
      { orderIndex: 4, shortName: 'DP 4', label: 'Arena Utama', status: 'UPCOMING' },
    ];

  const stepCount = Math.max(1, steps.length);
  const trackInsetPct = 50 / stepCount;
  const trackSpanPct = Math.max(0, 100 - trackInsetPct * 2);

  const currentPos = dpStatus?.currentPos ?? null;
  const isQualified = dpStatus ? Boolean(dpStatus.isQualifiedForDP) : ['VALIDATED', 'SCHEDULED', 'SCORED', 'FEEDBACK_GENERATED', 'FINALIZED'].includes(activeRegistration.status);
  const activeDp = dpStatus?.activeDp || null;

  const liveElapsedSec =
    performanceTimer?.status === 'RUNNING' && performanceTimer?.startedAt
      ? computeElapsedSeconds(performanceTimer.startedAt, null, timerNowMs)
      : performanceTimer?.durationSeconds ?? null;

  // Hitung lebar garis progres berwarna #C94B3C (identik dengan gaya PesertaTimeline)
  let progressPercent = 0;
  if (currentPos === 'FINISHED') {
    progressPercent = 100;
  } else if (typeof currentPos === 'number' && currentPos >= 1) {
    progressPercent =
      stepCount > 1
        ? Math.min(100, ((currentPos - 1) / (stepCount - 1)) * 100)
        : 100;
  }

  const getHeaderBadge = () => {
    if (currentPos === 'FINISHED') {
      return { text: 'SELESAI TAMPIL', bg: '#ECFDF5', color: '#047857', border: '#A7F3D0' };
    }
    if (typeof currentPos === 'number') {
      return { text: `POSISI: DP ${currentPos}`, bg: 'rgba(201, 75, 60, 0.12)', color: '#C94B3C', border: 'rgba(201, 75, 60, 0.35)' };
    }
    if (isQualified) {
      return { text: 'SIAP DIPANGGIL DP 1', bg: '#EFF6FF', color: '#1D4ED8', border: '#BFDBFE' };
    }
    return { text: 'MENUNGGU VALIDASI', bg: '#FEF3C7', color: '#B45309', border: '#FDE68A' };
  };

  const badge = getHeaderBadge();

  return (
    <div
      style={{
        backgroundColor: 'var(--pub-surface)',
        borderRadius: 'var(--pub-radius-card)',
        padding: '1.35rem 1.5rem',
        border: currentPos === 1 ? '1.5px solid #C94B3C' : '1px solid var(--pub-line)',
        boxShadow: 'var(--pub-shadow-card)',
        fontFamily: 'var(--font-sans)',
      }}
    >
      {/* Baris Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '0.75rem',
          marginBottom: '1.15rem',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
            <h3
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: '1.05rem',
                fontWeight: 800,
                color: 'var(--pub-ink)',
                margin: 0,
              }}
            >
              Posisi Pasukan Saat Ini (DP 1 – DP 4)
            </h3>
            <span
              style={{
                fontSize: '0.7rem',
                fontWeight: 800,
                padding: '0.2rem 0.6rem',
                borderRadius: '999px',
                backgroundColor: badge.bg,
                color: badge.color,
                border: `1px solid ${badge.border}`,
                letterSpacing: '0.03em',
              }}
            >
              {badge.text}
            </span>
          </div>
          <p style={{ fontSize: '0.78rem', color: 'var(--pub-muted)', margin: '0.25rem 0 0 0' }}>
            Pantau pergerakan tim secara real-time saat hari pelaksanaan lomba.
          </p>
        </div>

        {/* Kontrol Notifikasi HP */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              {!pushSubscribed && notificationPermission !== 'denied' && onRequestNotificationPermission && (
                <button
                  type="button"
                  disabled={pushBusy}
                  onClick={onRequestNotificationPermission}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    padding: '0.4rem 0.75rem',
                    borderRadius: '9px',
                    border: '1px solid #C94B3C',
                    backgroundColor: 'rgba(201, 75, 60, 0.08)',
                    color: '#C94B3C',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    cursor: pushBusy ? 'wait' : 'pointer',
                    opacity: pushBusy ? 0.7 : 1,
                  }}
                >
                  <Bell size={13} />
                  <span>{pushBusy ? 'Mengaktifkan...' : 'Aktifkan Notifikasi HP'}</span>
                </button>
              )}
                { pushSubscribed && notificationPermission === 'granted' && (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.3rem',
                      padding: '0.3rem 0.65rem',
                      borderRadius: '999px',
                      backgroundColor: '#ECFDF5',
                      color: '#047857',
                      border: '1px solid #A7F3D0',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                    }}
                  >
                    <Bell size={12} />
                    <span>Web Push HP Aktif</span>
                  </span>
                )}
              {(notificationPermission === 'denied' || notificationPermission === 'unsupported') && (
                <span
                  style={{
                    fontSize: '0.72rem',
                    color: 'var(--pub-muted)',
                    backgroundColor: 'var(--pub-canvas)',
                    border: '1px solid var(--pub-line)',
                    padding: '0.28rem 0.6rem',
                    borderRadius: '999px',
                    fontWeight: 600,
                  }}
                >
                  Mode Pop-up &amp; Getar Aktif
                </span>
              )}
            </div>
      </div>

        {/* Horizontal N-Step Progress Bar DP 1..N */}
        <div style={{ position: 'relative', padding: '0.45rem 0 0.25rem 0', marginBottom: '1.1rem' }}>
          {/* Garis Dasar */}
          <div
            className="kompas-dp-track-line"
            style={{
              position: 'absolute',
              top: '21px',
              left: `${trackInsetPct}%`,
              right: `${trackInsetPct}%`,
              height: '3px',
              backgroundColor: 'var(--pub-line)',
              borderRadius: '999px',
              zIndex: 0,
            }}
          />
          {/* Garis Progres Aktif (#C94B3C) */}
          <div
            className="kompas-dp-track-line"
            style={{
              position: 'absolute',
              top: '21px',
              left: `${trackInsetPct}%`,
              width: `${(progressPercent / 100) * trackSpanPct}%`,
              height: '3px',
              backgroundColor: currentPos === 'FINISHED' ? '#059669' : '#C94B3C',
              borderRadius: '999px',
              transition: 'width 0.35s ease',
              zIndex: 1,
            }}
          />

          <div
            className="kompas-grid-4-dp"
            style={{
              position: 'relative',
              zIndex: 2,
              gridTemplateColumns: stepCount !== 4 ? `repeat(${stepCount}, minmax(0, 1fr))` : undefined,
            }}
          >
            {steps.map((step) => {
              const isCompleted = step.status === 'COMPLETED';
              const isActive = step.status === 'ACTIVE';

              const circleBg = isCompleted
                ? '#059669'
                : isActive
                  ? '#C94B3C'
                  : 'var(--pub-surface)';
              const circleBorder = isCompleted
                ? '#059669'
                : isActive
                  ? '#C94B3C'
                  : 'var(--pub-line)';
              const circleColor = isCompleted || isActive ? '#FFFFFF' : 'var(--pub-muted)';

              return (
                <div
                  key={step.orderIndex}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    textAlign: 'center',
                  }}
                >
                  <div
                    style={{
                      width: '30px',
                      height: '30px',
                      borderRadius: '50%',
                      backgroundColor: circleBg,
                      border: `2px solid ${circleBorder}`,
                      color: circleColor,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.78rem',
                      fontWeight: 800,
                      boxShadow: isActive ? '0 0 0 5px rgba(201, 75, 60, 0.16)' : 'none',
                      transition: 'all 0.25s ease',
                    }}
                  >
                    {isCompleted ? <Check size={14} strokeWidth={3} /> : step.orderIndex}
                  </div>

                  <div
                    style={{
                      marginTop: '0.45rem',
                      fontSize: '0.76rem',
                      fontWeight: isActive ? 800 : 700,
                      color: isActive ? '#C94B3C' : isCompleted ? 'var(--pub-ink)' : 'var(--pub-muted)',
                    }}
                  >
                    {step.shortName}
                  </div>
                  <div
                    style={{
                      fontSize: '0.7rem',
                      color: isActive ? 'var(--pub-ink)' : 'var(--pub-muted)',
                      fontWeight: isActive ? 700 : 500,
                      lineHeight: 1.25,
                    }}
                  >
                    {step.label}
                  </div>
                  {step.enteredAt && (
                    <div
                      style={{
                        marginTop: '0.18rem',
                        fontSize: '0.65rem',
                        fontFamily: 'var(--font-mono)',
                        color: isActive ? '#C94B3C' : '#047857',
                        fontWeight: 700,
                      }}
                    >
                      {formatTimeWib(step.enteredAt)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Banner Keterangan Status Aktif */}
        {!isQualified ? (
          <div
            style={{
              padding: '0.8rem 1rem',
              borderRadius: '10px',
              backgroundColor: '#FFFBEB',
              border: '1px solid #FDE68A',
              color: '#92400E',
              fontSize: '0.8rem',
              lineHeight: 1.5,
            }}
          >
            <strong>Belum Masuk Antrean DP 1:</strong> Berkas kontingen Anda masih berstatus{' '}
            <strong>{dpStatus?.participantStatus || activeRegistration.status}</strong>. Setelah divalidasi oleh Admin Panitia, tim Anda akan otomatis masuk ke antrean pemanggilan DP 1.
          </div>
        ) : currentPos === 'FINISHED' ? (
          <div
            style={{
              padding: '0.9rem 1.05rem',
              borderRadius: '10px',
              backgroundColor: '#ECFDF5',
              border: '1px solid #A7F3D0',
              color: '#065F46',
              fontSize: '0.82rem',
              lineHeight: 1.5,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.85rem',
            }}
          >
            <div style={{ flex: '1 1 260px' }}>
              <strong>Penampilan Selesai:</strong> Pasukan telah menyelesaikan seluruh tahapan dari DP 1 hingga DP 4 (Arena Utama). Pantau hasil penilaian pada menu <strong>Nilai &amp; Evaluasi Juri</strong>.
            </div>
            {performanceTimer && liveElapsedSec != null && (
              <div
                style={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #6EE7B7',
                  borderRadius: '10px',
                  padding: '0.5rem 0.85rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.55rem',
                  flexShrink: 0,
                }}
              >
                <Clock size={16} color="#059669" />
                <div>
                  <div style={{ fontSize: '0.67rem', fontWeight: 800, color: '#047857', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Durasi Penampilan (DP 4)
                  </div>
                  <div className="tabular-nums" style={{ fontSize: '1rem', fontWeight: 900, color: '#065F46', fontFamily: 'var(--font-mono)' }}>
                    {formatDurationClock(liveElapsedSec)}{' '}
                    <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.72rem', fontWeight: 700, color: '#047857' }}>
                      ({formatDurationReadable(liveElapsedSec)})
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : typeof currentPos === 'number' && activeDp ? (
          <div
            style={{
              padding: '0.9rem 1.05rem',
              borderRadius: '11px',
              backgroundColor: currentPos === 1 ? 'rgba(201, 75, 60, 0.08)' : currentPos === 4 ? '#FFFBFB' : 'var(--pub-canvas)',
              border: currentPos === 1 || currentPos === 4 ? '1px solid rgba(201, 75, 60, 0.35)' : '1px solid var(--pub-line)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.75rem',
            }}
          >
            <div style={{ flex: '1 1 260px' }}>
              <div style={{ fontSize: '0.84rem', fontWeight: 800, color: currentPos === 1 || currentPos === 4 ? '#C94B3C' : 'var(--pub-ink)' }}>
                {activeDp.name}
                {activeDp.dp4ScoringOpen && (
                  <span
                    style={{
                      marginLeft: '0.5rem',
                      fontSize: '0.68rem',
                      fontWeight: 800,
                      padding: '0.15rem 0.5rem',
                      borderRadius: '999px',
                      backgroundColor: '#FEE2E2',
                      color: '#DC2626',
                    }}
                  >
                    PENILAIAN JURI TERBUKA
                  </span>
                )}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--pub-muted)', marginTop: '0.2rem', lineHeight: 1.45 }}>
                {activeDp.instruction}
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              {currentPos === 4 && performanceTimer?.status === 'IDLE' && (
                <div
                  className="tabular-nums"
                  style={{
                    fontSize: '0.78rem',
                    fontWeight: 800,
                    fontFamily: 'var(--font-mono)',
                    color: '#475569',
                    backgroundColor: '#F1F5F9',
                    border: '1px solid #CBD5E1',
                    padding: '0.35rem 0.72rem',
                    borderRadius: '8px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.38rem',
                    whiteSpace: 'nowrap',
                  }}
                >
                  <Clock size={13} color="#64748B" />
                  <span>00:00 (Siap Mulai)</span>
                </div>
              )}
              {currentPos === 4 && performanceTimer?.status === 'RUNNING' && liveElapsedSec != null && (
                <div
                  className="tabular-nums"
                  style={{
                    fontSize: '0.85rem',
                    fontWeight: 900,
                    fontFamily: 'var(--font-mono)',
                    color: '#FFFFFF',
                    backgroundColor: '#0F172A',
                    padding: '0.38rem 0.78rem',
                    borderRadius: '8px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    whiteSpace: 'nowrap',
                  }}
                >
                  <Clock size={14} color="#F87171" />
                  <span>{formatDurationClock(liveElapsedSec)}</span>
                </div>
              )}
              {currentPos === 4 && performanceTimer?.status === 'STOPPED' && liveElapsedSec != null && (
                <div
                  className="tabular-nums"
                  style={{
                    fontSize: '0.82rem',
                    fontWeight: 900,
                    fontFamily: 'var(--font-mono)',
                    color: '#065F46',
                    backgroundColor: '#ECFDF5',
                    border: '1px solid #6EE7B7',
                    padding: '0.36rem 0.75rem',
                    borderRadius: '8px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    whiteSpace: 'nowrap',
                  }}
                >
                  <Clock size={13} color="#059669" />
                  <span>Selesai Timer: {formatDurationClock(liveElapsedSec)}</span>
                </div>
              )}
              {activeDp.enteredAt && (
                <div
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    color: 'var(--pub-ink)',
                    backgroundColor: 'var(--pub-surface)',
                    border: '1px solid var(--pub-line)',
                    padding: '0.35rem 0.7rem',
                    borderRadius: '8px',
                    whiteSpace: 'nowrap',
                  }}
                >
                  Masuk: <span className="tabular-nums">{formatTimeWib(activeDp.enteredAt)}</span>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div
            style={{
              padding: '0.85rem 1rem',
              borderRadius: '10px',
              backgroundColor: 'var(--pub-canvas)',
              border: '1px solid var(--pub-line)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.65rem',
              fontSize: '0.8rem',
              color: 'var(--pub-ink)',
            }}
          >
            <div>
              <strong>Menunggu Panggilan DP 1:</strong> Tim Anda sudah tervalidasi dan siap dipanggil oleh Panitia Pos DP 1.
            </div>
            {(dpStatus?.currentlyInPos1 || dpStatus?.currentlyInPos4) && (
              <div style={{ fontSize: '0.74rem', color: 'var(--pub-muted)', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                {dpStatus?.currentlyInPos1 && (
                  <span>
                    Sedang di DP 1: <strong style={{ color: 'var(--pub-ink)' }}>{dpStatus.currentlyInPos1.teamName}</strong>
                  </span>
                )}
                {dpStatus?.currentlyInPos4 && (
                  <span>
                    Tampil di Arena: <strong style={{ color: 'var(--pub-ink)' }}>{dpStatus.currentlyInPos4.teamName}</strong>
                  </span>
                )}
              </div>
            )}
          </div>
        )}

        {/* Baris Simulasi Notifikasi */}
        {(onSimulatePopup || onSimulateTopPush) && (
          <div
            style={{
              marginTop: '0.95rem',
              paddingTop: '0.85rem',
              borderTop: '1px dashed var(--pub-line)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '0.6rem',
            }}
          >
            <span style={{ fontSize: '0.74rem', color: 'var(--pub-muted)', fontWeight: 600 }}>
              Uji Tampilan Notifikasi:
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
              {onSimulatePopup && (
                <button
                  type="button"
                  onClick={onSimulatePopup}
                  style={{
                    padding: '0.35rem 0.7rem',
                    borderRadius: '8px',
                    border: '1px solid var(--pub-line)',
                    backgroundColor: 'var(--pub-canvas)',
                    color: 'var(--pub-ink)',
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Simulasi Pop-up (Dalam Web)
                </button>
              )}
              {onSimulateTopPush && (
                <>
                  <button
                    type="button"
                    disabled={pushBusy}
                    onClick={() => onSimulateTopPush(0)}
                    style={{
                      padding: '0.35rem 0.7rem',
                      borderRadius: '8px',
                      border: '1px solid rgba(201, 75, 60, 0.35)',
                      backgroundColor: 'rgba(201, 75, 60, 0.06)',
                      color: '#C94B3C',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      cursor: pushBusy ? 'wait' : 'pointer',
                      opacity: pushBusy ? 0.7 : 1,
                    }}
                  >
                    Simulasi Notif Atas HP
                  </button>
                  <button
                    type="button"
                    disabled={pushBusy}
                    onClick={() => onSimulateTopPush(5)}
                    style={{
                      padding: '0.35rem 0.7rem',
                      borderRadius: '8px',
                      border: '1px solid var(--pub-line)',
                      backgroundColor: 'var(--pub-surface)',
                      color: 'var(--pub-muted)',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      cursor: pushBusy ? 'wait' : 'pointer',
                      opacity: pushBusy ? 0.7 : 1,
                    }}
                    title="Kirim notifikasi push 5 detik kemudian agar Anda bisa keluar browser / mematikan layar terlebih dahulu"
                  >
                    Tes 5 Detik (Tutup/Kunci Layar)
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {pushFeedback?.text && (
          <div
            style={{
              marginTop: '0.65rem',
              padding: '0.6rem 0.85rem',
              borderRadius: '9px',
              fontSize: '0.76rem',
              lineHeight: 1.45,
              backgroundColor:
                pushFeedback.type === 'success'
                  ? '#ECFDF5'
                  : pushFeedback.type === 'error'
                    ? '#FEF2F2'
                    : '#EFF6FF',
              border:
                pushFeedback.type === 'success'
                  ? '1px solid #A7F3D0'
                  : pushFeedback.type === 'error'
                    ? '1px solid #FECACA'
                    : '1px solid #BFDBFE',
              color:
                pushFeedback.type === 'success'
                  ? '#065F46'
                  : pushFeedback.type === 'error'
                    ? '#991B1B'
                    : '#1E40AF',
            }}
          >
            {pushFeedback.text}
          </div>
        )}
      </div>
      );
}

