import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  Eye,
  Search,
  X,
  FileCheck,
  Users,
  Camera,
  Clock,
  Award,
  Lock,
  User,
  Play,
  Square,
  RotateCcw,
} from 'lucide-react';
import DocumentPreviewModal from '../../common/DocumentPreviewModal';
import { formatDurationClock, formatDurationReadable, computeElapsedSeconds } from '../../../utils/formatDuration';

function formatWibClock(val) {
  if (!val) return '-';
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
    return '-';
  }
}

export default function PanitiaDPWorkstation({
  posIndex = 1,
  notification,
  dpStatus,
  onFinishDP,
  teamName,
  school,
  orderNumber,
  members = 16,
  entryTime = '-',
  activeTeamData = null,
  allParticipants = [],
  dp4TimerState = null,
  dp4TimerBusy = false,
  onDp4TimerAction,
  isMoveSaving = false,
}) {
  // State untuk Pos 1 Dokumen & Cek Fisik Pasukan (100% DB)
  const [pos1Tab, setPos1Tab] = useState('docs'); // 'docs' | 'members'
  const [checkedDocs, setCheckedDocs] = useState({});
  const [docVerificationNote, setDocVerificationNote] = useState('Berkas fisik dan kehadiran pasukan telah diperiksa sesuai data pendaftaran.');
  const [previewDoc, setPreviewDoc] = useState(null);
  const [showAllDocsModal, setShowAllDocsModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const isDocCheckPos = posIndex === 1;
  const activeDocs = Array.isArray(activeTeamData?.documents) ? activeTeamData.documents : [];
  const activeMembers = Array.isArray(activeTeamData?.members) ? activeTeamData.members : [];
  const [timerNowMs, setTimerNowMs] = useState(() => Date.now());

  const timerStatus = dp4TimerState?.status || 'IDLE';
  const timerStartedAt = dp4TimerState?.startedAt || null;
  const timerStoppedAt = dp4TimerState?.stoppedAt || null;

  useEffect(() => {
    if (posIndex !== 4 || !teamName || timerStatus !== 'RUNNING' || !timerStartedAt) return undefined;
    setTimerNowMs(Date.now());
    const intervalId = setInterval(() => {
      setTimerNowMs(Date.now());
    }, 250);
    return () => clearInterval(intervalId);
  }, [posIndex, teamName, timerStatus, timerStartedAt]);

  let dp4ElapsedSec = 0;
  if (posIndex === 4) {
    if (timerStatus === 'RUNNING' && timerStartedAt) {
      dp4ElapsedSec = computeElapsedSeconds(timerStartedAt, null, timerNowMs);
    } else if (timerStatus === 'STOPPED') {
      dp4ElapsedSec =
        dp4TimerState?.durationSeconds != null
          ? Number(dp4TimerState.durationSeconds)
          : computeElapsedSeconds(timerStartedAt, timerStoppedAt);
    }
  }
  const dp4TimerLabel = formatDurationClock(dp4ElapsedSec);

  // Reset checklist fisik saat ganti tim aktif di Pos 1
  useEffect(() => {
    setPos1Tab('docs');
    const nextMap = {};
    for (const d of activeDocs) {
      nextMap[d.id] = d.status === 'VERIFIED';
    }
    setCheckedDocs(nextMap);
  }, [activeTeamData?.id, activeDocs.length]);

  // Filter participants untuk modal dokumen
  const filteredParticipants = allParticipants.filter(
    (p) =>
      (p.teamName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.schoolName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(p.queueNumber || '').includes(searchQuery)
  );

  // Cek apakah pos ini memiliki tim aktif
  const hasActiveTeam = !!teamName;

  const getEmptyPosInfo = () => {
    switch (posIndex) {
      case 2:
        return {
          icon: Camera,
          color: '#0284c7',
          title: 'Pos 02 (Photoshoot) Siap & Steril',
          desc: 'Belum ada pasukan aktif di studio foto. Pasukan akan otomatis masuk ke Pos 02 setelah diverifikasi sah dan dialirkan dari Pos 01 (Dokumen).',
        };
      case 3:
        return {
          icon: Clock,
          color: '#d97706',
          title: 'Pos 03 (Daerah Persiapan & Pemanasan) Siap & Steril',
          desc: 'Belum ada pasukan di ruang pemanasan. Pasukan akan otomatis masuk ke Pos 03 setelah sesi foto di Pos 02 selesai dan dialirkan.',
        };
      case 4:
        return {
          icon: Award,
          color: '#dc2626',
          title: 'Pos 04 (Arena Panggung Utama) Siap & Steril',
          desc: 'Belum ada pasukan yang tampil di lapangan utama. Pasukan akan otomatis masuk ke arena Pos 04 setelah persiapan di Pos 03 tuntas.',
        };
      case 1:
      default:
        return {
          icon: FileCheck,
          color: 'var(--pub-teal)',
          title: 'Pos 01 Siap — Belum Ada Pasukan di Ruang Pemeriksaan',
          desc: 'Seluruh peserta sedang berada di sekitar area lomba. Silakan klik tombol "📢 Panggil Masuk DP 1" pada daftar antrean di bawah untuk memanggil pasukan masuk ke verifikasi berkas.',
        };
    }
  };

  const emptyInfo = getEmptyPosInfo();
  const EmptyIcon = emptyInfo.icon;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', fontFamily: 'var(--font-sans)' }}>
      {/* Notification Banner */}
      {notification && (
        <div
          style={{
            padding: '1rem 1.25rem',
            borderRadius: '12px',
            backgroundColor: notification.type === 'danger' ? 'var(--pub-coral-pale)' : 'var(--pub-teal-light)',
            color: notification.type === 'danger' ? 'var(--pub-coral)' : 'var(--pub-teal)',
            border: `1px solid ${notification.type === 'danger' ? 'var(--pub-coral)' : 'var(--pub-teal)'}`,
            fontWeight: 700,
            fontSize: '0.875rem',
            lineHeight: 1.5,
          }}
        >
          {notification.msg}
        </div>
      )}

      {/* Main Workstation Card */}
      <div
        style={{
          backgroundColor: 'var(--pub-surface)',
          borderRadius: 'var(--pub-radius-card)',
          padding: '1.75rem',
          border: '1px solid var(--pub-line)',
          borderTop:
            posIndex === 1
              ? '5px solid var(--pub-teal)'
              : posIndex === 2
              ? '5px solid #0284c7'
              : posIndex === 3
              ? '5px solid #d97706'
              : '5px solid #dc2626',
          boxShadow: 'var(--pub-shadow-card)',
        }}
      >
        {/* Placeholder jika Pos belum ada tim aktif */}
        {!hasActiveTeam ? (
          <div
            style={{
              padding: '2.5rem 1.5rem',
              textAlign: 'center',
              backgroundColor: 'var(--pub-canvas)',
              borderRadius: '12px',
              border: '2px dashed var(--pub-line)',
            }}
          >
            <div
              style={{
                width: '52px',
                height: '52px',
                borderRadius: '50%',
                backgroundColor: 'var(--pub-surface)',
                color: emptyInfo.color,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '0.85rem',
                border: '1px solid var(--pub-line)',
                boxShadow: 'var(--pub-shadow-card)',
              }}
            >
              <EmptyIcon size={26} />
            </div>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--pub-ink)', margin: '0 0 0.45rem 0' }}>
              {emptyInfo.title}
            </h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--pub-muted)', maxWidth: '560px', margin: '0 auto', lineHeight: 1.6 }}>
              {emptyInfo.desc}
            </p>
          </div>
        ) : (
          <>
            {/* Top Header Tim Aktif */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                  <span
                    style={{
                      fontSize: '0.725rem',
                      fontWeight: 800,
                      textTransform: 'uppercase',
                      color:
                        posIndex === 1
                          ? 'var(--pub-teal)'
                          : posIndex === 2
                          ? '#0284c7'
                          : posIndex === 3
                          ? '#d97706'
                          : '#dc2626',
                      letterSpacing: '0.06em',
                    }}
                  >
                    {posIndex === 4 ? 'PASUKAN SEDANG TAMPIL DI ARENA' : 'PASUKAN AKTIF DI POS INI'}
                  </span>
                  <span
                    style={{
                      backgroundColor:
                        posIndex === 1
                          ? 'var(--pub-teal-light)'
                          : posIndex === 2
                          ? '#e0f2fe'
                          : posIndex === 3
                          ? '#fef3c7'
                          : '#fee2e2',
                      color:
                        posIndex === 1
                          ? 'var(--pub-teal)'
                          : posIndex === 2
                          ? '#0369a1'
                          : posIndex === 3
                          ? '#b45309'
                          : '#dc2626',
                      fontSize: '0.7rem',
                      fontWeight: 800,
                      padding: '0.15rem 0.55rem',
                      borderRadius: 'var(--pub-radius-pill)',
                    }}
                  >
                    {posIndex === 1
                      ? 'VERIFIKASI BERKAS RESMI'
                      : posIndex === 2
                      ? 'SESI PHOTOSHOOT STUDIO'
                      : posIndex === 3
                      ? 'ZONA STERIL & PEMANASAN'
                      : 'ARENA UTAMA (LIVE)'}
                  </span>
                </div>

                <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.45rem', fontWeight: 800, color: 'var(--pub-ink)', margin: '0.2rem 0' }}>
                  {teamName}
                </h2>
                <div style={{ fontSize: '0.875rem', color: 'var(--pub-muted)' }}>
                  {school} · Nomor Urut: <strong className="tabular-nums" style={{ color: 'var(--pub-ink)' }}>{orderNumber}</strong> · {members} Personel
                </div>
              </div>

              <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.35rem' }}>
                <span
                  style={{
                    backgroundColor:
                      dpStatus === 'COMPLETED'
                        ? 'var(--pub-teal-light)'
                        : dpStatus === 'BLOCKED'
                        ? 'var(--pub-coral-pale)'
                        : '#FEF3C7',
                    color:
                      dpStatus === 'COMPLETED'
                        ? 'var(--pub-teal)'
                        : dpStatus === 'BLOCKED'
                        ? 'var(--pub-coral)'
                        : '#B45309',
                    padding: '0.25rem 0.7rem',
                    borderRadius: 'var(--pub-radius-pill)',
                    fontSize: '0.75rem',
                    fontWeight: 800,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                  }}
                >
                  {dpStatus === 'BLOCKED' ? (
                    <>
                      <Lock size={12} />
                      <span>TERTAHAN ATOMIC LOCK</span>
                    </>
                  ) : dpStatus === 'COMPLETED' ? (
                    <>
                      <CheckCircle2 size={12} />
                      <span>SELESAI DIALIRKAN</span>
                    </>
                  ) : (
                    <span>SEDANG BERLANGSUNG</span>
                  )}
                </span>
                <div style={{ fontSize: '0.75rem', color: 'var(--pub-muted)' }}>
                  Waktu Masuk: <strong style={{ color: 'var(--pub-ink)' }}>{entryTime}</strong>
                </div>

                {isDocCheckPos && (
                  <button
                    type="button"
                    onClick={() => setShowAllDocsModal(true)}
                    className="pub-btn-outline"
                    style={{
                      fontSize: '0.725rem',
                      padding: '0.3rem 0.65rem',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      fontWeight: 700,
                      color: 'var(--pub-teal)',
                      borderColor: 'var(--pub-teal)',
                      marginTop: '0.2rem',
                      cursor: 'pointer',
                    }}
                  >
                    <Users size={12} />
                    <span>Lihat Seluruh Berkas Peserta</span>
                  </button>
                )}
              </div>
            </div>

            {/* ============================================================== */}
            {/* VARIANT 1: POS 1 - PENGECEKAN DOKUMEN ASLI & PAS FOTO PASUKAN */}
            {/* ============================================================== */}
            {posIndex === 1 && (
              <div
                style={{
                  backgroundColor: 'var(--pub-canvas)',
                  border: '1.5px solid var(--pub-teal)',
                  borderRadius: '12px',
                  padding: '1.25rem',
                  marginBottom: '1.25rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem', flexWrap: 'wrap', gap: '0.6rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <FileCheck size={18} color="var(--pub-teal)" />
                    <h3 style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--pub-ink)', margin: 0 }}>
                      Verifikasi Fisik &amp; Berkas Asli ({teamName})
                    </h3>
                  </div>

                  {/* Sub-Tab: Berkas vs Anggota & Pas Foto */}
                  <div style={{ display: 'flex', gap: '0.35rem', backgroundColor: '#FFFFFF', padding: '0.2rem', borderRadius: '9px', border: '1px solid var(--pub-line)' }}>
                    <button
                      type="button"
                      onClick={() => setPos1Tab('docs')}
                      style={{
                        padding: '0.32rem 0.72rem',
                        borderRadius: '7px',
                        border: 'none',
                        backgroundColor: pos1Tab === 'docs' ? 'var(--pub-teal)' : 'transparent',
                        color: pos1Tab === 'docs' ? '#FFFFFF' : 'var(--pub-muted)',
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      Berkas ({activeDocs.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setPos1Tab('members')}
                      style={{
                        padding: '0.32rem 0.72rem',
                        borderRadius: '7px',
                        border: 'none',
                        backgroundColor: pos1Tab === 'members' ? 'var(--pub-teal)' : 'transparent',
                        color: pos1Tab === 'members' ? '#FFFFFF' : 'var(--pub-muted)',
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      Pasukan &amp; Pas Foto ({activeMembers.length})
                    </button>
                  </div>
                </div>

                {pos1Tab === 'docs' ? (
                  activeDocs.length === 0 ? (
                    <div
                      style={{
                        padding: '1.25rem',
                        backgroundColor: '#FFFFFF',
                        borderRadius: '8px',
                        border: '1px dashed var(--pub-line)',
                        textAlign: 'center',
                        fontSize: '0.82rem',
                        color: 'var(--pub-muted)',
                      }}
                    >
                      Belum ada file berkas yang tercatat di database untuk tim ini.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                      {activeDocs.map((doc) => {
                        const isChecked = Boolean(checkedDocs[doc.id]);
                        return (
                          <div
                            key={doc.id}
                            style={{
                              backgroundColor: '#FFFFFF',
                              borderRadius: '8px',
                              padding: '0.75rem 1rem',
                              border: '1px solid var(--pub-line)',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              flexWrap: 'wrap',
                              gap: '0.5rem',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: 0, flex: '1 1 240px' }}>
                              <input
                                type="checkbox"
                                id={`dp1-doc-${doc.id}`}
                                checked={isChecked}
                                onChange={(e) =>
                                  setCheckedDocs((prev) => ({ ...prev, [doc.id]: e.target.checked }))
                                }
                                style={{ width: '16px', height: '16px', cursor: 'pointer', accentColor: 'var(--pub-teal)', flexShrink: 0 }}
                              />
                              <div style={{ minWidth: 0 }}>
                                <label
                                  htmlFor={`dp1-doc-${doc.id}`}
                                  style={{ fontSize: '0.825rem', fontWeight: 700, color: 'var(--pub-ink)', cursor: 'pointer', display: 'block' }}
                                >
                                  {doc.title}
                                </label>
                                <div style={{ fontSize: '0.725rem', color: 'var(--pub-muted)', marginTop: '0.1rem' }}>
                                  {doc.fileName} {doc.fileSize || doc.size ? `· ${doc.fileSize || doc.size}` : ''}
                                </div>
                              </div>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                              <span
                                style={{
                                  backgroundColor:
                                    doc.status === 'VERIFIED'
                                      ? 'var(--pub-teal-light)'
                                      : doc.status === 'REVISION'
                                      ? '#FEE2E2'
                                      : '#FEF3C7',
                                  color:
                                    doc.status === 'VERIFIED'
                                      ? 'var(--pub-teal)'
                                      : doc.status === 'REVISION'
                                      ? '#B91C1C'
                                      : '#B45309',
                                  padding: '0.2rem 0.55rem',
                                  borderRadius: 'var(--pub-radius-pill)',
                                  fontSize: '0.68rem',
                                  fontWeight: 800,
                                }}
                              >
                                {doc.status === 'VERIFIED'
                                  ? 'TERVERIFIKASI'
                                  : doc.status === 'REVISION'
                                  ? 'REVISI'
                                  : 'PENDING'}
                              </span>
                              {doc.fileUrl && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPreviewDoc({
                                      title: `${doc.title} — ${teamName}`,
                                      fileName: doc.fileName,
                                      fileSize: doc.fileSize || doc.size,
                                      fileUrl: doc.fileUrl,
                                    })
                                  }
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.3rem',
                                    padding: '0.32rem 0.65rem',
                                    borderRadius: '6px',
                                    border: '1px solid var(--pub-coral)',
                                    backgroundColor: '#FFFFFF',
                                    color: 'var(--pub-coral)',
                                    fontSize: '0.73rem',
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                  }}
                                >
                                  <Eye size={12} />
                                  <span>Lihat File</span>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )
                ) : activeMembers.length === 0 ? (
                  <div
                    style={{
                      padding: '1.25rem',
                      backgroundColor: '#FFFFFF',
                      borderRadius: '8px',
                      border: '1px dashed var(--pub-line)',
                      textAlign: 'center',
                      fontSize: '0.82rem',
                      color: 'var(--pub-muted)',
                    }}
                  >
                    Belum ada daftar anggota pasukan yang diinput kontingen ini.
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(205px, 1fr))', gap: '0.65rem' }}>
                    {activeMembers.map((m) => (
                      <div
                        key={m.id}
                        style={{
                          backgroundColor: '#FFFFFF',
                          border: m.roleInTeam === 'DANTON' ? '1.5px solid var(--pub-coral)' : '1px solid var(--pub-line)',
                          borderRadius: '10px',
                          padding: '0.65rem',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.6rem',
                        }}
                      >
                        <div
                          style={{
                            width: '48px',
                            height: '62px',
                            borderRadius: '7px',
                            backgroundColor: '#F1F5F9',
                            overflow: 'hidden',
                            flexShrink: 0,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          {m.photoUrl ? (
                            <img src={m.photoUrl} alt={m.fullName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          ) : (
                            <User size={16} color="#94A3B8" />
                          )}
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <span style={{ fontSize: '0.62rem', fontWeight: 800, color: m.roleInTeam === 'DANTON' ? '#DC2626' : '#047857', textTransform: 'uppercase' }}>
                            {m.roleInTeam}
                          </span>
                          <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#0F172A', wordBreak: 'break-word' }}>
                            {m.fullName}
                          </div>
                          {m.nisn && (
                            <div style={{ fontSize: '0.68rem', color: '#64748B', fontFamily: 'var(--font-mono)' }}>
                              NISN: {m.nisn}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Catatan Verifikator */}
                <div style={{ marginTop: '0.85rem' }}>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: 'var(--pub-ink)', marginBottom: '0.25rem' }}>
                    Catatan Petugas Pos DP 1:
                  </label>
                  <input
                    type="text"
                    value={docVerificationNote}
                    onChange={(e) => setDocVerificationNote(e.target.value)}
                    className="form-input"
                    style={{ width: '100%', fontSize: '0.8125rem' }}
                  />
                </div>
              </div>
            )}

            {/* ============================================================== */}
            {/* VARIANT 2: POS 2 - PHOTOSHOOT (SIMPEL: 3 KOTAK ALUR PER POS) */}
            {/* ============================================================== */}
            {posIndex === 2 && (
              <div
                style={{
                  backgroundColor: 'var(--pub-canvas)',
                  border: '1.5px solid #0284c7',
                  borderRadius: '12px',
                  padding: '1.25rem',
                  marginBottom: '1.25rem',
                }}
              >
                {/* 3 Kotak Alur Per Pos Sederhana */}
                <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#0369a1', textTransform: 'uppercase', marginBottom: '0.75rem', letterSpacing: '0.05em' }}>
                  ALUR PERGERAKAN PER POS:
                </div>

                <div
                  className="kompas-grid-3"
                  style={{
                    marginBottom: '1rem',
                  }}
                >
                  {/* Pos Sebelumnya */}
                  <div style={{ backgroundColor: '#FFFFFF', padding: '1rem', borderRadius: '10px', border: '1px solid var(--pub-line)' }}>
                    <div style={{ fontSize: '0.7rem', fontWeight: 800, color: 'var(--pub-teal)', textTransform: 'uppercase' }}>
                      POS SEBELUMNYA:
                    </div>
                    <div style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--pub-ink)', marginTop: '0.2rem' }}>
                      Pos 01 — Dokumen
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--pub-teal)', marginTop: '0.35rem', fontWeight: 700 }}>
                      ✓ Berkas Fisik Sah & Lolos
                    </div>
                  </div>

                  {/* Pos Sekarang */}
                  <div style={{ backgroundColor: '#e0f2fe', padding: '1rem', borderRadius: '10px', border: '2px solid #0284c7', boxShadow: '0 2px 8px rgba(2, 132, 199, 0.15)' }}>
                    <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#0284c7', textTransform: 'uppercase' }}>
                      POS SEKARANG (AKTIF):
                    </div>
                    <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0369a1', marginTop: '0.2rem' }}>
                      Pos 02 — Photoshoot
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#0284c7', marginTop: '0.35rem', fontWeight: 700 }}>
                      📸 Sedang Sesi Pemotretan Studio
                    </div>
                  </div>

                  {/* Pos Tujuan */}
                  <div style={{ backgroundColor: '#FFFFFF', padding: '1rem', borderRadius: '10px', border: '1px solid var(--pub-line)' }}>
                    <div style={{ fontSize: '0.7rem', fontWeight: 800, color: 'var(--pub-muted)', textTransform: 'uppercase' }}>
                      POS TUJUAN:
                    </div>
                    <div style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--pub-ink)', marginTop: '0.2rem' }}>
                      Pos 03 — Persiapan
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--pub-muted)', marginTop: '0.35rem' }}>
                      Zona Isolasi & Pemanasan
                    </div>
                  </div>
                </div>

                {/* Deskripsi Pengawasan Sederhana */}
                <div style={{ backgroundColor: '#FFFFFF', padding: '0.85rem 1rem', borderRadius: '8px', border: '1px solid var(--pub-line)', fontSize: '0.825rem', color: 'var(--pub-ink)' }}>
                  Petugas mengawasi jalannya sesi pemotretan kontingen <strong>{teamName}</strong> (foto pasukan lengkap & foto danton) di studio foto sebelum diberangkatkan ke Pos 03.
                </div>
              </div>
            )}

            {/* ============================================================== */}
            {/* VARIANT 3: POS 3 - PERSIAPAN (SIMPEL: 3 KOTAK ALUR PER POS)    */}
            {/* ============================================================== */}
            {posIndex === 3 && (
              <div
                style={{
                  backgroundColor: 'var(--pub-canvas)',
                  border: '1.5px solid #d97706',
                  borderRadius: '12px',
                  padding: '1.25rem',
                  marginBottom: '1.25rem',
                }}
              >
                {/* 3 Kotak Alur Per Pos Sederhana */}
                <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#b45309', textTransform: 'uppercase', marginBottom: '0.75rem', letterSpacing: '0.05em' }}>
                  ALUR PERGERAKAN PER POS:
                </div>

                <div
                  className="kompas-grid-3"
                  style={{
                    marginBottom: '1rem',
                  }}
                >
                  {/* Pos Sebelumnya */}
                  <div style={{ backgroundColor: '#FFFFFF', padding: '1rem', borderRadius: '10px', border: '1px solid var(--pub-line)' }}>
                    <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#0284c7', textTransform: 'uppercase' }}>
                      POS SEBELUMNYA:
                    </div>
                    <div style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--pub-ink)', marginTop: '0.2rem' }}>
                      Pos 02 — Photoshoot
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#0284c7', marginTop: '0.35rem', fontWeight: 700 }}>
                      ✓ Sesi Foto Studio Selesai
                    </div>
                  </div>

                  {/* Pos Sekarang */}
                  <div style={{ backgroundColor: '#fef3c7', padding: '1rem', borderRadius: '10px', border: '2px solid #d97706', boxShadow: '0 2px 8px rgba(217, 119, 6, 0.15)' }}>
                    <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#d97706', textTransform: 'uppercase' }}>
                      POS SEKARANG (AKTIF):
                    </div>
                    <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#b45309', marginTop: '0.2rem' }}>
                      Pos 03 — Daerah Persiapan
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#b45309', marginTop: '0.35rem', fontWeight: 700 }}>
                      ⏱️ Pasukan Siap di Holding Bay
                    </div>
                  </div>

                  {/* Pos Tujuan */}
                  <div style={{ backgroundColor: '#FFFFFF', padding: '1rem', borderRadius: '10px', border: '1px solid var(--pub-line)' }}>
                    <div style={{ fontSize: '0.7rem', fontWeight: 800, color: 'var(--pub-muted)', textTransform: 'uppercase' }}>
                      POS TUJUAN:
                    </div>
                    <div style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--pub-ink)', marginTop: '0.2rem' }}>
                      Pos 04 — Panggung Utama
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--pub-muted)', marginTop: '0.35rem' }}>
                      Arena Tampil & Live Scoring
                    </div>
                  </div>
                </div>

                {/* Deskripsi Pengawasan Sederhana */}
                <div style={{ backgroundColor: '#FFFFFF', padding: '0.85rem 1rem', borderRadius: '8px', border: '1px solid var(--pub-line)', fontSize: '0.825rem', color: 'var(--pub-ink)' }}>
                  Petugas mengawasi zona isolasi steril & persiapan pasukan <strong>{teamName}</strong> sebelum dipanggil memasuki lorong panggung lapangan utama.
                </div>
              </div>
            )}

            {/* ============================================================== */}
            {/* VARIANT 4: POS 4 - TIMER PENAMPILAN PASUKAN (MULAI & STOP)     */}
            {/* ============================================================== */}
            {posIndex === 4 && (
              <div
                style={{
                  backgroundColor: 'var(--pub-canvas)',
                  border: '1.5px solid #dc2626',
                  borderRadius: '12px',
                  padding: '1.25rem',
                  marginBottom: '1.25rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                    <Clock size={22} color="#dc2626" />
                    <div>
                      <h3 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--pub-ink)', margin: 0 }}>
                        Timer Penampilan Lapangan (Pos 04)
                      </h3>
                      <div style={{ fontSize: '0.75rem', color: 'var(--pub-muted)' }}>
                        Penilaian Dewan Juri sudah otomatis terbuka. Mulai dan hentikan timer sesuai jalannya penampilan tim.
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      backgroundColor: '#ECFDF5',
                      color: '#059669',
                      border: '1px solid #A7F3D0',
                      padding: '0.38rem 0.85rem',
                      borderRadius: '999px',
                      fontSize: '0.75rem',
                      fontWeight: 800,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                    }}
                  >
                    <CheckCircle2 size={14} color="#059669" />
                    <span>Penilaian Juri Otomatis Terbuka</span>
                  </div>
                </div>

                {/* Panel Stopwatch Utama + Tombol Mulai / Stop */}
                <div
                  style={{
                    backgroundColor: '#FFFFFF',
                    border:
                      timerStatus === 'RUNNING'
                        ? '2px solid #EF4444'
                        : timerStatus === 'STOPPED'
                        ? '2px solid #059669'
                        : '1.5px solid var(--pub-line)',
                    borderRadius: '12px',
                    padding: '1.2rem 1.35rem',
                    marginBottom: '0.95rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '1rem',
                    boxShadow: '0 2px 10px rgba(15, 23, 42, 0.05)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                    <div
                      className="tabular-nums"
                      style={{
                        backgroundColor: '#0F172A',
                        color: '#FFFFFF',
                        padding: '0.7rem 1.3rem',
                        borderRadius: '12px',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '2.15rem',
                        fontWeight: 900,
                        letterSpacing: '0.07em',
                        lineHeight: 1.05,
                        border: '1px solid #334155',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.6rem',
                      }}
                    >
                      <span
                        style={{
                          width: '10px',
                          height: '10px',
                          borderRadius: '50%',
                          backgroundColor:
                            timerStatus === 'RUNNING'
                              ? '#EF4444'
                              : timerStatus === 'STOPPED'
                              ? '#10B981'
                              : '#64748B',
                          boxShadow:
                            timerStatus === 'RUNNING'
                              ? '0 0 0 4px rgba(239, 68, 68, 0.3)'
                              : 'none',
                        }}
                      />
                      <span>{dp4TimerLabel}</span>
                    </div>

                    <div>
                      <span
                        style={{
                          display: 'inline-block',
                          fontSize: '0.7rem',
                          fontWeight: 800,
                          padding: '0.2rem 0.6rem',
                          borderRadius: '999px',
                          letterSpacing: '0.05em',
                          backgroundColor:
                            timerStatus === 'RUNNING'
                              ? '#FEE2E2'
                              : timerStatus === 'STOPPED'
                              ? '#ECFDF5'
                              : '#F1F5F9',
                          color:
                            timerStatus === 'RUNNING'
                              ? '#DC2626'
                              : timerStatus === 'STOPPED'
                              ? '#047857'
                              : '#475569',
                        }}
                      >
                        {timerStatus === 'RUNNING'
                          ? 'TIMER BERJALAN'
                          : timerStatus === 'STOPPED'
                          ? 'TIMER DIHENTIKAN · HASIL TERKIRIM KE PESERTA'
                          : 'SIAP DIMULAI'}
                      </span>

                      <div style={{ fontSize: '0.8rem', color: 'var(--pub-muted)', marginTop: '0.35rem', lineHeight: 1.45 }}>
                        {timerStatus === 'IDLE' && (
                          <>Klik <strong>Mulai Timer</strong> saat pasukan {teamName} memulai peragaan.</>
                        )}
                        {timerStatus === 'RUNNING' && (
                          <>
                            Mulai: <strong style={{ color: 'var(--pub-ink)' }}>{formatWibClock(timerStartedAt)}</strong> · Klik <strong>Stop Timer</strong> begitu aba-aba selesai.
                          </>
                        )}
                        {timerStatus === 'STOPPED' && (
                          <>
                            Durasi tercatat: <strong style={{ color: '#047857' }}>{formatDurationReadable(dp4ElapsedSec)}</strong> ({formatWibClock(timerStartedAt)} – {formatWibClock(timerStoppedAt)}).
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Tombol Kontrol Timer Panitia DP 4 */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
                    {timerStatus === 'IDLE' && (
                      <button
                        type="button"
                        disabled={dp4TimerBusy}
                        onClick={() => onDp4TimerAction?.('START')}
                        style={{
                          backgroundColor: '#059669',
                          border: '1px solid #059669',
                          color: '#FFFFFF',
                          padding: '0.68rem 1.3rem',
                          borderRadius: '10px',
                          fontSize: '0.88rem',
                          fontWeight: 800,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.45rem',
                          cursor: dp4TimerBusy ? 'wait' : 'pointer',
                          boxShadow: '0 4px 12px rgba(5, 150, 105, 0.25)',
                          opacity: dp4TimerBusy ? 0.7 : 1,
                        }}
                      >
                        <Play size={16} fill="#FFFFFF" />
                        <span>Mulai Timer</span>
                      </button>
                    )}

                    {timerStatus === 'RUNNING' && (
                      <>
                        <button
                          type="button"
                          disabled={dp4TimerBusy}
                          onClick={() => onDp4TimerAction?.('STOP')}
                          style={{
                            backgroundColor: '#DC2626',
                            border: '1px solid #DC2626',
                            color: '#FFFFFF',
                            padding: '0.68rem 1.3rem',
                            borderRadius: '10px',
                            fontSize: '0.88rem',
                            fontWeight: 800,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.45rem',
                            cursor: dp4TimerBusy ? 'wait' : 'pointer',
                            boxShadow: '0 4px 12px rgba(220, 38, 38, 0.28)',
                            opacity: dp4TimerBusy ? 0.7 : 1,
                          }}
                        >
                          <Square size={15} fill="#FFFFFF" />
                          <span>Stop Timer</span>
                        </button>
                        <button
                          type="button"
                          disabled={dp4TimerBusy}
                          onClick={() => onDp4TimerAction?.('RESET')}
                          style={{
                            backgroundColor: '#FFFFFF',
                            border: '1px solid var(--pub-line)',
                            color: 'var(--pub-muted)',
                            padding: '0.68rem 0.95rem',
                            borderRadius: '10px',
                            fontSize: '0.8rem',
                            fontWeight: 700,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.35rem',
                            cursor: dp4TimerBusy ? 'wait' : 'pointer',
                          }}
                        >
                          <RotateCcw size={14} />
                          <span>Reset</span>
                        </button>
                      </>
                    )}

                    {timerStatus === 'STOPPED' && (
                      <button
                        type="button"
                        disabled={dp4TimerBusy}
                        onClick={() => onDp4TimerAction?.('RESET')}
                        style={{
                          backgroundColor: '#FFFFFF',
                          border: '1px solid var(--pub-line)',
                          color: 'var(--pub-ink)',
                          padding: '0.62rem 1.05rem',
                          borderRadius: '10px',
                          fontSize: '0.82rem',
                          fontWeight: 700,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.4rem',
                          cursor: dp4TimerBusy ? 'wait' : 'pointer',
                        }}
                      >
                        <RotateCcw size={14} />
                        <span>Reset Timer</span>
                      </button>
                    )}
                  </div>
                </div>

                <div style={{ backgroundColor: '#FFFFFF', padding: '0.8rem 1rem', borderRadius: '8px', border: '1px solid var(--pub-line)', fontSize: '0.8rem', color: 'var(--pub-muted)' }}>
                  Hasil waktu saat <strong style={{ color: 'var(--pub-ink)' }}>Stop Timer</strong> langsung dikirim ke akun peserta untuk melihat durasi penampilannya. Jika seluruh rangkaian tampil selesai, klik <strong style={{ color: 'var(--pub-ink)' }}>&quot;Pasukan Selesai Tampil&quot;</strong> di bawah agar Pos 03 dapat memasukkan tim berikutnya.
                </div>
              </div>
            )}

            {/* Action Controls for Operator */}
            <div
              style={{
                backgroundColor: 'var(--pub-canvas)',
                border: '1px solid var(--pub-line)',
                borderRadius: '12px',
                padding: '1.25rem 1.5rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '1rem',
              }}
            >
              <div>
                <div style={{ fontWeight: 800, fontSize: '0.95rem', color: 'var(--pub-ink)' }}>
                  {posIndex === 1 && 'Pemeriksaan Berkas Fisik & Kehadiran Anggota Selesai?'}
                  {posIndex === 2 && 'Sesi Pemotretan Kontingen & Danton Selesai?'}
                  {posIndex === 3 && 'Persiapan Pasukan Tuntas & Siap Masuk Panggung?'}
                  {posIndex === 4 && 'Penampilan di Lapangan Selesai?'}
                </div>
                <p style={{ fontSize: '0.8125rem', color: 'var(--pub-muted)', margin: '0.2rem 0 0 0' }}>
                  {posIndex === 1 && 'Pastikan berkas telah dicek fisik sebelum memindahkan pasukan ke Pos 02 (Photoshoot).'}
                  {posIndex === 2 && 'Petugas memastikan sesi foto selesai sebelum mengalirkan kontingen ke Pos 03 (Persiapan).'}
                  {posIndex === 3 && 'Petugas mengalirkan pasukan dari Pos 03 menuju Pos 04 (Panggung Utama).'}
                  {posIndex === 4 && 'Klik "Pasukan Selesai Tampil" untuk menyelesaikan sesi dan membubarkan pasukan keluar arena.'}
                </p>
              </div>

              <button
                type="button"
                onClick={onFinishDP}
                disabled={isMoveSaving}
                className={dpStatus === 'BLOCKED' ? '' : 'pub-btn-coral'}
                style={{
                  padding: '0.7rem 1.4rem',
                  fontSize: '0.925rem',
                  opacity: isMoveSaving ? 0.72 : 1,
                  cursor: isMoveSaving ? 'wait' : 'pointer',
                  fontWeight: 800,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  backgroundColor: dpStatus === 'BLOCKED' ? '#FEF2F2' : undefined,
                  color: dpStatus === 'BLOCKED' ? '#DC2626' : undefined,
                  border: dpStatus === 'BLOCKED' ? '2px solid #EF4444' : undefined,
                  borderRadius: '10px',
                  boxShadow: dpStatus === 'BLOCKED' ? '0 2px 8px rgba(239, 68, 68, 0.2)' : undefined,
                  transition: 'all 0.15s ease',
                }}
              >
                {dpStatus === 'BLOCKED' ? <Lock size={18} /> : <CheckCircle2 size={18} />}
                <span>
                  {isMoveSaving
                    ? 'Menyimpan ke Server...'
                    : dpStatus === 'BLOCKED'
                    ? posIndex === 1
                      ? '🔒 Tertahan (Pos 02 Sedang Penuh)'
                      : posIndex === 2
                      ? '🔒 Tertahan (Pos 03 Sedang Penuh)'
                      : posIndex === 3
                      ? '🔒 Tertahan (Pos 04 Masih Tampil)'
                      : '🔒 Tertahan'
                    : posIndex === 1
                    ? 'Selesai Verifikasi & Alirkan ke Pos DP 2'
                    : posIndex === 2
                    ? 'Selesai di Pos 2 & Alirkan ke Pos 03 (Persiapan) ->'
                    : posIndex === 3
                    ? 'Selesai di Pos 3 & Alirkan ke Pos 04 (Panggung) ->'
                    : 'Pasukan Selesai Tampil'}
                </span>
              </button>
            </div>
          </>
        )}
      </div>

      {/* ============================================================== */}
      {/* MODAL 1: PRATINJAU DOKUMEN UNIVERSAL (PDF, GAMBAR, WORD/OFFICE) */}
      {/* ============================================================== */}
      <DocumentPreviewModal doc={previewDoc} onClose={() => setPreviewDoc(null)} />

      {/* ============================================================== */}
      {/* MODAL 2: SEMUA DOKUMEN PESERTA EVENT (100% DB SUPABASE)        */}
      {/* ============================================================== */}
      {showAllDocsModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.75)',
            backdropFilter: 'blur(5px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 99999,
            padding: '1.5rem',
          }}
          onClick={() => setShowAllDocsModal(false)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              width: '100%',
              maxWidth: '960px',
              maxHeight: '90vh',
              borderRadius: '12px',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              border: '1px solid var(--pub-line)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div
              style={{
                padding: '1.25rem 1.75rem',
                borderBottom: '1px solid var(--pub-line)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                backgroundColor: 'var(--pub-surface)',
              }}
            >
              <div>
                <div style={{ fontSize: '0.725rem', color: 'var(--pub-teal)', fontWeight: 800, textTransform: 'uppercase' }}>
                  Operator Dokumen · Pos DP 1
                </div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--pub-ink)', margin: '0.2rem 0 0 0' }}>
                  Seluruh Berkas Kontingen Tervalidasi
                </h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--pub-muted)', margin: '0.2rem 0 0 0' }}>
                  Klik dokumen mana saja untuk pratinjau langsung tanpa mengunduh file.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowAllDocsModal(false)}
                style={{ background: 'none', border: 'none', color: 'var(--pub-muted)', cursor: 'pointer', padding: '0.5rem' }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Search Bar */}
            <div style={{ padding: '0.85rem 1.75rem', backgroundColor: 'var(--pub-canvas)', borderBottom: '1px solid var(--pub-line)' }}>
              <div style={{ position: 'relative' }}>
                <Search size={15} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--pub-muted)' }} />
                <input
                  type="text"
                  placeholder="Cari berdasarkan nama tim, sekolah, atau nomor urut..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="form-input"
                  style={{ width: '100%', paddingLeft: '2.25rem', fontSize: '0.825rem' }}
                />
              </div>
            </div>

            {/* Table of All Participants' Real Documents */}
            <div style={{ padding: '1.25rem 1.75rem', overflowY: 'auto' }}>
              {filteredParticipants.length === 0 ? (
                <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--pub-muted)', fontSize: '0.85rem' }}>
                  Belum ada kontingen tervalidasi untuk ditampilkan.
                </div>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.825rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid var(--pub-line)', textAlign: 'left' }}>
                      <th style={{ padding: '0.65rem 0.75rem', color: 'var(--pub-muted)', fontWeight: 700 }}>NO</th>
                      <th style={{ padding: '0.65rem 0.75rem', color: 'var(--pub-muted)', fontWeight: 700 }}>KONTINGEN &amp; SEKOLAH</th>
                      <th style={{ padding: '0.65rem 0.75rem', color: 'var(--pub-muted)', fontWeight: 700 }}>STATUS</th>
                      <th style={{ padding: '0.65rem 0.75rem', color: 'var(--pub-muted)', fontWeight: 700 }}>BERKAS ASLI DIUNGGAH</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredParticipants.map((p, idx) => {
                      const docs = Array.isArray(p.documents) ? p.documents : [];
                      return (
                        <tr key={p.id || idx} style={{ borderBottom: '1px solid var(--pub-line)' }}>
                          <td style={{ padding: '0.75rem', fontWeight: 800, fontFamily: 'var(--font-mono)', verticalAlign: 'top' }}>
                            {p.queueNumber || String(idx + 1).padStart(2, '0')}
                          </td>
                          <td style={{ padding: '0.75rem', verticalAlign: 'top' }}>
                            <div style={{ fontWeight: 800, color: 'var(--pub-ink)' }}>{p.teamName}</div>
                            <div style={{ fontSize: '0.725rem', color: 'var(--pub-muted)' }}>
                              {p.schoolName} · {p.membersCount ?? p.members?.length ?? 0} Personel
                            </div>
                          </td>
                          <td style={{ padding: '0.75rem', verticalAlign: 'top' }}>
                            <span
                              style={{
                                backgroundColor: 'var(--pub-teal-light)',
                                color: 'var(--pub-teal)',
                                padding: '0.2rem 0.55rem',
                                borderRadius: 'var(--pub-radius-pill)',
                                fontSize: '0.7rem',
                                fontWeight: 800,
                              }}
                            >
                              {p.status}
                            </span>
                          </td>
                          <td style={{ padding: '0.75rem', verticalAlign: 'top' }}>
                            {docs.length === 0 ? (
                              <span style={{ fontSize: '0.75rem', color: 'var(--pub-muted)' }}>Belum ada file</span>
                            ) : (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                                {docs.map((d) => (
                                  <div key={d.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', backgroundColor: 'var(--pub-canvas)', padding: '0.35rem 0.6rem', borderRadius: '7px' }}>
                                    <span style={{ fontSize: '0.74rem', color: 'var(--pub-ink)', fontWeight: 600 }}>
                                      {d.title} <span style={{ color: 'var(--pub-muted)', fontWeight: 400 }}>({d.fileName})</span>
                                    </span>
                                    {d.fileUrl && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setPreviewDoc({
                                            title: `${d.title} — ${p.teamName}`,
                                            fileName: d.fileName,
                                            fileSize: d.fileSize || d.size,
                                            fileUrl: d.fileUrl,
                                          })
                                        }
                                        style={{
                                          padding: '0.22rem 0.55rem',
                                          borderRadius: '6px',
                                          border: '1px solid var(--pub-coral)',
                                          backgroundColor: '#FFFFFF',
                                          color: 'var(--pub-coral)',
                                          fontSize: '0.7rem',
                                          fontWeight: 700,
                                          cursor: 'pointer',
                                          whiteSpace: 'nowrap',
                                        }}
                                      >
                                        Lihat
                                      </button>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
