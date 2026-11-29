import React, { useState } from 'react';
import { Search, RefreshCw } from 'lucide-react';
import { TableRowsSkeleton } from '../../common/Skeleton';

export default function PanitiaDPTransitionLogs({
  logs = [],
  eventName = 'Event Lomba',
  loading = false,
  onRefresh,
}) {
  const [search, setSearch] = useState('');

  const displayLogs = Array.isArray(logs) ? logs : [];

  const filtered = displayLogs.filter((l) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (l.teamName || '').toLowerCase().includes(q) ||
      (l.school || '').toLowerCase().includes(q) ||
      (l.action || '').toLowerCase().includes(q) ||
      (l.operator || '').toLowerCase().includes(q)
    );
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', fontFamily: 'var(--font-sans)' }}>
      {/* Header Card */}
      <div
        style={{
          backgroundColor: 'var(--pub-surface)',
          borderRadius: 'var(--pub-radius-card)',
          padding: '1.45rem 1.65rem',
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.25rem', flexWrap: 'wrap' }}>
            <span
              style={{
                backgroundColor: 'var(--pub-sand)',
                color: 'var(--pub-ink)',
                padding: '0.2rem 0.55rem',
                borderRadius: 'var(--pub-radius-pill)',
                fontSize: '0.7rem',
                fontWeight: 800,
              }}
            >
              LOG AUDIT OPERASIONAL (DB)
            </span>
            <span style={{ fontSize: '0.8rem', color: 'var(--pub-muted)', fontFamily: 'var(--font-mono)' }}>
              {eventName}
            </span>
          </div>
          <h1
            style={{
              fontFamily: 'var(--font-heading)',
              fontSize: '1.38rem',
              fontWeight: 800,
              color: 'var(--pub-ink)',
              margin: '0 0 0.25rem 0',
            }}
          >
            Riwayat Transisi &amp; Pergerakan Pasukan
          </h1>
          <p style={{ fontSize: '0.82rem', color: 'var(--pub-muted)', margin: 0 }}>
            Tersimpan otomatis di database untuk setiap panggilan DP 1, perpindahan DP 2–4, pembukaan penilaian juri, hingga selesai tampil.
          </p>
        </div>

        {/* Search & Refresh */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', width: '250px' }}>
            <Search size={14} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--pub-muted)' }} />
            <input
              type="text"
              placeholder="Cari tim, aksi, atau operator..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="form-input"
              style={{ width: '100%', paddingLeft: '2.2rem', fontSize: '0.8rem', backgroundColor: '#FFFFFF' }}
            />
          </div>
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.52rem 0.85rem',
                borderRadius: '8px',
                border: '1px solid var(--pub-line)',
                backgroundColor: 'var(--pub-canvas)',
                color: 'var(--pub-ink)',
                fontSize: '0.78rem',
                fontWeight: 700,
                cursor: loading ? 'wait' : 'pointer',
              }}
            >
              <RefreshCw size={13} className={loading ? 'spin' : ''} />
              <span>Segarkan</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabel Riwayat Transisi */}
      <div
        style={{
          backgroundColor: 'var(--pub-surface)',
          borderRadius: 'var(--pub-radius-card)',
          border: '1px solid var(--pub-line)',
          boxShadow: 'var(--pub-shadow-card)',
          overflow: 'hidden',
        }}
      >
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.825rem' }}>
            <thead>
              <tr style={{ backgroundColor: 'var(--pub-canvas)', borderBottom: '2px solid var(--pub-line)', textAlign: 'left' }}>
                <th style={{ padding: '0.85rem 1rem', color: 'var(--pub-muted)', fontWeight: 700, width: '130px' }}>WAKTU</th>
                <th style={{ padding: '0.85rem 1rem', color: 'var(--pub-muted)', fontWeight: 700 }}>KONTINGEN &amp; SEKOLAH</th>
                <th style={{ padding: '0.85rem 1rem', color: 'var(--pub-muted)', fontWeight: 700 }}>AKSI TRANSISI ALUR</th>
                <th style={{ padding: '0.85rem 1rem', color: 'var(--pub-muted)', fontWeight: 700 }}>OPERATOR POS</th>
                <th style={{ padding: '0.85rem 1rem', color: 'var(--pub-muted)', fontWeight: 700, textAlign: 'center', width: '110px' }}>STATUS</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <TableRowsSkeleton rows={5} cols={5} />
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ padding: '2.5rem 1rem', textAlign: 'center', color: 'var(--pub-muted)' }}>
                    Belum ada riwayat perpindahan pasukan tercatat untuk event <strong>{eventName}</strong>.
                  </td>
                </tr>
              ) : (
                filtered.map((log, idx) => (
                  <tr key={log.id || idx} style={{ borderBottom: '1px solid var(--pub-line)' }}>
                    <td style={{ padding: '0.85rem 1rem', fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--pub-ink)', whiteSpace: 'nowrap' }}>
                      <div>{log.time}</div>
                      {log.date && <div style={{ fontSize: '0.68rem', color: 'var(--pub-muted)', fontWeight: 500 }}>{log.date}</div>}
                    </td>
                    <td style={{ padding: '0.85rem 1rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                        <span
                          style={{
                            backgroundColor: 'var(--pub-canvas)',
                            color: 'var(--pub-coral)',
                            border: '1px solid var(--pub-line)',
                            padding: '0.1rem 0.4rem',
                            borderRadius: '4px',
                            fontFamily: 'var(--font-mono)',
                            fontSize: '0.725rem',
                            fontWeight: 800,
                          }}
                        >
                          {log.orderNumber || '—'}
                        </span>
                        <div>
                          <div style={{ fontWeight: 800, color: 'var(--pub-ink)' }}>{log.teamName}</div>
                          <div style={{ fontSize: '0.725rem', color: 'var(--pub-muted)' }}>{log.school}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '0.85rem 1rem' }}>
                      <span
                        style={{
                          fontWeight: 700,
                          color:
                            log.actionType === 'JURI_OPEN'
                              ? '#059669'
                              : log.actionType === 'FINISH' || log.actionType === 'RESET'
                              ? '#DC2626'
                              : 'var(--pub-ink)',
                        }}
                      >
                        {log.action}
                      </span>
                    </td>
                    <td style={{ padding: '0.85rem 1rem', color: 'var(--pub-muted)' }}>
                      <strong style={{ color: 'var(--pub-ink)' }}>{log.operator}</strong>
                    </td>
                    <td style={{ padding: '0.85rem 1rem', textAlign: 'center' }}>
                      <span
                        style={{
                          backgroundColor: log.status === 'AKTIF' ? 'var(--pub-teal-light)' : '#ECFDF5',
                          color: log.status === 'AKTIF' ? 'var(--pub-teal)' : '#059669',
                          padding: '0.2rem 0.6rem',
                          borderRadius: 'var(--pub-radius-pill)',
                          fontSize: '0.7rem',
                          fontWeight: 800,
                        }}
                      >
                        {log.status || 'SUKSES'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
