import React, { useState, useEffect } from 'react';
import {
  Image as ImageIcon,
  Save,
  RotateCcw,
  Plus,
  Trash2,
  ExternalLink,
  CheckCircle,
  Eye,
  Calendar,
  Clock,
  MapPin,
  Users,
  ArrowRight,
  ArrowUpRight,
  Upload,
  AlertCircle,
  Sparkles,
  FileText,
  Loader2,
} from 'lucide-react';
import { getStoredPublicEvents, saveStoredPublicEvent, getStoredBanner, saveStoredBanner, DEFAULT_PUBLIC_EVENTS } from '../../../data/publicEvents';
import DocumentPreviewModal from '../../common/DocumentPreviewModal';
import {
  parseQuotaNumber,
  toDateInputValue,
  formatDeadlineShort,
  evaluateEventRegistration,
} from '../../../utils/eventRegistration';

const DEFAULT_BANNER_FALLBACK = 'https://images.unsplash.com/photo-1541872703-74c5e44368f9?auto=format&fit=crop&w=1000&q=80';

function safeDateInputValue(rawDate, fallback = '') {
  if (!rawDate) return fallback;
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) return fallback;
  return parsed.toISOString().split('T')[0];
}

function normalizeJudgesList(list = []) {
  if (!Array.isArray(list)) return [];
  return list
    .filter(Boolean)
    .map((j, idx) => ({
      id: j.id || `juri-${idx + 1}`,
      name: j.name || j.fullName || j.email || 'Dewan Juri',
      role: j.role || j.judgeRole || 'Dewan Juri',
      institution: j.institution || j.judgeInstitution || 'Dewan Juri Resmi',
      verified: j.verified !== false,
    }));
}

export default function AdminPanitiaEventSettings({
  currentEvent: propCurrentEvent,
  onUpdateEvent,
  eventId = 'lkbb-nasional-2026',
}) {
  const events = getStoredPublicEvents();
  const fallbackEvent = events.find((e) => e.id === eventId || e.slug === eventId) || events[0] || DEFAULT_PUBLIC_EVENTS[0];
  const currentEvent = propCurrentEvent || fallbackEvent;

  const resolveBanner = (ev) => {
    if (!ev) return DEFAULT_BANNER_FALLBACK;
    if (ev.bannerUrl && ev.bannerUrl !== DEFAULT_BANNER_FALLBACK) return ev.bannerUrl;
    const fromStorage = getStoredBanner(ev.id) || getStoredBanner(ev.slug) || (eventId ? getStoredBanner(eventId) : null);
    if (fromStorage) return fromStorage;
    const storedEvents = getStoredPublicEvents();
    const match = storedEvents.find((e) => e.id === ev.id || e.slug === ev.slug || e.id === eventId || e.slug === eventId);
    if (match?.bannerUrl) return match.bannerUrl;
    return ev.bannerUrl || DEFAULT_BANNER_FALLBACK;
  };

  // Local Form State
  const initialQuotaNum = parseQuotaNumber(currentEvent.maxQuota ?? currentEvent.quota);
  const [formData, setFormData] = useState(() => ({
    title: currentEvent.name || currentEvent.title || '',
    category: currentEvent.category || 'SMA/SMK Sederajat',
    organizer: currentEvent.organizer || '',
    date: safeDateInputValue(currentEvent.eventDate, currentEvent.date || ''),
    registrationDeadline: toDateInputValue(currentEvent.registrationDeadline),
    location: currentEvent.location || '',
    address: currentEvent.address || '',
    quota: initialQuotaNum !== null ? String(initialQuotaNum) : '',
    fee: currentEvent.fee || 'Rp 650.000 / Tim',
    status: currentEvent.status || 'REGISTRATION_OPEN',
    shortDesc: currentEvent.description || currentEvent.shortDesc || '',
    fullDesc: currentEvent.fullDesc || '',
    bannerUrl: resolveBanner(currentEvent),
  }));

  // State untuk Upload Banner ke Supabase Storage
  const [bannerUploading, setBannerUploading] = useState(false);
  const [bannerProgress, setBannerProgress] = useState(0);
  const [bannerNotice, setBannerNotice] = useState(null);

  // State untuk Dokumen Petunjuk Teknis (Juknis) Resmi
  const [juknisUrl, setJuknisUrl] = useState(currentEvent?.juknisUrl || '');
  const [juknisName, setJuknisName] = useState(currentEvent?.juknisName || '');
  const [juknisUploading, setJuknisUploading] = useState(false);
  const [juknisProgress, setJuknisProgress] = useState(0);
  const [juknisNotice, setJuknisNotice] = useState(null);
  const [previewJuknisOpen, setPreviewJuknisOpen] = useState(false);

  // Status Feedback
  const [saveStatus, setSaveStatus] = useState(null); // 'saving', 'saved', 'error'
  const [previewTab, setPreviewTab] = useState('card'); // 'card' or 'hero'

  // Update formData when event changes
  useEffect(() => {
    if (currentEvent) {
      const resolvedBanner = resolveBanner(currentEvent);
      const syncedQuotaNum = parseQuotaNumber(currentEvent.maxQuota ?? currentEvent.quota);
      const hasBackendQuota = currentEvent.maxQuota !== undefined;
      const hasBackendDeadline = currentEvent.registrationDeadline !== undefined;
      setFormData((prev) => ({
        ...prev,
        title: currentEvent.name || currentEvent.title || prev.title,
        category: currentEvent.category || prev.category || 'SMA/SMK Sederajat',
        organizer: currentEvent.organizer || prev.organizer || '',
        date: safeDateInputValue(currentEvent.eventDate, currentEvent.date || prev.date),
        registrationDeadline: hasBackendDeadline
          ? toDateInputValue(currentEvent.registrationDeadline)
          : prev.registrationDeadline || '',
        location: currentEvent.location || prev.location || '',
        address: currentEvent.address || prev.address || '',
        quota: hasBackendQuota
          ? (syncedQuotaNum !== null ? String(syncedQuotaNum) : '')
          : (prev.quota || ''),
        fee: currentEvent.fee || prev.fee || 'Rp 650.000 / Tim',
        status: currentEvent.status || prev.status || 'REGISTRATION_OPEN',
        shortDesc: currentEvent.description || currentEvent.shortDesc || prev.shortDesc,
        fullDesc: currentEvent.fullDesc || prev.fullDesc || '',
        bannerUrl: resolvedBanner || prev.bannerUrl || DEFAULT_BANNER_FALLBACK,
      }));
      setJuknisUrl(currentEvent.juknisUrl || '');
      setJuknisName(currentEvent.juknisName || '');
    }
  }, [
    currentEvent?.id,
    currentEvent?.bannerUrl,
    currentEvent?.name,
    currentEvent?.juknisUrl,
    currentEvent?.juknisName,
    currentEvent?.maxQuota,
    currentEvent?.registrationDeadline,
    eventId,
  ]);

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  // Helper kompresi gambar banner menjadi JPEG ringan (maks. lebar 1280px) sebelum diunggah ke Supabase Storage
  const compressBannerToBlob = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
      reader.onload = (event) => {
        const img = new Image();
        img.onerror = () => reject(new Error('Format gambar tidak valid.'));
        img.onload = () => {
          const maxWidth = 1280;
          let width = img.width;
          let height = img.height;
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          canvas.toBlob(
            (blob) => {
              if (!blob) return reject(new Error('Gagal mengompresi gambar banner.'));
              const baseName = (file.name || 'banner').replace(/\.[^.]+$/, '');
              resolve(new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' }));
            },
            'image/jpeg',
            0.85
          );
        };
        img.src = event.target.result;
      };
      reader.readAsDataURL(file);
    });

  // Upload gambar banner langsung ke Supabase Storage (tanpa base64 di DB / localStorage)
  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setBannerNotice({ type: 'error', text: 'Harap pilih file gambar (JPG, PNG, WebP).' });
      return;
    }

    const targetEventId = currentEvent?.id || eventId;
    if (!targetEventId) return;

    setBannerUploading(true);
    setBannerProgress(10);
    setBannerNotice(null);

    try {
      const optimizedFile = await compressBannerToBlob(file);
      setBannerProgress(25);

      let uploadedUrl = null;

      // Fast path: signed upload langsung browser -> Supabase Storage
      try {
        const signedRes = await fetch('/api/panitia/event/banner', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            action: 'signed-url',
            eventId: targetEventId,
            fileName: optimizedFile.name,
          }),
        });
        const signedData = await signedRes.json();
        if (signedRes.ok && signedData.success && signedData.signedUrl && signedData.fileUrl) {
          await new Promise((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            xhr.open('PUT', signedData.signedUrl, true);
            xhr.setRequestHeader('Content-Type', optimizedFile.type || 'image/jpeg');
            xhr.upload.onprogress = (evt) => {
              if (evt.lengthComputable) {
                setBannerProgress(Math.min(92, Math.round((evt.loaded / evt.total) * 65) + 25));
              }
            };
            xhr.onload = () => {
              if (xhr.status >= 200 && xhr.status < 300) resolve(true);
              else reject(new Error(`Upload banner gagal (${xhr.status})`));
            };
            xhr.onerror = () => reject(new Error('Koneksi terputus saat mengunggah banner.'));
            xhr.send(optimizedFile);
          });

          setBannerProgress(95);
          const saveRes = await fetch('/api/panitia/event/banner', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
              action: 'save',
              eventId: targetEventId,
              bannerUrl: signedData.fileUrl,
            }),
          });
          const saveData = await saveRes.json();
          if (!saveRes.ok || !saveData.success) {
            throw new Error(saveData.message || 'Gagal menyimpan URL banner ke database.');
          }
          uploadedUrl = saveData.bannerUrl || signedData.fileUrl;
        }
      } catch (signedErr) {
        console.warn('[BANNER SIGNED UPLOAD FALLBACK]', signedErr?.message);
      }

      // Fallback: multipart upload via Next.js route
      if (!uploadedUrl) {
        setBannerProgress(55);
        const fd = new FormData();
        fd.append('eventId', targetEventId);
        fd.append('file', optimizedFile);
        const res = await fetch('/api/panitia/event/banner', {
          method: 'POST',
          credentials: 'include',
          body: fd,
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.message || 'Gagal mengunggah banner ke Supabase Storage.');
        }
        uploadedUrl = data.bannerUrl;
      }

      setBannerProgress(100);
      handleInputChange('bannerUrl', uploadedUrl);
      setBannerNotice({
        type: 'success',
        text: 'Banner berhasil diunggah ke Supabase Storage dan langsung aktif di Website Publik.',
      });
    } catch (err) {
      setBannerNotice({ type: 'error', text: err.message || 'Gagal mengunggah gambar banner.' });
    } finally {
      setBannerUploading(false);
      setTimeout(() => setBannerProgress(0), 600);
    }
  };

  // Upload Dokumen Petunjuk Teknis (Juknis) Resmi langsung ke Supabase Storage
  const uploadViaSignedUrl = (signedUrl, file) =>
    new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('PUT', signedUrl, true);
      xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
      xhr.upload.onprogress = (evt) => {
        if (evt.lengthComputable) {
          setJuknisProgress(Math.min(95, Math.round((evt.loaded / evt.total) * 90) + 5));
        }
      };
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) resolve(true);
        else reject(new Error(`Gagal unggah langsung (${xhr.status})`));
      };
      xhr.onerror = () => reject(new Error('Koneksi terputus saat mengunggah file Juknis.'));
      xhr.send(file);
    });

  const handleJuknisUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const maxBytes = 15 * 1024 * 1024;
    if (file.size > maxBytes) {
      setJuknisNotice({ type: 'error', text: 'Ukuran file Juknis maksimal 15 MB.' });
      return;
    }

    const targetEventId = currentEvent?.id || eventId;
    if (!targetEventId) return;

    setJuknisUploading(true);
    setJuknisProgress(8);
    setJuknisNotice(null);

    try {
      let savedUrl = null;
      let savedName = file.name;

      // Fast path: direct browser -> Supabase Storage signed upload
      try {
        const signedRes = await fetch('/api/panitia/event/juknis', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            action: 'signed-url',
            eventId: targetEventId,
            fileName: file.name,
          }),
        });
        const signedData = await signedRes.json();
        if (signedRes.ok && signedData.success && signedData.signedUrl && signedData.fileUrl) {
          await uploadViaSignedUrl(signedData.signedUrl, file);
          setJuknisProgress(96);

          const saveRes = await fetch('/api/panitia/event/juknis', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
              action: 'save',
              eventId: targetEventId,
              juknisUrl: signedData.fileUrl,
              juknisName: file.name,
            }),
          });
          const saveData = await saveRes.json();
          if (!saveRes.ok || !saveData.success) {
            throw new Error(saveData.message || 'Gagal menyimpan tautan Juknis.');
          }
          savedUrl = saveData.juknisUrl || signedData.fileUrl;
          savedName = saveData.juknisName || file.name;
        }
      } catch (signedErr) {
        console.warn('[JUKNIS SIGNED UPLOAD FALLBACK]', signedErr?.message);
      }

      // Fallback: multipart upload via Next.js route
      if (!savedUrl) {
        setJuknisProgress(45);
        const fd = new FormData();
        fd.append('eventId', targetEventId);
        fd.append('file', file);
        const res = await fetch('/api/panitia/event/juknis', {
          method: 'POST',
          credentials: 'include',
          body: fd,
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.message || 'Gagal mengunggah file Juknis.');
        }
        savedUrl = data.juknisUrl;
        savedName = data.juknisName || file.name;
      }

      setJuknisProgress(100);
      setJuknisUrl(savedUrl);
      setJuknisName(savedName);
      setJuknisNotice({
        type: 'success',
        text: `File Juknis "${savedName}" berhasil diunggah dan langsung bisa dibaca di Website Publik.`,
      });
    } catch (err) {
      setJuknisNotice({ type: 'error', text: err.message || 'Terjadi kesalahan saat mengunggah file Juknis.' });
    } finally {
      setJuknisUploading(false);
      setTimeout(() => setJuknisProgress(0), 600);
    }
  };

  const handleDeleteJuknis = async () => {
    const targetEventId = currentEvent?.id || eventId;
    if (!targetEventId || !juknisUrl) return;
    if (!window.confirm('Hapus file Juknis dari event ini? Pengunjung website tidak akan bisa membukanya sampai file baru diunggah.')) {
      return;
    }

    setJuknisUploading(true);
    setJuknisNotice(null);
    try {
      const res = await fetch(`/api/panitia/event/juknis?eventId=${encodeURIComponent(targetEventId)}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Gagal menghapus file Juknis.');
      }
      setJuknisUrl('');
      setJuknisName('');
      setJuknisNotice({ type: 'success', text: 'File Juknis berhasil dihapus.' });
    } catch (err) {
      setJuknisNotice({ type: 'error', text: err.message || 'Gagal menghapus file Juknis.' });
    } finally {
      setJuknisUploading(false);
    }
  };

  // Simpan Perubahan
  const handleSave = async () => {
    setSaveStatus('saving');
    try {
      // 1. Simpan ke local cache banner & stored public events
      if (formData.bannerUrl) {
        saveStoredBanner(currentEvent.id, formData.bannerUrl);
        if (currentEvent.slug) saveStoredBanner(currentEvent.slug, formData.bannerUrl);
        if (eventId) saveStoredBanner(eventId, formData.bannerUrl);
      }
      saveStoredPublicEvent(currentEvent.slug || currentEvent.id, formData);

      // 2. Simpan ke backend Supabase via API Panitia (termasuk Kuota & Batas Akhir Pendaftaran)
      const parsedQuota = parseQuotaNumber(formData.quota);
      const payload = {
        eventId: currentEvent.id,
        name: formData.title,
        description: formData.shortDesc,
        location: formData.location,
        eventDate: formData.date ? new Date(formData.date) : currentEvent.eventDate,
        bannerUrl: formData.bannerUrl,
        maxQuota: parsedQuota,
        registrationDeadline: formData.registrationDeadline ? formData.registrationDeadline : null,
      };

      if (onUpdateEvent) {
        await onUpdateEvent(payload);
      } else {
        await fetch('/api/panitia/event', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(payload),
        });
      }

      setSaveStatus('saved');
      setTimeout(() => setSaveStatus(null), 3500);
    } catch (err) {
      console.error('Error saving event details:', err);
      setSaveStatus('error');
    }
  };

  // Reset ke Default
  const handleReset = () => {
    const defaultEv = DEFAULT_PUBLIC_EVENTS.find((e) => e.id === currentEvent.id || e.slug === currentEvent.slug) || DEFAULT_PUBLIC_EVENTS[0];
    saveStoredBanner(currentEvent.id, DEFAULT_BANNER_FALLBACK);
    if (currentEvent.slug) saveStoredBanner(currentEvent.slug, DEFAULT_BANNER_FALLBACK);
    if (eventId) saveStoredBanner(eventId, DEFAULT_BANNER_FALLBACK);
    const resetQuota = parseQuotaNumber(defaultEv.maxQuota ?? defaultEv.quota);
    setFormData({
      title: defaultEv.title || defaultEv.name || '',
      category: defaultEv.category || 'SMA/SMK Sederajat',
      organizer: defaultEv.organizer || '',
      date: safeDateInputValue(defaultEv.date, ''),
      registrationDeadline: toDateInputValue(defaultEv.registrationDeadline),
      location: defaultEv.location || '',
      address: defaultEv.address || '',
      quota: resetQuota !== null ? String(resetQuota) : '',
      fee: defaultEv.fee || 'Rp 650.000 / Tim',
      status: defaultEv.status || 'REGISTRATION_OPEN',
      shortDesc: defaultEv.shortDesc || defaultEv.description || '',
      fullDesc: defaultEv.fullDesc || '',
      bannerUrl: DEFAULT_BANNER_FALLBACK,
      judges: defaultEv.judges || [],
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', fontFamily: 'var(--font-sans)' }}>
      {/* Top Banner Header & Notification */}
      <div
        className="kompas-mobile-pad"
        style={{
          backgroundColor: 'var(--pub-surface)',
          borderRadius: 'var(--pub-radius-card)',
          padding: '1.4rem 1.6rem',
          border: '1px solid var(--pub-line)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '1rem',
          boxShadow: 'var(--pub-shadow-card)',
        }}
      >
        <div style={{ flex: '1 1 260px', minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.3rem' }}>
            <span
              style={{
                backgroundColor: 'rgba(201, 75, 60, 0.1)',
                color: 'var(--pub-coral)',
                padding: '0.2rem 0.65rem',
                borderRadius: 'var(--pub-radius-pill)',
                fontSize: '0.72rem',
                fontWeight: 700,
                letterSpacing: '0.05em',
                fontFamily: 'var(--font-mono)',
              }}
            >
              PENGATURAN PUBLIK
            </span>
            <span style={{ fontSize: '0.8rem', color: 'var(--pub-muted)', fontFamily: 'var(--font-mono)', wordBreak: 'break-all' }}>
              {currentEvent.slug}
            </span>
          </div>
          <h2
            style={{
              fontFamily: 'var(--font-heading)',
              fontSize: '1.35rem',
              fontWeight: 800,
              color: 'var(--pub-ink)',
              margin: '0 0 0.25rem 0',
              lineHeight: 1.25,
            }}
          >
            Pengaturan Detail Lomba & Banner Card Publik
          </h2>
          <p style={{ fontSize: '0.84rem', color: 'var(--pub-muted)', margin: 0, lineHeight: 1.45 }}>
            Kelola banner publik, deskripsi lomba, dewan juri, dan live preview kartu event.
          </p>
        </div>

        {/* Action Buttons */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            flexWrap: 'wrap',
            maxWidth: '100%',
            justifyContent: 'flex-start',
          }}
        >
          <button
            type="button"
            onClick={handleReset}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.4rem',
              height: '38px',
              padding: '0 0.85rem',
              borderRadius: '10px',
              border: '1px solid var(--pub-line)',
              backgroundColor: '#FFFFFF',
              color: 'var(--pub-ink-soft)',
              fontSize: '0.8rem',
              fontWeight: 700,
              whiteSpace: 'nowrap',
              cursor: 'pointer',
            }}
            title="Reset ke nilai default"
          >
            <RotateCcw size={14} />
            <span>Reset</span>
          </button>

          <a
            href={`/event/${currentEvent.slug}`}
            target="_blank"
            rel="noreferrer"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.4rem',
              height: '38px',
              padding: '0 0.85rem',
              borderRadius: '10px',
              border: '1px solid var(--pub-line)',
              backgroundColor: 'var(--pub-canvas)',
              color: 'var(--pub-ink)',
              fontSize: '0.8rem',
              fontWeight: 700,
              textDecoration: 'none',
              whiteSpace: 'nowrap',
              cursor: 'pointer',
              boxSizing: 'border-box',
            }}
            title="Buka tampilan web publik di tab baru"
          >
            <ExternalLink size={14} />
            <span>Katalog Publik</span>
          </a>

          <button
            type="button"
            onClick={handleSave}
            disabled={saveStatus === 'saving'}
            className="pub-btn-coral"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.45rem',
              height: '38px',
              padding: '0 1.1rem',
              fontSize: '0.82rem',
              fontWeight: 700,
              whiteSpace: 'nowrap',
              flex: '1 1 auto',
              opacity: saveStatus === 'saving' ? 0.7 : 1,
            }}
          >
            <Save size={15} />
            <span>{saveStatus === 'saving' ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
          </button>
        </div>
      </div>

      {/* Save Success Banner */}
      {saveStatus === 'saved' && (
        <div
          style={{
            backgroundColor: 'var(--pub-teal-light)',
            color: 'var(--pub-teal)',
            padding: '0.85rem 1.25rem',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--pub-teal)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.65rem',
            fontSize: '0.875rem',
            fontWeight: 600,
          }}
        >
          <CheckCircle size={18} />
          <span>Pengaturan detail lomba dan banner publik berhasil disimpan! Perubahan telah aktif di halaman publik.</span>
        </div>
      )}

      {/* Main Split Layout: Left Form (58%) & Right Sticky Live Preview (42%) */}
      <div className="kompas-split-2col">
        {/* ================================================================ */}
        {/* LEFT COLUMN: PENGATURAN DETAIL LOMBA                             */}
        {/* ================================================================ */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          {/* 1. SEKSI BANNER CARD PUBLIK */}
          <div
            style={{
              backgroundColor: 'var(--pub-surface)',
              borderRadius: 'var(--pub-radius-card)',
              padding: '1.5rem',
              border: '1px solid var(--pub-line)',
              boxShadow: 'var(--pub-shadow-card)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <div
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '8px',
                    backgroundColor: 'rgba(201, 75, 60, 0.1)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--pub-coral)',
                  }}
                >
                  <ImageIcon size={17} />
                </div>
                <div>
                  <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.1rem', fontWeight: 800, color: 'var(--pub-ink)', margin: 0 }}>
                    Banner Card Web Publik
                  </h3>
                  <p style={{ fontSize: '0.8rem', color: 'var(--pub-muted)', margin: 0 }}>
                    Gambar banner utama yang dipajang di card katalog dan banner halaman lomba.
                  </p>
                </div>
              </div>
            </div>

            {/* Input URL Gambar & Upload */}
            <div>
              <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, color: 'var(--pub-ink)', marginBottom: '0.4rem' }}>
                URL Gambar Banner (Online / CDN):
              </label>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <input
                  type="text"
                  value={formData.bannerUrl}
                  onChange={(e) => handleInputChange('bannerUrl', e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  style={{
                    flex: '1 1 200px',
                    minWidth: 0,
                    padding: '0.6rem 0.85rem',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--pub-line)',
                    backgroundColor: 'var(--pub-canvas)',
                    fontSize: '0.85rem',
                    fontFamily: 'var(--font-mono)',
                    color: 'var(--pub-ink)',
                    outline: 'none',
                  }}
                />
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    padding: '0.6rem 0.9rem',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--pub-line)',
                    backgroundColor: 'var(--pub-surface)',
                    color: 'var(--pub-ink)',
                    fontSize: '0.8125rem',
                    fontWeight: 600,
                    cursor: bannerUploading ? 'wait' : 'pointer',
                    opacity: bannerUploading ? 0.65 : 1,
                    whiteSpace: 'nowrap',
                  }}
                  title="Upload gambar banner ke Supabase Storage"
                >
                  {bannerUploading ? <Loader2 size={14} className="spin" /> : <Upload size={14} />}
                  <span>{bannerUploading ? `Upload ${bannerProgress}%` : 'Upload File'}</span>
                  <input type="file" accept="image/*" onChange={handleFileUpload} disabled={bannerUploading} style={{ display: 'none' }} />
                </label>
              </div>

              {bannerUploading && bannerProgress > 0 && (
                <div style={{ marginTop: '0.6rem', height: '5px', backgroundColor: 'var(--pub-line)', borderRadius: '999px', overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${bannerProgress}%`, backgroundColor: 'var(--pub-coral)', transition: 'width 0.2s ease' }} />
                </div>
              )}

              {bannerNotice && (
                <div
                  style={{
                    marginTop: '0.65rem',
                    padding: '0.6rem 0.85rem',
                    borderRadius: '8px',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                    backgroundColor: bannerNotice.type === 'error' ? '#FEF2F2' : '#ECFDF5',
                    color: bannerNotice.type === 'error' ? '#B91C1C' : '#047857',
                    border: `1px solid ${bannerNotice.type === 'error' ? '#FECACA' : '#A7F3D0'}`,
                  }}
                >
                  {bannerNotice.type === 'error' ? <AlertCircle size={15} /> : <CheckCircle size={15} />}
                  <span>{bannerNotice.text}</span>
                </div>
              )}

              {/* Box Thumbnail Preview Instan */}
              {formData.bannerUrl && (
                <div
                  style={{
                    marginTop: '0.85rem',
                    display: 'flex',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '0.75rem 0.9rem',
                    padding: '0.75rem 0.9rem',
                    backgroundColor: 'var(--pub-canvas)',
                    borderRadius: '12px',
                    border: '1px solid var(--pub-line)',
                  }}
                >
                  <div
                    style={{
                      width: '96px',
                      height: '54px',
                      borderRadius: '8px',
                      overflow: 'hidden',
                      flexShrink: 0,
                      border: '1px solid var(--pub-line)',
                      backgroundColor: 'var(--pub-navy)',
                      position: 'relative',
                    }}
                  >
                    <img
                      src={formData.bannerUrl}
                      alt="Thumbnail Banner"
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      onError={(e) => {
                        e.currentTarget.src = DEFAULT_BANNER_FALLBACK;
                      }}
                    />
                  </div>
                  <div style={{ flex: '1 1 150px', minWidth: 0 }}>
                    <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--pub-ink)' }}>
                      Banner Terpasang
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--pub-muted)', marginTop: '0.12rem', lineHeight: 1.4 }}>
                      Aktif &amp; tampil pada live card preview.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleInputChange('bannerUrl', DEFAULT_BANNER_FALLBACK)}
                    style={{
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      color: 'var(--pub-coral)',
                      backgroundColor: '#FFFFFF',
                      border: '1px solid rgba(201, 75, 60, 0.28)',
                      cursor: 'pointer',
                      padding: '0.35rem 0.65rem',
                      borderRadius: '8px',
                      whiteSpace: 'nowrap',
                      flexShrink: 0,
                    }}
                    title="Kembalikan ke gambar default"
                  >
                    Reset Default
                  </button>
                </div>
              )}

              <div style={{ fontSize: '0.725rem', color: 'var(--pub-muted)', marginTop: '0.45rem' }}>
                Rekomendasi rasio aspek 16:9 atau lebar minimal 800px untuk ketajaman optimal pada card publik.
              </div>
            </div>
          </div>

          {/* 2. SEKSI DETAIL & DESKRIPSI LOMBA */}
          <div
            style={{
              backgroundColor: 'var(--pub-surface)',
              borderRadius: 'var(--pub-radius-card)',
              padding: '1.5rem',
              border: '1px solid var(--pub-line)',
              boxShadow: 'var(--pub-shadow-card)',
            }}
          >
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.1rem', fontWeight: 800, color: 'var(--pub-ink)', margin: '0 0 1rem 0' }}>
              Informasi & Deskripsi Lomba
            </h3>

            <div className="kompas-form-2col" style={{ marginBottom: '1rem' }}>
              {/* Nama Event */}
              <div className="kompas-span-2">
                <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, color: 'var(--pub-ink)', marginBottom: '0.35rem' }}>
                  Nama / Judul Kompetisi:
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => handleInputChange('title', e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.6rem 0.85rem',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--pub-line)',
                    backgroundColor: 'var(--pub-canvas)',
                    fontSize: '0.875rem',
                    color: 'var(--pub-ink)',
                    fontWeight: 600,
                    outline: 'none',
                  }}
                />
              </div>

              {/* Kategori Lomba */}
              <div>
                <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, color: 'var(--pub-ink)', marginBottom: '0.35rem' }}>
                  Tingkat / Kategori:
                </label>
                <select
                  value={formData.category}
                  onChange={(e) => handleInputChange('category', e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.6rem 0.85rem',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--pub-line)',
                    backgroundColor: 'var(--pub-canvas)',
                    fontSize: '0.85rem',
                    color: 'var(--pub-ink)',
                    outline: 'none',
                  }}
                >
                  <option value="SMA/SMK Sederajat">SMA/SMK Sederajat</option>
                  <option value="SMP & SMA/SMK Sederajat">SMP & SMA/SMK Sederajat</option>
                  <option value="SMP/MTs Sederajat">SMP/MTs Sederajat</option>
                  <option value="Purna Paskibra & Umum">Purna Paskibra & Umum</option>
                  <option value="Terbuka Nasional">Terbuka Nasional</option>
                </select>
              </div>

              {/* Status Pendaftaran */}
              <div>
                <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, color: 'var(--pub-ink)', marginBottom: '0.35rem' }}>
                  Status Pendaftaran:
                </label>
                <select
                  value={formData.status}
                  onChange={(e) => handleInputChange('status', e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.6rem 0.85rem',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--pub-line)',
                    backgroundColor: 'var(--pub-canvas)',
                    fontSize: '0.85rem',
                    color: 'var(--pub-ink)',
                    fontWeight: 600,
                    outline: 'none',
                  }}
                >
                  <option value="OPEN">🟢 OPEN (Pendaftaran Dibuka)</option>
                  <option value="SOON">🟡 SOON (Segera Dibuka)</option>
                  <option value="CLOSED">⚪ CLOSED (Selesai / Ditutup)</option>
                </select>
              </div>

              {/* Penyelenggara */}
              <div className="kompas-span-2">
                <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, color: 'var(--pub-ink)', marginBottom: '0.35rem' }}>
                  Lembaga Penyelenggara / Organizer:
                </label>
                <input
                  type="text"
                  value={formData.organizer}
                  onChange={(e) => handleInputChange('organizer', e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.6rem 0.85rem',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--pub-line)',
                    backgroundColor: 'var(--pub-canvas)',
                    fontSize: '0.85rem',
                    color: 'var(--pub-ink)',
                    outline: 'none',
                  }}
                />
              </div>

              {/* Tanggal Pelaksanaan */}
              <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    minHeight: '1.4rem',
                    fontSize: '0.8125rem',
                    fontWeight: 700,
                    color: 'var(--pub-ink)',
                    marginBottom: '0.35rem',
                  }}
                >
                  Tanggal Pelaksanaan (Hari H):
                </label>
                <input
                  type="date"
                  value={toDateInputValue(formData.date)}
                  onChange={(e) => handleInputChange('date', e.target.value)}
                  style={{
                    width: '100%',
                    minWidth: 0,
                    boxSizing: 'border-box',
                    padding: '0.6rem 0.85rem',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--pub-line)',
                    backgroundColor: 'var(--pub-canvas)',
                    fontSize: '0.85rem',
                    color: 'var(--pub-ink)',
                    outline: 'none',
                  }}
                />
                <div style={{ fontSize: '0.72rem', color: 'var(--pub-muted)', marginTop: '0.35rem', lineHeight: 1.4 }}>
                  Jadwal utama pelaksanaan kompetisi di venue.
                </div>
              </div>

              {/* Batas Akhir Pendaftaran */}
              <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    minHeight: '1.4rem',
                    fontSize: '0.8125rem',
                    fontWeight: 700,
                    color: 'var(--pub-ink)',
                    marginBottom: '0.35rem',
                  }}
                >
                  Batas Akhir Pendaftaran:
                </label>
                <input
                  type="date"
                  value={toDateInputValue(formData.registrationDeadline)}
                  onChange={(e) => handleInputChange('registrationDeadline', e.target.value)}
                  style={{
                    width: '100%',
                    minWidth: 0,
                    boxSizing: 'border-box',
                    padding: '0.6rem 0.85rem',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--pub-line)',
                    backgroundColor: 'var(--pub-canvas)',
                    fontSize: '0.85rem',
                    color: 'var(--pub-ink)',
                    outline: 'none',
                  }}
                />
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '0.35rem 0.6rem',
                    marginTop: '0.35rem',
                  }}
                >
                  <span style={{ fontSize: '0.72rem', color: 'var(--pub-muted)', lineHeight: 1.4, flex: '1 1 150px' }}>
                    Terbuka s/d pukul 23:59 WIB pada tanggal ini, lalu pendaftaran tim baru otomatis ditutup.
                  </span>
                  {formData.registrationDeadline && (
                    <button
                      type="button"
                      onClick={() => handleInputChange('registrationDeadline', '')}
                      style={{
                        backgroundColor: 'rgba(201, 75, 60, 0.08)',
                        border: '1px solid rgba(201, 75, 60, 0.25)',
                        borderRadius: '6px',
                        padding: '0.2rem 0.55rem',
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        color: 'var(--pub-coral)',
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                        flexShrink: 0,
                      }}
                    >
                      Hapus Batas
                    </button>
                  )}
                </div>
              </div>

              {/* Lokasi / Venue */}
              <div className="kompas-span-2">
                <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, color: 'var(--pub-ink)', marginBottom: '0.35rem' }}>
                  Lokasi / Venue Utama:
                </label>
                <input
                  type="text"
                  value={formData.location}
                  onChange={(e) => handleInputChange('location', e.target.value)}
                  placeholder="Contoh: GOR Remaja Jakarta Timur"
                  style={{
                    width: '100%',
                    padding: '0.6rem 0.85rem',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--pub-line)',
                    backgroundColor: 'var(--pub-canvas)',
                    fontSize: '0.85rem',
                    color: 'var(--pub-ink)',
                    outline: 'none',
                  }}
                />
              </div>

              {/* Kuota & Biaya */}
              <div>
                <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, color: 'var(--pub-ink)', marginBottom: '0.35rem' }}>
                  Kuota Maksimal Peserta (Tim):
                </label>
                <input
                  type="number"
                  min="0"
                  max="500"
                  value={formData.quota}
                  onChange={(e) => handleInputChange('quota', e.target.value.replace(/\D/g, ''))}
                  placeholder="Contoh: 35 (kosong/0 = tanpa batas)"
                  style={{
                    width: '100%',
                    padding: '0.6rem 0.85rem',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--pub-line)',
                    backgroundColor: 'var(--pub-canvas)',
                    fontSize: '0.85rem',
                    color: 'var(--pub-ink)',
                    outline: 'none',
                  }}
                />
                {(() => {
                  const regEval = evaluateEventRegistration({
                    ...currentEvent,
                    maxQuota: parseQuotaNumber(formData.quota),
                    registrationDeadline: formData.registrationDeadline || null,
                  });
                  return (
                    <div style={{ fontSize: '0.72rem', marginTop: '0.3rem', lineHeight: 1.4, color: regEval.isRegistrationClosed ? '#B45309' : 'var(--pub-muted)', fontWeight: regEval.isRegistrationClosed ? 700 : 500 }}>
                      {regEval.maxQuota !== null
                        ? `Terdaftar saat ini: ${regEval.registeredCount} / ${regEval.maxQuota} Tim · ${regEval.isQuotaFull ? 'Kuota penuh (otomatis terkunci).' : `Sisa ${regEval.remainingSlots} slot.`}`
                        : `Terdaftar saat ini: ${regEval.registeredCount} Tim (tanpa batas kuota).`}
                    </div>
                  );
                })()}
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, color: 'var(--pub-ink)', marginBottom: '0.35rem' }}>
                  Biaya Kontingen:
                </label>
                <input
                  type="text"
                  value={formData.fee}
                  onChange={(e) => handleInputChange('fee', e.target.value)}
                  placeholder="Contoh: Rp 650.000 / Tim"
                  style={{
                    width: '100%',
                    padding: '0.6rem 0.85rem',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--pub-line)',
                    backgroundColor: 'var(--pub-canvas)',
                    fontSize: '0.85rem',
                    color: 'var(--pub-ink)',
                    outline: 'none',
                  }}
                />
              </div>

              {/* Deskripsi Singkat untuk Card Publik */}
              <div className="kompas-span-2">
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                  <label style={{ fontSize: '0.8125rem', fontWeight: 700, color: 'var(--pub-ink)' }}>
                    Deskripsi Singkat (Tampil di Card Web Publik):
                  </label>
                  <span style={{ fontSize: '0.72rem', color: formData.shortDesc.length > 200 ? 'var(--pub-coral)' : 'var(--pub-muted)', fontFamily: 'var(--font-mono)' }}>
                    {formData.shortDesc.length}/220 Karakter
                  </span>
                </div>
                <textarea
                  rows={3}
                  value={formData.shortDesc}
                  onChange={(e) => handleInputChange('shortDesc', e.target.value)}
                  placeholder="Tuliskan ringkasan 2-3 kalimat menarik mengenai lomba ini untuk calon peserta..."
                  style={{
                    width: '100%',
                    padding: '0.6rem 0.85rem',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--pub-line)',
                    backgroundColor: 'var(--pub-canvas)',
                    fontSize: '0.85rem',
                    color: 'var(--pub-ink)',
                    lineHeight: 1.5,
                    resize: 'vertical',
                    outline: 'none',
                  }}
                />
              </div>

              {/* Deskripsi Lengkap Petunjuk Teknis */}
              <div className="kompas-span-2">
                <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, color: 'var(--pub-ink)', marginBottom: '0.35rem' }}>
                  Deskripsi Lengkap / Penjelasan Juknis (Halaman Detail):
                </label>
                <textarea
                  rows={4}
                  value={formData.fullDesc}
                  onChange={(e) => handleInputChange('fullDesc', e.target.value)}
                  placeholder="Jelaskan gambaran umum teknis lomba, piala bergilir, dan sistem penilaian..."
                  style={{
                    width: '100%',
                    padding: '0.6rem 0.85rem',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--pub-line)',
                    backgroundColor: 'var(--pub-canvas)',
                    fontSize: '0.85rem',
                    color: 'var(--pub-ink)',
                    lineHeight: 1.5,
                    resize: 'vertical',
                    outline: 'none',
                  }}
                />
              </div>
            </div>
          </div>

          {/* 3. SEKSI UPLOAD DOKUMEN PETUNJUK TEKNIS (JUKNIS) RESMI */}
          <div
            style={{
              backgroundColor: 'var(--pub-surface)',
              borderRadius: 'var(--pub-radius-card)',
              padding: '1.5rem',
              border: '1px solid var(--pub-line)',
              boxShadow: 'var(--pub-shadow-card)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
              <div>
                <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.1rem', fontWeight: 800, color: 'var(--pub-ink)', margin: 0 }}>
                  Dokumen Petunjuk Teknis (Juknis) Resmi
                </h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--pub-muted)', margin: '0.2rem 0 0 0', lineHeight: 1.5 }}>
                  Unggah file Juknis lomba (PDF, DOCX, atau gambar). Pengunjung website publik dapat langsung membaca file Juknis ini tanpa harus mengunduh.
                </p>
              </div>

              {juknisUrl && (
                <span
                  style={{
                    backgroundColor: 'var(--pub-teal-light)',
                    color: 'var(--pub-teal)',
                    padding: '0.25rem 0.65rem',
                    borderRadius: 'var(--pub-radius-pill)',
                    fontSize: '0.7rem',
                    fontWeight: 700,
                  }}
                >
                  TERPUBLIKASI DI WEB
                </span>
              )}
            </div>

            {juknisNotice && (
              <div
                style={{
                  marginBottom: '1rem',
                  padding: '0.75rem 1rem',
                  borderRadius: '10px',
                  fontSize: '0.8125rem',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  backgroundColor: juknisNotice.type === 'error' ? '#FEF2F2' : '#ECFDF5',
                  color: juknisNotice.type === 'error' ? '#B91C1C' : '#047857',
                  border: `1px solid ${juknisNotice.type === 'error' ? '#FECACA' : '#A7F3D0'}`,
                }}
              >
                {juknisNotice.type === 'error' ? <AlertCircle size={16} /> : <CheckCircle size={16} />}
                <span>{juknisNotice.text}</span>
              </div>
            )}

            {juknisUrl ? (
              <div
                style={{
                  padding: '1rem 1.15rem',
                  borderRadius: '12px',
                  backgroundColor: 'var(--pub-canvas)',
                  border: '1px solid var(--pub-line)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '1rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', minWidth: 0, flex: '1 1 220px' }}>
                  <div
                    style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '10px',
                      backgroundColor: 'rgba(201, 75, 60, 0.12)',
                      color: 'var(--pub-coral)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <FileText size={20} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: '0.875rem',
                        fontWeight: 700,
                        color: 'var(--pub-ink)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {juknisName || 'Petunjuk Teknis (Juknis) Resmi'}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--pub-muted)', marginTop: '0.15rem' }}>
                      Tampil langsung di halaman detail event website utama
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => setPreviewJuknisOpen(true)}
                    className="pub-btn-coral"
                    style={{ fontSize: '0.78rem', padding: '0.45rem 0.9rem' }}
                  >
                    <Eye size={14} />
                    <span>Lihat Juknis</span>
                  </button>

                  <label
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      padding: '0.45rem 0.85rem',
                      borderRadius: 'var(--pub-radius-pill)',
                      border: '1px solid var(--pub-line)',
                      backgroundColor: '#FFFFFF',
                      color: 'var(--pub-ink)',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      cursor: juknisUploading ? 'not-allowed' : 'pointer',
                      opacity: juknisUploading ? 0.6 : 1,
                    }}
                  >
                    {juknisUploading ? <Loader2 size={14} className="spin" /> : <Upload size={14} />}
                    <span>{juknisUploading ? `${juknisProgress}%` : 'Ganti File'}</span>
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp"
                      onChange={handleJuknisUpload}
                      disabled={juknisUploading}
                      style={{ display: 'none' }}
                    />
                  </label>

                  <button
                    type="button"
                    onClick={handleDeleteJuknis}
                    disabled={juknisUploading}
                    style={{
                      backgroundColor: 'transparent',
                      border: '1px solid #FECACA',
                      color: '#DC2626',
                      cursor: juknisUploading ? 'not-allowed' : 'pointer',
                      padding: '0.45rem',
                      borderRadius: '8px',
                      display: 'flex',
                      alignItems: 'center',
                    }}
                    title="Hapus File Juknis"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ) : (
              <label
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.6rem',
                  padding: '2rem 1.5rem',
                  borderRadius: '14px',
                  border: '1.5px dashed var(--pub-line)',
                  backgroundColor: 'var(--pub-canvas)',
                  cursor: juknisUploading ? 'wait' : 'pointer',
                  textAlign: 'center',
                  transition: 'border-color 0.2s ease',
                }}
              >
                <div
                  style={{
                    width: '46px',
                    height: '46px',
                    borderRadius: '12px',
                    backgroundColor: 'rgba(201, 75, 60, 0.1)',
                    color: 'var(--pub-coral)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {juknisUploading ? <Loader2 size={22} className="spin" /> : <Upload size={22} />}
                </div>
                <div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--pub-ink)' }}>
                    {juknisUploading ? `Mengunggah File Juknis... (${juknisProgress}%)` : 'Klik untuk Upload File Juknis Resmi'}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--pub-muted)', marginTop: '0.2rem' }}>
                    Mendukung PDF, DOC, DOCX, JPG, atau PNG (maksimal 15 MB)
                  </div>
                </div>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp"
                  onChange={handleJuknisUpload}
                  disabled={juknisUploading}
                  style={{ display: 'none' }}
                />
              </label>
            )}

            {juknisUploading && juknisProgress > 0 && (
              <div style={{ marginTop: '0.75rem', height: '6px', backgroundColor: 'var(--pub-line)', borderRadius: '999px', overflow: 'hidden' }}>
                <div
                  style={{
                    height: '100%',
                    width: `${juknisProgress}%`,
                    backgroundColor: 'var(--pub-coral)',
                    transition: 'width 0.2s ease',
                  }}
                />
              </div>
            )}
          </div>

          <DocumentPreviewModal
            isOpen={previewJuknisOpen}
            onClose={() => setPreviewJuknisOpen(false)}
            url={juknisUrl}
            fileName={juknisName || 'Petunjuk Teknis (Juknis) Resmi'}
            title={`Petunjuk Teknis — ${formData.title || currentEvent?.name || 'Event'}`}
          />
        </div>

        {/* ================================================================ */}
        {/* RIGHT COLUMN: STICKY REAL-TIME PUBLIC CARD PREVIEW               */}
        {/* ================================================================ */}
        <div className="kompas-sticky-col" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          
          {/* Preview Header & Controls */}
          <div
            style={{
              backgroundColor: 'var(--pub-navy)',
              color: '#FFFFFF',
              borderRadius: 'var(--radius-lg)',
              padding: '0.85rem 1.25rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span
                style={{
                  width: '9px',
                  height: '9px',
                  borderRadius: '50%',
                  backgroundColor: '#10B981',
                  boxShadow: '0 0 10px #10B981',
                }}
              />
              <span style={{ fontSize: '0.8125rem', fontWeight: 700, letterSpacing: '0.04em', fontFamily: 'var(--font-heading)' }}>
                LIVE PREVIEW WEB PUBLIK
              </span>
            </div>

            <span style={{ fontSize: '0.72rem', color: '#94A3B8', fontFamily: 'var(--font-mono)' }}>
              Real-time Sync
            </span>
          </div>

          {/* CARD PREVIEW CONTAINER (EXACT MATCH TO PUBLIC CATALOG CARD - IMAGE 2) */}
          <div
            className="pub-card"
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '24px',
              border: '1px solid var(--pub-line)',
              padding: '1.5rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '1.25rem',
              boxShadow: '0 8px 30px -4px rgba(23, 32, 51, 0.12)',
              transition: 'all 0.2s ease',
            }}
          >
            {/* 1. Header Board Tag */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span
                className="pub-mono"
                style={{
                  fontSize: '0.8125rem',
                  fontWeight: 800,
                  color: 'var(--pub-coral)',
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                }}
              >
                EVENT BOARD / 01
              </span>
            </div>

            {/* 2. Banner Inner Container with Title & Category */}
            <div
              style={{
                borderRadius: '16px',
                height: '175px',
                position: 'relative',
                overflow: 'hidden',
                backgroundColor: 'var(--pub-navy)',
                padding: '1.35rem 1.5rem',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              {formData.bannerUrl && (
                <img
                  src={formData.bannerUrl}
                  alt={formData.title}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    display: 'block',
                  }}
                  onError={(e) => {
                    e.currentTarget.src = DEFAULT_BANNER_FALLBACK;
                  }}
                />
              )}

              {/* Gradient overlay for text legibility while keeping banner crisp and visible */}
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'linear-gradient(180deg, rgba(23, 32, 51, 0.2) 0%, rgba(23, 32, 51, 0.78) 100%)',
                  pointerEvents: 'none',
                }}
              />

              {/* Category Top Label inside Banner */}
              <div style={{ position: 'relative', zIndex: 1 }}>
                <span
                  className="pub-mono"
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    color: 'rgba(255, 255, 255, 0.92)',
                    letterSpacing: '0.1em',
                    textTransform: 'uppercase',
                    textShadow: '0 1px 3px rgba(0, 0, 0, 0.4)',
                  }}
                >
                  {formData.category ? formData.category.toUpperCase() : 'KOMPETISI PASKIBRA'}
                </span>
              </div>

              {/* Large Bold Event Title inside Banner */}
              <div style={{ position: 'relative', zIndex: 1 }}>
                <h2
                  className="pub-heading"
                  style={{
                    fontSize: '1.45rem',
                    fontWeight: 800,
                    color: '#FFFFFF',
                    lineHeight: 1.25,
                    margin: 0,
                    textShadow: '0 2px 8px rgba(0, 0, 0, 0.5)',
                  }}
                >
                  {formData.title || 'Judul Lomba Paskibra'}
                </h2>
              </div>
            </div>

            {/* 3. Information Section (Hanya Nama Event [di banner], Tanggal, dan Oleh) */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '1rem',
                padding: '0.25rem 0.25rem',
              }}
            >
              {/* Tanggal Event */}
              <div>
                <div
                  className="pub-mono"
                  style={{
                    fontSize: '0.6875rem',
                    fontWeight: 700,
                    color: 'var(--pub-muted)',
                    letterSpacing: '0.1em',
                    textTransform: 'uppercase',
                    marginBottom: '0.3rem',
                  }}
                >
                  TANGGAL
                </div>
                <div
                  style={{
                    fontFamily: 'var(--font-heading)',
                    fontSize: '1.05rem',
                    fontWeight: 800,
                    color: 'var(--pub-ink)',
                    lineHeight: 1.3,
                  }}
                >
                  {formData.date || 'TBA'}
                </div>
              </div>

              {/* Oleh / Penyelenggara */}
              <div>
                <div
                  className="pub-mono"
                  style={{
                    fontSize: '0.6875rem',
                    fontWeight: 700,
                    color: 'var(--pub-muted)',
                    letterSpacing: '0.1em',
                    textTransform: 'uppercase',
                    marginBottom: '0.3rem',
                  }}
                >
                  PENYELENGGARA
                </div>
                <div
                  style={{
                    fontFamily: 'var(--font-heading)',
                    fontSize: '0.95rem',
                    fontWeight: 700,
                    color: 'var(--pub-ink)',
                    lineHeight: 1.3,
                  }}
                >
                  {formData.organizer || 'Panitia Pelaksana'}
                </div>
              </div>
            </div>

            {/* 4. Bottom Divider + Link Info + Circular Arrow Button */}
            <div
              style={{
                borderTop: '1px solid var(--pub-line-subtle)',
                paddingTop: '1rem',
                marginTop: '0.25rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '0.75rem',
              }}
            >
              <div
                style={{
                  fontSize: '0.85rem',
                  fontWeight: 500,
                  color: 'var(--pub-muted)',
                  flex: '1 1 170px',
                  lineHeight: 1.4,
                }}
              >
                {parseQuotaNumber(formData.quota)
                  ? `Kuota: ${parseQuotaNumber(formData.quota)} Tim${formData.registrationDeadline ? ` · Tutup ${formatDeadlineShort(formData.registrationDeadline)}` : ''}`
                  : formData.registrationDeadline
                    ? `Pendaftaran tutup ${formatDeadlineShort(formData.registrationDeadline)}`
                    : 'Lihat Detail & Juknis'}
              </div>

              <div
                style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--pub-navy)',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 2px 8px rgba(15, 23, 42, 0.18)',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  flexShrink: 0,
                }}
              >
                <ArrowUpRight size={20} />
              </div>
            </div>
          </div>

          {/* Hint info callout */}
          <div
            style={{
              padding: '0.85rem 1rem',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'rgba(31, 138, 120, 0.08)',
              border: '1px solid rgba(31, 138, 120, 0.2)',
              color: 'var(--pub-teal)',
              fontSize: '0.78rem',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '0.6rem',
              lineHeight: 1.5,
            }}
          >
            <CheckCircle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              <strong>Pratinjau Akurat:</strong> Tampilan di atas adalah representasi visual 1:1 bagaimana pengunjung dan kontingen sekolah melihat event Anda di katalog resmi KOMPAS.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
