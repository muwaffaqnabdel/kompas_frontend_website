import React, { useState, useEffect, useRef } from 'react';
import {
  Save,
  Plus,
  Camera,
  Trash2,
  Edit3,
  CheckCircle2,
  AlertCircle,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import { compressPasFoto } from '../../../utils/imageCompress';

const DEFAULT_SLOT_COUNT = 16;

const ROLE_OPTIONS = [
  { value: 'PASUKAN', label: 'Pasukan', bg: '#ECFDF5', color: '#047857', border: '#A7F3D0' },
  { value: 'DANTON', label: 'Danton', bg: '#FEF2F2', color: '#DC2626', border: '#FECACA' },
  { value: 'OFFICIAL', label: 'Official', bg: '#F1F5F9', color: '#475569', border: '#CBD5E1' },
  { value: 'CADANGAN', label: 'Cadangan', bg: '#FFFBEB', color: '#B45309', border: '#FDE68A' },
  { value: 'PEMBINA', label: 'Pembina', bg: '#EFF6FF', color: '#1D4ED8', border: '#BFDBFE' },
  { value: 'PELATIH', label: 'Pelatih', bg: '#F5F3FF', color: '#6D28D9', border: '#DDD6FE' },
];

const CATEGORY_OPTIONS = ['SMP/MTs', 'SMA/SMK/MA', 'SD/MI', 'Umum / Purna'];

function getRoleStyle(role) {
  return ROLE_OPTIONS.find((r) => r.value === String(role || '').toUpperCase()) || ROLE_OPTIONS[0];
}

function createEmptySlot(index = 0) {
  const clientKey = `slot-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 7)}`;
  return {
    id: clientKey,
    clientKey,
    fullName: '',
    ttl: '',
    nisn: '',
    defaultRole: 'PASUKAN',
    photoUrl: null,
    photoFile: null,
    isNew: true,
    isDirty: false,
  };
}

function createDefault16Slots() {
  return Array.from({ length: DEFAULT_SLOT_COUNT }, (_, idx) => createEmptySlot(idx));
}

function toDraftMember(m, idx = 0) {
  return {
    ...m,
    fullName: m.fullName || '',
    ttl: m.ttl || '',
    nisn: m.nisn || '',
    defaultRole: m.defaultRole || 'PASUKAN',
    clientKey: m.clientKey || m.id || `existing-${idx}`,
    isNew: Boolean(m.isNew),
    isDirty: Boolean(m.isDirty),
    photoFile: m.photoFile || null,
  };
}

function hasSlotContent(member) {
  if (!member) return false;
  return Boolean(
    String(member.fullName || '').trim() ||
      String(member.ttl || '').trim() ||
      String(member.nisn || '').trim() ||
      member.photoFile ||
      member.photoUrl
  );
}

export default function PesertaProfilKontingen({ profileData, onProfileUpdated }) {
  const [schoolName, setSchoolName] = useState(profileData?.profile?.schoolName || '');
  const [defaultTeamName, setDefaultTeamName] = useState(profileData?.profile?.defaultTeamName || '');
  const [category, setCategory] = useState(profileData?.profile?.category || 'SMA/SMK/MA');
  const [coachName, setCoachName] = useState(profileData?.profile?.coachName || '');
  const [officialPhone, setOfficialPhone] = useState(profileData?.profile?.officialPhone || '');

  const [savingAll, setSavingAll] = useState(false);
  const [members, setMembers] = useState(() => {
    const initial = (profileData?.members || []).map(toDraftMember);
    return initial.length > 0 ? initial : createDefault16Slots();
  });
  const [deletedMemberIds, setDeletedMemberIds] = useState([]);
  const [profileDirty, setProfileDirty] = useState(false);
  const [focusedClientKey, setFocusedClientKey] = useState(null);
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error', text }

  const quickPhotoInputRefs = useRef({});
  const nameInputRefs = useRef({});

  useEffect(() => {
    if (profileData?.profile) {
      setSchoolName(profileData.profile.schoolName || '');
      setDefaultTeamName(profileData.profile.defaultTeamName || '');
      setCategory(profileData.profile.category || 'SMA/SMK/MA');
      setCoachName(profileData.profile.coachName || '');
      setOfficialPhone(profileData.profile.officialPhone || '');
    }
    if (Array.isArray(profileData?.members)) {
      const nextList = profileData.members.map(toDraftMember);
      setMembers(nextList.length > 0 ? nextList : createDefault16Slots());
    }
    setDeletedMemberIds([]);
    setProfileDirty(false);
    setFocusedClientKey(null);
  }, [profileData]);

  const showToast = (type, text) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 4000);
  };

  const filledMembers = members.filter((m) => String(m.fullName || '').trim().length > 0);
  const membersWithPhoto = filledMembers.filter((m) => Boolean(m.photoUrl)).length;

  const pendingMemberEditsCount = members.filter((m) => {
    if (m.isNew) {
      return hasSlotContent(m);
    }
    return Boolean(m.isDirty || m.photoFile);
  }).length;

  const pendingChangesCount =
    (profileDirty ? 1 : 0) + pendingMemberEditsCount + deletedMemberIds.length;

  const handleFieldChange = (clientKey, field, value) => {
    setMembers((prev) =>
      prev.map((m) =>
        m.clientKey === clientKey
          ? {
              ...m,
              [field]: value,
              isDirty: true,
            }
          : m
      )
    );
  };

  const handleQuickPhotoChange = async (clientKey, rawFile) => {
    if (!rawFile) return;
    try {
      const compressed = await compressPasFoto(rawFile);
      const previewUrl = URL.createObjectURL(compressed.blob);
      setMembers((prev) =>
        prev.map((m) => {
          if (m.clientKey !== clientKey) return m;
          if (m.photoUrl && m.photoUrl.startsWith('blob:')) {
            URL.revokeObjectURL(m.photoUrl);
          }
          return {
            ...m,
            photoUrl: previewUrl,
            photoFile: compressed.file,
            isDirty: true,
          };
        })
      );
      showToast('success', `Pas foto dipilih (${compressed.sizeKb} KB). Klik "Simpan Semua" untuk mengunggah.`);
    } catch (err) {
      showToast('error', err.message || 'Gagal memproses pas foto.');
    }
  };

  const handleAddSlot = () => {
    const newSlot = createEmptySlot(members.length);
    setMembers((prev) => [...prev, newSlot]);
    setFocusedClientKey(newSlot.clientKey);
    setTimeout(() => {
      nameInputRefs.current[newSlot.clientKey]?.focus();
    }, 40);
  };

  const handleAdd16Slots = () => {
    setMembers((prev) => [...prev, ...createDefault16Slots()]);
    showToast('success', '16 kolom anggota kosong siap diisi ditambahkan.');
  };

  const handleFocusEdit = (member) => {
    setFocusedClientKey(member.clientKey);
    setTimeout(() => {
      nameInputRefs.current[member.clientKey]?.focus();
    }, 20);
  };

  const handleDeleteMember = (member, slotIndex) => {
    if (!member.isNew && member.id) {
      setDeletedMemberIds((prev) => (prev.includes(member.id) ? prev : [...prev, member.id]));
    }
    if (member.photoUrl && member.photoUrl.startsWith('blob:')) {
      URL.revokeObjectURL(member.photoUrl);
    }
    setMembers((prev) => prev.filter((m) => m.clientKey !== member.clientKey));
    if (focusedClientKey === member.clientKey) {
      setFocusedClientKey(null);
    }
    const label = member.fullName?.trim()
      ? `"${member.fullName.trim()}"`
      : `Kolom #${String(slotIndex + 1).padStart(2, '0')}`;
    showToast(
      'success',
      member.isNew
        ? `${label} dihapus dari daftar.`
        : `${label} dihapus. Klik "Simpan Semua" untuk memfinalkan.`
    );
  };

  const handleSaveAllBatch = async (e) => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    if (!schoolName.trim()) {
      showToast('error', 'Nama sekolah / instansi wajib diisi sebelum menyimpan.');
      return;
    }

    // Validasi: jangan biarkan slot punya TTL/NISN/Foto tapi Nama Lengkap masih kosong
    for (let i = 0; i < members.length; i += 1) {
      const m = members[i];
      const hasName = String(m.fullName || '').trim().length > 0;
      const hasPartialData = Boolean(
        String(m.ttl || '').trim() || String(m.nisn || '').trim() || m.photoFile || m.photoUrl
      );
      if (!hasName && hasPartialData) {
        setFocusedClientKey(m.clientKey);
        nameInputRefs.current[m.clientKey]?.focus();
        showToast(
          'error',
          `Kolom #${String(i + 1).padStart(2, '0')} sudah memiliki foto/TTL/NISN, mohon isi Nama Lengkap terlebih dahulu.`
        );
        return;
      }
    }

    const membersToSave = members.filter((m) => String(m.fullName || '').trim().length > 0);

    setSavingAll(true);
    try {
      const formData = new FormData();
      formData.append(
        'profile',
        JSON.stringify({
          schoolName: schoolName.trim(),
          defaultTeamName: defaultTeamName.trim(),
          category,
          coachName: coachName.trim(),
          officialPhone: officialPhone.trim(),
        })
      );
      formData.append(
        'members',
        JSON.stringify(
          membersToSave.map((m) => ({
            id: m.isNew ? null : m.id,
            clientKey: m.clientKey,
            fullName: String(m.fullName || '').trim(),
            ttl: String(m.ttl || '').trim(),
            nisn: String(m.nisn || '').trim(),
            defaultRole: m.defaultRole || 'PASUKAN',
            isNew: Boolean(m.isNew),
          }))
        )
      );
      formData.append('deletedIds', JSON.stringify(deletedMemberIds));

      for (const m of membersToSave) {
        if (m.photoFile && m.clientKey) {
          formData.append(`photo_${m.clientKey}`, m.photoFile);
        }
      }

      const res = await fetch('/api/peserta/profile', {
        method: 'PUT',
        credentials: 'include',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Gagal menyimpan profil & anggota.');
      }

      if (Array.isArray(data.members)) {
        const savedList = data.members.map(toDraftMember);
        setMembers(savedList.length > 0 ? savedList : createDefault16Slots());
      }
      setDeletedMemberIds([]);
      setProfileDirty(false);
      setFocusedClientKey(null);
      showToast(
        'success',
        data.warning ||
          `Profil kontingen dan ${membersToSave.length} anggota tersimpan ke server.`
      );
      onProfileUpdated && onProfileUpdated();
    } catch (err) {
      showToast('error', err.message || 'Gagal menyimpan data.');
    } finally {
      setSavingAll(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', maxWidth: '1080px', margin: '0 auto', fontFamily: 'var(--font-sans)' }}>
      {/* Toast Feedback */}
      {feedback && (
        <div
          style={{
            position: 'fixed',
            bottom: '1.5rem',
            right: '1.5rem',
            zIndex: 9999,
            backgroundColor: feedback.type === 'error' ? '#FEF2F2' : '#ECFDF5',
            border: `1px solid ${feedback.type === 'error' ? '#FCA5A5' : '#6EE7B7'}`,
            color: feedback.type === 'error' ? '#991B1B' : '#065F46',
            padding: '0.8rem 1.1rem',
            borderRadius: '12px',
            boxShadow: '0 10px 25px rgba(15, 23, 42, 0.14)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontSize: '0.84rem',
            fontWeight: 700,
          }}
        >
          {feedback.type === 'error' ? <AlertCircle size={17} /> : <CheckCircle2 size={17} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Header */}
      <div
        style={{
          backgroundColor: 'var(--pub-surface)',
          borderRadius: 'var(--pub-radius-card)',
          padding: '1.5rem 1.75rem',
          border: '1px solid var(--pub-line)',
          boxShadow: 'var(--pub-shadow-card)',
        }}
      >
        <div style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--pub-teal)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
          Master Profil Kontingen (Lintas Event)
        </div>
        <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.55rem', fontWeight: 800, color: 'var(--pub-ink)', margin: '0.2rem 0 0.35rem 0' }}>
          Profil Kontingen & Bank Anggota Pasukan
        </h1>
        <p style={{ fontSize: '0.85rem', color: 'var(--pub-muted)', margin: 0, lineHeight: 1.5 }}>
          Simpan identitas sekolah dan seluruh pas foto anggota pasukan Anda di sini sekali saja. Tersedia 16 kolom siap isi (bisa ditambah atau dihapus), lalu simpan sekaligus di akhir.
        </p>
      </div>

      {/* Section 1: Identitas Sekolah / Kontingen */}
      <form
        onSubmit={handleSaveAllBatch}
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
            <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.05rem', fontWeight: 800, color: 'var(--pub-ink)', margin: 0 }}>
              1. Identitas Kontingen (Auto-Fill Pendaftaran)
            </h2>
            <p style={{ fontSize: '0.78rem', color: 'var(--pub-muted)', margin: '0.2rem 0 0 0' }}>
              Lengkapi identitas dan seluruh anggota di kolom bawah, lalu simpan sekaligus lewat tombol simpan.
            </p>
          </div>
          <button
            type="submit"
            disabled={savingAll}
            className="pub-btn-coral"
            style={{
              padding: '0.55rem 1.1rem',
              fontSize: '0.82rem',
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              cursor: savingAll ? 'wait' : 'pointer',
              opacity: savingAll ? 0.7 : 1,
            }}
          >
            {savingAll ? <Loader2 size={15} style={{ animation: 'spin 1s linear infinite' }} /> : <Save size={15} />}
            <span>
              {savingAll
                ? 'Menyimpan Semua...'
                : pendingChangesCount > 0
                ? `Simpan Semua (${pendingChangesCount})`
                : 'Simpan Profil & Anggota'}
            </span>
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.9rem' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
              Nama Sekolah / Instansi *
            </label>
            <input
              type="text"
              required
              placeholder="Contoh: SMKN 2 Kudus"
              value={schoolName}
              onChange={(e) => {
                setSchoolName(e.target.value);
                setProfileDirty(true);
              }}
              style={{ width: '100%', padding: '0.6rem 0.8rem', borderRadius: '9px', border: '1px solid var(--pub-line)', fontSize: '0.85rem', boxSizing: 'border-box' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
              Nama Satuan / Tim Default
            </label>
            <input
              type="text"
              placeholder="Contoh: Paskibra Garuda Sakti"
              value={defaultTeamName}
              onChange={(e) => {
                setDefaultTeamName(e.target.value);
                setProfileDirty(true);
              }}
              style={{ width: '100%', padding: '0.6rem 0.8rem', borderRadius: '9px', border: '1px solid var(--pub-line)', fontSize: '0.85rem', boxSizing: 'border-box' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
              Jenjang / Kategori Default
            </label>
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setProfileDirty(true);
              }}
              style={{ width: '100%', padding: '0.6rem 0.8rem', borderRadius: '9px', border: '1px solid var(--pub-line)', fontSize: '0.85rem', backgroundColor: '#FFFFFF', boxSizing: 'border-box' }}
            >
              {CATEGORY_OPTIONS.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
              Nama Pembina / Pelatih Official
            </label>
            <input
              type="text"
              placeholder="Nama pembina / pelatih"
              value={coachName}
              onChange={(e) => {
                setCoachName(e.target.value);
                setProfileDirty(true);
              }}
              style={{ width: '100%', padding: '0.6rem 0.8rem', borderRadius: '9px', border: '1px solid var(--pub-line)', fontSize: '0.85rem', boxSizing: 'border-box' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
              No. WhatsApp Official
            </label>
            <input
              type="text"
              placeholder="08xxxxxxxxxx"
              value={officialPhone}
              onChange={(e) => {
                setOfficialPhone(e.target.value);
                setProfileDirty(true);
              }}
              style={{ width: '100%', padding: '0.6rem 0.8rem', borderRadius: '9px', border: '1px solid var(--pub-line)', fontSize: '0.85rem', boxSizing: 'border-box' }}
            />
          </div>
        </div>
      </form>

      {/* Section 2: Bank Anggota & Pas Foto (Grid 16+ Kolom Siap Isi) */}
      <div
        style={{
          backgroundColor: 'var(--pub-surface)',
          borderRadius: '16px',
          padding: '1.5rem',
          border: '1px solid var(--pub-line)',
          boxShadow: 'var(--pub-shadow-card)',
          display: 'flex',
          flexDirection: 'column',
          gap: '1.15rem',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.05rem', fontWeight: 800, color: 'var(--pub-ink)', margin: 0 }}>
              2. Bank Anggota & Pas Foto ({filledMembers.length}/{members.length} Kolom Terisi)
            </h2>
            <p style={{ fontSize: '0.78rem', color: 'var(--pub-muted)', margin: '0.25rem 0 0 0' }}>
              {membersWithPhoto}/{filledMembers.length || 0} terisi memiliki pas foto · Otomatis dikompresi ≤ 80 KB · Isi langsung di kolom masing-masing.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={handleAddSlot}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.55rem 1rem',
                borderRadius: '10px',
                border: 'none',
                backgroundColor: 'var(--pub-navy)',
                color: '#FFFFFF',
                fontSize: '0.82rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <Plus size={16} />
              <span>Tambah Kolom</span>
            </button>
          </div>
        </div>

        {/* Daftar Kartu Kolom Anggota */}
        {members.length === 0 ? (
          <div style={{ padding: '2.5rem 1.25rem', textAlign: 'center', borderRadius: '12px', backgroundColor: '#F8FAFC', border: '1px dashed #CBD5E1', color: '#64748B' }}>
            <div style={{ fontWeight: 700, color: '#0F172A', fontSize: '0.92rem' }}>Belum Ada Kolom Anggota</div>
            <p style={{ fontSize: '0.8rem', margin: '0.3rem auto 0.9rem auto', maxWidth: '460px' }}>
              Klik tombol di bawah untuk memunculkan 16 kolom siap isi atau tambahkan satu per satu sesuai kebutuhan pasukan Anda.
            </p>
            <div style={{ display: 'inline-flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
              <button
                type="button"
                onClick={handleAdd16Slots}
                className="pub-btn-coral"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.55rem 1.1rem', fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer' }}
              >
                <RotateCcw size={14} /> Buat 16 Kolom Siap Isi
              </button>
              <button
                type="button"
                onClick={handleAddSlot}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  padding: '0.55rem 1.1rem',
                  borderRadius: '9px',
                  border: '1px solid #CBD5E1',
                  backgroundColor: '#FFFFFF',
                  color: '#0F172A',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <Plus size={14} /> Tambah 1 Kolom
              </button>
            </div>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '0.95rem' }}>
            {members.map((member, index) => {
              const roleStyle = getRoleStyle(member.defaultRole);
              const filled = hasSlotContent(member);
              const isPendingEdit = member.isNew ? filled : Boolean(member.isDirty || member.photoFile);
              const isFocused = focusedClientKey === member.clientKey;

              return (
                <div
                  key={member.clientKey}
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '14px',
                    border: isFocused
                      ? '1.5px solid #0F172A'
                      : isPendingEdit
                      ? '1.5px solid #F59E0B'
                      : '1px solid #E2E8F0',
                    boxShadow: isFocused ? '0 8px 20px rgba(15, 23, 42, 0.08)' : 'none',
                    padding: '0.9rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.65rem',
                    transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
                  }}
                >
                  {/* Top Bar Nomor Kolom & Status */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                    <span
                      style={{
                        fontSize: '0.7rem',
                        fontWeight: 800,
                        fontFamily: 'var(--font-mono)',
                        color: '#475569',
                      }}
                    >
                      KOLOM #{String(index + 1).padStart(2, '0')}
                    </span>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      {isPendingEdit ? (
                        <span
                          style={{
                            fontSize: '0.62rem',
                            fontWeight: 800,
                            color: '#B45309',
                            backgroundColor: '#FEF3C7',
                            border: '1px solid #FDE68A',
                            padding: '0.1rem 0.45rem',
                            borderRadius: '9999px',
                          }}
                        >
                          Belum Disimpan
                        </span>
                      ) : !member.isNew ? (
                        <span
                          style={{
                            fontSize: '0.62rem',
                            fontWeight: 800,
                            color: '#047857',
                            backgroundColor: '#ECFDF5',
                            border: '1px solid #A7F3D0',
                            padding: '0.1rem 0.45rem',
                            borderRadius: '9999px',
                          }}
                        >
                          Tersimpan
                        </span>
                      ) : (
                        <span
                          style={{
                            fontSize: '0.62rem',
                            fontWeight: 700,
                            color: '#94A3B8',
                            backgroundColor: '#F8FAFC',
                            border: '1px solid #E2E8F0',
                            padding: '0.1rem 0.45rem',
                            borderRadius: '9999px',
                          }}
                        >
                          Kosong
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Body Wireframe: Pas Foto (Kiri) + Dropdown & 3 Field (Kanan) */}
                  <div style={{ display: 'flex', gap: '0.8rem', alignItems: 'stretch' }}>
                    {/* Pas Foto 3:4 */}
                    <div
                      onClick={() => !savingAll && quickPhotoInputRefs.current[member.clientKey]?.click()}
                      title="Klik untuk unggah / ganti pas foto"
                      style={{
                        width: '100px',
                        minHeight: '134px',
                        borderRadius: '10px',
                        backgroundColor: '#F1F5F9',
                        border: member.photoUrl ? '1px solid #CBD5E1' : '1.5px dashed #94A3B8',
                        overflow: 'hidden',
                        flexShrink: 0,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: savingAll ? 'wait' : 'pointer',
                        position: 'relative',
                      }}
                    >
                      {member.photoUrl ? (
                        <img
                          src={member.photoUrl}
                          alt={member.fullName || `Pas foto ${index + 1}`}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      ) : (
                        <>
                          <Camera size={22} color="#64748B" />
                          <span style={{ fontSize: '0.66rem', color: '#64748B', fontWeight: 700, marginTop: '0.28rem', textAlign: 'center', padding: '0 0.25rem' }}>
                            Pas Foto
                          </span>
                        </>
                      )}
                      <input
                        ref={(el) => {
                          quickPhotoInputRefs.current[member.clientKey] = el;
                        }}
                        type="file"
                        accept="image/*"
                        style={{ display: 'none' }}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleQuickPhotoChange(member.clientKey, f);
                          e.target.value = '';
                        }}
                      />
                    </div>

                    {/* Kanan: Dropdown Jenis di atas + Field Nama, TTL, NISN */}
                    <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '0.45rem', justifyContent: 'space-between' }}>
                      <select
                        aria-label={`Jenis peran kolom ${index + 1}`}
                        value={member.defaultRole || 'PASUKAN'}
                        onFocus={() => setFocusedClientKey(member.clientKey)}
                        onChange={(e) => handleFieldChange(member.clientKey, 'defaultRole', e.target.value)}
                        style={{
                          width: '100%',
                          padding: '0.38rem 0.6rem',
                          borderRadius: '8px',
                          border: `1px solid ${roleStyle.border}`,
                          backgroundColor: roleStyle.bg,
                          color: roleStyle.color,
                          fontSize: '0.76rem',
                          fontWeight: 800,
                          cursor: 'pointer',
                          boxSizing: 'border-box',
                        }}
                      >
                        {ROLE_OPTIONS.map((r) => (
                          <option key={r.value} value={r.value} style={{ color: '#0F172A', backgroundColor: '#FFFFFF' }}>
                            {r.label}
                          </option>
                        ))}
                      </select>

                      <input
                        ref={(el) => {
                          nameInputRefs.current[member.clientKey] = el;
                        }}
                        type="text"
                        aria-label={`Nama lengkap kolom ${index + 1}`}
                        placeholder="Nama Lengkap *"
                        value={member.fullName}
                        onFocus={() => setFocusedClientKey(member.clientKey)}
                        onChange={(e) => handleFieldChange(member.clientKey, 'fullName', e.target.value)}
                        style={{
                          width: '100%',
                          padding: '0.44rem 0.65rem',
                          borderRadius: '8px',
                          border: '1px solid #CBD5E1',
                          backgroundColor: '#F8FAFC',
                          fontSize: '0.8rem',
                          fontWeight: 600,
                          color: '#0F172A',
                          boxSizing: 'border-box',
                        }}
                      />

                      <input
                        type="text"
                        aria-label={`TTL kolom ${index + 1}`}
                        placeholder="TTL (cth: Kudus, 12 Mei 2008)"
                        value={member.ttl}
                        onFocus={() => setFocusedClientKey(member.clientKey)}
                        onChange={(e) => handleFieldChange(member.clientKey, 'ttl', e.target.value)}
                        style={{
                          width: '100%',
                          padding: '0.42rem 0.65rem',
                          borderRadius: '8px',
                          border: '1px solid #CBD5E1',
                          backgroundColor: '#F8FAFC',
                          fontSize: '0.78rem',
                          color: '#334155',
                          boxSizing: 'border-box',
                        }}
                      />

                      <input
                        type="text"
                        aria-label={`NISN kolom ${index + 1}`}
                        placeholder="NISN / NIS"
                        value={member.nisn}
                        onFocus={() => setFocusedClientKey(member.clientKey)}
                        onChange={(e) => handleFieldChange(member.clientKey, 'nisn', e.target.value)}
                        style={{
                          width: '100%',
                          padding: '0.42rem 0.65rem',
                          borderRadius: '8px',
                          border: '1px solid #CBD5E1',
                          backgroundColor: '#F8FAFC',
                          fontSize: '0.78rem',
                          fontFamily: 'var(--font-mono)',
                          color: '#334155',
                          boxSizing: 'border-box',
                        }}
                      />
                    </div>
                  </div>

                  {/* Footer Aksi Kartu: Foto, Edit, Sampah */}
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.35rem', paddingTop: '0.48rem', borderTop: '1px solid #F1F5F9' }}>
                    <button
                      type="button"
                      onClick={() => quickPhotoInputRefs.current[member.clientKey]?.click()}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.25rem',
                        padding: '0.3rem 0.58rem',
                        borderRadius: '7px',
                        border: '1px solid #E2E8F0',
                        backgroundColor: '#F8FAFC',
                        color: '#334155',
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      <Camera size={12} />
                      <span>Foto</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFocusEdit(member)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.25rem',
                        padding: '0.3rem 0.58rem',
                        borderRadius: '7px',
                        border: isFocused ? '1px solid #0F172A' : '1px solid #E2E8F0',
                        backgroundColor: isFocused ? '#0F172A' : '#F8FAFC',
                        color: isFocused ? '#FFFFFF' : '#334155',
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      <Edit3 size={12} />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteMember(member, index)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        padding: '0.3rem 0.5rem',
                        borderRadius: '7px',
                        border: '1px solid #FECACA',
                        backgroundColor: '#FEF2F2',
                        color: '#DC2626',
                        cursor: 'pointer',
                      }}
                      title="Hapus kolom anggota"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Footer Simpan Sekaligus */}
        <div
          style={{
            marginTop: '0.35rem',
            paddingTop: '1rem',
            borderTop: '1px solid var(--pub-line)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.75rem',
          }}
        >
          <div style={{ fontSize: '0.78rem', color: pendingChangesCount > 0 ? '#B45309' : 'var(--pub-muted)', fontWeight: pendingChangesCount > 0 ? 700 : 500 }}>
            {pendingChangesCount > 0
              ? `Terdapat ${pendingChangesCount} perubahan lokal belum disimpan ke server.`
              : `Tercatat ${filledMembers.length} anggota terisi dari ${members.length} kolom.`}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={handleAddSlot}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.62rem 1rem',
                borderRadius: '10px',
                border: '1px solid #CBD5E1',
                backgroundColor: '#FFFFFF',
                color: '#0F172A',
                fontSize: '0.82rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <Plus size={15} />
              <span>Tambah Kolom</span>
            </button>
            <button
              type="button"
              disabled={savingAll}
              onClick={handleSaveAllBatch}
              className="pub-btn-coral"
              style={{
                padding: '0.65rem 1.35rem',
                fontSize: '0.86rem',
                fontWeight: 800,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                cursor: savingAll ? 'wait' : 'pointer',
                opacity: savingAll ? 0.7 : 1,
              }}
            >
              {savingAll ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <Save size={16} />}
              <span>
                {savingAll
                  ? 'Mengunggah & Menyimpan Semua...'
                  : pendingChangesCount > 0
                  ? `Simpan Semua Perubahan (${pendingChangesCount})`
                  : 'Simpan Profil & Semua Anggota'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
