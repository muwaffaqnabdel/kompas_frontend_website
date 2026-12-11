import React, { useState, useEffect } from 'react';
import {
  Users,
  UserPlus,
  Trash2,
  Edit2,
  Check,
  CheckCircle,
  Shield,
  Key,
  RotateCcw,
  Award,
  Sparkles,
  ExternalLink,
  Layers,
  Info,
  AlertTriangle,
} from 'lucide-react';
import {
  CATEGORY_OPTIONS,
  normalizeCategory,
  getCategoryBadgeStyle,
} from './AdminPanitiaCriteriaConfig';
import { TableSkeleton } from '../../common/Skeleton';

const JUDGE_CATEGORY_CHOICES = [
  { id: 'PBB', label: 'PBB Murni', desc: 'Gerakan dasar & berjalan' },
  { id: 'DANTON', label: 'Danton', desc: 'Komandan peleton & vokal' },
  { id: 'VARIASI', label: 'Variasi', desc: 'Kreativitas & dinamika variasi' },
  { id: 'FORMASI', label: 'Formasi', desc: 'Pola lantai & bentuk formasi' },
  { id: 'KOSTUM & MAKEUP', label: 'Kostum & Makeup', desc: 'Seragam, atribut & tata rias' },
];

const expandSpecialtyItems = (rawItems) => {
  const result = [];
  for (const raw of rawItems) {
    const upper = String(raw || '').toUpperCase().trim();
    if (!upper) continue;
    if (upper.includes('VARIASI') && upper.includes('FORMASI')) {
      if (!result.includes('VARIASI')) result.push('VARIASI');
      if (!result.includes('FORMASI')) result.push('FORMASI');
      continue;
    }
    const norm = normalizeCategory(raw);
    if (norm && !result.includes(norm)) result.push(norm);
  }
  return result;
};

const getJudgeSpecialties = (judge) => {
  if (Array.isArray(judge?.specialties) && judge.specialties.length > 0) {
    const expanded = expandSpecialtyItems(judge.specialties);
    if (expanded.length > 0) return expanded;
  }
  if (judge?.category) {
    const parts = String(judge.category)
      .split(/[,+]/)
      .map((p) => p.trim())
      .filter(Boolean);
    if (parts.length > 0) {
      const expanded = expandSpecialtyItems(parts);
      if (expanded.length > 0) return expanded;
    }
  }
  return ['PBB'];
};

export const STORAGE_KEY_JUDGES = 'kompas_event_judges';

export const DEFAULT_JUDGES = [
  {
    id: 'juri-1',
    name: 'Kolonel (Purn) Bambang S., M.Pd',
    role: 'Ketua Dewan Juri (Juri 1)',
    category: 'PBB Murni',
    specialties: ['PBB Murni', 'Komandan Peleton'],
    institution: 'Purna Paskibra Indonesia (PPI Pusat)',
    pin: '8821',
    status: 'AKTIF',
  },
  {
    id: 'juri-2',
    name: 'Mayor Aris Setiawan',
    role: 'Anggota Dewan Juri (Juri 2)',
    category: 'PBB Murni',
    specialties: ['PBB Murni'],
    institution: 'Dispora & Kodam Jaya',
    pin: '4412',
    status: 'AKTIF',
  },
  {
    id: 'juri-3',
    name: 'Kapten Kav. Hendra Gunawan',
    role: 'Anggota Dewan Juri (Juri 3)',
    category: 'PBB Murni',
    specialties: ['PBB Murni'],
    institution: 'Pusdiklat Paskibraka Nasional',
    pin: '9120',
    status: 'AKTIF',
  },
  {
    id: 'juri-4',
    name: 'Dra. Endang Lestari',
    role: 'Anggota Dewan Juri (Juri 4)',
    category: 'VARIASI',
    specialties: ['VARIASI'],
    institution: 'Instruktur Koreografi & Tari Nasional',
    pin: '3318',
    status: 'AKTIF',
  },
  {
    id: 'juri-5',
    name: 'Rian Syahputra, S.Sn',
    role: 'Anggota Dewan Juri (Juri 5)',
    category: 'FORMASI & KOSTUM & MAKEUP',
    specialties: ['FORMASI', 'KOSTUM & MAKEUP'],
    institution: 'Akademi Seni & Budaya Indonesia',
    pin: '7729',
    status: 'AKTIF',
  },
];

export function getStoredJudges() {
  return [];
}

export default function AdminPanitiaJudgesConfig({ onNavigateToCriteria, currentEvent }) {
  const eventId = currentEvent?.id || currentEvent?.slug || '';

  // 1. Judges & Criteria State (100% dari Database, tanpa flash dummy/localStorage)
  const [judges, setJudges] = useState([]);
  const [criteria, setCriteria] = useState([]);
  const [loadingJudges, setLoadingJudges] = useState(true);

  // 3. Form Add/Edit Judge State
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    role: 'Anggota Dewan Juri',
    category: 'PBB',
    specialties: ['PBB'],
    institution: '',
    pin: '',
    status: 'AKTIF',
  });

  // 4. Feedback & Error Alert + Confirm Dialog State
  const [feedback, setFeedback] = useState(null);
  const [formError, setFormError] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState(null);

  const showToastFeedback = (msg) => {
    setFormError(null);
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3500);
  };

  // Ambil daftar dewan juri & kriteria event langsung dari backend DB
  useEffect(() => {
    if (!eventId) {
      setLoadingJudges(false);
      return;
    }
    let cancelled = false;
    setLoadingJudges(true);
    setJudges([]);
    setCriteria([]);

    const fetchAll = async () => {
      try {
        const [resJudges, resCrit] = await Promise.all([
          fetch(`/api/panitia/judges?eventId=${encodeURIComponent(eventId)}`, { credentials: 'include' }),
          fetch(`/api/panitia/criteria?eventId=${encodeURIComponent(eventId)}`, { credentials: 'include' }),
        ]);
        const dataJudges = await resJudges.json();
        const dataCrit = await resCrit.json();

        if (!cancelled && resJudges.ok && dataJudges.success && Array.isArray(dataJudges.judges)) {
          const normalizedJudges = dataJudges.judges.map((j) => {
            const specs = getJudgeSpecialties(j);
            return { ...j, specialties: specs, category: specs.join(' & ') };
          });
          setJudges(normalizedJudges);
        }

        if (!cancelled && resCrit.ok && dataCrit.success && Array.isArray(dataCrit.criteria)) {
          setCriteria(dataCrit.criteria);
        }
      } catch (err) {
        console.warn('Gagal memuat data dewan juri/kriteria dari database:', err);
      } finally {
        if (!cancelled) setLoadingJudges(false);
      }
    };

    fetchAll();
    return () => {
      cancelled = true;
    };
  }, [eventId]);

  useEffect(() => {
    const handleCriteriaUpdated = (e) => {
      if (Array.isArray(e.detail)) setCriteria(e.detail);
    };
    window.addEventListener('kompas_criteria_updated', handleCriteriaUpdated);
    return () => window.removeEventListener('kompas_criteria_updated', handleCriteriaUpdated);
  }, [eventId]);

  const saveJudgesToStorage = (updated) => {
    setJudges(updated);
    window.dispatchEvent(new CustomEvent('kompas_judges_updated', { detail: updated }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError(null);

    if (!formData.name.trim()) {
      setFormError('Nama Dewan Juri wajib diisi.');
      return;
    }

    const cleanPin = String(formData.pin || '').replace(/\D/g, '').trim();
    if (!/^\d{4}$/.test(cleanPin)) {
      setFormError('PIN Akses Tablet wajib terdiri dari tepat 4 digit angka (contoh: 4412).');
      return;
    }

    // Validasi keunikan PIN per event (mencegah Juri A dan Juri B tertukar saat login)
    const duplicatePinJudge = judges.find(
      (j) =>
        j.id !== editingId &&
        j.status !== 'NONAKTIF' &&
        String(j.pin || '').trim() === cleanPin
    );
    if (duplicatePinJudge) {
      setFormError(
        `PIN ${cleanPin} sudah digunakan oleh Dewan Juri "${duplicatePinJudge.name}". Gunakan 4 digit PIN yang berbeda untuk setiap Dewan Juri.`
      );
      return;
    }

    const selectedSpecialties =
      Array.isArray(formData.specialties) && formData.specialties.length > 0
        ? Array.from(new Set(formData.specialties.map((s) => normalizeCategory(s))))
        : [];
    if (selectedSpecialties.length === 0) {
      setFormError('Pilih minimal 1 kategori penilaian yang menjadi tugas Dewan Juri.');
      return;
    }
    const displayCategory = selectedSpecialties.join(' & ');
    const prevJudges = judges;

    const resetFormFields = () => {
      setFormData({
        name: '',
        role: 'Anggota Dewan Juri',
        category: 'PBB',
        specialties: ['PBB'],
        institution: '',
        pin: '',
        status: 'AKTIF',
      });
    };

    if (editingId) {
      const targetEditId = editingId;
      const payloadBody = {
        eventId,
        ...formData,
        name: formData.name.trim(),
        category: displayCategory,
        specialties: selectedSpecialties,
        pin: cleanPin,
      };
      const updated = judges.map((j) =>
        j.id === targetEditId
          ? {
              ...j,
              ...payloadBody,
            }
          : j
      );
      saveJudgesToStorage(updated);
      setEditingId(null);
      resetFormFields();
      showToastFeedback(`Data juri "${payloadBody.name}" berhasil diperbarui.`);

      // Sinkronkan pembaruan ke backend
      try {
        const res = await fetch(`/api/panitia/judges/${targetEditId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(payloadBody),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.success) {
          throw new Error(data?.message || 'Gagal memperbarui data Dewan Juri di server.');
        }
      } catch (err) {
        saveJudgesToStorage(prevJudges);
        setFormError(err.message || 'Gagal menyinkronkan perubahan Dewan Juri ke server.');
      }
    } else {
      const nextNum = judges.length + 1;
      const tempId = `juri-${Date.now()}`;
      const newJudge = {
        id: tempId,
        ...formData,
        name: formData.name.trim(),
        role: formData.role || `Anggota Dewan Juri (Juri ${nextNum})`,
        category: displayCategory,
        specialties: selectedSpecialties,
        pin: cleanPin,
      };
      const updated = [...judges, newJudge];
      saveJudgesToStorage(updated);
      resetFormFields();
      showToastFeedback(`Dewan Juri "${newJudge.name}" berhasil didaftarkan.`);

      // Kirim juri baru ke backend
      try {
        const res = await fetch('/api/panitia/judges', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            eventId,
            name: newJudge.name,
            role: newJudge.role,
            category: newJudge.category,
            specialties: newJudge.specialties,
            institution: newJudge.institution,
            pin: newJudge.pin,
            status: newJudge.status,
          }),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.success) {
          throw new Error(data?.message || 'Gagal mendaftarkan Dewan Juri ke server.');
        }
        if (data.judge) {
          // Ganti ID lokal sementara dengan ID dari database jika ada (preserve perubahan terbaru)
          setJudges((curr) => {
            const synced = curr.map((j) =>
              j.id === tempId ? { ...j, ...data.judge, id: data.judge.id } : j
            );
            window.dispatchEvent(new CustomEvent('kompas_judges_updated', { detail: synced }));
            return synced;
          });
        }
      } catch (err) {
        setJudges((curr) => {
          const rolledBack = curr.filter((j) => j.id !== tempId);
          window.dispatchEvent(new CustomEvent('kompas_judges_updated', { detail: rolledBack }));
          return rolledBack;
        });
        setFormError(err.message || 'Gagal mendaftarkan Dewan Juri ke server.');
      }
    }
  };

  const handleToggleSpecialty = (categoryId) => {
    setFormData((prev) => {
      const current = Array.isArray(prev.specialties) ? prev.specialties : [];
      const exists = current.includes(categoryId);
      const next = exists
        ? current.filter((c) => c !== categoryId)
        : [...current, categoryId];
      return {
        ...prev,
        specialties: next,
        category: next.join(' & '),
      };
    });
  };

  const handleStartEdit = (judge) => {
    const specs = getJudgeSpecialties(judge);
    setEditingId(judge.id);
    setFormData({
      name: judge.name,
      role: judge.role,
      category: specs.join(' & '),
      specialties: specs,
      institution: judge.institution || '',
      pin: String(judge.pin || '').replace(/\D/g, '').slice(0, 4),
      status: judge.status || 'AKTIF',
    });
    window.scrollTo({ top: 180, behavior: 'smooth' });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setFormData({
      name: '',
      role: 'Anggota Dewan Juri',
      category: 'PBB',
      specialties: ['PBB'],
      institution: '',
      pin: '',
      status: 'AKTIF',
    });
  };

  const handleDelete = (id) => {
    const item = judges.find((j) => j.id === id);
    setConfirmDialog({
      type: 'delete',
      id,
      title: 'Hapus Dewan Juri?',
      message: `Yakin ingin menghapus Dewan Juri "${item?.name || 'ini'}" dari daftar juri lomba?`,
      warning: 'Akses login tablet dengan PIN juri ini akan langsung dicabut.',
      confirmLabel: 'Ya, Hapus Juri',
      isDanger: true,
    });
  };

  const executeDeleteJudge = async (id) => {
    const prevJudges = judges;
    const item = judges.find((j) => j.id === id);
    const updated = judges.filter((j) => j.id !== id);
    saveJudgesToStorage(updated);
    if (editingId === id) handleCancelEdit();
    showToastFeedback(`Dewan Juri "${item?.name || 'terpilih'}" berhasil dihapus.`);

    // Hapus di backend
    try {
      const res = await fetch(`/api/panitia/judges/${id}?eventId=${encodeURIComponent(eventId)}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || 'Gagal menghapus Dewan Juri di server.');
      }
    } catch (err) {
      saveJudgesToStorage(prevJudges);
      setFormError(err.message || 'Gagal menghapus Dewan Juri di server.');
    }
  };

  const handleResetStandard5 = () => {
    setConfirmDialog({
      type: 'reset5',
      title: 'Muat Preset 5 Dewan Juri?',
      message: 'Muat format standar 5 Dewan Juri LKBB (3 PBB Murni + 2 Variasi & Formasi) ke event ini?',
      warning: 'Daftar Dewan Juri yang saat ini terdaftar pada event ini akan digantikan oleh 5 akun preset standar.',
      confirmLabel: 'Ya, Muat 5 Juri',
      isDanger: false,
    });
  };

  const executeResetStandard5 = async () => {
    const prevJudges = judges;
    saveJudgesToStorage(DEFAULT_JUDGES);
    handleCancelEdit();
    showToastFeedback('Format standar 5 Dewan Juri LKBB berhasil dimuat.');

    // Sinkronkan reset ke backend
    try {
      const res = await fetch('/api/panitia/judges/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ eventId }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Gagal memuat preset Dewan Juri.');
      }
      if (Array.isArray(data.judges)) {
        saveJudgesToStorage(data.judges);
      }
    } catch (err) {
      saveJudgesToStorage(prevJudges);
      setFormError(err.message || 'Gagal memuat preset Dewan Juri ke server.');
    }
  };

  const handleConfirmDialog = async () => {
    if (!confirmDialog) return;
    const current = confirmDialog;
    setConfirmDialog(null);
    if (current.type === 'delete') {
      await executeDeleteJudge(current.id);
    } else if (current.type === 'reset5') {
      await executeResetStandard5();
    }
  };

  // Helper untuk menghitung kriteria yang menjadi tugas masing-masing Juri berdasarkan kategori yang dicentang
  const getAssignedCriteriaForJudge = (judge) => {
    const judgeCats = getJudgeSpecialties(judge);
    return criteria.filter((c) => {
      const critCat = normalizeCategory(c.category);
      if (judgeCats.includes(critCat)) return true;
      return Array.isArray(c.assignedJudges) && c.assignedJudges.includes(judge.id);
    });
  };

  const pbbCount = judges.filter((j) => getJudgeSpecialties(j).includes('PBB')).length;
  const variasiCount = judges.filter((j) => getJudgeSpecialties(j).includes('VARIASI')).length;
  const formasiCount = judges.filter((j) => getJudgeSpecialties(j).includes('FORMASI')).length;

  if (loadingJudges && judges.length === 0) {
    return <TableSkeleton rows={4} columns={4} />;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', fontFamily: 'var(--font-sans)' }}>
      {/* 1. Header Banner */}
      <div
        style={{
          backgroundColor: 'var(--pub-surface)',
          borderRadius: 'var(--pub-radius-card)',
          padding: '1.5rem 1.75rem',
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', marginBottom: '0.35rem' }}>
            <span
              style={{
                backgroundColor: 'var(--pub-teal-light)',
                color: 'var(--pub-teal)',
                padding: '0.2rem 0.55rem',
                borderRadius: '6px',
                fontSize: '0.725rem',
                fontWeight: 600,
                letterSpacing: '0.02em',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
              }}
            >
              <Shield size={12} />
              PANEL RESMI PENJURIAN
            </span>
            <span style={{ fontSize: '0.8rem', color: 'var(--muted-slate)' }}>
              Komposisi: {pbbCount} Juri PBB · {variasiCount} Juri Variasi · {formasiCount} Juri Formasi
            </span>
          </div>
          <h2
            style={{
              fontFamily: 'var(--font-heading)',
              fontSize: '1.25rem',
              fontWeight: 700,
              letterSpacing: '-0.015em',
              color: 'var(--pub-ink)',
              margin: '0 0 0.25rem 0',
            }}
          >
            Manajemen Dewan Juri LKBB
          </h2>
          <p style={{ fontSize: '0.825rem', color: 'var(--pub-muted)', margin: 0, maxWidth: '680px' }}>
            Daftarkan akun dan data dewan juri lapangan. Setelah juri terdaftar, Anda dapat mengatur pembagian
            jobdesk penilaian per kriteria (PBB, Variasi, Danton) pada menu <strong>Kriteria & Nilai</strong>.
          </p>
        </div>

        {/* Action Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <button
            type="button"
            onClick={handleResetStandard5}
            className="pub-btn-outline"
            style={{
              fontSize: '0.8125rem',
              padding: '0.55rem 0.95rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              fontWeight: 500,
            }}
            title="Reset ke format standar 5 dewan juri"
          >
            <RotateCcw size={13} />
            <span>Preset 5 Juri LKBB</span>
          </button>
        </div>
      </div>

      {/* Feedback Toast */}
      {feedback && (
        <div
          style={{
            backgroundColor: 'var(--emerald-light)',
            color: 'var(--emerald-text)',
            border: '1px solid var(--emerald)',
            borderRadius: '8px',
            padding: '0.75rem 1rem',
            fontSize: '0.825rem',
            fontWeight: 500,
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
          }}
        >
          <Check size={16} />
          <span>{feedback}</span>
        </div>
      )}

      {/* Main Grid: Form Add/Edit (Left) vs Judges Cards (Right) */}
      <div className="kompas-split-2col-left-narrow">
        {/* A. Form Tambah / Edit Juri */}
        <div
          style={{
            backgroundColor: 'var(--pub-surface)',
            borderRadius: 'var(--pub-radius-card)',
            padding: '1.5rem',
            border: '1px solid var(--pub-line)',
            boxShadow: 'var(--pub-shadow-card)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
            <UserPlus size={18} style={{ color: 'var(--pub-coral)' }} />
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.05rem', fontWeight: 700, color: 'var(--pub-ink)', margin: 0 }}>
              {editingId ? 'Edit Data Dewan Juri' : 'Daftarkan Dewan Juri Baru'}
            </h3>
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {formError && (
              <div
                role="alert"
                style={{
                  backgroundColor: '#FEF2F2',
                  border: '1px solid #FECACA',
                  color: '#B91C1C',
                  borderRadius: '8px',
                  padding: '0.65rem 0.85rem',
                  fontSize: '0.785rem',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.5rem',
                }}
              >
                <AlertTriangle size={15} style={{ flexShrink: 0, marginTop: '1px' }} />
                <span>{formError}</span>
              </div>
            )}

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--slate-text)', marginBottom: '0.35rem' }}>
                Nama Lengkap & Gelar <span style={{ color: 'var(--crimson)' }}>*</span>
              </label>
              <input
                type="text"
                placeholder="Contoh: Mayor Aris Setiawan, S.Pd"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                style={{
                  width: '100%',
                  padding: '0.55rem 0.75rem',
                  fontSize: '0.85rem',
                  borderRadius: '8px',
                  border: '1px solid var(--pub-line)',
                  backgroundColor: '#FFFFFF',
                  color: 'var(--pub-ink)',
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--slate-text)', marginBottom: '0.45rem' }}>
                Kategori Penilaian yang Ditugaskan <span style={{ color: 'var(--crimson)' }}>*</span>
              </label>
              <div className="kompas-form-2col" style={{ gap: '0.5rem' }}>
                {JUDGE_CATEGORY_CHOICES.map((choice) => {
                  const isChecked = (formData.specialties || []).includes(choice.id);
                  const badgeStyle = getCategoryBadgeStyle(choice.id);
                  return (
                    <label
                      key={choice.id}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '0.5rem',
                        padding: '0.55rem 0.65rem',
                        borderRadius: '8px',
                        border: isChecked ? '1.5px solid var(--pub-coral)' : '1px solid var(--pub-line)',
                        backgroundColor: isChecked ? '#FFF7ED' : '#FFFFFF',
                        cursor: 'pointer',
                        transition: 'all 0.12s ease',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => handleToggleSpecialty(choice.id)}
                        style={{ marginTop: '2px', accentColor: 'var(--pub-coral)', cursor: 'pointer' }}
                      />
                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            fontSize: '0.775rem',
                            fontWeight: 700,
                            color: isChecked ? badgeStyle.color : 'var(--pub-ink)',
                            lineHeight: 1.2,
                          }}
                        >
                          {choice.label}
                        </div>
                        <div style={{ fontSize: '0.68rem', color: 'var(--pub-muted)', marginTop: '0.1rem' }}>
                          {choice.desc}
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
              <span style={{ fontSize: '0.72rem', color: 'var(--pub-muted)', display: 'block', marginTop: '0.3rem' }}>
                Bisa pilih lebih dari 1 kategori (mis. PBB + Danton). Tablet juri otomatis hanya menampilkan aba-aba dari kategori yang dicentang.
              </span>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--slate-text)', marginBottom: '0.35rem' }}>
                Jabatan / Label Penugasan
              </label>
              <input
                type="text"
                placeholder="Contoh: Juri 2 / Anggota PBB Murni"
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                style={{
                  width: '100%',
                  padding: '0.55rem 0.75rem',
                  fontSize: '0.85rem',
                  borderRadius: '8px',
                  border: '1px solid var(--pub-line)',
                  backgroundColor: '#FFFFFF',
                  color: 'var(--pub-ink)',
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--slate-text)', marginBottom: '0.35rem' }}>
                Instansi / Asal Lembaga
              </label>
              <input
                type="text"
                placeholder="Contoh: Dispora DKI / PPI Pusat / Kodam Jaya"
                value={formData.institution}
                onChange={(e) => setFormData({ ...formData, institution: e.target.value })}
                style={{
                  width: '100%',
                  padding: '0.55rem 0.75rem',
                  fontSize: '0.85rem',
                  borderRadius: '8px',
                  border: '1px solid var(--pub-line)',
                  backgroundColor: '#FFFFFF',
                  color: 'var(--pub-ink)',
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--slate-text)', marginBottom: '0.35rem' }}>
                PIN Akses Tablet (Wajib 4 Digit Angka) <span style={{ color: 'var(--crimson)' }}>*</span>
              </label>
              <input
                type="text"
                inputMode="numeric"
                pattern="\d{4}"
                minLength={4}
                maxLength={4}
                required
                placeholder="Contoh: 4412"
                value={formData.pin}
                onChange={(e) => {
                  const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 4);
                  setFormError(null);
                  setFormData({ ...formData, pin: digitsOnly });
                }}
                style={{
                  width: '100%',
                  padding: '0.55rem 0.75rem',
                  fontSize: '0.85rem',
                  borderRadius: '8px',
                  border:
                    formData.pin.length === 4 &&
                    judges.some((j) => j.id !== editingId && j.status !== 'NONAKTIF' && String(j.pin || '').trim() === formData.pin)
                      ? '1.5px solid #DC2626'
                      : '1px solid var(--pub-line)',
                  backgroundColor: '#FFFFFF',
                  color: 'var(--pub-ink)',
                  fontFamily: 'monospace',
                  letterSpacing: '0.15em',
                }}
              />
              {(() => {
                const pinConflict =
                  formData.pin.length === 4
                    ? judges.find(
                        (j) =>
                          j.id !== editingId &&
                          j.status !== 'NONAKTIF' &&
                          String(j.pin || '').trim() === formData.pin
                      )
                    : null;
                if (pinConflict) {
                  return (
                    <span style={{ fontSize: '0.73rem', color: '#DC2626', fontWeight: 700, display: 'block', marginTop: '0.25rem' }}>
                      PIN {formData.pin} sudah dipakai oleh {pinConflict.name}. Gunakan PIN lain agar login juri tidak tertukar.
                    </span>
                  );
                }
                return (
                  <span style={{ fontSize: '0.725rem', color: 'var(--pub-muted)', display: 'block', marginTop: '0.2rem' }}>
                    Wajib tepat 4 digit angka (0–9) dan unik per juri. Digunakan dewan juri untuk login cepat pada tablet lapangan.
                  </span>
                );
              })()}
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '0.5rem' }}>
              {editingId && (
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="pub-btn-outline"
                  style={{ fontSize: '0.8125rem' }}
                >
                  Batal
                </button>
              )}
              <button
                type="submit"
                className="pub-btn-coral"
                style={{ fontSize: '0.8125rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
              >
                {editingId ? <Check size={14} /> : <UserPlus size={14} />}
                <span>{editingId ? 'Simpan Perubahan' : 'Tambahkan Dewan Juri'}</span>
              </button>
            </div>
          </form>
        </div>

        {/* B. Daftar Dewan Juri Terdaftar */}
        <div
          style={{
            backgroundColor: 'var(--pub-surface)',
            borderRadius: 'var(--pub-radius-card)',
            padding: '1.5rem',
            border: '1px solid var(--pub-line)',
            boxShadow: 'var(--pub-shadow-card)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <div>
              <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.05rem', fontWeight: 700, color: 'var(--pub-ink)', margin: 0 }}>
                Dewan Juri Terverifikasi ({judges.length} Juri)
              </h3>
              <p style={{ fontSize: '0.775rem', color: 'var(--pub-muted)', margin: '0.15rem 0 0 0' }}>
                Akun juri ini akan dapat dipilih pada checkbox kriteria penilaian.
              </p>
            </div>
            <span
              style={{
                fontSize: '0.725rem',
                fontWeight: 600,
                color: judges.length > 0 ? 'var(--pub-teal)' : 'var(--pub-muted)',
                backgroundColor: judges.length > 0 ? 'var(--pub-teal-light)' : '#F1F5F9',
                padding: '0.25rem 0.65rem',
                borderRadius: '6px',
              }}
            >
              {judges.length > 0 ? 'SEMUA AKTIF' : 'BELUM ADA JURI'}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            {judges.length === 0 ? (
              <div
                style={{
                  padding: '2.25rem 1.25rem',
                  textAlign: 'center',
                  backgroundColor: 'var(--pub-canvas)',
                  border: '1px dashed var(--pub-line)',
                  borderRadius: '12px',
                  color: 'var(--pub-muted)',
                  fontSize: '0.84rem',
                  lineHeight: 1.55,
                }}
              >
                <div style={{ fontWeight: 700, color: 'var(--pub-ink)', marginBottom: '0.3rem' }}>
                  Belum ada Dewan Juri terdaftar pada event ini
                </div>
                Tambahkan Dewan Juri beserta 4 digit PIN unik di formulir sebelah kiri, atau gunakan tombol{' '}
                <strong>Preset 5 Juri LKBB</strong> di kanan atas bila ingin mengisi contoh juri standar.
              </div>
            ) : (
              judges.map((judge, idx) => {
              const judgeSpecs = getJudgeSpecialties(judge);
              const assignedCrits = getAssignedCriteriaForJudge(judge);
              const isPbb = judgeSpecs.includes('PBB');

              return (
                <div
                  key={judge.id}
                  style={{
                    backgroundColor: editingId === judge.id ? 'var(--pub-coral-pale)' : 'var(--pub-canvas)',
                    border: editingId === judge.id ? '1.5px solid var(--pub-coral)' : '1px solid var(--pub-line)',
                    borderRadius: '12px',
                    padding: '1rem 1.15rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.65rem',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div
                        style={{
                          width: '36px',
                          height: '36px',
                          borderRadius: '10px',
                          backgroundColor: isPbb ? 'var(--pub-navy)' : 'var(--pub-coral)',
                          color: '#FFFFFF',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '0.85rem',
                          fontWeight: 700,
                          flexShrink: 0,
                        }}
                      >
                        J{idx + 1}
                      </div>

                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                          <span style={{ fontWeight: 700, fontSize: '0.925rem', color: 'var(--pub-ink)' }}>
                            {judge.name}
                          </span>
                          {judgeSpecs.map((spec) => {
                            const badgeStyle = getCategoryBadgeStyle(spec);
                            return (
                              <span
                                key={spec}
                                style={{
                                  fontSize: '0.675rem',
                                  fontWeight: 700,
                                  ...badgeStyle,
                                  padding: '0.15rem 0.5rem',
                                  borderRadius: '4px',
                                }}
                              >
                                {spec}
                              </span>
                            );
                          })}
                        </div>
                        <div style={{ fontSize: '0.775rem', color: 'var(--slate-text)', marginTop: '0.15rem' }}>
                          {judge.role} {judge.institution ? `• ${judge.institution}` : ''}
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <button
                        type="button"
                        onClick={() => handleStartEdit(judge)}
                        className="pub-btn-outline"
                        style={{ padding: '0.35rem 0.55rem', fontSize: '0.75rem' }}
                        title="Edit Data Juri"
                      >
                        <Edit2 size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(judge.id)}
                        className="pub-btn-outline"
                        style={{ padding: '0.35rem 0.55rem', color: 'var(--crimson)' }}
                        title="Hapus Juri"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  {/* Criteria Assignment info */}
                  <div
                    style={{
                      paddingTop: '0.5rem',
                      borderTop: '1px dashed var(--pub-line)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '0.5rem',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.75rem', color: 'var(--muted-slate)', flexWrap: 'wrap' }}>
                      <Award size={13} style={{ color: 'var(--pub-coral)', flexShrink: 0 }} />
                      <span>
                        Menilai <strong>{assignedCrits.length}</strong> Aba-Aba ({judgeSpecs.join(', ')}):
                      </span>
                      {assignedCrits.length > 0 ? (
                        <span style={{ color: 'var(--pub-ink)', fontWeight: 600 }}>
                          {assignedCrits
                            .slice(0, 4)
                            .map((c) => c.name.replace(/^\d+\.\s*/, ''))
                            .join(', ')}
                          {assignedCrits.length > 4 ? ` (+${assignedCrits.length - 4} lainnya)` : ''}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--pub-amber)', fontStyle: 'italic' }}>
                          (Belum ada butir aba-aba pada kategori {judgeSpecs.join(', ')} di menu Kriteria & Nilai)
                        </span>
                      )}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.725rem', color: 'var(--pub-muted)' }}>
                      <Key size={12} />
                      <span>PIN: <strong style={{ fontFamily: 'monospace' }}>{judge.pin || '1234'}</strong></span>
                    </div>
                  </div>
                </div>
              );
            }))}
          </div>
        </div>
      </div>

      {/* Modal Konfirmasi KOMPAS (Menggantikan window.confirm browser) */}
      {confirmDialog && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100000,
            padding: '1rem',
          }}
          onClick={() => setConfirmDialog(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '430px',
              padding: '1.5rem',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              border: '1px solid var(--pub-line)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.85rem', marginBottom: '1rem' }}>
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '10px',
                  backgroundColor: confirmDialog.isDanger ? '#FEF2F2' : '#FFF7ED',
                  border: `1px solid ${confirmDialog.isDanger ? '#FECACA' : '#FED7AA'}`,
                  color: confirmDialog.isDanger ? '#DC2626' : '#C2410C',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <AlertTriangle size={20} />
              </div>
              <div style={{ flex: 1 }}>
                <h4 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.05rem', fontWeight: 800, color: 'var(--pub-ink)', margin: 0 }}>
                  {confirmDialog.title}
                </h4>
                <p style={{ fontSize: '0.825rem', color: 'var(--pub-slate)', margin: '0.35rem 0 0 0', lineHeight: 1.5 }}>
                  {confirmDialog.message}
                </p>
                {confirmDialog.warning && (
                  <p style={{ fontSize: '0.75rem', color: 'var(--pub-muted)', margin: '0.5rem 0 0 0', lineHeight: 1.45 }}>
                    {confirmDialog.warning}
                  </p>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.55rem', marginTop: '1.15rem' }}>
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                style={{
                  padding: '0.55rem 1rem',
                  borderRadius: '8px',
                  border: '1px solid var(--pub-line)',
                  backgroundColor: '#FFFFFF',
                  color: 'var(--pub-ink)',
                  fontSize: '0.8125rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDialog}
                style={{
                  padding: '0.55rem 1.15rem',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: confirmDialog.isDanger ? '#DC2626' : 'var(--pub-coral)',
                  color: '#FFFFFF',
                  fontSize: '0.8125rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                {confirmDialog.confirmLabel || 'Konfirmasi'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
