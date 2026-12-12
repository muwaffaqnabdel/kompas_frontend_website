import React, { useState, useEffect, useRef } from 'react';
import {
  Lock,
  Unlock,
  Save,
  Plus,
  Trash2,
  UserPlus,
  Check,
  Shield,
  Edit2,
  X,
  FileText,
  ChevronDown,
  AlertTriangle,
} from 'lucide-react';
import { TableSkeleton } from '../../common/Skeleton';

const STORAGE_KEY_CUSTOM_NAMES = 'kompas_dp_custom_names';

// 4 Opsi Standar Sesuai Arahan
const STANDARD_DP_OPTIONS = [
  {
    name: 'Pengecekan Dokumen dan Berkas',
    code: 'DOC_CHECK',
    defaultSop: 'Verifikasi berkas fisik kontingen, surat mandat, kartu tanda pelajar sah, dan pemeriksaan kelengkapan berkas pendaftaran peleton.',
  },
  {
    name: 'Photoshoot Pasukan',
    code: 'PHOTOSHOOT',
    defaultSop: 'Sesi dokumentasi foto resmi peleton lengkap di backdrop resmi dan pemeriksaan kesesuaian nomor dada/atribut.',
  },
  {
    name: 'Daerah Persiapan dan Pemanasan',
    code: 'FINAL_PREP',
    defaultSop: 'Peregangan, pemanasan langkah perlahan, sinkronisasi aba-aba komandan peleton, dan persiapan memasuki panggung.',
  },
  {
    name: 'Panggung Utama',
    code: 'STAGE_PERFORMANCE',
    defaultSop: 'Peleton tampil di 1 lapangan utama (nilai otomatis terbuka untuk seluruh Dewan Juri: PBB, Danton, Variasi, Formasi & Kostum).',
  },
  {
    name: 'Panggung PBB',
    code: 'STAGE_PBB',
    defaultSop: 'Peleton tampil di lapangan 1 khusus PBB & Danton. Penilaian otomatis terbuka hanya untuk Juri PBB & Danton beserta timer panggung PBB.',
  },
  {
    name: 'Panggung Varfor',
    code: 'STAGE_VARFOR',
    defaultSop: 'Peleton tampil di lapangan 2 khusus Variasi, Formasi & Kostum. Penilaian otomatis terbuka untuk Juri Variasi, Formasi & Kostum beserta timer panggung Varfor.',
  },
];

const DEFAULT_DPS = [
  {
    id: 1,
    name: 'DP 1 — Pengecekan Dokumen dan Berkas',
    code: 'DOC_CHECK',
    sop: 'Verifikasi berkas fisik kontingen, surat mandat, kartu tanda pelajar sah, dan pemeriksaan kelengkapan berkas pendaftaran peleton.',
  },
  {
    id: 2,
    name: 'DP 2 — Photoshoot Pasukan',
    code: 'PHOTOSHOOT',
    sop: 'Sesi dokumentasi foto resmi peleton lengkap di backdrop resmi dan pemeriksaan kesesuaian nomor dada/atribut.',
  },
  {
    id: 3,
    name: 'DP 3 — Daerah Persiapan dan Pemanasan',
    code: 'FINAL_PREP',
    sop: 'Peregangan, pemanasan langkah perlahan, sinkronisasi aba-aba komandan peleton, dan persiapan memasuki panggung.',
  },
  {
    id: 4,
    name: 'DP 4 — Panggung Utama',
    code: 'STAGE_PERFORMANCE',
    sop: 'Peleton tampil di arena pertandingan dinilai langsung oleh Dewan Juri secara real-time.',
  },
];

const DEFAULT_STAFF = [
  {
    id: 'staff-1',
    name: 'Budi Santoso',
    email: 'panitia.dp1@kompas.id',
    assignedDpId: 1,
    status: 'AKTIF',
  },
  {
    id: 'staff-2',
    name: 'Rian Firmansyah',
    email: 'panitia.dp2@kompas.id',
    assignedDpId: 2,
    status: 'AKTIF',
  },
  {
    id: 'staff-3',
    name: 'Dewi Anggraini',
    email: 'panitia.dp3@kompas.id',
    assignedDpId: 3,
    status: 'AKTIF',
  },
  {
    id: 'staff-4',
    name: 'Ahmad Fauzi',
    email: 'panitia.dp4@kompas.id',
    assignedDpId: 4,
    status: 'AKTIF',
  },
];

// Helper untuk mengekstrak nama murni tanpa prefix "DP X — "
function extractBaseName(fullName) {
  if (!fullName) return '';
  if (fullName.includes('—')) {
    return fullName.split('—')[1]?.trim() || fullName;
  }
  if (fullName.includes('-')) {
    return fullName.split('-')[1]?.trim() || fullName;
  }
  return fullName.trim();
}

// Helper untuk mencari Pos DP yang ditugaskan ke staf secara akurat (mendukung ID string/UUID maupun order index)
export function findAssignedDp(staffAssignedDpId, dps) {
  if (
    staffAssignedDpId === undefined ||
    staffAssignedDpId === null ||
    String(staffAssignedDpId) === 'NaN' ||
    !Array.isArray(dps) ||
    dps.length === 0
  ) {
    return null;
  }
  // 1. Exact match ID (String comparison)
  const byId = dps.find((d) => String(d.id) === String(staffAssignedDpId));
  if (byId) return byId;

  // 2. Index match (1-based: jika angka 2 maka cocok dengan dps[1])
  const num = Number(staffAssignedDpId);
  if (!isNaN(num) && num >= 1 && num <= dps.length) {
    return dps[num - 1];
  }

  // 3. Match by orderIndex property
  if (!isNaN(num)) {
    const byOrder = dps.find((d) => Number(d.orderIndex) === num);
    if (byOrder) return byOrder;
  }

  return null;
}

// Helper untuk format nomor pos 2 digit (misal: '01', '02')
export function getAssignedPosNumber(staffAssignedDpId, dps) {
  const target = findAssignedDp(staffAssignedDpId, dps);
  if (!target) {
    const num = Number(staffAssignedDpId);
    return !isNaN(num) && num > 0 ? String(num).padStart(2, '0') : '01';
  }
  const idx = dps.findIndex((d) => String(d.id) === String(target.id));
  return String(idx !== -1 ? idx + 1 : 1).padStart(2, '0');
}

// Helper untuk memeriksa apakah staf ditugaskan ke pos tertentu
export function isStaffAssignedToDp(staff, dp, dpIndex) {
  if (!staff || !dp) return false;
  // Match by id
  if (String(staff.assignedDpId) === String(dp.id)) return true;
  // Match by 1-based index (misal assignedDpId == 2 dan pos index 1 -> Pos 2)
  const num = Number(staff.assignedDpId);
  if (!isNaN(num) && num === dpIndex + 1) return true;
  if (!isNaN(num) && dp.orderIndex && num === Number(dp.orderIndex)) return true;
  return false;
}

export default function AdminPanitiaDPConfig({
  currentEvent,
  dpFlowLocked = false,
  setDpFlowLocked,
}) {
  const eventId = currentEvent?.id || currentEvent?.slug || '';

  // 1. Pos DP & Staff State (100% dari Database, tanpa flash dummy/localStorage)
  const [dps, setDps] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [loadingConfig, setLoadingConfig] = useState(true);

  // 2. Custom DP Names State (Preferensi daftar nama pos kustom UI)
  const [customDpNames, setCustomDpNames] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_CUSTOM_NAMES);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // 4. Modal States
  const [showAddDpModal, setShowAddDpModal] = useState(false);
  const [newDpSelectedType, setNewDpSelectedType] = useState('Daerah Persiapan dan Pemanasan');
  const [newDpCustomName, setNewDpCustomName] = useState('');
  const [newDpSop, setNewDpSop] = useState(
    'Peregangan, pemanasan langkah perlahan, sinkronisasi aba-aba komandan peleton, dan persiapan memasuki panggung.'
  );

  const [showAddStaffModal, setShowAddStaffModal] = useState(false);
  const [showEditStaffModal, setShowEditStaffModal] = useState(false);
  const [editingStaff, setEditingStaff] = useState(null);
  const [openDropdownDpId, setOpenDropdownDpId] = useState(null);
  const [staffModalError, setStaffModalError] = useState('');
  const [confirmDialog, setConfirmDialog] = useState(null);
  const dropdownAreaRef = useRef(null);

  const [showAddCustomNameModal, setShowAddCustomNameModal] = useState(false);
  const [targetDpIdForCustom, setTargetDpIdForCustom] = useState(null);
  const [customNameInput, setCustomNameInput] = useState('');
  const [customSopInput, setCustomSopInput] = useState('');

  const [newStaff, setNewStaff] = useState({
    name: '',
    email: '',
    password: '',
    assignedDpId: 1,
  });

  // 5. Feedback Alert State
  const [saveFeedback, setSaveFeedback] = useState(null);
  const [errorFeedback, setErrorFeedback] = useState(null);

  const showToast = (msg) => {
    setErrorFeedback(null);
    setSaveFeedback(msg);
    setTimeout(() => setSaveFeedback(null), 3500);
  };

  const showError = (msg) => {
    setSaveFeedback(null);
    setErrorFeedback(msg);
    setTimeout(() => setErrorFeedback(null), 4500);
  };

  useEffect(() => {
    if (!openDropdownDpId) return;
    const handleOutside = (e) => {
      if (dropdownAreaRef.current && !dropdownAreaRef.current.contains(e.target)) {
        setOpenDropdownDpId(null);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpenDropdownDpId(null);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [openDropdownDpId]);

  const getOccupiedStaffForDp = (dp, dpIndex, excludeStaffId = null) => {
    if (!dp) return null;
    return (
      staffList.find(
        (s) =>
          s.id !== excludeStaffId &&
          s.status !== 'NONAKTIF' &&
          isStaffAssignedToDp(s, dp, dpIndex)
      ) || null
    );
  };

  const findFirstAvailableDpId = (excludeStaffId = null) => {
    const idx = dps.findIndex((d, i) => !getOccupiedStaffForDp(d, i, excludeStaffId));
    if (idx !== -1) return dps[idx].id;
    return dps[0]?.id || 1;
  };

  // Sinkronkan 100% dari API backend DB
  const fetchDpConfig = async () => {
    if (!eventId) {
      setLoadingConfig(false);
      return;
    }
    setLoadingConfig(true);
    try {
      const [resDp, resStaff] = await Promise.all([
        fetch(`/api/panitia/dp?eventId=${encodeURIComponent(eventId)}`, { credentials: 'include' }),
        fetch(`/api/panitia/dp/staff?eventId=${encodeURIComponent(eventId)}`, { credentials: 'include' }),
      ]);
      const dataDp = await resDp.json();
      const dataStaff = await resStaff.json();

      if (resDp.ok && dataDp.success && Array.isArray(dataDp.decisionPoints)) {
        setDps(dataDp.decisionPoints);
      }
      if (resStaff.ok && dataStaff.success && Array.isArray(dataStaff.staff)) {
        setStaffList(dataStaff.staff);
      }
    } catch (err) {
      console.warn('Gagal memuat konfigurasi DP dari database:', err);
    } finally {
      setLoadingConfig(false);
    }
  };

  useEffect(() => {
    setDps([]);
    setStaffList([]);
    fetchDpConfig();
  }, [eventId]);

  // Simpan seluruh flow DP ke Database
  const handleSaveFlow = async () => {
    try {
      const res = await fetch('/api/panitia/dp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ eventId, decisionPoints: dps }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Gagal menyimpan konfigurasi DP ke database.');
      }
      await fetchDpConfig();
      window.dispatchEvent(new CustomEvent('kompas_dp_flow_updated', { detail: { dps, staffList } }));
      showToast('Konfigurasi Alur Pos DP & Petugas berhasil disimpan ke database!');
    } catch (err) {
      alert(err.message || 'Gagal menyimpan konfigurasi alur DP ke server.');
    }
  };

  // Handler memilih nama dari dropdown
  const handleSelectDpName = (dpId, selectedBaseName, index) => {
    if (dpFlowLocked) return;

    // Cari apakah opsi standar dipilih untuk otomatis isi defaultSop
    const stdOption = STANDARD_DP_OPTIONS.find((opt) => opt.name === selectedBaseName);
    const newFullName = `DP ${index + 1} — ${selectedBaseName}`;

    setDps((prev) =>
      prev.map((dp) => {
        if (dp.id === dpId) {
          return {
            ...dp,
            name: newFullName,
            code: stdOption?.code || 'CUSTOM_POS',
            sop: stdOption ? stdOption.defaultSop : dp.sop,
          };
        }
        return dp;
      })
    );
  };

  // Buka modal untuk tambah nama pos kustom
  const handleOpenAddCustomNameModal = (dpId) => {
    if (dpFlowLocked) return;
    setTargetDpIdForCustom(dpId);
    setCustomNameInput('');
    setCustomSopInput('');
    setShowAddCustomNameModal(true);
  };

  // Simpan nama pos kustom baru
  const handleSaveCustomName = (e) => {
    e.preventDefault();
    if (!customNameInput.trim()) return;

    const trimmedName = customNameInput.trim();

    // Tambah ke customDpNames jika belum ada
    if (!customDpNames.includes(trimmedName) && !STANDARD_DP_OPTIONS.some((o) => o.name === trimmedName)) {
      const updatedCustomNames = [...customDpNames, trimmedName];
      setCustomDpNames(updatedCustomNames);
      localStorage.setItem(STORAGE_KEY_CUSTOM_NAMES, JSON.stringify(updatedCustomNames));
    }

    // Jika targetDpIdForCustom ditentukan, langsung terapkan ke DP tersebut
    if (targetDpIdForCustom !== null) {
      setDps((prev) =>
        prev.map((dp, idx) => {
          if (dp.id === targetDpIdForCustom) {
            return {
              ...dp,
              name: `DP ${idx + 1} — ${trimmedName}`,
              code: 'CUSTOM_POS',
              sop: customSopInput.trim() || dp.sop || 'Instruksi dan SOP operasional di pos persiapan ini.',
            };
          }
          return dp;
        })
      );
    }

    setShowAddCustomNameModal(false);
    showToast(`Nama pos kustom "${trimmedName}" berhasil ditambahkan.`);
  };

  const handleDpChange = (id, field, value) => {
    if (dpFlowLocked) return;
    setDps((prev) =>
      prev.map((dp) => (dp.id === id ? { ...dp, [field]: value } : dp))
    );
  };

  // Buka Pop-up Modal Tambah Pos DP Baru
  const handleOpenAddDpModal = () => {
    if (dpFlowLocked) return;
    const defaultOpt = STANDARD_DP_OPTIONS[2] || STANDARD_DP_OPTIONS[0];
    setNewDpSelectedType(defaultOpt.name);
    setNewDpCustomName('');
    setNewDpSop(defaultOpt.defaultSop);
    setShowAddDpModal(true);
  };

  // Ubah tipe/nama pos di dalam modal
  const handleNewDpTypeChange = (e) => {
    const val = e.target.value;
    setNewDpSelectedType(val);
    if (val === '__CUSTOM__') {
      if (!newDpSop) {
        setNewDpSop('Instruksi dan SOP operasional pos persiapan ini.');
      }
    } else {
      const std = STANDARD_DP_OPTIONS.find((opt) => opt.name === val);
      if (std) {
        setNewDpSop(std.defaultSop);
      }
    }
  };

  // Simpan Pos DP Baru dari Pop-up Modal
  const handleSaveNewDpModal = async (e) => {
    e.preventDefault();
    if (dpFlowLocked) return;

    let finalBaseName = '';
    let finalCode = 'CUSTOM_POS';

    if (newDpSelectedType === '__CUSTOM__') {
      if (!newDpCustomName.trim()) {
        showError('Silakan masukkan nama pos DP kustom Anda.');
        return;
      }
      finalBaseName = newDpCustomName.trim();
      finalCode = 'CUSTOM_POS';

      if (!customDpNames.includes(finalBaseName) && !STANDARD_DP_OPTIONS.some((o) => o.name === finalBaseName)) {
        const updatedCustomNames = [...customDpNames, finalBaseName];
        setCustomDpNames(updatedCustomNames);
        localStorage.setItem(STORAGE_KEY_CUSTOM_NAMES, JSON.stringify(updatedCustomNames));
      }
    } else {
      finalBaseName = newDpSelectedType;
      const std = STANDARD_DP_OPTIONS.find((opt) => opt.name === finalBaseName);
      if (std) {
        finalCode = std.code;
      }
    }

    const nextOrder = dps.length + 1;
    const nextId = `temp-dp-${Date.now()}`;
    const finalSop = newDpSop.trim() || 'Instruksi dan SOP operasional pos persiapan ini.';

    const newDpItem = {
      id: nextId,
      name: `DP ${nextOrder} — ${finalBaseName}`,
      code: finalCode,
      sop: finalSop,
    };

    const prevDps = dps;
    const updatedDps = [...dps, newDpItem];
    setDps(updatedDps);
    setShowAddDpModal(false);
    showToast(`Pos DP ${nextOrder} ("${finalBaseName}") berhasil ditambahkan ke alur lomba.`);

    // Kirim pembaruan ke backend DB
    try {
      const res = await fetch('/api/panitia/dp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ eventId, decisionPoints: updatedDps }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Gagal menambahkan Pos DP ke server.');
      }
      await fetchDpConfig();
      window.dispatchEvent(new CustomEvent('kompas_dp_flow_updated', { detail: { dps: updatedDps, staffList } }));
    } catch (err) {
      setDps(prevDps);
      await fetchDpConfig();
      showError(err.message || 'Gagal menambahkan Pos DP ke server.');
    }
  };

  // Minta Konfirmasi Hapus Pos DP (Modal KOMPAS)
  const handleDeleteDp = (id) => {
    if (dpFlowLocked) return;
    if (dps.length <= 1) {
      showError('Alur kompetisi minimal membutuhkan setidaknya 1 Pos DP.');
      return;
    }
    const target = dps.find((d) => String(d.id) === String(id));
    setConfirmDialog({
      type: 'dp',
      id,
      title: 'Hapus Pos DP dari Rangkaian?',
      message: target
        ? `Apakah Anda yakin ingin menghapus "${target.name}" dari rangkaian pos persiapan lomba?`
        : 'Apakah Anda yakin ingin menghapus Pos DP ini?',
      warning: 'Petugas yang sebelumnya ditugaskan pada pos ini akan otomatis dipindahkan ke pos pertama yang tersisa.',
      confirmLabel: 'Ya, Hapus Pos',
    });
  };

  // Eksekusi Hapus Pos DP
  const confirmDeleteDp = async (id) => {
    const target = dps.find((d) => String(d.id) === String(id));
    const prevDps = dps;
    const prevStaff = staffList;
    const remaining = dps.filter((d) => String(d.id) !== String(id));
    // Re-index nomor urutan DP (DP 1, DP 2, DP 3, dst.)
    const reindexed = remaining.map((d, idx) => {
      const baseName = extractBaseName(d.name);
      return {
        ...d,
        name: `DP ${idx + 1} — ${baseName}`,
      };
    });

    setDps(reindexed);

    // Re-assign petugas yang pos penugasannya terhapus ke pos pertama yang valid
    const remainingIds = new Set(reindexed.map((d) => String(d.id)));
    const updatedStaff = staffList.map((s) => {
      if (String(s.assignedDpId) === String(id) || !remainingIds.has(String(s.assignedDpId))) {
        return { ...s, assignedDpId: reindexed[0]?.id || 1 };
      }
      return s;
    });
    setStaffList(updatedStaff);
    showToast(`Pos "${target?.name || 'DP'}" telah dihapus dari rangkaian.`);

    // Kirim sinkronisasi ke backend DB
    try {
      const res = await fetch('/api/panitia/dp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ eventId, decisionPoints: reindexed }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Gagal menghapus Pos DP dari server.');
      }
      await fetchDpConfig();
      window.dispatchEvent(
        new CustomEvent('kompas_dp_flow_updated', {
          detail: { dps: reindexed, staffList: updatedStaff },
        })
      );
    } catch (err) {
      setDps(prevDps);
      setStaffList(prevStaff);
      await fetchDpConfig();
      showError(err.message || 'Gagal menghapus Pos DP dari server.');
    }
  };

  const handleOpenAddStaffModal = () => {
    if (dpFlowLocked) return;
    setStaffModalError('');
    setNewStaff({
      name: '',
      email: '',
      password: '',
      assignedDpId: findFirstAvailableDpId(),
    });
    setShowAddStaffModal(true);
  };

  // Handler Tambah Staf Baru (validasi 1 pos = 1 petugas & langsung tutup modal)
  const handleAddStaff = async (e) => {
    e.preventDefault();
    if (!newStaff.name.trim() || !newStaff.email.trim()) return;

    const targetDp = findAssignedDp(newStaff.assignedDpId, dps) || dps[0];
    const targetDpIdx = dps.findIndex((d) => String(d.id) === String(targetDp?.id));
    const occupier = getOccupiedStaffForDp(targetDp, targetDpIdx === -1 ? 0 : targetDpIdx);
    if (occupier) {
      setStaffModalError(
        `Pos ${String((targetDpIdx === -1 ? 0 : targetDpIdx) + 1).padStart(2, '0')} sudah diisi oleh "${occupier.name}" (${occupier.email}). Pilih Pos DP lain yang masih kosong.`
      );
      return;
    }

    const cleanAssignedId = targetDp ? targetDp.id : (dps[0]?.id || 1);
    const newStaffItem = {
      id: `staff-${Date.now()}`,
      name: newStaff.name.trim(),
      email: newStaff.email.trim(),
      assignedDpId: cleanAssignedId,
      status: 'AKTIF',
    };

    const prevStaff = staffList;
    const updated = [...staffList, newStaffItem];
    setStaffList(updated);
    setStaffModalError('');
    setShowAddStaffModal(false);
    setNewStaff({
      name: '',
      email: '',
      password: '',
      assignedDpId: findFirstAvailableDpId(),
    });
    showToast(`Akun petugas ${newStaffItem.name} berhasil dibuat.`);

    try {
      const res = await fetch('/api/panitia/dp/staff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          eventId,
          name: newStaffItem.name,
          email: newStaffItem.email,
          password: newStaff.password || undefined,
          assignedDpId: newStaffItem.assignedDpId,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Gagal menyimpan petugas Pos DP ke server.');
      }
      await fetchDpConfig();
    } catch (err) {
      setStaffList(prevStaff);
      await fetchDpConfig();
      showError(err.message || 'Gagal menyimpan petugas Pos DP ke server.');
    }
  };

  // Handler Buka Edit Staf
  const handleOpenEditStaff = (staff) => {
    if (dpFlowLocked) return;
    setStaffModalError('');
    const matchedDp = findAssignedDp(staff.assignedDpId, dps);
    setEditingStaff({
      ...staff,
      assignedDpId: matchedDp ? matchedDp.id : staff.assignedDpId,
    });
    setShowEditStaffModal(true);
  };

  // Handler Simpan Edit Staf (validasi 1 pos = 1 petugas & langsung tutup modal)
  const handleSaveEditStaff = async (e) => {
    e.preventDefault();
    if (!editingStaff || !editingStaff.name.trim() || !editingStaff.email.trim()) return;

    const matchedDp = findAssignedDp(editingStaff.assignedDpId, dps);
    const targetDpIdx = dps.findIndex((d) => String(d.id) === String(matchedDp?.id));
    if (editingStaff.status !== 'NONAKTIF') {
      const occupier = getOccupiedStaffForDp(
        matchedDp,
        targetDpIdx === -1 ? 0 : targetDpIdx,
        editingStaff.id
      );
      if (occupier) {
        setStaffModalError(
          `Pos ${String((targetDpIdx === -1 ? 0 : targetDpIdx) + 1).padStart(2, '0')} sudah diisi oleh "${occupier.name}". Pilih Pos DP yang masih kosong.`
        );
        return;
      }
    }

    const cleanAssignedId = matchedDp ? matchedDp.id : (dps[0]?.id || 1);
    const updatedStaffMember = {
      ...editingStaff,
      name: editingStaff.name.trim(),
      email: editingStaff.email.trim(),
      assignedDpId: cleanAssignedId,
    };

    const prevStaff = staffList;
    const updated = staffList.map((s) => (s.id === editingStaff.id ? updatedStaffMember : s));
    setStaffList(updated);
    setStaffModalError('');
    setShowEditStaffModal(false);
    setEditingStaff(null);
    showToast(`Data penugasan petugas ${updatedStaffMember.name} berhasil diperbarui.`);

    try {
      const res = await fetch(`/api/panitia/dp/staff/${updatedStaffMember.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          eventId,
          name: updatedStaffMember.name,
          email: updatedStaffMember.email,
          assignedDpId: updatedStaffMember.assignedDpId,
          status: updatedStaffMember.status,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Gagal memperbarui penugasan petugas di server.');
      }
      await fetchDpConfig();
      window.dispatchEvent(new CustomEvent('kompas_dp_flow_updated', { detail: { dps, staffList: updated } }));
    } catch (err) {
      setStaffList(prevStaff);
      await fetchDpConfig();
      showError(err.message || 'Gagal memperbarui penugasan petugas di server.');
    }
  };

  // Minta Konfirmasi Hapus Staf (Modal KOMPAS)
  const handleDeleteStaff = (staffId) => {
    if (dpFlowLocked) return;
    const staff = staffList.find((s) => s.id === staffId);
    setConfirmDialog({
      type: 'staff',
      id: staffId,
      title: 'Hapus Akun Petugas Pos DP?',
      message: `Hapus akun petugas "${staff?.name || 'ini'}" (${staff?.email || '-'}) dari event ini?`,
      warning: 'Akses login workstation Pos DP untuk petugas tersebut akan dicabut.',
      confirmLabel: 'Ya, Hapus Petugas',
    });
  };

  const confirmDeleteStaff = async (staffId) => {
    const prevStaff = staffList;
    const updated = staffList.filter((s) => s.id !== staffId);
    setStaffList(updated);
    showToast('Akun petugas berhasil dihapus.');

    try {
      const res = await fetch(`/api/panitia/dp/staff/${staffId}?eventId=${encodeURIComponent(eventId)}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Gagal menghapus akun petugas di server.');
      }
      await fetchDpConfig();
    } catch (err) {
      setStaffList(prevStaff);
      await fetchDpConfig();
      showError(err.message || 'Gagal menghapus akun petugas di server.');
    }
  };

  const handleConfirmDialogAction = async () => {
    if (!confirmDialog) return;
    const current = confirmDialog;
    setConfirmDialog(null);
    if (current.type === 'dp') {
      await confirmDeleteDp(current.id);
    } else if (current.type === 'staff') {
      await confirmDeleteStaff(current.id);
    }
  };

  if (loadingConfig && dps.length === 0) {
    return <TableSkeleton rows={4} columns={4} />;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', fontFamily: 'var(--font-sans)' }}>
      {/* 1. Header Banner & Status Bar */}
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
            <span
              style={{
                backgroundColor: dpFlowLocked ? 'var(--pub-teal-light)' : 'rgba(217, 119, 6, 0.15)',
                color: dpFlowLocked ? 'var(--pub-teal)' : '#B45309',
                padding: '0.2rem 0.55rem',
                borderRadius: '6px',
                fontSize: '0.725rem',
                fontWeight: 700,
                letterSpacing: '0.02em',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                whiteSpace: 'nowrap',
              }}
            >
              {dpFlowLocked ? <Lock size={12} /> : <Unlock size={12} />}
              {dpFlowLocked ? 'FLOW TERKUNCI' : 'MODE DRAFT (DAPAT DIEDIT)'}
            </span>
            <span style={{ fontSize: '0.78rem', color: 'var(--pub-muted)' }}>
              Kapasitas: Maks. 1 Tim per Pos
            </span>
          </div>
          <h2
            style={{
              fontFamily: 'var(--font-heading)',
              fontSize: '1.25rem',
              fontWeight: 800,
              letterSpacing: '-0.015em',
              color: 'var(--pub-ink)',
              margin: '0 0 0.25rem 0',
            }}
          >
            Konfigurasi Alur Pos DP (Decision Point)
          </h2>
          <p style={{ fontSize: '0.825rem', color: 'var(--pub-muted)', margin: 0, maxWidth: '640px', lineHeight: 1.45 }}>
            Atur urutan pos persiapan dengan pilihan nama standar maupun kustom, definisikan SOP, dan tugaskan panitia operator
            sebelum hari H pelaksanaan lomba.
          </p>
        </div>

        {/* Action Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
          {!dpFlowLocked && (
            <button
              type="button"
              onClick={handleSaveFlow}
              className="pub-btn-outline"
              style={{
                fontSize: '0.8125rem',
                padding: '0.55rem 1rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <Save size={14} />
              <span>Simpan Perubahan</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              if (setDpFlowLocked) {
                const nextState = !dpFlowLocked;
                setDpFlowLocked(nextState);
                if (nextState) {
                  handleSaveFlow();
                }
              }
            }}
            className={dpFlowLocked ? 'pub-btn-outline' : 'pub-btn-coral'}
            style={{
              fontSize: '0.8125rem',
              padding: '0.55rem 1.15rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {dpFlowLocked ? <Unlock size={14} /> : <Lock size={14} />}
            <span>{dpFlowLocked ? 'Buka Kunci Flow' : 'Kunci Flow DP'}</span>
          </button>
        </div>
      </div>

      {/* Feedback Toast Notification */}
      {saveFeedback && (
        <div
          style={{
            backgroundColor: 'var(--pub-teal-light)',
            color: 'var(--pub-teal)',
            border: '1px solid var(--pub-teal)',
            borderRadius: '8px',
            padding: '0.75rem 1rem',
            fontSize: '0.825rem',
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
          }}
        >
          <Check size={16} />
          <span>{saveFeedback}</span>
        </div>
      )}

      {errorFeedback && (
        <div
          role="alert"
          style={{
            backgroundColor: '#FEF2F2',
            color: '#B91C1C',
            border: '1px solid #FECACA',
            borderRadius: '8px',
            padding: '0.75rem 1rem',
            fontSize: '0.825rem',
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <AlertTriangle size={16} />
            <span>{errorFeedback}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorFeedback(null)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#B91C1C' }}
            aria-label="Tutup pesan error"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Info Notice when Locked */}
      {dpFlowLocked && (
        <div
          style={{
            backgroundColor: '#F1F5F9',
            border: '1px solid #CBD5E1',
            borderRadius: '8px',
            padding: '0.85rem 1.15rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.65rem',
            fontSize: '0.8125rem',
            color: 'var(--pub-ink)',
          }}
        >
          <Shield size={16} style={{ color: 'var(--pub-navy)', flexShrink: 0 }} />
          <div>
            <span style={{ fontWeight: 700 }}>Alur Pos DP telah dibekukan.</span> Demi kepatuhan regulasi dan asas keadilan lomba,
            konfigurasi pos dan penugasan tidak dapat disunting selama flow terkunci. Buka kunci jika perlu melakukan perubahan khusus.
          </div>
        </div>
      )}

      {/* 2. Visual Pos DP Editor (Rangkaian Pos Persiapan) */}
      <div
        style={{
          backgroundColor: 'var(--pub-surface)',
          borderRadius: 'var(--pub-radius-card)',
          padding: '1.5rem',
          border: '1px solid var(--pub-line)',
          boxShadow: 'var(--pub-shadow-card)',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1.25rem',
            borderBottom: '1px solid var(--pub-line)',
            paddingBottom: '0.85rem',
          }}
        >
          <div>
            <h3
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: '1.05rem',
                fontWeight: 800,
                letterSpacing: '-0.01em',
                color: 'var(--pub-ink)',
                margin: 0,
              }}
            >
              Rangkaian Pos Persiapan ({dps.length} Pos Aktif)
            </h3>
            <p style={{ fontSize: '0.775rem', color: 'var(--pub-muted)', margin: '0.2rem 0 0 0' }}>
              Setiap tim akan bergerak secara berurutan dari Pos 01 hingga pos panggung arena utama.
            </p>
          </div>

          {!dpFlowLocked && (
            <button
              type="button"
              onClick={handleOpenAddDpModal}
              className="pub-btn-coral"
              style={{
                fontSize: '0.775rem',
                padding: '0.48rem 0.95rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                fontWeight: 800,
                cursor: 'pointer',
                boxShadow: '0 2px 4px rgba(201, 75, 60, 0.25)',
              }}
            >
              <Plus size={15} />
              <span>Tambah Pos DP</span>
            </button>
          )}
        </div>

        {/* Pos Cards Grid */}
        <div ref={dropdownAreaRef} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {dps.map((dp, index) => {
            const assignedStaff = staffList.filter((s) => isStaffAssignedToDp(s, dp, index));
            const currentBaseName = extractBaseName(dp.name);

            // Cek apakah pos ini adalah Pos Pengecekan Dokumen
            const isDocCheckPos =
              dp.code === 'DOC_CHECK' ||
              currentBaseName.toLowerCase().includes('dokumen') ||
              index === 0;

            return (
              <div
                key={dp.id}
                style={{
                  backgroundColor: 'var(--pub-canvas)',
                  border: isDocCheckPos ? '1.5px solid var(--pub-teal)' : '1px solid var(--pub-line)',
                  borderRadius: '12px',
                  padding: '1.15rem 1.25rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.85rem',
                  position: 'relative',
                }}
              >
                {/* Pos Header & Action */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '0.5rem',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span
                      style={{
                        backgroundColor: 'var(--pub-navy)',
                        color: '#FFFFFF',
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        fontFamily: 'var(--font-mono)',
                        padding: '0.2rem 0.55rem',
                        borderRadius: '4px',
                      }}
                    >
                      URUTAN {String(index + 1).padStart(2, '0')}
                    </span>
                    <span
                      style={{
                        fontSize: '0.725rem',
                        color: 'var(--pub-muted)',
                        fontWeight: 600,
                      }}
                    >
                      Kapasitas Terkunci: 1 Tim
                    </span>
                    {isDocCheckPos && (
                      <span
                        style={{
                          backgroundColor: 'var(--pub-teal-light)',
                          color: 'var(--pub-teal)',
                          fontSize: '0.675rem',
                          fontWeight: 800,
                          padding: '0.15rem 0.5rem',
                          borderRadius: '4px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                        }}
                      >
                        <FileText size={11} />
                        VERIFIKASI BERKAS AKTIF
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    {assignedStaff.length > 0 ? (
                      <span
                        style={{
                          fontSize: '0.725rem',
                          color: '#065F46',
                          backgroundColor: '#D1FAE5',
                          border: '1px solid #A7F3D0',
                          padding: '0.2rem 0.55rem',
                          borderRadius: '4px',
                          fontWeight: 700,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                        }}
                      >
                        Petugas: {assignedStaff.map((s) => s.name).join(', ')}
                      </span>
                    ) : (
                      <span
                        style={{
                          fontSize: '0.725rem',
                          color: '#B45309',
                          backgroundColor: 'rgba(217, 119, 6, 0.15)',
                          padding: '0.2rem 0.55rem',
                          borderRadius: '4px',
                          fontWeight: 700,
                        }}
                      >
                        Belum ada petugas ditugaskan
                      </span>
                    )}

                    {!dpFlowLocked && dps.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteDp(dp.id)}
                        title="Hapus Pos Ini dari Rangkaian"
                        style={{
                          backgroundColor: '#FEF2F2',
                          border: '1px solid #FECACA',
                          color: '#DC2626',
                          cursor: 'pointer',
                          padding: '0.3rem 0.6rem',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                          borderRadius: '6px',
                          fontSize: '0.725rem',
                          fontWeight: 700,
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <Trash2 size={13} />
                        <span>Hapus Pos</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Form Fields: Pos Name Dropdown & SOP */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '0.85rem' }}>
                  {/* Dropdown Nama Pos DP (Custom Dropdown Rapi) */}
                  <div style={{ position: 'relative' }}>
                    <label
                      style={{
                        display: 'block',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        color: 'var(--pub-ink)',
                        marginBottom: '0.35rem',
                      }}
                    >
                      Pilih Nama Pos DP
                    </label>

                    <button
                      type="button"
                      disabled={dpFlowLocked}
                      aria-expanded={openDropdownDpId === dp.id}
                      aria-haspopup="listbox"
                      onClick={() => {
                        if (dpFlowLocked) return;
                        setOpenDropdownDpId((curr) => (curr === dp.id ? null : dp.id));
                      }}
                      style={{
                        width: '100%',
                        padding: '0.55rem 0.75rem',
                        fontSize: '0.8125rem',
                        border: openDropdownDpId === dp.id ? '1.5px solid var(--pub-coral)' : '1px solid var(--pub-line)',
                        borderRadius: '8px',
                        backgroundColor: dpFlowLocked ? '#F1F5F9' : '#FFFFFF',
                        color: 'var(--pub-ink)',
                        fontWeight: 600,
                        cursor: dpFlowLocked ? 'not-allowed' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.5rem',
                        textAlign: 'left',
                        transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
                        boxShadow: openDropdownDpId === dp.id ? '0 0 0 3px rgba(201, 75, 60, 0.1)' : 'none',
                      }}
                    >
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {currentBaseName || 'Pilih nama pos...'}
                      </span>
                      <ChevronDown
                        size={15}
                        style={{
                          color: 'var(--pub-muted)',
                          flexShrink: 0,
                          transform: openDropdownDpId === dp.id ? 'rotate(180deg)' : 'rotate(0deg)',
                          transition: 'transform 0.18s ease',
                        }}
                      />
                    </button>

                    {openDropdownDpId === dp.id && !dpFlowLocked && (
                      <div
                        role="listbox"
                        style={{
                          position: 'absolute',
                          top: 'calc(100% + 6px)',
                          left: 0,
                          right: 0,
                          zIndex: 80,
                          backgroundColor: '#FFFFFF',
                          border: '1px solid var(--pub-line)',
                          borderRadius: '10px',
                          boxShadow: '0 16px 36px -8px rgba(15, 23, 42, 0.18), 0 4px 12px rgba(15, 23, 42, 0.06)',
                          maxHeight: '280px',
                          overflowY: 'auto',
                          padding: '0.35rem',
                        }}
                      >
                        <div
                          style={{
                            fontSize: '0.66rem',
                            fontWeight: 800,
                            letterSpacing: '0.07em',
                            textTransform: 'uppercase',
                            color: 'var(--pub-muted)',
                            padding: '0.35rem 0.6rem 0.25rem',
                          }}
                        >
                          Pilihan Nama Pos Standar
                        </div>
                        {STANDARD_DP_OPTIONS.map((opt) => {
                          const isSelected = currentBaseName === opt.name;
                          return (
                            <button
                              key={opt.code}
                              type="button"
                              role="option"
                              aria-selected={isSelected}
                              onClick={() => {
                                handleSelectDpName(dp.id, opt.name, index);
                                setOpenDropdownDpId(null);
                              }}
                              style={{
                                width: '100%',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '0.5rem',
                                padding: '0.5rem 0.65rem',
                                borderRadius: '7px',
                                border: 'none',
                                backgroundColor: isSelected ? 'rgba(201, 75, 60, 0.08)' : 'transparent',
                                color: isSelected ? 'var(--pub-coral)' : 'var(--pub-ink)',
                                fontSize: '0.8rem',
                                fontWeight: isSelected ? 700 : 500,
                                textAlign: 'left',
                                cursor: 'pointer',
                              }}
                            >
                              <span>{opt.name}</span>
                              {isSelected && <Check size={14} style={{ flexShrink: 0 }} />}
                            </button>
                          );
                        })}

                        {customDpNames.length > 0 && (
                          <>
                            <div style={{ height: '1px', backgroundColor: 'var(--pub-line)', margin: '0.35rem 0.25rem' }} />
                            <div
                              style={{
                                fontSize: '0.66rem',
                                fontWeight: 800,
                                letterSpacing: '0.07em',
                                textTransform: 'uppercase',
                                color: 'var(--pub-muted)',
                                padding: '0.3rem 0.6rem 0.25rem',
                              }}
                            >
                              Nama Pos Kustom
                            </div>
                            {customDpNames.map((cName, cIdx) => {
                              const isSelected = currentBaseName === cName;
                              return (
                                <button
                                  key={`custom-${cIdx}`}
                                  type="button"
                                  role="option"
                                  aria-selected={isSelected}
                                  onClick={() => {
                                    handleSelectDpName(dp.id, cName, index);
                                    setOpenDropdownDpId(null);
                                  }}
                                  style={{
                                    width: '100%',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    gap: '0.5rem',
                                    padding: '0.5rem 0.65rem',
                                    borderRadius: '7px',
                                    border: 'none',
                                    backgroundColor: isSelected ? 'rgba(201, 75, 60, 0.08)' : 'transparent',
                                    color: isSelected ? 'var(--pub-coral)' : 'var(--pub-ink)',
                                    fontSize: '0.8rem',
                                    fontWeight: isSelected ? 700 : 500,
                                    textAlign: 'left',
                                    cursor: 'pointer',
                                  }}
                                >
                                  <span>{cName}</span>
                                  {isSelected && <Check size={14} style={{ flexShrink: 0 }} />}
                                </button>
                              );
                            })}
                          </>
                        )}

                        <div style={{ height: '1px', backgroundColor: 'var(--pub-line)', margin: '0.35rem 0.25rem' }} />
                        <button
                          type="button"
                          onClick={() => {
                            setOpenDropdownDpId(null);
                            handleOpenAddCustomNameModal(dp.id);
                          }}
                          style={{
                            width: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.45rem',
                            padding: '0.52rem 0.65rem',
                            borderRadius: '7px',
                            border: 'none',
                            backgroundColor: 'rgba(201, 75, 60, 0.06)',
                            color: 'var(--pub-coral)',
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            textAlign: 'left',
                            cursor: 'pointer',
                          }}
                        >
                          <Plus size={14} />
                          <span>Tambah Nama Pos Kustom...</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Pos SOP Text Input */}
                  <div>
                    <label
                      style={{
                        display: 'block',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        color: 'var(--pub-ink)',
                        marginBottom: '0.35rem',
                      }}
                    >
                      Aktivitas & Instruksi SOP Pos
                    </label>
                    <input
                      type="text"
                      disabled={dpFlowLocked}
                      value={dp.sop}
                      onChange={(e) => handleDpChange(dp.id, 'sop', e.target.value)}
                      placeholder="Ringkasan tugas petugas di pos ini..."
                      style={{
                        width: '100%',
                        padding: '0.55rem 0.75rem',
                        fontSize: '0.8125rem',
                        border: '1px solid var(--pub-line)',
                        borderRadius: '6px',
                        backgroundColor: dpFlowLocked ? '#F1F5F9' : '#FFFFFF',
                        color: 'var(--pub-ink)',
                        fontWeight: 400,
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Manajemen & Penugasan Akun Panitia DP */}
      <div
        style={{
          backgroundColor: 'var(--pub-surface)',
          borderRadius: 'var(--pub-radius-card)',
          padding: '1.5rem',
          border: '1px solid var(--pub-line)',
          boxShadow: 'var(--pub-shadow-card)',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1.25rem',
            borderBottom: '1px solid var(--pub-line)',
            paddingBottom: '0.85rem',
            flexWrap: 'wrap',
            gap: '0.5rem',
          }}
        >
          <div>
            <h3
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: '1.05rem',
                fontWeight: 800,
                letterSpacing: '-0.01em',
                color: 'var(--pub-ink)',
                margin: 0,
              }}
            >
              Penugasan Petugas Operator Pos DP
            </h3>
            <p style={{ fontSize: '0.775rem', color: 'var(--pub-muted)', margin: '0.2rem 0 0 0' }}>
              Kelola akun staf operasional lapangan yang bertugas mengoperasikan workstation masing-masing Pos DP.
            </p>
          </div>

          {!dpFlowLocked && (
            <button
              type="button"
              onClick={handleOpenAddStaffModal}
              className="pub-btn-outline"
              style={{
                fontSize: '0.775rem',
                padding: '0.45rem 0.85rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <UserPlus size={14} />
              <span>Tambah Akun Petugas DP</span>
            </button>
          )}
        </div>

        {/* Staff Table */}
        <div className="kompas-table-scroll">
          <table
            style={{
              width: '100%',
              minWidth: '640px',
              borderCollapse: 'collapse',
              fontSize: '0.8125rem',
              textAlign: 'left',
            }}
          >
            <thead>
              <tr
                style={{
                  backgroundColor: 'var(--pub-canvas)',
                  borderBottom: '1px solid var(--pub-line)',
                  color: 'var(--pub-ink)',
                  fontSize: '0.75rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                }}
              >
                <th style={{ padding: '0.75rem 1rem', fontWeight: 800 }}>Nama Petugas</th>
                <th style={{ padding: '0.75rem 1rem', fontWeight: 800 }}>Email Akun</th>
                <th style={{ padding: '0.75rem 1rem', fontWeight: 800 }}>Pos Penugasan</th>
                <th style={{ padding: '0.75rem 1rem', fontWeight: 800 }}>Status Akses</th>
                {!dpFlowLocked && <th style={{ padding: '0.75rem 1rem', textAlign: 'right', fontWeight: 800 }}>Aksi</th>}
              </tr>
            </thead>
            <tbody>
              {staffList.map((staff) => {
                const targetDp = findAssignedDp(staff.assignedDpId, dps);
                const posNumber = getAssignedPosNumber(staff.assignedDpId, dps);
                const isDocCheck =
                  targetDp?.code === 'DOC_CHECK' ||
                  targetDp?.name?.toLowerCase().includes('dokumen') ||
                  posNumber === '01';

                return (
                  <tr
                    key={staff.id}
                    style={{
                      borderBottom: '1px solid var(--pub-line)',
                      color: 'var(--pub-ink)',
                    }}
                  >
                    <td style={{ padding: '0.85rem 1rem', fontWeight: 700 }}>{staff.name}</td>
                    <td style={{ padding: '0.85rem 1rem', fontFamily: 'var(--font-mono)', fontSize: '0.775rem', color: 'var(--pub-muted)' }}>
                      {staff.email}
                    </td>
                    <td style={{ padding: '0.85rem 1rem', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', whiteSpace: 'nowrap' }}>
                        <span
                          style={{
                            backgroundColor: isDocCheck ? 'var(--pub-teal)' : 'var(--pub-navy)',
                            color: '#FFFFFF',
                            padding: '0.22rem 0.55rem',
                            borderRadius: '5px',
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            display: 'inline-flex',
                            alignItems: 'center',
                            whiteSpace: 'nowrap',
                            flexShrink: 0,
                          }}
                        >
                          Pos {posNumber}
                        </span>
                        <span style={{ fontSize: '0.78rem', color: 'var(--pub-ink)', fontWeight: 600, whiteSpace: 'nowrap' }}>
                          {targetDp ? extractBaseName(targetDp.name) : `DP ${posNumber}`}
                        </span>
                      </div>
                    </td>
                    <td style={{ padding: '0.85rem 1rem' }}>
                      <span
                        style={{
                          backgroundColor: staff.status === 'AKTIF' ? 'var(--pub-teal-light)' : '#F1F5F9',
                          color: staff.status === 'AKTIF' ? 'var(--pub-teal)' : '#64748B',
                          padding: '0.2rem 0.5rem',
                          borderRadius: '4px',
                          fontSize: '0.7rem',
                          fontWeight: 800,
                        }}
                      >
                        {staff.status}
                      </span>
                    </td>
                    {!dpFlowLocked && (
                      <td style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                          {/* Tombol Edit Staf (Icon Samping Tombol Sampah) */}
                          <button
                            type="button"
                            onClick={() => handleOpenEditStaff(staff)}
                            title="Edit Penugasan Petugas"
                            style={{
                              background: 'none',
                              border: '1px solid var(--pub-line)',
                              color: 'var(--pub-ink)',
                              cursor: 'pointer',
                              padding: '0.35rem 0.5rem',
                              display: 'inline-flex',
                              alignItems: 'center',
                              borderRadius: '6px',
                              backgroundColor: '#FFFFFF',
                              boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                            }}
                          >
                            <Edit2 size={13} />
                          </button>

                          {/* Tombol Hapus Staf */}
                          <button
                            type="button"
                            onClick={() => handleDeleteStaff(staff.id)}
                            title="Hapus Akun Petugas"
                            style={{
                              background: 'none',
                              border: '1px solid #FECACA',
                              color: '#DC2626',
                              cursor: 'pointer',
                              padding: '0.35rem 0.5rem',
                              display: 'inline-flex',
                              alignItems: 'center',
                              borderRadius: '6px',
                              backgroundColor: '#FEF2F2',
                            }}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 4. MODAL TAMBAH POS DP BARU (POP-UP NAMA POS & SOP)            */}
      {/* ============================================================== */}
      {showAddDpModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 99999,
            padding: '1rem',
          }}
          onClick={() => setShowAddDpModal(false)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '520px',
              padding: '1.75rem',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              border: '1px solid var(--pub-line)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header Modal */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                marginBottom: '1.25rem',
                borderBottom: '1px solid var(--pub-line)',
                paddingBottom: '0.85rem',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                  <span
                    style={{
                      backgroundColor: 'var(--pub-navy)',
                      color: '#FFFFFF',
                      fontSize: '0.675rem',
                      fontWeight: 800,
                      fontFamily: 'var(--font-mono)',
                      padding: '0.15rem 0.5rem',
                      borderRadius: '4px',
                    }}
                  >
                    POS KE-{dps.length + 1}
                  </span>
                  <span style={{ fontSize: '0.725rem', color: 'var(--pub-muted)', fontWeight: 600 }}>
                    Alur Lomba Berurutan
                  </span>
                </div>
                <h4
                  style={{
                    fontFamily: 'var(--font-heading)',
                    fontSize: '1.2rem',
                    fontWeight: 800,
                    color: 'var(--pub-ink)',
                    margin: 0,
                  }}
                >
                  Tambah Pos DP Baru
                </h4>
                <p style={{ fontSize: '0.775rem', color: 'var(--pub-muted)', margin: '0.25rem 0 0 0' }}>
                  Pilih nama pos dan tentukan instruksi SOP yang wajib dipatuhi sebelum pos dimasukkan ke alur.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddDpModal(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--pub-muted)',
                  padding: '0.25rem',
                }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSaveNewDpModal} style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
              {/* 1. Pilih Nama Pos */}
              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.775rem',
                    fontWeight: 800,
                    color: 'var(--pub-ink)',
                    marginBottom: '0.4rem',
                  }}
                >
                  Nama Pos DP <span style={{ color: 'var(--pub-coral)' }}>*</span>
                </label>
                <select
                  value={newDpSelectedType}
                  onChange={handleNewDpTypeChange}
                  style={{
                    width: '100%',
                    padding: '0.65rem 0.85rem',
                    fontSize: '0.85rem',
                    border: '1.5px solid var(--pub-line)',
                    borderRadius: '8px',
                    backgroundColor: '#FFFFFF',
                    color: 'var(--pub-ink)',
                    fontWeight: 600,
                    outline: 'none',
                    cursor: 'pointer',
                  }}
                >
                  <optgroup label="Pilihan Nama Pos Standar">
                    {STANDARD_DP_OPTIONS.map((opt) => (
                      <option key={opt.code} value={opt.name}>
                        {opt.name}
                      </option>
                    ))}
                  </optgroup>

                  {customDpNames.length > 0 && (
                    <optgroup label="Nama Pos Kustom Sebelumnya">
                      {customDpNames.map((cName, idx) => (
                        <option key={`c-${idx}`} value={cName}>
                          {cName}
                        </option>
                      ))}
                    </optgroup>
                  )}

                  <optgroup label="Kustom / Tulis Sendiri">
                    <option value="__CUSTOM__">+ Tulis Nama Pos Kustom Mandiri...</option>
                  </optgroup>
                </select>
              </div>

              {/* 1b. Jika Opsi Kustom Dipilih: Input Teks Nama */}
              {newDpSelectedType === '__CUSTOM__' && (
                <div
                  style={{
                    backgroundColor: 'var(--pub-canvas)',
                    padding: '0.85rem',
                    borderRadius: '8px',
                    border: '1px dashed var(--pub-line)',
                  }}
                >
                  <label
                    style={{
                      display: 'block',
                      fontSize: '0.75rem',
                      fontWeight: 800,
                      color: 'var(--pub-ink)',
                      marginBottom: '0.35rem',
                    }}
                  >
                    Tulis Nama Pos Kustom <span style={{ color: 'var(--pub-coral)' }}>*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={newDpCustomName}
                    onChange={(e) => setNewDpCustomName(e.target.value)}
                    placeholder="Contoh: Ruang Karantina Pasukan & Medis"
                    style={{
                      width: '100%',
                      padding: '0.6rem 0.85rem',
                      fontSize: '0.825rem',
                      border: '1px solid var(--pub-line)',
                      borderRadius: '6px',
                      fontWeight: 600,
                      outline: 'none',
                      backgroundColor: '#FFFFFF',
                    }}
                  />
                  <p style={{ fontSize: '0.7rem', color: 'var(--pub-muted)', margin: '0.35rem 0 0 0' }}>
                    Nama ini akan disimpan ke daftar opsi kustom agar dapat digunakan kembali nanti.
                  </p>
                </div>
              )}

              {/* 2. Aktivitas & SOP */}
              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.775rem',
                    fontWeight: 800,
                    color: 'var(--pub-ink)',
                    marginBottom: '0.4rem',
                  }}
                >
                  Aktivitas & Instruksi SOP Pos <span style={{ color: 'var(--pub-coral)' }}>*</span>
                </label>
                <textarea
                  rows={4}
                  required
                  value={newDpSop}
                  onChange={(e) => setNewDpSop(e.target.value)}
                  placeholder="Definisikan tugas operator, hal yang diperiksa, dan instruksi peleton di pos ini..."
                  style={{
                    width: '100%',
                    padding: '0.65rem 0.85rem',
                    fontSize: '0.8125rem',
                    border: '1.5px solid var(--pub-line)',
                    borderRadius: '8px',
                    fontWeight: 400,
                    outline: 'none',
                    backgroundColor: '#FFFFFF',
                    fontFamily: 'inherit',
                    lineHeight: 1.5,
                  }}
                />
                <span style={{ fontSize: '0.7rem', color: 'var(--pub-muted)', display: 'block', marginTop: '0.25rem' }}>
                  Instruksi ini akan tampil di workstation operator pos pada hari H pelaksanaan.
                </span>
              </div>

              {/* Action Buttons */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: '0.65rem',
                  marginTop: '0.5rem',
                  borderTop: '1px solid var(--pub-line)',
                  paddingTop: '0.85rem',
                }}
              >
                <button
                  type="button"
                  onClick={() => setShowAddDpModal(false)}
                  style={{
                    padding: '0.6rem 1.15rem',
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
                  type="submit"
                  className="pub-btn-coral"
                  style={{
                    padding: '0.6rem 1.35rem',
                    borderRadius: '8px',
                    fontSize: '0.8125rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                  }}
                >
                  <Plus size={15} />
                  <span>Tambahkan Pos DP</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 5. MODAL TAMBAH NAMA POS DP KUSTOM                             */}
      {/* ============================================================== */}
      {showAddCustomNameModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 99999,
            padding: '1rem',
          }}
          onClick={() => setShowAddCustomNameModal(false)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '460px',
              padding: '1.75rem',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              border: '1px solid var(--pub-line)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <div>
                <h4 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.15rem', fontWeight: 800, color: 'var(--pub-ink)', margin: 0 }}>
                  Tambah Nama Pos DP Kustom
                </h4>
                <p style={{ fontSize: '0.775rem', color: 'var(--pub-muted)', margin: '0.2rem 0 0 0' }}>
                  Buat nama pos khusus baru di luar 4 pos standar lomba.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddCustomNameModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--pub-muted)' }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveCustomName} style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.775rem', fontWeight: 700, color: 'var(--pub-ink)', marginBottom: '0.35rem' }}>
                  Nama Pos Baru <span style={{ color: 'var(--pub-coral)' }}>*</span>
                </label>
                <input
                  type="text"
                  required
                  value={customNameInput}
                  onChange={(e) => setCustomNameInput(e.target.value)}
                  placeholder="Contoh: Ruang Karantina & Cek Medis"
                  style={{
                    width: '100%',
                    padding: '0.6rem 0.85rem',
                    fontSize: '0.8125rem',
                    border: '1px solid var(--pub-line)',
                    borderRadius: '8px',
                    fontWeight: 600,
                    outline: 'none',
                    backgroundColor: 'var(--pub-canvas)',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.775rem', fontWeight: 700, color: 'var(--pub-ink)', marginBottom: '0.35rem' }}>
                  Aktivitas & Instruksi SOP Pos (Opsional)
                </label>
                <textarea
                  rows={3}
                  value={customSopInput}
                  onChange={(e) => setCustomSopInput(e.target.value)}
                  placeholder="Contoh: Pemeriksaan suhu tubuh, tensi darah, dan absensi komandan peleton sebelum masuk ke area steril."
                  style={{
                    width: '100%',
                    padding: '0.6rem 0.85rem',
                    fontSize: '0.8125rem',
                    border: '1px solid var(--pub-line)',
                    borderRadius: '8px',
                    fontWeight: 400,
                    outline: 'none',
                    backgroundColor: 'var(--pub-canvas)',
                    fontFamily: 'inherit',
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setShowAddCustomNameModal(false)}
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
                  type="submit"
                  className="pub-btn-coral"
                  style={{
                    padding: '0.55rem 1.25rem',
                    borderRadius: '8px',
                    fontSize: '0.8125rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  Simpan & Terapkan Nama Pos
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 5. MODAL TAMBAH AKUN PETUGAS DP                                */}
      {/* ============================================================== */}
      {showAddStaffModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 99999,
            padding: '1rem',
          }}
          onClick={() => setShowAddStaffModal(false)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '460px',
              padding: '1.75rem',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              border: '1px solid var(--pub-line)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <div>
                <h4 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.15rem', fontWeight: 800, color: 'var(--pub-ink)', margin: 0 }}>
                  Tambah Petugas Pos DP
                </h4>
                <p style={{ fontSize: '0.775rem', color: 'var(--pub-muted)', margin: '0.2rem 0 0 0' }}>
                  Buat akun akses workstation untuk operator pos lapangan.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddStaffModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--pub-muted)' }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAddStaff} style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
              {staffModalError && (
                <div
                  style={{
                    backgroundColor: '#FEF2F2',
                    border: '1px solid #FECACA',
                    color: '#B91C1C',
                    borderRadius: '8px',
                    padding: '0.65rem 0.8rem',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '0.5rem',
                  }}
                >
                  <AlertTriangle size={15} style={{ flexShrink: 0, marginTop: '1px' }} />
                  <span>{staffModalError}</span>
                </div>
              )}

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: 'var(--pub-ink)', marginBottom: '0.35rem' }}>
                  Nama Lengkap Petugas
                </label>
                <input
                  type="text"
                  required
                  value={newStaff.name}
                  onChange={(e) => setNewStaff({ ...newStaff, name: e.target.value })}
                  placeholder="Contoh: Hendra Wijaya"
                  style={{
                    width: '100%',
                    padding: '0.55rem 0.75rem',
                    fontSize: '0.8125rem',
                    border: '1px solid var(--pub-line)',
                    borderRadius: '6px',
                    fontWeight: 600,
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: 'var(--pub-ink)', marginBottom: '0.35rem' }}>
                  Alamat Email (Login)
                </label>
                <input
                  type="email"
                  required
                  value={newStaff.email}
                  onChange={(e) => setNewStaff({ ...newStaff, email: e.target.value })}
                  placeholder="hendra.dp@kompas.id"
                  style={{
                    width: '100%',
                    padding: '0.55rem 0.75rem',
                    fontSize: '0.8125rem',
                    border: '1px solid var(--pub-line)',
                    borderRadius: '6px',
                    fontWeight: 600,
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: 'var(--pub-ink)', marginBottom: '0.35rem' }}>
                  Password Akses Awal
                </label>
                <input
                  type="password"
                  required
                  value={newStaff.password}
                  onChange={(e) => setNewStaff({ ...newStaff, password: e.target.value })}
                  placeholder="Minimal 6 karakter"
                  style={{
                    width: '100%',
                    padding: '0.55rem 0.75rem',
                    fontSize: '0.8125rem',
                    border: '1px solid var(--pub-line)',
                    borderRadius: '6px',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: 'var(--pub-ink)', marginBottom: '0.35rem' }}>
                  Penugasan Pos DP (1 Petugas per Pos)
                </label>
                <select
                  value={findAssignedDp(newStaff.assignedDpId, dps)?.id || newStaff.assignedDpId || (dps[0]?.id || 1)}
                  onChange={(e) => {
                    setStaffModalError('');
                    setNewStaff({ ...newStaff, assignedDpId: e.target.value });
                  }}
                  style={{
                    width: '100%',
                    padding: '0.55rem 0.75rem',
                    fontSize: '0.8125rem',
                    border: '1px solid var(--pub-line)',
                    borderRadius: '6px',
                    backgroundColor: '#FFFFFF',
                    fontWeight: 600,
                  }}
                >
                  {dps.map((d, idx) => {
                    const occupier = getOccupiedStaffForDp(d, idx);
                    return (
                      <option key={d.id} value={d.id} disabled={Boolean(occupier)}>
                        Pos {String(idx + 1).padStart(2, '0')} — {extractBaseName(d.name)}
                        {occupier ? ` (Terisi: ${occupier.name})` : ''}
                      </option>
                    );
                  })}
                </select>
                {dps.length > 0 && dps.every((d, idx) => Boolean(getOccupiedStaffForDp(d, idx))) && (
                  <p style={{ fontSize: '0.72rem', color: '#B45309', margin: '0.3rem 0 0 0', fontWeight: 600 }}>
                    Semua Pos DP sudah memiliki petugas aktif. Edit atau hapus petugas yang ada terlebih dahulu.
                  </p>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setShowAddStaffModal(false)}
                  style={{
                    padding: '0.55rem 1rem',
                    borderRadius: '8px',
                    border: '1px solid var(--pub-line)',
                    backgroundColor: '#FFFFFF',
                    fontSize: '0.8125rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="pub-btn-coral"
                  style={{
                    padding: '0.55rem 1.25rem',
                    borderRadius: '8px',
                    fontSize: '0.8125rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  Simpan Petugas
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 6. MODAL EDIT AKUN PETUGAS DP                                  */}
      {/* ============================================================== */}
      {showEditStaffModal && editingStaff && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 99999,
            padding: '1rem',
          }}
          onClick={() => setShowEditStaffModal(false)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '460px',
              padding: '1.75rem',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              border: '1px solid var(--pub-line)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <div>
                <h4 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.15rem', fontWeight: 800, color: 'var(--pub-ink)', margin: 0 }}>
                  Edit Penugasan Petugas Pos DP
                </h4>
                <p style={{ fontSize: '0.775rem', color: 'var(--pub-muted)', margin: '0.2rem 0 0 0' }}>
                  Perbarui nama, pos penugasan, atau status aktif operator.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowEditStaffModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--pub-muted)' }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveEditStaff} style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
              {staffModalError && (
                <div
                  style={{
                    backgroundColor: '#FEF2F2',
                    border: '1px solid #FECACA',
                    color: '#B91C1C',
                    borderRadius: '8px',
                    padding: '0.65rem 0.8rem',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '0.5rem',
                  }}
                >
                  <AlertTriangle size={15} style={{ flexShrink: 0, marginTop: '1px' }} />
                  <span>{staffModalError}</span>
                </div>
              )}

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: 'var(--pub-ink)', marginBottom: '0.35rem' }}>
                  Nama Lengkap Petugas
                </label>
                <input
                  type="text"
                  required
                  value={editingStaff.name}
                  onChange={(e) => setEditingStaff({ ...editingStaff, name: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.55rem 0.75rem',
                    fontSize: '0.8125rem',
                    border: '1px solid var(--pub-line)',
                    borderRadius: '6px',
                    fontWeight: 600,
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: 'var(--pub-ink)', marginBottom: '0.35rem' }}>
                  Alamat Email (Login)
                </label>
                <input
                  type="email"
                  required
                  value={editingStaff.email}
                  onChange={(e) => setEditingStaff({ ...editingStaff, email: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.55rem 0.75rem',
                    fontSize: '0.8125rem',
                    border: '1px solid var(--pub-line)',
                    borderRadius: '6px',
                    fontWeight: 600,
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: 'var(--pub-ink)', marginBottom: '0.35rem' }}>
                  Pos Penugasan (1 Petugas per Pos)
                </label>
                <select
                  value={findAssignedDp(editingStaff.assignedDpId, dps)?.id || editingStaff.assignedDpId || (dps[0]?.id || 1)}
                  onChange={(e) => {
                    setStaffModalError('');
                    setEditingStaff({ ...editingStaff, assignedDpId: e.target.value });
                  }}
                  style={{
                    width: '100%',
                    padding: '0.55rem 0.75rem',
                    fontSize: '0.8125rem',
                    border: '1px solid var(--pub-line)',
                    borderRadius: '6px',
                    backgroundColor: '#FFFFFF',
                    fontWeight: 600,
                  }}
                >
                  {dps.map((d, idx) => {
                    const occupier = getOccupiedStaffForDp(d, idx, editingStaff.id);
                    return (
                      <option key={d.id} value={d.id} disabled={Boolean(occupier) && editingStaff.status !== 'NONAKTIF'}>
                        Pos {String(idx + 1).padStart(2, '0')} — {extractBaseName(d.name)}
                        {occupier ? ` (Terisi: ${occupier.name})` : ''}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: 'var(--pub-ink)', marginBottom: '0.35rem' }}>
                  Status Akses
                </label>
                <select
                  value={editingStaff.status}
                  onChange={(e) => setEditingStaff({ ...editingStaff, status: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.55rem 0.75rem',
                    fontSize: '0.8125rem',
                    border: '1px solid var(--pub-line)',
                    borderRadius: '6px',
                    backgroundColor: '#FFFFFF',
                    fontWeight: 600,
                  }}
                >
                  <option value="AKTIF">AKTIF</option>
                  <option value="NONAKTIF">NONAKTIF</option>
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setShowEditStaffModal(false)}
                  style={{
                    padding: '0.55rem 1rem',
                    borderRadius: '8px',
                    border: '1px solid var(--pub-line)',
                    backgroundColor: '#FFFFFF',
                    fontSize: '0.8125rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="pub-btn-coral"
                  style={{
                    padding: '0.55rem 1.25rem',
                    borderRadius: '8px',
                    fontSize: '0.8125rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* ============================================================== */}
      {/* 7. MODAL KONFIRMASI HAPUS KOMPAS (MENGGANTIKAN WINDOW.CONFIRM) */}
      {/* ============================================================== */}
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
                  backgroundColor: '#FEF2F2',
                  border: '1px solid #FECACA',
                  color: '#DC2626',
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
                onClick={handleConfirmDialogAction}
                style={{
                  padding: '0.55rem 1.15rem',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: '#DC2626',
                  color: '#FFFFFF',
                  fontSize: '0.8125rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                {confirmDialog.confirmLabel || 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
