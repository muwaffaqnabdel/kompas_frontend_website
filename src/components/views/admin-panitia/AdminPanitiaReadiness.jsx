import React, { useMemo } from 'react';
import { Lock, Unlock, Users, Loader2 } from 'lucide-react';

export default function AdminPanitiaReadiness({
  currentEvent,
  dpFlowLocked = false,
  setDpFlowLocked,
  scoringLocked = false,
  setScoringLocked,
  lockingField = null,
  onSelectTab,
}) {
  const metrics = useMemo(() => {
    const dpList = Array.isArray(currentEvent?.decisionPoints)
      ? currentEvent.decisionPoints.filter((d) => d.isActive !== false)
      : [];
    const dpCount = dpList.length;

    const criteriaList = Array.isArray(currentEvent?.criteria)
      ? currentEvent.criteria.filter((c) => c.isActive !== false)
      : [];
    const criteriaCount = criteriaList.length || currentEvent?._count?.criteria || 0;

    const staffCount =
      currentEvent?.stats?.totalStaff ??
      (Array.isArray(currentEvent?.staff) ? currentEvent.staff.length : 0);
    const judgesCount =
      currentEvent?.stats?.totalJudges ??
      (Array.isArray(currentEvent?.judges) ? currentEvent.judges.length : 0);

    // Hitung persentase kesiapan real berdasarkan kondisi DB
    let score = 0;
    if (dpCount >= 4) score += 15;
    else if (dpCount > 0) score += 8;
    if (dpFlowLocked) score += 20;

    if (criteriaCount >= 1) score += 15;
    if (scoringLocked) score += 20;

    if (staffCount >= 4) score += 15;
    else if (staffCount > 0) score += 8;
    if (judgesCount >= 1) score += 15;

    const dpSummary =
      dpList.length > 0
        ? dpList
            .slice(0, 4)
            .map((dp) => {
              const raw = dp.name || `DP ${dp.orderIndex}`;
              const parts = raw.includes('—') ? raw.split('—') : raw.split('-');
              const shortName = (parts[1] || parts[0]).trim();
              return shortName.split(' ').slice(0, 2).join(' ');
            })
            .join(' → ')
        : 'Belum ada pos DP dikonfigurasi';

    let staffBadge = { label: 'BELUM LENGKAP', bg: '#FEE2E2', color: '#B91C1C' };
    if (staffCount >= 4 && judgesCount >= 1) {
      staffBadge = { label: 'LENGKAP', bg: 'var(--pub-teal-light)', color: 'var(--pub-teal)' };
    } else if (staffCount > 0 || judgesCount > 0) {
      staffBadge = { label: 'SEBAGIAN', bg: '#FEF3C7', color: 'var(--pub-amber)' };
    }

    let readinessBadge = { bg: '#FEE2E2', color: '#B91C1C' };
    if (score >= 85) {
      readinessBadge = { bg: 'var(--pub-teal-light)', color: 'var(--pub-teal)' };
    } else if (score >= 50) {
      readinessBadge = { bg: '#FEF3C7', color: 'var(--pub-amber)' };
    }

    return {
      dpCount,
      criteriaCount,
      staffCount,
      judgesCount,
      dpSummary,
      staffBadge,
      readinessPercent: Math.min(100, score),
      readinessBadge,
    };
  }, [currentEvent, dpFlowLocked, scoringLocked]);

  const isLockingDp = lockingField === 'dpFlowLocked';
  const isLockingScoring = lockingField === 'scoringLocked';

  return (
    <div
      style={{
        backgroundColor: 'var(--pub-surface)',
        borderRadius: 'var(--pub-radius-card)',
        padding: '1.5rem',
        border: '1px solid var(--pub-line)',
        boxShadow: 'var(--pub-shadow-card)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.5rem' }}>
        <div>
          <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.05rem', fontWeight: 600, letterSpacing: '-0.01em', color: 'var(--pub-ink)', margin: 0 }}>
            Kesiapan Konfigurasi Operasional
          </h3>
          <p style={{ fontSize: '0.8125rem', color: 'var(--pub-muted)', margin: '0.2rem 0 0 0' }}>
            Flow DP, Kriteria Nilai, dan Petugas Lapangan disinkronkan langsung dari database.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--pub-muted)' }}>Status Kesiapan:</span>
          <span
            style={{
              backgroundColor: metrics.readinessBadge.bg,
              color: metrics.readinessBadge.color,
              padding: '0.25rem 0.7rem',
              borderRadius: 'var(--pub-radius-pill)',
              fontSize: '0.75rem',
              fontWeight: 700,
            }}
          >
            {metrics.readinessPercent}% SIAP
          </span>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
        {/* Flow DP Locking */}
        <div style={{ padding: '1rem', border: '1px solid var(--pub-line)', borderRadius: '12px', backgroundColor: 'var(--pub-canvas)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem', gap: '0.5rem' }}>
              <div style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--pub-ink)' }}>
                Flow {metrics.dpCount || 4} Pos DP
              </div>
              <span
                style={{
                  backgroundColor: dpFlowLocked ? 'var(--pub-teal-light)' : '#FEF3C7',
                  color: dpFlowLocked ? 'var(--pub-teal)' : 'var(--pub-amber)',
                  padding: '0.2rem 0.5rem',
                  borderRadius: '6px',
                  fontSize: '0.7rem',
                  fontWeight: 600,
                }}
              >
                {dpFlowLocked ? 'DIKUNCI' : 'BELUM DIKUNCI'}
              </span>
            </div>
            <p style={{ fontSize: '0.775rem', color: 'var(--pub-muted)', marginBottom: '0.85rem', lineHeight: 1.45 }}>
              {metrics.dpSummary}
            </p>
          </div>
          <button
            type="button"
            disabled={isLockingDp}
            onClick={() => setDpFlowLocked && setDpFlowLocked(!dpFlowLocked)}
            className="pub-btn-outline"
            style={{ width: '100%', fontSize: '0.775rem', padding: '0.45rem', justifyContent: 'center', fontWeight: 500, opacity: isLockingDp ? 0.65 : 1 }}
          >
            {isLockingDp ? (
              <Loader2 size={14} className="spin" />
            ) : dpFlowLocked ? (
              <Unlock size={14} />
            ) : (
              <Lock size={14} />
            )}
            <span>
              {isLockingDp ? 'Menyimpan...' : dpFlowLocked ? 'Buka Kunci Flow' : 'Kunci Flow DP'}
            </span>
          </button>
        </div>

        {/* Scoring Locking */}
        <div style={{ padding: '1rem', border: '1px solid var(--pub-line)', borderRadius: '12px', backgroundColor: 'var(--pub-canvas)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem', gap: '0.5rem' }}>
              <div style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--pub-ink)' }}>Kriteria & Nilai Dinamis</div>
              <span
                style={{
                  backgroundColor: scoringLocked ? 'var(--pub-teal-light)' : '#FEF3C7',
                  color: scoringLocked ? 'var(--pub-teal)' : 'var(--pub-amber)',
                  padding: '0.2rem 0.5rem',
                  borderRadius: '6px',
                  fontSize: '0.7rem',
                  fontWeight: 600,
                }}
              >
                {scoringLocked ? 'DIKUNCI' : 'BELUM DIKUNCI'}
              </span>
            </div>
            <p style={{ fontSize: '0.775rem', color: 'var(--pub-muted)', marginBottom: '0.85rem', lineHeight: 1.45 }}>
              {metrics.criteriaCount} Aba-aba / Kriteria Terkonfigurasi
            </p>
          </div>
          <button
            type="button"
            disabled={isLockingScoring}
            onClick={() => setScoringLocked && setScoringLocked(!scoringLocked)}
            className="pub-btn-outline"
            style={{ width: '100%', fontSize: '0.775rem', padding: '0.45rem', justifyContent: 'center', fontWeight: 500, opacity: isLockingScoring ? 0.65 : 1 }}
          >
            {isLockingScoring ? (
              <Loader2 size={14} className="spin" />
            ) : scoringLocked ? (
              <Unlock size={14} />
            ) : (
              <Lock size={14} />
            )}
            <span>
              {isLockingScoring ? 'Menyimpan...' : scoringLocked ? 'Buka Kunci Nilai' : 'Kunci Kriteria Penilaian'}
            </span>
          </button>
        </div>

        {/* Juri & Panitia DP Assignment */}
        <div style={{ padding: '1rem', border: '1px solid var(--pub-line)', borderRadius: '12px', backgroundColor: 'var(--pub-canvas)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem', gap: '0.5rem' }}>
              <div style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--pub-ink)' }}>Penugasan Petugas</div>
              <span
                style={{
                  backgroundColor: metrics.staffBadge.bg,
                  color: metrics.staffBadge.color,
                  padding: '0.2rem 0.5rem',
                  borderRadius: '6px',
                  fontSize: '0.7rem',
                  fontWeight: 600,
                }}
              >
                {metrics.staffBadge.label}
              </span>
            </div>
            <p style={{ fontSize: '0.775rem', color: 'var(--pub-muted)', marginBottom: '0.85rem', lineHeight: 1.45 }}>
              {metrics.staffCount} Operator DP & {metrics.judgesCount} Dewan Juri Resmi
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSelectTab && onSelectTab('judges')}
            className="pub-btn-outline"
            style={{ width: '100%', fontSize: '0.775rem', padding: '0.45rem', justifyContent: 'center', fontWeight: 500 }}
          >
            <Users size={14} />
            <span>Kelola Dewan Juri & Operator</span>
          </button>
        </div>
      </div>
    </div>
  );
}
