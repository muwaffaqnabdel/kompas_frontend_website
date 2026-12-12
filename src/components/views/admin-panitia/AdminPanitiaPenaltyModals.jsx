import React, { useState, useEffect } from 'react';
import { X, Clock, AlertTriangle, Plus, Trash2, Check, Save, Sliders } from 'lucide-react';
import { formatDurationClock, formatDurationReadable } from '../../../utils/formatDuration';

function computeClientAutoTimePenalty(durationSeconds, config) {
  if (!config?.timePenaltyEnabled || durationSeconds == null || Number.isNaN(Number(durationSeconds))) {
    return { autoPoints: 0, overtimeSeconds: 0, isOvertime: false };
  }
  const dur = Math.max(0, Math.round(Number(durationSeconds)));
  const limit = Math.max(1, Math.round(Number(config.timeLimitSeconds) || 600));
  if (dur <= limit) {
    return { autoPoints: 0, overtimeSeconds: 0, isOvertime: false };
  }
  const overtimeSeconds = dur - limit;
  const pts = Math.max(0, Number(config.timePenaltyPoints) || 0);
  if (config.timePenaltyMode === 'FLAT') {
    return { autoPoints: pts, overtimeSeconds, isOvertime: true };
  }
  const interval = Math.max(1, Math.round(Number(config.timePenaltyIntervalSeconds) || 60));
  const blocks = Math.ceil(overtimeSeconds / interval);
  return {
    autoPoints: Number((blocks * pts).toFixed(2)),
    overtimeSeconds,
    isOvertime: true,
  };
}

function PenaltyConfigFormBody({
  config,
  onSave,
  onCancel = null,
  submitLabel = 'Simpan Aturan Event',
}) {
  const initialLimit = Math.max(1, Number(config?.timeLimitSeconds) || 600);
  const [timePenaltyEnabled, setTimePenaltyEnabled] = useState(
    config?.timePenaltyEnabled !== undefined ? Boolean(config.timePenaltyEnabled) : true
  );
  const [limitMinutes, setLimitMinutes] = useState(Math.floor(initialLimit / 60));
  const [limitSeconds, setLimitSeconds] = useState(initialLimit % 60);
  const [timePenaltyMode, setTimePenaltyMode] = useState(config?.timePenaltyMode || 'PER_BLOCK');
  const [intervalSeconds, setIntervalSeconds] = useState(Number(config?.timePenaltyIntervalSeconds) || 60);
  const [timePoints, setTimePoints] = useState(Number(config?.timePenaltyPoints ?? 50));
  const [presets, setPresets] = useState(() =>
    Array.isArray(config?.presets) ? config.presets.map((p) => ({ ...p })) : []
  );
  const [newLabel, setNewLabel] = useState('');
  const [newPoints, setNewPoints] = useState('20');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const nextLimit = Math.max(1, Number(config?.timeLimitSeconds) || 600);
    setTimePenaltyEnabled(
      config?.timePenaltyEnabled !== undefined ? Boolean(config.timePenaltyEnabled) : true
    );
    setLimitMinutes(Math.floor(nextLimit / 60));
    setLimitSeconds(nextLimit % 60);
    setTimePenaltyMode(config?.timePenaltyMode || 'PER_BLOCK');
    setIntervalSeconds(Number(config?.timePenaltyIntervalSeconds) || 60);
    setTimePoints(Number(config?.timePenaltyPoints ?? 50));
    setPresets(Array.isArray(config?.presets) ? config.presets.map((p) => ({ ...p })) : []);
  }, [config]);

  const totalLimitSec = Math.max(1, (Number(limitMinutes) || 0) * 60 + (Number(limitSeconds) || 0));

  const handleAddPreset = () => {
    const clean = newLabel.trim();
    if (!clean) return;
    setPresets((prev) => [
      ...prev,
      {
        id: `preset-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        label: clean,
        points: Math.max(0, Number(newPoints) || 0),
      },
    ]);
    setNewLabel('');
    setNewPoints('20');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        timePenaltyEnabled,
        timeLimitSeconds: totalLimitSec,
        timePenaltyMode,
        timePenaltyIntervalSeconds: Math.max(1, Number(intervalSeconds) || 60),
        timePenaltyPoints: Math.max(0, Number(timePoints) || 0),
        presets: presets
          .map((p) => ({
            ...p,
            label: String(p.label || '').trim(),
            points: Math.max(0, Number(p.points) || 0),
          }))
          .filter((p) => p.label.length > 0),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', flex: 1 }}>
      <div style={{ padding: onCancel ? '1.25rem 1.4rem' : '0', overflowY: onCancel ? 'auto' : 'visible', display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
        {/* Card 1 Config: Aturan Penalti Waktu */}
        <div style={{ border: '1px solid #FDE68A', backgroundColor: '#FFFBEB', borderRadius: '12px', padding: '1rem 1.15rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Clock size={17} color="#B45309" />
              <strong style={{ fontSize: '0.9rem', color: '#92400E' }}>1. Aturan Penalti Kelebihan Waktu (Otomatis dari Timer)</strong>
            </div>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', fontWeight: 700, color: '#92400E', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={timePenaltyEnabled}
                onChange={(e) => setTimePenaltyEnabled(e.target.checked)}
              />
              <span>Aktifkan Otomatis</span>
            </label>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.7rem', opacity: timePenaltyEnabled ? 1 : 0.55 }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#78350F', marginBottom: '0.25rem' }}>
                Batas Waktu (Menit)
              </label>
              <input
                type="number"
                min="0"
                value={limitMinutes}
                onChange={(e) => setLimitMinutes(e.target.value)}
                disabled={!timePenaltyEnabled}
                style={{ width: '100%', padding: '0.45rem 0.65rem', borderRadius: '8px', border: '1px solid #FCD34D', backgroundColor: '#FFFFFF', fontSize: '0.84rem', fontWeight: 700, boxSizing: 'border-box' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#78350F', marginBottom: '0.25rem' }}>
                Tambahan Detik
              </label>
              <input
                type="number"
                min="0"
                max="59"
                value={limitSeconds}
                onChange={(e) => setLimitSeconds(e.target.value)}
                disabled={!timePenaltyEnabled}
                style={{ width: '100%', padding: '0.45rem 0.65rem', borderRadius: '8px', border: '1px solid #FCD34D', backgroundColor: '#FFFFFF', fontSize: '0.84rem', fontWeight: 700, boxSizing: 'border-box' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#78350F', marginBottom: '0.25rem' }}>
                Model Potongan
              </label>
              <select
                value={timePenaltyMode}
                onChange={(e) => setTimePenaltyMode(e.target.value)}
                disabled={!timePenaltyEnabled}
                style={{ width: '100%', padding: '0.45rem 0.65rem', borderRadius: '8px', border: '1px solid #FCD34D', backgroundColor: '#FFFFFF', fontSize: '0.82rem', fontWeight: 700, boxSizing: 'border-box' }}
              >
                <option value="PER_BLOCK">Per Interval Keterlambatan</option>
                <option value="FLAT">Flat (Sekali Lewat Batas)</option>
              </select>
            </div>
            {timePenaltyMode === 'PER_BLOCK' && (
              <div>
                <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#78350F', marginBottom: '0.25rem' }}>
                  Tiap Kelipatan (Detik)
                </label>
                <input
                  type="number"
                  min="1"
                  value={intervalSeconds}
                  onChange={(e) => setIntervalSeconds(e.target.value)}
                  disabled={!timePenaltyEnabled}
                  style={{ width: '100%', padding: '0.45rem 0.65rem', borderRadius: '8px', border: '1px solid #FCD34D', backgroundColor: '#FFFFFF', fontSize: '0.84rem', fontWeight: 700, boxSizing: 'border-box' }}
                />
              </div>
            )}
            <div>
              <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#78350F', marginBottom: '0.25rem' }}>
                Nominal Minus (Poin)
              </label>
              <input
                type="number"
                min="0"
                step="0.5"
                value={timePoints}
                onChange={(e) => setTimePoints(e.target.value)}
                disabled={!timePenaltyEnabled}
                style={{ width: '100%', padding: '0.45rem 0.65rem', borderRadius: '8px', border: '1px solid #FCD34D', backgroundColor: '#FFFFFF', fontSize: '0.84rem', fontWeight: 700, color: '#DC2626', boxSizing: 'border-box' }}
              />
            </div>
          </div>

          {timePenaltyEnabled && (
            <div style={{ fontSize: '0.74rem', color: '#92400E', backgroundColor: 'rgba(255,255,255,0.7)', padding: '0.5rem 0.75rem', borderRadius: '8px' }}>
              Simulasi: Batas <strong>{formatDurationClock(totalLimitSec)}</strong>. Jika tim tampil <strong>{formatDurationClock(totalLimitSec + 11)}</strong> (lebih 11 detik) → otomatis kena{' '}
              <strong style={{ color: '#DC2626' }}>
                -{computeClientAutoTimePenalty(totalLimitSec + 11, {
                  timePenaltyEnabled,
                  timeLimitSeconds: totalLimitSec,
                  timePenaltyMode,
                  timePenaltyIntervalSeconds: intervalSeconds,
                  timePenaltyPoints: timePoints,
                }).autoPoints}{' '}
                poin
              </strong>.
            </div>
          )}
        </div>

        {/* Card 2 Config: Daftar Preset Pelanggaran Non-Waktu */}
        <div style={{ border: '1px solid var(--pub-line)', backgroundColor: 'var(--pub-canvas)', borderRadius: '12px', padding: '1rem 1.15rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Sliders size={16} color="#C94B3C" />
            <strong style={{ fontSize: '0.9rem', color: 'var(--pub-ink)' }}>2. Daftar Pelanggaran Di Luar Waktu (Preset Event Ini)</strong>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            {presets.length === 0 ? (
              <div style={{ fontSize: '0.78rem', color: 'var(--pub-muted)', padding: '0.4rem 0' }}>
                Belum ada daftar pelanggaran preset. Tambahkan di bawah.
              </div>
            ) : (
              presets.map((p, idx) => (
                <div
                  key={p.id || idx}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 95px 34px',
                    gap: '0.5rem',
                    alignItems: 'center',
                    backgroundColor: '#FFFFFF',
                    padding: '0.4rem 0.55rem',
                    borderRadius: '8px',
                    border: '1px solid var(--pub-line)',
                  }}
                >
                  <input
                    type="text"
                    value={p.label}
                    onChange={(e) =>
                      setPresets((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, label: e.target.value } : item))
                      )
                    }
                    style={{ border: 'none', outline: 'none', fontSize: '0.82rem', fontWeight: 600, color: 'var(--pub-ink)' }}
                  />
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', borderLeft: '1px solid #E2E8F0', paddingLeft: '0.45rem' }}>
                    <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#DC2626' }}>-</span>
                    <input
                      type="number"
                      min="0"
                      step="0.5"
                      value={p.points}
                      onChange={(e) =>
                        setPresets((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, points: e.target.value } : item))
                        )
                      }
                      style={{ width: '100%', border: 'none', outline: 'none', fontSize: '0.82rem', fontWeight: 800, color: '#DC2626', textAlign: 'right' }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setPresets((prev) => prev.filter((_, i) => i !== idx))}
                    style={{ border: 'none', background: '#FEF2F2', color: '#DC2626', borderRadius: '6px', padding: '0.32rem', cursor: 'pointer', display: 'flex', justifyContent: 'center' }}
                    title="Hapus preset"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 95px auto', gap: '0.5rem', alignItems: 'center', paddingTop: '0.35rem' }}>
            <input
              type="text"
              placeholder="Tambah pelanggaran baru (mis. Tidak bawa trashbag)"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              style={{ padding: '0.48rem 0.7rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.8rem', backgroundColor: '#FFFFFF' }}
            />
            <input
              type="number"
              min="0"
              step="0.5"
              placeholder="Minus"
              value={newPoints}
              onChange={(e) => setNewPoints(e.target.value)}
              style={{ padding: '0.48rem 0.6rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.8rem', fontWeight: 700, color: '#DC2626', backgroundColor: '#FFFFFF' }}
            />
            <button
              type="button"
              onClick={handleAddPreset}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', padding: '0.48rem 0.85rem', borderRadius: '8px', border: 'none', backgroundColor: 'var(--pub-navy)', color: '#FFFFFF', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}
            >
              <Plus size={14} />
              <span>Tambah</span>
            </button>
          </div>
        </div>
      </div>

      <div
        style={{
          padding: onCancel ? '1rem 1.4rem' : '1.15rem 0 0 0',
          borderTop: onCancel ? '1px solid var(--pub-line)' : 'none',
          display: 'flex',
          justifyContent: 'flex-end',
          gap: '0.6rem',
          backgroundColor: onCancel ? '#FFFFFF' : 'transparent',
        }}
      >
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            style={{ padding: '0.55rem 1rem', borderRadius: '9px', border: '1px solid var(--pub-line)', backgroundColor: '#FFFFFF', fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer', color: 'var(--pub-ink)' }}
          >
            Batal
          </button>
        )}
        <button
          type="submit"
          disabled={saving}
          className="pub-btn-coral"
          style={{ padding: '0.58rem 1.25rem', borderRadius: '9px', fontSize: '0.82rem', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: '0.4rem', cursor: saving ? 'wait' : 'pointer' }}
        >
          <Save size={15} />
          <span>{saving ? 'Menyimpan...' : submitLabel}</span>
        </button>
      </div>
    </form>
  );
}

/**
 * Modal pengaturan aturan penalti fleksibel per event (dari Hasil & Publikasi)
 */
export function PenaltyConfigModal({ eventName, config, onClose, onSave }) {
  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1100,
        backgroundColor: 'rgba(15, 23, 42, 0.55)',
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
          maxWidth: '680px',
          maxHeight: '90vh',
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          border: '1px solid var(--pub-line)',
          boxShadow: '0 24px 60px rgba(15, 23, 42, 0.28)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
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
            <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#C94B3C', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              ATURAN PENALTI FLEKSIBEL PER EVENT
            </div>
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.12rem', fontWeight: 800, color: 'var(--pub-ink)', margin: '0.15rem 0 0 0' }}>
              Pengaturan Penalti — {eventName || 'Event'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'var(--pub-canvas)', border: '1px solid var(--pub-line)', borderRadius: '8px', padding: '0.35rem', cursor: 'pointer', color: 'var(--pub-ink)' }}
          >
            <X size={18} />
          </button>
        </div>

        <PenaltyConfigFormBody
          config={config}
          onSave={onSave}
          onCancel={onClose}
          submitLabel="Simpan Aturan Event"
        />
      </div>
    </div>
  );
}

/**
 * Panel 2-Card untuk Penalti per Peserta:
 * - Card 1 (Atas): Penalti Kelebihan Waktu (Otomatis / Manual / Bebas)
 * - Card 2 (Bawah): Penalti Di Luar Waktu (Preset checklist + item custom)
 */
export function ParticipantPenaltyModal({
  team,
  eventPenaltyConfig,
  onClose,
  onSave,
}) {
  const existingSummary = team?.penaltySummary || {};
  const existingTime = existingSummary.timePenalty || {};
  const presets = Array.isArray(eventPenaltyConfig?.presets) ? eventPenaltyConfig.presets : [];

  const stageSegments = Array.isArray(team?.performanceTimer?.segments)
    ? team.performanceTimer.segments.filter((seg) => seg.durationSeconds != null)
    : [];
  const durationSeconds =
    existingTime.durationSeconds ??
    team?.performanceTimer?.totalDurationSeconds ??
    team?.performanceTimer?.durationSeconds ??
    null;
  const autoCalc = computeClientAutoTimePenalty(durationSeconds, eventPenaltyConfig);

  const [timeMode, setTimeMode] = useState(existingTime.mode || 'AUTO');
  const [manualTimePoints, setManualTimePoints] = useState(
    String(existingTime.mode === 'MANUAL' ? existingTime.points : autoCalc.autoPoints || 0)
  );
  const [timeNote, setTimeNote] = useState(existingTime.note || '');

  // Gabungkan daftar pelanggaran eksisting milik tim
  const [otherItems, setOtherItems] = useState(() =>
    Array.isArray(existingSummary.otherPenalties)
      ? existingSummary.otherPenalties.map((item) => ({ ...item }))
      : []
  );
  const [customLabel, setCustomLabel] = useState('');
  const [customPoints, setCustomPoints] = useState('20');
  const [saving, setSaving] = useState(false);

  const isPresetChecked = (preset) =>
    otherItems.some((item) => item.presetId === preset.id || item.label === preset.label);

  const togglePreset = (preset) => {
    if (isPresetChecked(preset)) {
      setOtherItems((prev) =>
        prev.filter((item) => item.presetId !== preset.id && item.label !== preset.label)
      );
    } else {
      setOtherItems((prev) => [
        ...prev,
        {
          id: `p-${preset.id}-${Date.now()}`,
          presetId: preset.id,
          label: preset.label,
          points: Math.max(0, Number(preset.points) || 0),
          qty: 1,
          note: '',
        },
      ]);
    }
  };

  const handleAddCustomItem = () => {
    const clean = customLabel.trim();
    if (!clean) return;
    setOtherItems((prev) => [
      ...prev,
      {
        id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        presetId: null,
        label: clean,
        points: Math.max(0, Number(customPoints) || 0),
        qty: 1,
        note: '',
      },
    ]);
    setCustomLabel('');
    setCustomPoints('20');
  };

  const effectiveTimePoints =
    timeMode === 'EXEMPT'
      ? 0
      : timeMode === 'MANUAL'
      ? Math.max(0, Number(manualTimePoints) || 0)
      : autoCalc.autoPoints;

  const effectiveOtherPoints = Number(
    otherItems
      .reduce((sum, item) => sum + (Math.max(0, Number(item.points) || 0) * Math.max(1, Number(item.qty) || 1)), 0)
      .toFixed(2)
  );
  const totalAccumulatedPenalty = Number((effectiveTimePoints + effectiveOtherPoints).toFixed(2));
  const projectedNetScore = team?.hasScores
    ? Number(((Number(team.grossTotalScore) || 0) - totalAccumulatedPenalty).toFixed(2))
    : null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(team.participantId, {
        timePenalty: {
          mode: timeMode,
          points: timeMode === 'MANUAL' ? Math.max(0, Number(manualTimePoints) || 0) : effectiveTimePoints,
          note: timeNote.trim(),
        },
        otherPenalties: otherItems,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1100,
        backgroundColor: 'rgba(15, 23, 42, 0.55)',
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
          maxWidth: '680px',
          maxHeight: '90vh',
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          border: '1px solid var(--pub-line)',
          boxShadow: '0 24px 60px rgba(15, 23, 42, 0.28)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '1.1rem 1.4rem',
            borderBottom: '1px solid var(--pub-line)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
          }}
        >
          <div>
            <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#DC2626', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              INPUT &amp; AKUMULASI PENALTI KONTINGEN
            </div>
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.12rem', fontWeight: 800, color: 'var(--pub-ink)', margin: '0.15rem 0 0 0' }}>
              {team.teamName} — {team.schoolName}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'var(--pub-canvas)', border: '1px solid var(--pub-line)', borderRadius: '8px', padding: '0.35rem', cursor: 'pointer', color: 'var(--pub-ink)' }}
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', flex: 1 }}>
          <div style={{ padding: '1.25rem 1.4rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            {/* CARD 1 (ATAS): PENALTI KELEBIHAN WAKTU */}
            <div style={{ border: '1.5px solid #FDE68A', backgroundColor: '#FFFBEB', borderRadius: '14px', padding: '1.05rem 1.15rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <div style={{ width: '32px', height: '32px', borderRadius: '9px', backgroundColor: '#FEF3C7', color: '#B45309', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Clock size={17} />
                  </div>
                  <div>
                    <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#92400E' }}>
                      1. Penalti Kelebihan Waktu Tampil
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#B45309' }}>
                      {durationSeconds != null ? (
                        <>
                          Durasi timer: <strong>{formatDurationClock(durationSeconds)}</strong> ({formatDurationReadable(durationSeconds)})
                          {stageSegments.length > 1 && (
                            <span>
                              {' '}· ({stageSegments.map((s) => `${s.label}: ${formatDurationClock(s.durationSeconds)}`).join(' + ')})
                            </span>
                          )}
                          {' '}· Batas: <strong>{formatDurationClock(eventPenaltyConfig?.timeLimitSeconds || 600)}</strong>
                        </>
                      ) : (
                        <>Belum ada catatan durasi timer arena · Batas event: <strong>{formatDurationClock(eventPenaltyConfig?.timeLimitSeconds || 600)}</strong></>
                      )}
                    </div>
                  </div>
                </div>

                <div
                  className="tabular-nums"
                  style={{
                    fontSize: '1.05rem',
                    fontWeight: 900,
                    color: effectiveTimePoints > 0 ? '#DC2626' : '#047857',
                    backgroundColor: '#FFFFFF',
                    padding: '0.3rem 0.75rem',
                    borderRadius: '999px',
                    border: effectiveTimePoints > 0 ? '1px solid #FECACA' : '1px solid #A7F3D0',
                  }}
                >
                  {effectiveTimePoints > 0 ? `-${effectiveTimePoints} Poin` : '0 Poin'}
                </div>
              </div>

              {/* Pilihan Mode Waktu */}
              <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                {[
                  {
                    id: 'AUTO',
                    label: `Otomatis (${autoCalc.isOvertime ? `Lebih ${autoCalc.overtimeSeconds} dtk → -${autoCalc.autoPoints}` : 'Sesuai Batas: 0'})`,
                  },
                  { id: 'MANUAL', label: 'Atur Nominal Manual' },
                  { id: 'EXEMPT', label: 'Bebas Penalti Waktu (0)' },
                ].map((opt) => {
                  const active = timeMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setTimeMode(opt.id)}
                      style={{
                        padding: '0.38rem 0.75rem',
                        borderRadius: '8px',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        border: active ? '1.5px solid #B45309' : '1px solid #FDE68A',
                        backgroundColor: active ? '#B45309' : '#FFFFFF',
                        color: active ? '#FFFFFF' : '#78350F',
                        cursor: 'pointer',
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {timeMode === 'MANUAL' && (
                <div style={{ display: 'grid', gridTemplateColumns: '140px 1fr', gap: '0.6rem', alignItems: 'center' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 700, color: '#78350F', marginBottom: '0.2rem' }}>
                      Minus Waktu (Poin)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.5"
                      value={manualTimePoints}
                      onChange={(e) => setManualTimePoints(e.target.value)}
                      style={{ width: '100%', padding: '0.45rem 0.65rem', borderRadius: '8px', border: '1px solid #FCD34D', backgroundColor: '#FFFFFF', fontSize: '0.84rem', fontWeight: 800, color: '#DC2626', boxSizing: 'border-box' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 700, color: '#78350F', marginBottom: '0.2rem' }}>
                      Keterangan Waktu (Opsional)
                    </label>
                    <input
                      type="text"
                      placeholder="Contoh: Lewat batas 11 detik"
                      value={timeNote}
                      onChange={(e) => setTimeNote(e.target.value)}
                      style={{ width: '100%', padding: '0.45rem 0.65rem', borderRadius: '8px', border: '1px solid #FCD34D', backgroundColor: '#FFFFFF', fontSize: '0.8rem', boxSizing: 'border-box' }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* CARD 2 (BAWAH): PENALTI DI LUAR WAKTU */}
            <div style={{ border: '1.5px solid #FECACA', backgroundColor: '#FFFBFB', borderRadius: '14px', padding: '1.05rem 1.15rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <div style={{ width: '32px', height: '32px', borderRadius: '9px', backgroundColor: '#FEE2E2', color: '#DC2626', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <AlertTriangle size={17} />
                  </div>
                  <div>
                    <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#991B1B' }}>
                      2. Penalti Di Luar Waktu (Lapangan / Administrasi / Lainnya)
                    </div>
                    <div style={{ fontSize: '0.74rem', color: '#B91C1C' }}>
                      Centang pelanggaran dari aturan event ini atau tambah pengurangan khusus.
                    </div>
                  </div>
                </div>

                <div
                  className="tabular-nums"
                  style={{
                    fontSize: '1.05rem',
                    fontWeight: 900,
                    color: effectiveOtherPoints > 0 ? '#DC2626' : '#047857',
                    backgroundColor: '#FFFFFF',
                    padding: '0.3rem 0.75rem',
                    borderRadius: '999px',
                    border: effectiveOtherPoints > 0 ? '1px solid #FECACA' : '1px solid #A7F3D0',
                  }}
                >
                  {effectiveOtherPoints > 0 ? `-${effectiveOtherPoints} Poin` : '0 Poin'}
                </div>
              </div>

              {/* Checklist Preset Event */}
              {presets.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                  {presets.map((preset) => {
                    const checked = isPresetChecked(preset);
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => togglePreset(preset)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                          padding: '0.4rem 0.75rem',
                          borderRadius: '9px',
                          border: checked ? '1.5px solid #DC2626' : '1px solid #E2E8F0',
                          backgroundColor: checked ? '#FEF2F2' : '#FFFFFF',
                          color: checked ? '#991B1B' : '#334155',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        <span
                          style={{
                            width: '15px',
                            height: '15px',
                            borderRadius: '4px',
                            backgroundColor: checked ? '#DC2626' : '#FFFFFF',
                            border: checked ? '1px solid #DC2626' : '1px solid #CBD5E1',
                            color: '#FFFFFF',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          {checked && <Check size={11} strokeWidth={3} />}
                        </span>
                        <span>{preset.label}</span>
                        <span style={{ color: '#DC2626', fontWeight: 800 }}>(-{preset.points})</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Daftar Item Penalti Terpilih (Fleksibel ubah nominal / pengali qty) */}
              {otherItems.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                  {otherItems.map((item, idx) => (
                    <div
                      key={item.id || idx}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '1fr 82px 66px 32px',
                        gap: '0.45rem',
                        alignItems: 'center',
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #FECACA',
                        borderRadius: '9px',
                        padding: '0.45rem 0.6rem',
                      }}
                    >
                      <input
                        type="text"
                        value={item.label}
                        onChange={(e) =>
                          setOtherItems((prev) =>
                            prev.map((row, i) => (i === idx ? { ...row, label: e.target.value } : row))
                          )
                        }
                        style={{ border: 'none', outline: 'none', fontSize: '0.8rem', fontWeight: 700, color: '#0F172A' }}
                      />
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.15rem', borderLeft: '1px solid #F1F5F9', paddingLeft: '0.4rem' }}>
                        <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#DC2626' }}>-</span>
                        <input
                          type="number"
                          min="0"
                          step="0.5"
                          value={item.points}
                          onChange={(e) =>
                            setOtherItems((prev) =>
                              prev.map((row, i) => (i === idx ? { ...row, points: e.target.value } : row))
                            )
                          }
                          title="Nominal minus poin"
                          style={{ width: '100%', border: 'none', outline: 'none', fontSize: '0.8rem', fontWeight: 800, color: '#DC2626', textAlign: 'right' }}
                        />
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.15rem', borderLeft: '1px solid #F1F5F9', paddingLeft: '0.4rem' }}>
                        <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748B' }}>×</span>
                        <input
                          type="number"
                          min="1"
                          value={item.qty || 1}
                          onChange={(e) =>
                            setOtherItems((prev) =>
                              prev.map((row, i) => (i === idx ? { ...row, qty: e.target.value } : row))
                            )
                          }
                          title="Jumlah kejadian"
                          style={{ width: '100%', border: 'none', outline: 'none', fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', textAlign: 'right' }}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setOtherItems((prev) => prev.filter((_, i) => i !== idx))}
                        style={{ border: 'none', background: '#FEF2F2', color: '#DC2626', borderRadius: '6px', padding: '0.3rem', cursor: 'pointer', display: 'flex', justifyContent: 'center' }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Tambah Item Penalti Khusus (Ad-hoc) */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 90px auto', gap: '0.5rem', alignItems: 'center' }}>
                <input
                  type="text"
                  placeholder="Tambah penalti lain (mis. Aksesoris jatuh)"
                  value={customLabel}
                  onChange={(e) => setCustomLabel(e.target.value)}
                  style={{ padding: '0.46rem 0.7rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.78rem', backgroundColor: '#FFFFFF' }}
                />
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  placeholder="Minus"
                  value={customPoints}
                  onChange={(e) => setCustomPoints(e.target.value)}
                  style={{ padding: '0.46rem 0.6rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.78rem', fontWeight: 700, color: '#DC2626', backgroundColor: '#FFFFFF' }}
                />
                <button
                  type="button"
                  onClick={handleAddCustomItem}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.28rem', padding: '0.46rem 0.8rem', borderRadius: '8px', border: '1px solid #DC2626', backgroundColor: '#FFFFFF', color: '#DC2626', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer' }}
                >
                  <Plus size={13} />
                  <span>Tambah</span>
                </button>
              </div>
            </div>
          </div>

          {/* Footer Akumulasi */}
          <div
            style={{
              padding: '0.95rem 1.4rem',
              borderTop: '1px solid var(--pub-line)',
              backgroundColor: '#F8FAFC',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.75rem',
            }}
          >
            <div style={{ fontSize: '0.8rem', color: 'var(--pub-ink)' }}>
              <div>
                Akumulasi Penalti:{' '}
                <strong className="tabular-nums" style={{ color: '#DC2626', fontSize: '0.92rem' }}>
                  -{totalAccumulatedPenalty} Poin
                </strong>{' '}
                <span style={{ color: 'var(--pub-muted)', fontSize: '0.74rem' }}>
                  (Waktu -{effectiveTimePoints} + Lainnya -{effectiveOtherPoints})
                </span>
              </div>
              {projectedNetScore != null && (
                <div style={{ fontSize: '0.74rem', color: 'var(--pub-muted)', marginTop: '0.12rem' }}>
                  Skor Bruto {team.grossTotalScore} → Skor Akhir: <strong style={{ color: 'var(--pub-ink)' }}>{projectedNetScore} Poin</strong>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', gap: '0.55rem' }}>
              <button
                type="button"
                onClick={onClose}
                style={{ padding: '0.52rem 0.95rem', borderRadius: '9px', border: '1px solid var(--pub-line)', backgroundColor: '#FFFFFF', fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer', color: 'var(--pub-ink)' }}
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="pub-btn-coral"
                style={{ padding: '0.52rem 1.15rem', borderRadius: '9px', fontSize: '0.82rem', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: '0.38rem', cursor: saving ? 'wait' : 'pointer' }}
              >
                <Save size={15} />
                <span>{saving ? 'Menyimpan...' : 'Simpan Penalti'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

