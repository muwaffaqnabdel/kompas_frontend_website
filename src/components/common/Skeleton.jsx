import React from 'react';

export function SkeletonBox({
  width = '100%',
  height = '16px',
  radius = '8px',
  style = {},
}) {
  return (
    <span
      className="kompas-skeleton"
      aria-hidden="true"
      style={{
        width,
        height,
        borderRadius: radius,
        ...style,
      }}
    />
  );
}

/**
 * Skeleton untuk Dashboard Utama (Peserta, Admin Panitia, Super Admin)
 */
export function DashboardSkeleton({ maxWidth = '1000px' }) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '1.35rem',
        maxWidth,
        margin: '0 auto',
        width: '100%',
      }}
      aria-busy="true"
      aria-label="Memuat data halaman"
    >
      {/* Switcher / Top Strip */}
      <div
        style={{
          backgroundColor: 'var(--pub-surface)',
          border: '1px solid var(--pub-line)',
          borderRadius: '14px',
          padding: '0.9rem 1.15rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', flex: 1 }}>
          <SkeletonBox width="140px" height="11px" />
          <SkeletonBox width="280px" height="22px" />
        </div>
        <SkeletonBox width="120px" height="34px" radius="9px" />
      </div>

      {/* Hero Card */}
      <div
        style={{
          backgroundColor: 'var(--pub-surface)',
          border: '1px solid var(--pub-line)',
          borderRadius: 'var(--pub-radius-card)',
          padding: '1.65rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.75rem',
        }}
      >
        <SkeletonBox width="110px" height="20px" radius="999px" />
        <SkeletonBox width="58%" height="28px" />
        <SkeletonBox width="40%" height="15px" />
        <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.4rem', flexWrap: 'wrap' }}>
          <SkeletonBox width="140px" height="36px" radius="10px" />
          <SkeletonBox width="110px" height="36px" radius="10px" />
        </div>
      </div>

      {/* 3 KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
        {[0, 1, 2].map((idx) => (
          <div
            key={idx}
            style={{
              backgroundColor: 'var(--pub-surface)',
              border: '1px solid var(--pub-line)',
              borderRadius: '14px',
              padding: '1.15rem 1.25rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.5rem',
            }}
          >
            <SkeletonBox width="95px" height="11px" />
            <SkeletonBox width="65%" height="24px" />
            <SkeletonBox width="80%" height="12px" />
          </div>
        ))}
      </div>

      {/* Stepper / Content Card */}
      <div
        style={{
          backgroundColor: 'var(--pub-surface)',
          border: '1px solid var(--pub-line)',
          borderRadius: 'var(--pub-radius-card)',
          padding: '1.45rem 1.5rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem',
        }}
      >
        <SkeletonBox width="240px" height="18px" />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.75rem' }}>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.45rem' }}>
              <SkeletonBox width="30px" height="30px" radius="50%" />
              <SkeletonBox width="54px" height="11px" />
            </div>
          ))}
        </div>
        <SkeletonBox width="100%" height="46px" radius="10px" />
      </div>
    </div>
  );
}

/**
 * Skeleton untuk Tabel + KPI Strip (Peserta & Berkas, Rekap Hasil, Admin Panitia, Juri)
 */
export function TableSkeleton({ rows = 5, showKpis = true, maxWidth = '100%' }) {
  return (
    <div
      style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem', width: '100%', maxWidth, margin: '0 auto' }}
      aria-busy="true"
      aria-label="Memuat tabel data"
    >
      {showKpis && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.9rem' }}>
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              style={{
                backgroundColor: 'var(--pub-surface)',
                border: '1px solid var(--pub-line)',
                borderRadius: '14px',
                padding: '1.05rem 1.2rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.45rem',
              }}
            >
              <SkeletonBox width="90px" height="11px" />
              <SkeletonBox width="55%" height="22px" />
              <SkeletonBox width="78%" height="11px" />
            </div>
          ))}
        </div>
      )}

      <div
        style={{
          backgroundColor: 'var(--pub-surface)',
          border: '1px solid var(--pub-line)',
          borderRadius: 'var(--pub-radius-card)',
          overflow: 'hidden',
        }}
      >
        {/* Toolbar */}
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
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <SkeletonBox width="92px" height="30px" radius="999px" />
            <SkeletonBox width="88px" height="30px" radius="999px" />
            <SkeletonBox width="88px" height="30px" radius="999px" />
          </div>
          <SkeletonBox width="220px" height="34px" radius="9px" />
        </div>

        {/* Rows */}
        <div style={{ padding: '0.5rem 1.25rem' }}>
          {Array.from({ length: rows }).map((_, i) => (
            <div
              key={i}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem',
                padding: '0.9rem 0',
                borderBottom: i === rows - 1 ? 'none' : '1px solid var(--pub-line-subtle)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flex: 1 }}>
                <SkeletonBox width="36px" height="36px" radius="9px" />
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', flex: 1 }}>
                  <SkeletonBox width={i % 2 === 0 ? '48%' : '38%'} height="14px" />
                  <SkeletonBox width="28%" height="11px" />
                </div>
              </div>
              <SkeletonBox width="86px" height="24px" radius="999px" />
              <SkeletonBox width="96px" height="32px" radius="8px" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Skeleton untuk Baris Tabel (dipakai di dalam <tbody> seperti tabel Juri / Super Admin)
 */
export function TableRowsSkeleton({ rows = 4, cols = 6 }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, rIdx) => (
        <tr key={rIdx} style={{ borderBottom: '1px solid var(--pub-line)' }}>
          {Array.from({ length: cols }).map((__, cIdx) => (
            <td key={cIdx} style={{ padding: '1rem' }}>
              <SkeletonBox
                width={cIdx === 0 ? '42px' : cIdx === 1 ? '75%' : cIdx === cols - 1 ? '88px' : '65%'}
                height={cIdx === 0 ? '28px' : '15px'}
                radius={cIdx === 0 ? '8px' : '6px'}
              />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

/**
 * Skeleton untuk Grid Kartu Event (Katalog Event Peserta)
 */
export function CardGridSkeleton({ count = 3 }) {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
        gap: '1.25rem',
        width: '100%',
      }}
      aria-busy="true"
      aria-label="Memuat daftar event"
    >
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          style={{
            backgroundColor: 'var(--pub-surface)',
            border: '1px solid var(--pub-line)',
            borderRadius: '16px',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <SkeletonBox width="100%" height="160px" radius="0" />
          <div style={{ padding: '1.15rem', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            <SkeletonBox width="90px" height="18px" radius="999px" />
            <SkeletonBox width="80%" height="20px" />
            <SkeletonBox width="60%" height="13px" />
            <SkeletonBox width="50%" height="13px" />
            <div style={{ marginTop: '0.5rem', display: 'flex', gap: '0.6rem' }}>
              <SkeletonBox width="100%" height="38px" radius="10px" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Skeleton untuk Halaman Nilai & Evaluasi Juri (Peserta)
 */
export function ResultsSkeleton() {
  return (
    <div
      style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', maxWidth: '1000px', margin: '0 auto', width: '100%' }}
      aria-busy="true"
      aria-label="Memuat nilai dan evaluasi juri"
    >
      <div
        style={{
          backgroundColor: 'var(--pub-surface)',
          border: '1px solid var(--pub-line)',
          borderRadius: 'var(--pub-radius-card)',
          padding: '1.5rem 1.7rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.55rem',
        }}
      >
        <SkeletonBox width="170px" height="20px" radius="999px" />
        <SkeletonBox width="280px" height="26px" />
        <SkeletonBox width="220px" height="14px" />
      </div>

      <div
        style={{
          backgroundColor: 'var(--pub-surface)',
          border: '1px solid var(--pub-line)',
          borderRadius: '16px',
          padding: '1.5rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.9rem',
        }}
      >
        <SkeletonBox width="210px" height="18px" />
        {[0, 1].map((idx) => (
          <div
            key={idx}
            style={{
              border: '1px solid var(--pub-line)',
              borderRadius: '12px',
              padding: '1.1rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.7rem',
            }}
          >
            <SkeletonBox width="190px" height="16px" />
            <SkeletonBox width="100%" height="44px" radius="10px" />
            <SkeletonBox width="100%" height="74px" radius="10px" />
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Skeleton untuk Jadwal & Agenda TM / Bagian Berkas
 */
export function ScheduleSkeleton() {
  return (
    <div
      style={{
        backgroundColor: 'var(--pub-surface)',
        border: '1px solid var(--pub-line)',
        borderRadius: '16px',
        padding: '1.5rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.9rem',
      }}
      aria-busy="true"
      aria-label="Memuat jadwal dan dokumen"
    >
      <SkeletonBox width="190px" height="18px" />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.85rem' }}>
        <SkeletonBox width="100%" height="74px" radius="12px" />
        <SkeletonBox width="100%" height="74px" radius="12px" />
      </div>
      <SkeletonBox width="100%" height="56px" radius="10px" />
      <SkeletonBox width="100%" height="56px" radius="10px" />
    </div>
  );
}

/**
 * Skeleton untuk Kartu Sesi / Form (Verifikasi Sesi Juri)
 */
export function SessionCardSkeleton() {
  return (
    <div
      style={{
        maxWidth: '560px',
        margin: '3rem auto',
        backgroundColor: 'var(--pub-surface)',
        borderRadius: '16px',
        padding: '2rem',
        border: '1px solid var(--pub-line)',
        boxShadow: 'var(--pub-shadow-card)',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.9rem',
      }}
      aria-busy="true"
      aria-label="Memverifikasi sesi"
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
        <SkeletonBox width="44px" height="44px" radius="12px" />
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
          <SkeletonBox width="45%" height="12px" />
          <SkeletonBox width="70%" height="20px" />
        </div>
      </div>
      <SkeletonBox width="100%" height="44px" radius="10px" />
      <SkeletonBox width="100%" height="44px" radius="10px" />
      <SkeletonBox width="100%" height="42px" radius="10px" />
    </div>
  );
}

