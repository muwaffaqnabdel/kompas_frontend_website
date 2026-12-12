import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Award,
  Filter,
  CheckCircle,
  Clock,
  Lock,
  Unlock,
  Play,
  RotateCcw,
  Sparkles,
  Users,
  Eye,
  UserCheck,
  AlertTriangle,
  ChevronRight,
  ShieldAlert,
  KeyRound,
  LogOut,
  Loader2,
  Calendar,
  Radio,
  X,
  WifiOff,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import JuriStepScoring from './juri/JuriStepScoring';
import JuriVoiceNoteStep from './juri/JuriVoiceNoteStep';
import { SessionCardSkeleton, TableRowsSkeleton } from '../common/Skeleton';
import {
  clearScoreDraft,
  getDraftParticipantIds,
  getOfflineScoreQueue,
  enqueueOfflineScore,
  removeOfflineScore,
  savePendingVoiceAudio,
  getPendingVoiceAudios,
  removePendingVoiceAudio,
  isLikelyNetworkError,
} from '../../utils/juriOfflineStore';

// 10 Aba-Aba Baku Standar LKBB Paskibra dengan opsi nilai 8-22 (sesuai gambar user)
export const DEFAULT_ABA_ABA_LIST = [
  {
    id: 'aba-1',
    orderIndex: 1,
    name: '01. Sikap Sempurna & Kerapihan Saf',
    desc: 'Tumit merapat, sudut kaki 45 derajat, dada membusung tegap, pandangan lurus.',
    options: [8, 10, 12, 14, 16, 18, 20, 22],
  },
  {
    id: 'aba-2',
    orderIndex: 2,
    name: '02. Penghormatan Umum / Pembina',
    desc: 'Sudut tangan 15 derajat, telapak lurus, ujung jari manis tepat di pelipis atau sudut pet.',
    options: [8, 10, 12, 14, 16, 18, 20, 22],
  },
  {
    id: 'aba-3',
    orderIndex: 3,
    name: '03. Lencang Kanan & Setengah Lengan',
    desc: 'Kelurusan saf, ketepatan jarak kepalan tangan di pinggang kawan, pandangan menengok 45° serempak.',
    options: [8, 10, 12, 14, 16, 18, 20, 22],
  },
  {
    id: 'aba-4',
    orderIndex: 4,
    name: '04. Berhitung Saf & Banjar',
    desc: 'Kenyaringan suara angka, kesigapan menoleh serentak, kesigapan saf terdepan dan banjar kanan.',
    options: [8, 10, 12, 14, 16, 18, 20, 22],
  },
  {
    id: 'aba-5',
    orderIndex: 5,
    name: '05. Hadap Kanan & Hadap Kiri',
    desc: 'Poros tumit kokoh, ketepatan sudut putar 90 derajat, hentakan penutup kaki tegas tanpa goyang.',
    options: [8, 10, 12, 14, 16, 18, 20, 22],
  },
  {
    id: 'aba-6',
    orderIndex: 6,
    name: '06. Hadap Serong Kanan & Serong Kiri',
    desc: 'Ketepatan sudut 45 derajat, kestabilan badan tegak, kerapihan tangan tetap lurus menempel paha.',
    options: [8, 10, 12, 14, 16, 18, 20, 22],
  },
  {
    id: 'aba-7',
    orderIndex: 7,
    name: '07. Balik Kanan & Kerapihan Kaki',
    desc: 'Putaran 180 derajat sempurna melalui kanan, keseimbangan tubuh pasukan, keseragaman penutupan tumit.',
    options: [8, 10, 12, 14, 16, 18, 20, 22],
  },
  {
    id: 'aba-8',
    orderIndex: 8,
    name: '08. Jalan di Tempat',
    desc: 'Paha terangkat rata-rata air (90 derajat), ujung kaki condong ke bawah, tempo ketukan seragam.',
    options: [8, 10, 12, 14, 16, 18, 20, 22],
  },
  {
    id: 'aba-9',
    orderIndex: 9,
    name: '09. Langkah Tegap & Hormat Kanan',
    desc: 'Tempo langkah 120 bpm, panjang langkah 65cm, ayunan tangan depan 90° dan belakang 30°, hentakan berwibawa.',
    options: [8, 10, 12, 14, 16, 18, 20, 22],
  },
  {
    id: 'aba-10',
    orderIndex: 10,
    name: '10. Langkah Biasa ke Langkah Perlahan',
    desc: 'Harmonisasi transisi ketukan langkah lambat, kelurusan banjar saat tempo diperlambat.',
    options: [8, 10, 12, 14, 16, 18, 20, 22],
  },
];

export default function JuriView() {
  const { user, activeEvent, loading: authLoading, refreshSession, logout } = useAuth();
  const navigate = useNavigate();

  // State Sesi & Otorisasi Dewan Juri (Integrasi #1: /api/juri/session + AuthContext)
  const [selectedEventId, setSelectedEventId] = useState('');
  const [juriSession, setJuriSession] = useState(null);
  const [sessionState, setSessionState] = useState('LOADING'); // 'LOADING' | 'AUTHENTICATED' | 'UNAUTHENTICATED' | 'FORBIDDEN'
  const [sessionError, setSessionError] = useState('');

  // State Form Verifikasi PIN Tablet Juri
  const [availableEvents, setAvailableEvents] = useState([]);
  const [pinEventId, setPinEventId] = useState('evt-lkbb-2026');
  const [pinInput, setPinInput] = useState('');
  const [pinSubmitting, setPinSubmitting] = useState(false);
  const [pinError, setPinError] = useState('');

  const activeJudge = juriSession?.judge || null;
  const activeJuriEvent = juriSession?.event || null;
  const assignedJuriEvents = juriSession?.assignedEvents || [];

  // Sinkronisasi sesi Dewan Juri dari backend (/api/juri/session)
  useEffect(() => {
    if (authLoading) return;

    let cancelled = false;

    const verifyJuriSession = async () => {
      setSessionState('LOADING');
      setSessionError('');

      const userJuriEventId =
        selectedEventId ||
        (activeEvent?.role === 'JURI' ? activeEvent.eventId : null) ||
        user?.assignedEvents?.find((e) => e.role === 'JURI')?.eventId ||
        '';

      const query = userJuriEventId
        ? `?eventId=${encodeURIComponent(userJuriEventId)}`
        : '';

      try {
        const res = await fetch(`/api/juri/session${query}`, {
          credentials: 'include',
        });
        const data = await res.json();

        if (cancelled) return;

        if (res.ok && data.success && data.judge) {
          setJuriSession({
            judge: data.judge,
            event: data.event,
            assignedEvents: data.assignedEvents || [],
            isSuperAdmin: Boolean(data.isSuperAdmin),
          });
          setSessionState('AUTHENTICATED');
          setSessionError('');
        } else if (res.status === 403) {
          setJuriSession(null);
          setSessionState('FORBIDDEN');
          setSessionError(
            data.message || 'Akun Anda belum memiliki penugasan aktif sebagai Dewan Juri.'
          );
        } else {
          setJuriSession(null);
          setSessionState('UNAUTHENTICATED');
          setSessionError(
            data.message || 'Silakan login sebagai Dewan Juri atau masukkan PIN Juri.'
          );
        }
      } catch (err) {
        if (cancelled) return;
        console.error('Failed to verify juri session:', err);
        setJuriSession(null);
        setSessionState('UNAUTHENTICATED');
        setSessionError('Gagal terhubung ke server untuk memverifikasi sesi Dewan Juri.');
      }
    };

    verifyJuriSession();

    return () => {
      cancelled = true;
    };
  }, [authLoading, user?.id, activeEvent?.eventId, selectedEventId]);

  // Muat daftar event lomba untuk pilihan verifikasi PIN saat belum terautentikasi
  useEffect(() => {
    if (sessionState !== 'UNAUTHENTICATED' && sessionState !== 'FORBIDDEN') return;

    let cancelled = false;
    const loadEvents = async () => {
      try {
        const res = await fetch('/api/events');
        const data = await res.json();
        if (!cancelled && data.success && Array.isArray(data.events) && data.events.length > 0) {
          setAvailableEvents(data.events);
          setPinEventId((prev) =>
            data.events.some((ev) => ev.id === prev || ev.slug === prev)
              ? prev
              : data.events[0].id
          );
        }
      } catch (err) {
        console.warn('Failed to fetch events for PIN login:', err);
      }
    };

    loadEvents();
    return () => {
      cancelled = true;
    };
  }, [sessionState]);

  const handlePinLogin = async (e) => {
    e.preventDefault();
    setPinError('');

    const cleanPin = pinInput.replace(/\D/g, '').trim();
    if (!/^\d{4}$/.test(cleanPin)) {
      setPinError('PIN Dewan Juri wajib terdiri dari tepat 4 digit angka.');
      return;
    }

    setPinSubmitting(true);
    try {
      const res = await fetch('/api/juri/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          eventId: pinEventId || 'evt-lkbb-2026',
          pin: cleanPin,
        }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setPinError(data.message || 'PIN Dewan Juri tidak valid.');
        return;
      }

      setJuriSession({
        judge: data.judge,
        event: data.event,
        assignedEvents: [
          {
            eventId: data.event?.id || pinEventId,
            eventName: data.event?.name || 'Event Lomba',
            eventSlug: data.event?.slug || '',
            eventStatus: data.event?.status || '',
            role: 'JURI',
          },
        ],
        isSuperAdmin: false,
      });
      setSelectedEventId(data.event?.id || pinEventId);
      setSessionState('AUTHENTICATED');
      setSessionError('');
      setPinInput('');
      showToast(`✓ Sesi Dewan Juri aktif: ${data.judge.name}`);

      // Sinkronkan AuthContext agar Topbar & sesi global ikut terbarui
      await refreshSession();
    } catch (err) {
      setPinError('Terjadi kesalahan saat memverifikasi PIN ke server.');
    } finally {
      setPinSubmitting(false);
    }
  };

  const handleEndJuriSession = async () => {
    try {
      await fetch('/api/juri/session', {
        method: 'DELETE',
        credentials: 'include',
      });
    } finally {
      setJuriSession(null);
      setSelectedEventId('');
      setSessionState('UNAUTHENTICATED');
      setViewStep('LIST');
      setSelectedTeam(null);
      await logout();
      navigate('/login', { replace: true });
      window.location.replace('/login');
    }
  };

  // State Utama Alur Juri:
  // 'LIST' (Tampilan Awal Daftar Peserta + Filter Jenjang)
  // 'SCORING' (Step-by-Step Per Aba-Aba)
  // 'VOICE_FEEDBACK' (AI Voice Note Feedback & Submit Final)
  const [viewStep, setViewStep] = useState('LIST');

  // Filter Kategori Jenjang (Dinamis dari data peserta event di backend)
  const [selectedLevel, setSelectedLevel] = useState('ALL');
  const [availableCategories, setAvailableCategories] = useState([]);

  // Data Peserta riil dari Backend (Integrasi #2 + #4 Live Polling 3d: GET /api/juri/participants)
  const [participants, setParticipants] = useState([]);
  const [participantsLoading, setParticipantsLoading] = useState(false);
  const [participantsError, setParticipantsError] = useState('');
  const [isDp4ScoringOpen, setIsDp4ScoringOpen] = useState(false);
  const [stageDpOrder, setStageDpOrder] = useState(4);
  const [lastLiveSync, setLastLiveSync] = useState('');

  const fetchJuriParticipants = async (targetEventId, { showRefreshToast = false, silent = false } = {}) => {
    if (!targetEventId) return;
    if (!silent) {
      setParticipantsLoading(true);
      setParticipantsError('');
    }
    try {
      const res = await fetch(
        `/api/juri/participants?eventId=${encodeURIComponent(targetEventId)}`,
        { credentials: 'include' }
      );
      const data = await res.json();

      if (!res.ok || !data.success) {
        if (!silent) {
          setParticipants([]);
          setAvailableCategories([]);
          setParticipantsError(data.message || 'Gagal memuat daftar peserta event.');
        }
        return;
      }

      setParticipants(Array.isArray(data.participants) ? data.participants : []);
      setAvailableCategories(Array.isArray(data.categories) ? data.categories : []);
      setIsDp4ScoringOpen(Boolean(data.dp4ScoringOpen));
      if (data.stageDpOrder) {
        setStageDpOrder(Number(data.stageDpOrder) || 4);
      }
      setLastLiveSync(new Date().toLocaleTimeString('id-ID') + ' WIB');
      if (showRefreshToast) {
        showToast(`✓ Daftar peserta & posisi DP diperbarui (${data.total ?? 0} pasukan).`);
      }
    } catch (err) {
      console.error('Failed to fetch juri participants:', err);
      if (!silent) {
        setParticipants([]);
        setAvailableCategories([]);
        setParticipantsError('Gagal terhubung ke server saat memuat daftar peserta.');
      }
    } finally {
      if (!silent) {
        setParticipantsLoading(false);
      }
    }
  };

  // Data Kriteria / Aba-Aba Penilaian Dinamis sesuai Kategori Juri (Integrasi #3: GET /api/juri/criteria)
  const [juriCriteria, setJuriCriteria] = useState([]);
  const [assignedCategories, setAssignedCategories] = useState([]);
  const [isRubricLocked, setIsRubricLocked] = useState(false);
  const [criteriaLoading, setCriteriaLoading] = useState(false);
  const [criteriaError, setCriteriaError] = useState('');

  const fetchJuriCriteria = async (targetEventId) => {
    if (!targetEventId) return;
    setCriteriaLoading(true);
    setCriteriaError('');
    try {
      const res = await fetch(
        `/api/juri/criteria?eventId=${encodeURIComponent(targetEventId)}`,
        { credentials: 'include' }
      );
      const data = await res.json();

      if (!res.ok || !data.success) {
        setJuriCriteria([]);
        setCriteriaError(data.message || 'Gagal memuat kriteria penilaian Dewan Juri.');
        return;
      }

      setJuriCriteria(Array.isArray(data.criteria) ? data.criteria : []);
      setAssignedCategories(Array.isArray(data.assignedCategories) ? data.assignedCategories : []);
      setIsRubricLocked(Boolean(data.scoringLocked));
    } catch (err) {
      console.error('Failed to fetch juri criteria:', err);
      setJuriCriteria([]);
      setCriteriaError('Gagal terhubung ke server saat memuat rubrik penilaian.');
    } finally {
      setCriteriaLoading(false);
    }
  };

  useEffect(() => {
    if (sessionState !== 'AUTHENTICATED' || !activeJuriEvent?.id) {
      setParticipants([]);
      setAvailableCategories([]);
      setJuriCriteria([]);
      setAssignedCategories([]);
      setIsDp4ScoringOpen(false);
      setStageDpOrder(4);
      return;
    }
    setSelectedLevel('ALL');
    fetchJuriParticipants(activeJuriEvent.id);
    fetchJuriCriteria(activeJuriEvent.id);
  }, [sessionState, activeJuriEvent?.id, activeJudge?.userId]);

  // Polling ringan tiap 3 detik dari database untuk sinkronisasi Pos DP 04 ↔ Tablet Juri lintas perangkat
  useEffect(() => {
    if (sessionState !== 'AUTHENTICATED' || !activeJuriEvent?.id || viewStep !== 'LIST') {
      return;
    }
    const intervalId = setInterval(() => {
      fetchJuriParticipants(activeJuriEvent.id, { silent: true });
    }, 3000);
    return () => clearInterval(intervalId);
  }, [sessionState, activeJuriEvent?.id, viewStep]);

  // Pasukan yang sedang aktif dinilai saat ini
  const [selectedTeam, setSelectedTeam] = useState(null);

  // Pasukan yang sedang dilihat rincian nilainya dalam mode Read-Only (Terkunci)
  const [viewingTeam, setViewingTeam] = useState(null);

  // Nilai sementara aba-aba untuk pasukan yang dipilih
  const [currentScores, setCurrentScores] = useState({});

  // Audio rekaman evaluasi yang ditangkap sejak JuriStepScoring (opsional)
  const [capturedAudio, setCapturedAudio] = useState(null);

  // Status submit skor ke database (POST /api/scores/submit)
  const [isSubmittingScores, setIsSubmittingScores] = useState(false);
  const [scoreSubmitError, setScoreSubmitError] = useState('');

  // Status Offline-Resilient Queue & Auto-Sync (Khusus ketahanan sinyal di GOR / Lapangan)
  const [offlineQueue, setOfflineQueue] = useState([]);
  const [pendingVoiceCount, setPendingVoiceCount] = useState(0);
  const [isSyncingOffline, setIsSyncingOffline] = useState(false);
  const [isDeviceOffline, setIsDeviceOffline] = useState(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  // Toast pemberitahuan ringkas
  const [toastMessage, setToastMessage] = useState('');

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage('');
    }, 4500);
  };

  const refreshOfflineState = async (eventIdOverride = null) => {
    const evId = eventIdOverride || activeJuriEvent?.id || null;
    if (!evId) {
      setOfflineQueue([]);
      setPendingVoiceCount(0);
      return { scoreItems: [], audioItems: [] };
    }
    const scoreItems = getOfflineScoreQueue(evId);
    const audioItems = await getPendingVoiceAudios(evId);
    setOfflineQueue(scoreItems);
    setPendingVoiceCount(audioItems.length);
    return { scoreItems, audioItems };
  };

  const syncOfflinePendingItems = async ({ silent = false } = {}) => {
    const evId = activeJuriEvent?.id;
    if (!evId || isSyncingOffline) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      if (!silent) showToast('⚠️ Perangkat masih offline. Sinkronisasi akan berjalan otomatis saat sinyal kembali.');
      return;
    }

    const scoreItems = getOfflineScoreQueue(evId);
    const audioItems = await getPendingVoiceAudios(evId);
    if (scoreItems.length === 0 && audioItems.length === 0) return;

    setIsSyncingOffline(true);
    let syncedScores = 0;
    let syncedAudios = 0;

    try {
      for (const item of scoreItems) {
        try {
          const res = await fetch('/api/scores/submit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
              eventId: item.eventId,
              participantId: item.participantId,
              scores: item.scores,
            }),
          });
          const data = await res.json().catch(() => ({}));
          if ((res.ok && data.success) || res.status === 409) {
            removeOfflineScore(item.eventId, item.participantId);
            syncedScores += 1;
          }
        } catch (err) {
          if (isLikelyNetworkError(err)) break;
        }
      }

      for (const rec of audioItems) {
        try {
          const fd = new FormData();
          const mime = rec.mimeType || 'audio/webm';
          const ext = mime.includes('ogg') ? 'ogg' : mime.includes('mp4') ? 'm4a' : 'webm';
          fd.append('file', rec.blob, `juri-voice.${ext}`);
          fd.append('eventId', rec.eventId);
          fd.append('participantId', rec.participantId);
          fd.append('teamName', rec.teamName || '');
          fd.append('schoolName', rec.schoolName || '');
          fd.append('judgeCategory', rec.judgeCategory || '');
          fd.append('autoSend', 'true');
          if (Array.isArray(rec.markers) && rec.markers.length > 0) {
            fd.append('abaAbaMarkers', JSON.stringify(rec.markers));
          }
          if (Array.isArray(rec.abaAbaNames) && rec.abaAbaNames.length > 0) {
            fd.append('abaAbaNames', JSON.stringify(rec.abaAbaNames));
          }
          const res = await fetch('/api/ai/voice-feedback', {
            method: 'POST',
            credentials: 'include',
            body: fd,
          });
          const data = await res.json().catch(() => ({}));
          if (res.ok && data.success) {
            await removePendingVoiceAudio(rec.eventId, rec.participantId);
            syncedAudios += 1;
          }
        } catch (err) {
          if (isLikelyNetworkError(err)) break;
        }
      }

      await refreshOfflineState(evId);

      if (syncedScores > 0 || syncedAudios > 0) {
        fetchJuriParticipants(evId, { silent: true });
        const parts = [];
        if (syncedScores > 0) parts.push(`${syncedScores} nilai`);
        if (syncedAudios > 0) parts.push(`${syncedAudios} evaluasi suara`);
        showToast(`✓ Sinkronisasi otomatis berhasil: ${parts.join(' & ')} resmi masuk ke database!`);
      } else if (!silent) {
        showToast('⏳ Belum ada data yang berhasil tersinkron. Pastikan sinyal stabil lalu coba lagi.');
      }
    } finally {
      setIsSyncingOffline(false);
    }
  };

  // Pantau status koneksi & otomatis sinkronkan antrean offline begitu sinyal pulih
  useEffect(() => {
    const onOffline = () => setIsDeviceOffline(true);
    const onOnline = () => {
      setIsDeviceOffline(false);
      if (sessionState === 'AUTHENTICATED' && activeJuriEvent?.id) {
        syncOfflinePendingItems({ silent: false });
      }
    };
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, [sessionState, activeJuriEvent?.id, isSyncingOffline]);

  // Muat & sinkronkan sisa antrean offline saat event Juri terbuka dalam kondisi online
  useEffect(() => {
    if (sessionState !== 'AUTHENTICATED' || !activeJuriEvent?.id) return;
    refreshOfflineState(activeJuriEvent.id).then(({ scoreItems, audioItems }) => {
      if ((scoreItems.length > 0 || audioItems.length > 0) && navigator.onLine !== false) {
        syncOfflinePendingItems({ silent: false });
      }
    });
  }, [sessionState, activeJuriEvent?.id]);

  // Peringatan beforeunload jika masih ada nilai/suara yang menunggu sinkronisasi offline
  useEffect(() => {
    if (offlineQueue.length === 0 && pendingVoiceCount === 0) return;
    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = 'Masih ada nilai offline yang belum tersinkron ke server. Tunggu sinyal kembali sebelum menutup aplikasi.';
      return e.returnValue;
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [offlineQueue.length, pendingVoiceCount]);

  const offlineQueueByTeamId = new Map(offlineQueue.map((q) => [q.participantId, q]));
  const localDraftTeamIds = getDraftParticipantIds(activeJuriEvent?.id);

  // Filter peserta berdasarkan Kategori / Jenjang yang dipilih di Dropdown
  const filteredParticipants =
    selectedLevel === 'ALL'
      ? participants
      : participants.filter((p) => (p.category || p.level) === selectedLevel);
  const currentEventSubtitle = activeJuriEvent?.name
    ? `${activeJuriEvent.name} (${activeJuriEvent.status || 'AKTIF'})`
    : 'Event Penugasan Aktif';

  // 1. KLIK TOMBOL "MULAI PENILAIAN" (HANYA BISA DIKLIK JIKA DI POS 04 DAN DIBUKA OLEH DP 4 DI SERVER)
  const handleStartScoring = (team) => {
    const queuedItem = offlineQueueByTeamId.get(team.id);
    if (team.isScored || queuedItem) {
      setViewingTeam(
        queuedItem && !team.isScored
          ? {
              ...team,
              isScored: true,
              isPendingOfflineSync: true,
              totalScore: queuedItem.totalScore,
              scoreData: {
                scores: queuedItem.scores,
                scoredAt: 'Antrean Offline (Menunggu Sinyal)',
              },
            }
          : team
      );
      return;
    }
    const isInStage = Boolean(team.isStagePos || team.isScoringOpen);
    if (!isInStage) {
      showToast(`⚠️ Pasukan ${team.school} belum masuk ke Panggung Penilaian Anda (${team.requiredStageLabel || `Pos 0${stageDpOrder}`}, masih di ${team.posLabel})!`);
      return;
    }
    const isTeamScoringOpen = Boolean(team.isScoringOpen);
    if (!isTeamScoringOpen) {
      showToast(`⚠️ Penilaian Anda terkunci sampai pasukan memasuki ${team.requiredStageLabel || `Pos 0${stageDpOrder}`}!`);
      return;
    }
    if (criteriaLoading) {
      showToast('⏳ Sedang memuat daftar aba-aba penilaian Anda. Mohon tunggu sebentar...');
      return;
    }
    if (juriCriteria.length === 0) {
      showToast(`⚠️ Belum ada butir aba-aba penilaian untuk kategori (${assignedCategories.join(', ') || activeJudge?.category || 'Anda'}) pada event ini.`);
      return;
    }
    setScoreSubmitError('');
    setCapturedAudio(null);
    setSelectedTeam(team);
    setCurrentScores({});
    setViewStep('SCORING');
  };

  // 2. SUBMIT & KUNCI NILAI KE DATABASE (POST /api/scores/submit) + FALLBACK ANTREAN OFFLINE
  const handleAbaAbaScoresSubmitted = async (scoresObj, audioPayload = null) => {
    if (!selectedTeam || !activeJuriEvent?.id) return;

    const totalCalculated = Object.values(scoresObj).reduce((sum, v) => sum + (Number(v) || 0), 0);

    const saveToOfflineQueue = async () => {
      enqueueOfflineScore({
        eventId: activeJuriEvent.id,
        participantId: selectedTeam.id,
        school: selectedTeam.school,
        teamName: selectedTeam.teamName,
        scores: scoresObj,
        totalScore: totalCalculated,
      });
      clearScoreDraft(activeJuriEvent.id, selectedTeam.id);

      let audioSavedLocally = false;
      if (audioPayload?.blob && audioPayload.blob.size > 0) {
        audioSavedLocally = await savePendingVoiceAudio({
          eventId: activeJuriEvent.id,
          participantId: selectedTeam.id,
          teamName: selectedTeam.teamName || '',
          schoolName: selectedTeam.school || '',
          judgeCategory: activeJudge?.category || '',
          blob: audioPayload.blob,
          mimeType: audioPayload.mimeType || 'audio/webm',
          markers: audioPayload.markers || [],
          abaAbaNames: juriCriteria.map((c) => c?.title || c?.name || '').filter(Boolean),
        });
      }

      await refreshOfflineState(activeJuriEvent.id);

      setCurrentScores(scoresObj);
      setParticipants((prev) =>
        prev.map((p) =>
          p.id === selectedTeam.id
            ? {
                ...p,
                isScored: true,
                isPendingOfflineSync: true,
                totalScore: totalCalculated,
                scoreData: {
                  scores: scoresObj,
                  feedback: p.scoreData?.feedback || '',
                  audioStorageUrl: p.scoreData?.audioStorageUrl || null,
                  scoredAt: 'Tersimpan Offline',
                },
              }
            : p
        )
      );

      showToast(
        audioSavedLocally
          ? `✓ Sinyal putus — nilai & rekaman suara ${selectedTeam.school} tersimpan aman di perangkat, akan otomatis dikirim saat online!`
          : `✓ Sinyal putus — nilai ${selectedTeam.school} tersimpan aman di perangkat & akan otomatis terkirim saat online!`
      );
      setViewStep('LIST');
    };

    // Jika perangkat jelas sedang offline, langsung simpan ke antrean lokal tanpa menunggu timeout
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setIsSubmittingScores(true);
      try {
        await saveToOfflineQueue();
      } finally {
        setIsSubmittingScores(false);
      }
      return;
    }

    setIsSubmittingScores(true);
    setScoreSubmitError('');

    try {
      const res = await fetch('/api/scores/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          eventId: activeJuriEvent.id,
          participantId: selectedTeam.id,
          scores: scoresObj,
        }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setScoreSubmitError(data.message || 'Gagal menyimpan dan mengunci nilai ke database.');
        return;
      }

      clearScoreDraft(activeJuriEvent.id, selectedTeam.id);
      removeOfflineScore(activeJuriEvent.id, selectedTeam.id);

      setCurrentScores(scoresObj);
      setCapturedAudio(audioPayload);
      setParticipants((prev) =>
        prev.map((p) =>
          p.id === selectedTeam.id
            ? {
                ...p,
                isScored: true,
                isPendingOfflineSync: false,
                totalScore: data.submission?.judgeTotal ?? totalCalculated,
                scoreData: {
                  scores: scoresObj,
                  feedback: p.scoreData?.feedback || '',
                  audioStorageUrl: p.scoreData?.audioStorageUrl || null,
                  scoredAt: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
                },
              }
            : p
        )
      );

      showToast(`✓ Nilai ${selectedTeam.school} resmi tersimpan & dikunci di database!`);
      setViewStep('VOICE_FEEDBACK');

      // Segarkan data peserta dari backend di latar belakang
      fetchJuriParticipants(activeJuriEvent.id, { silent: true });
    } catch (err) {
      console.error('Failed submitting juri scores:', err);
      if (isLikelyNetworkError(err)) {
        await saveToOfflineQueue();
      } else {
        setScoreSubmitError('Gagal terhubung ke server saat menyimpan nilai. Coba lagi.');
      }
    } finally {
      setIsSubmittingScores(false);
    }
  };

  // 3. SELESAI STEP VOICE FEEDBACK -> KEMBALI KE DAFTAR PESERTA & SEGARKAN DATA
  const handleVoiceFeedbackFinished = (feedbackResult) => {
    const finalText =
      typeof feedbackResult === 'string' ? feedbackResult : feedbackResult?.feedbackText || '';
    const finalAudioUrl =
      typeof feedbackResult === 'object' ? feedbackResult?.audioStorageUrl || null : null;

    if (selectedTeam && (finalText || finalAudioUrl)) {
      setParticipants((prev) =>
        prev.map((p) =>
          p.id === selectedTeam.id
            ? {
                ...p,
                feedbackStatus: feedbackResult?.status || 'SENT',
                scoreData: {
                  ...(p.scoreData || { scores: currentScores }),
                  ...(finalText && { feedback: finalText }),
                  ...(finalAudioUrl && { audioStorageUrl: finalAudioUrl }),
                },
              }
            : p
        )
      );
      if (finalText) {
        showToast(`✓ Evaluasi AI & rekaman suara untuk ${selectedTeam.school} resmi dikirim!`);
      }
    }
    setViewStep('LIST');
    setSelectedTeam(null);
    setCurrentScores({});
    setCapturedAudio(null);
    if (activeJuriEvent?.id) {
      fetchJuriParticipants(activeJuriEvent.id, { silent: true });
    }
  };

  // Muat ulang data peserta & kriteria terbaru dari server
  const handleRefreshParticipants = () => {
    if (activeJuriEvent?.id) {
      fetchJuriParticipants(activeJuriEvent.id, { showRefreshToast: true });
      fetchJuriCriteria(activeJuriEvent.id);
    }
  };

  // ==========================================
  // GERBANG AUTENTIKASI & OTORISASI DEWAN JURI
  // ==========================================
  if (sessionState === 'LOADING') {
    return <SessionCardSkeleton />;
  }

  if (sessionState !== 'AUTHENTICATED' || !activeJudge) {
    return (
      <div
        style={{
          maxWidth: '540px',
          margin: '2rem auto',
          backgroundColor: 'var(--pub-surface)',
          borderRadius: '18px',
          padding: '2rem',
          border: '1px solid var(--pub-line)',
          borderTop: '4px solid var(--pub-coral)',
          boxShadow: 'var(--pub-shadow-card)',
          fontFamily: 'var(--font-sans)',
          display: 'flex',
          flexDirection: 'column',
          gap: '1.25rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '12px',
              backgroundColor: sessionState === 'FORBIDDEN' ? '#FEF2F2' : '#FFF1F2',
              color: 'var(--pub-coral)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            {sessionState === 'FORBIDDEN' ? <ShieldAlert size={22} /> : <KeyRound size={22} />}
          </div>
          <div>
            <div style={{ fontSize: '0.725rem', fontWeight: 800, color: 'var(--pub-coral)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Otorisasi Tablet Dewan Juri
            </div>
            <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.25rem', fontWeight: 800, color: 'var(--pub-ink)', margin: '0.15rem 0 0 0' }}>
              {sessionState === 'FORBIDDEN' ? 'Penugasan Juri Tidak Ditemukan' : 'Verifikasi Sesi Dewan Juri'}
            </h2>
          </div>
        </div>

        {sessionError && (
          <div
            style={{
              padding: '0.85rem 1rem',
              borderRadius: '10px',
              backgroundColor: sessionState === 'FORBIDDEN' ? '#FEF2F2' : '#F8FAFC',
              border: sessionState === 'FORBIDDEN' ? '1px solid #FECACA' : '1px solid #E2E8F0',
              color: sessionState === 'FORBIDDEN' ? '#991B1B' : '#334155',
              fontSize: '0.825rem',
              lineHeight: 1.5,
              display: 'flex',
              alignItems: 'flex-start',
              gap: '0.5rem',
            }}
          >
            <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: '2px', color: sessionState === 'FORBIDDEN' ? '#DC2626' : '#64748B' }} />
            <span>{sessionError}</span>
          </div>
        )}

        <form onSubmit={handlePinLogin} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--pub-ink)' }}>
              Pilih Event Penugasan
            </label>
            <select
              value={pinEventId}
              onChange={(e) => setPinEventId(e.target.value)}
              style={{
                padding: '0.65rem 0.85rem',
                borderRadius: '10px',
                border: '1px solid var(--pub-line)',
                backgroundColor: 'var(--pub-canvas)',
                color: 'var(--pub-ink)',
                fontSize: '0.875rem',
                fontWeight: 600,
                outline: 'none',
              }}
            >
              {availableEvents.length > 0 ? (
                availableEvents.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.name}
                  </option>
                ))
              ) : (
                <option value="evt-lkbb-2026">LKBB Nasional Paskibra 2026</option>
              )}
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--pub-ink)' }}>
              PIN Akses Dewan Juri (4 Digit)
            </label>
            <input
              type="password"
              inputMode="numeric"
              pattern="\d{4}"
              minLength={4}
              maxLength={4}
              required
              placeholder="Masukkan 4 digit PIN (contoh: 8821)"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
              style={{
                padding: '0.75rem 1rem',
                borderRadius: '10px',
                border: '1.5px solid var(--pub-line)',
                backgroundColor: '#FFFFFF',
                color: 'var(--pub-ink)',
                fontSize: '1rem',
                fontWeight: 700,
                letterSpacing: '0.15em',
                outline: 'none',
              }}
            />
          </div>

          {pinError && (
            <div
              style={{
                padding: '0.65rem 0.85rem',
                borderRadius: '8px',
                backgroundColor: '#FEF2F2',
                border: '1px solid #FECACA',
                color: '#B91C1C',
                fontSize: '0.8rem',
                fontWeight: 600,
              }}
            >
              {pinError}
            </div>
          )}

          <button
            type="submit"
            disabled={pinSubmitting}
            className="pub-btn-coral"
            style={{
              width: '100%',
              padding: '0.8rem 1.25rem',
              fontSize: '0.9rem',
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              opacity: pinSubmitting ? 0.7 : 1,
            }}
          >
            <KeyRound size={17} />
            <span>{pinSubmitting ? 'Memverifikasi PIN...' : 'Verifikasi PIN & Masuk Tablet Juri'}</span>
          </button>
        </form>

        <div
          style={{
            paddingTop: '0.85rem',
            borderTop: '1px solid var(--pub-line)',
            fontSize: '0.775rem',
            color: 'var(--pub-muted)',
            lineHeight: 1.5,
          }}
        >
          Atau login menggunakan akun email & kata sandi Dewan Juri (misal <code style={{ fontWeight: 700 }}>juri1@kompas.id</code>) melalui tombol <strong>Masuk</strong> di bilah atas.
        </div>
      </div>
    );
  }

  // ==========================================
  // JIKA SEDANG DI STEP 2: PENILAIAN PER ABA-ABA
  // ==========================================
  if (viewStep === 'SCORING' && selectedTeam) {
    return (
      <JuriStepScoring
        eventId={activeJuriEvent?.id}
        team={selectedTeam}
        judge={activeJudge}
        abaAbaList={juriCriteria}
        initialScores={currentScores}
        isSubmitting={isSubmittingScores}
        submitError={scoreSubmitError}
        onSubmitScores={handleAbaAbaScoresSubmitted}
        onCancel={() => {
          setScoreSubmitError('');
          setViewStep('LIST');
        }}
      />
    );
  }

  // ==========================================
  // JIKA SEDANG DI STEP 3: AI VOICE NOTE FEEDBACK
  // ==========================================
  if (viewStep === 'VOICE_FEEDBACK' && selectedTeam) {
    return (
      <JuriVoiceNoteStep
        eventId={activeJuriEvent?.id}
        team={selectedTeam}
        judge={activeJudge}
        scores={currentScores}
        abaAbaList={juriCriteria}
        scoresLocked={true}
        recordedAudio={capturedAudio}
        onPendingAudioQueued={() => refreshOfflineState(activeJuriEvent?.id)}
        onBackToScoring={() => setViewStep('LIST')}
        onFinishFeedback={handleVoiceFeedbackFinished}
      />
    );
  }

  // ==========================================
  // VIEW UTAMA (STEP 1): DAFTAR PESERTA & FILTER JENJANG
  // ==========================================
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', maxWidth: '1100px', margin: '0 auto', fontFamily: 'var(--font-sans)' }}>
      {/* Toast Notifikasi */}
      {toastMessage && (
        <div
          style={{
            backgroundColor: '#0F172A',
            color: '#FFFFFF',
            padding: '0.85rem 1.25rem',
            borderRadius: '10px',
            fontSize: '0.875rem',
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            gap: '0.65rem',
            boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
            borderLeft: '4px solid var(--pub-teal)',
            animation: 'fadeIn 0.2s ease',
          }}
        >
          <span>{toastMessage}</span>
        </div>
      )}

      {/* 1. Header Toolbar Tablet Juri: Identitas Juri Terautentikasi & Event Penugasan */}
      <div
        style={{
          backgroundColor: 'var(--pub-surface)',
          borderRadius: '14px',
          padding: '0.95rem 1.25rem',
          border: '1px solid var(--pub-line)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.85rem',
          boxShadow: 'var(--pub-shadow-card)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.925rem', fontWeight: 800, color: 'var(--pub-ink)' }}>
                {activeJudge.name}
              </span>
              <span
                style={{
                  backgroundColor: '#ECFDF5',
                  color: '#047857',
                  border: '1px solid #A7F3D0',
                  padding: '0.12rem 0.5rem',
                  borderRadius: '9999px',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                }}
              >
                {activeJudge.role || 'Dewan Juri'}
              </span>
            </div>
            <div style={{ fontSize: '0.775rem', color: 'var(--pub-muted)', display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.15rem' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontWeight: 600, color: 'var(--pub-ink)' }}>
                {assignedJuriEvents.length > 1 ? (
                  <select
                    value={activeJuriEvent?.id || selectedEventId}
                    onChange={(e) => setSelectedEventId(e.target.value)}
                    style={{
                      padding: '0.15rem 0.45rem',
                      fontSize: '0.775rem',
                      fontWeight: 700,
                      borderRadius: '6px',
                      border: '1px solid var(--pub-line)',
                      backgroundColor: 'var(--pub-canvas)',
                      color: 'var(--pub-ink)',
                      cursor: 'pointer',
                    }}
                  >
                    {assignedJuriEvents.map((ev) => (
                      <option key={ev.eventId} value={ev.eventId}>
                        {ev.eventName}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span>{activeJuriEvent?.name || 'Event Penugasan Aktif'}</span>
                )}
              </span>
              {activeJudge.institution && (
                <>
                  <span>•</span>
                  <span>{activeJudge.institution}</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          {(assignedCategories.length > 0 ? assignedCategories : [activeJudge.category || 'PBB']).map((cat) => (
            <span
              key={cat}
              style={{
                backgroundColor: '#E0F2FE',
                color: '#0369A1',
                padding: '0.28rem 0.65rem',
                borderRadius: '6px',
                fontSize: '0.75rem',
                fontWeight: 800,
                border: '1px solid #BAE6FD',
              }}
            >
              {cat}
            </span>
          ))}
          <span
            style={{
              backgroundColor: isRubricLocked ? '#ECFDF5' : '#FEF3C7',
              color: isRubricLocked ? '#047857' : '#B45309',
              padding: '0.28rem 0.6rem',
              borderRadius: '6px',
              fontSize: '0.725rem',
              fontWeight: 700,
              border: isRubricLocked ? '1px solid #A7F3D0' : '1px solid #FDE68A',
            }}
            title={
              isRubricLocked
                ? 'Rubrik penilaian resmi telah dikunci oleh Admin Panitia'
                : 'Rubrik penilaian masih berstatus draft di Admin Panitia'
            }
          >
            {criteriaLoading
              ? 'Memuat Aba-Aba...'
              : `${juriCriteria.length} Aba-Aba • ${isRubricLocked ? 'Terkunci' : 'Draft'}`}
          </span>
          <button
            type="button"
            onClick={handleRefreshParticipants}
            disabled={participantsLoading}
            className="pub-btn-outline"
            style={{ fontSize: '0.75rem', padding: '0.28rem 0.65rem' }}
            title="Muat ulang daftar peserta dari server"
          >
            {participantsLoading ? 'Memuat...' : 'Muat Ulang'}
          </button>
          <button
            type="button"
            onClick={handleEndJuriSession}
            className="pub-btn-outline"
            style={{
              fontSize: '0.75rem',
              padding: '0.28rem 0.65rem',
              color: '#B91C1C',
              borderColor: '#FECACA',
            }}
            title="Akhiri sesi Juri pada perangkat ini"
          >
            Keluar Sesi
          </button>
        </div>
      </div>

      {/* BANNER ANTREAN OFFLINE & AUTO-SYNC KHUSUS JURI */}
      {(offlineQueue.length > 0 || pendingVoiceCount > 0 || isDeviceOffline) && (
        <div
          style={{
            backgroundColor: isDeviceOffline ? '#FEF2F2' : '#FFFBEB',
            border: `1px solid ${isDeviceOffline ? '#FECACA' : '#FDE68A'}`,
            borderRadius: '14px',
            padding: '0.95rem 1.2rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.85rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem', minWidth: 0, flex: 1 }}>
            <WifiOff
              size={19}
              color={isDeviceOffline ? '#DC2626' : '#D97706'}
              style={{ flexShrink: 0 }}
            />
            <div style={{ fontSize: '0.84rem', color: isDeviceOffline ? '#991B1B' : '#92400E', lineHeight: 1.45 }}>
              <strong>
                {isDeviceOffline
                  ? 'Mode Offline Aktif — Penilaian tetap berjalan aman di perangkat.'
                  : `Ada ${offlineQueue.length + pendingVoiceCount} data offline menunggu sinkronisasi ke server.`}
              </strong>
              <div style={{ fontSize: '0.78rem', marginTop: '0.15rem', opacity: 0.92 }}>
                {offlineQueue.length > 0 || pendingVoiceCount > 0
                  ? `${offlineQueue.length} nilai & ${pendingVoiceCount} rekaman suara tersimpan lokal. Jangan tutup aplikasi hingga tersinkron ke server.`
                  : 'Semua pilihan skor otomatis disimpan di perangkat & akan masuk antrean saat Anda menekan Simpan.'}
              </div>
            </div>
          </div>

          {(offlineQueue.length > 0 || pendingVoiceCount > 0) && (
            <button
              type="button"
              onClick={() => syncOfflinePendingItems({ silent: false })}
              disabled={isSyncingOffline || isDeviceOffline}
              className="pub-btn-coral"
              style={{
                fontSize: '0.78rem',
                padding: '0.5rem 0.95rem',
                opacity: isSyncingOffline || isDeviceOffline ? 0.65 : 1,
                flexShrink: 0,
              }}
            >
              <RefreshCw size={14} className={isSyncingOffline ? 'spin' : ''} />
              <span>{isSyncingOffline ? 'Menyinkronkan...' : 'Sinkronkan Sekarang'}</span>
            </button>
          )}
        </div>
      )}

      {/* 2. CARD UTAMA: FILTER JENJANG & DAFTAR PESERTA */}
      <div
        style={{
          backgroundColor: 'var(--pub-surface)',
          borderRadius: '16px',
          padding: '1.25rem',
          border: '1px solid var(--pub-line)',
          boxShadow: 'var(--pub-shadow-card)',
          display: 'flex',
          flexDirection: 'column',
          gap: '1.15rem',
        }}
      >
        {/* DROPDOWN KATEGORI JENJANG */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.9rem',
            paddingBottom: '1rem',
            borderBottom: '1px solid var(--pub-line)',
          }}
        >
          <div>
            <div style={{ color: 'var(--pub-coral)', fontWeight: 800, fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              TINGKATAN / JENJANG PERLOMBAAN
            </div>
            <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.25rem', fontWeight: 800, color: 'var(--pub-ink)', margin: '0.2rem 0 0.15rem 0' }}>
              Daftar Pasukan & Status Penilaian Lapangan
            </h2>
            <p style={{ fontSize: '0.82rem', color: 'var(--pub-muted)', margin: 0 }}>
              Event penugasan: <strong style={{ color: 'var(--pub-ink)' }}>{currentEventSubtitle}</strong>
            </p>
          </div>

          {/* Dropdown Selector Kategori */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap', maxWidth: '100%' }}>
            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--pub-ink)' }}>
              Kategori:
            </span>
            <select
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value)}
              style={{
                padding: '0.55rem 0.95rem',
                fontSize: '0.88rem',
                fontWeight: 800,
                borderRadius: '10px',
                border: '2px solid var(--pub-coral)',
                backgroundColor: 'var(--pub-surface)',
                color: 'var(--pub-ink)',
                cursor: 'pointer',
                outline: 'none',
                maxWidth: '100%',
              }}
            >
              <option value="ALL">
                Semua Kategori ({participants.length} Pasukan)
              </option>
              {availableCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Info Banner Alur Locking (Aturan Masuk DP 4) */}
        <div
          style={{
            backgroundColor: '#F8FAFC',
            borderRadius: '10px',
            padding: '0.7rem 0.95rem',
            border: '1px solid #E2E8F0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.5rem',
            fontSize: '0.78rem',
            color: 'var(--pub-ink)',
          }}
        >
          <span>
            <strong>Aturan Locking:</strong> Penilaian otomatis terbuka begitu pasukan masuk ke panggung bidang Anda
            (Panggung Utama / Panggung PBB / Panggung Varfor) dan tetap terbuka hingga nilai dikirim.
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
            <span
              style={{
                fontSize: '0.72rem',
                fontWeight: 700,
                color: '#047857',
                backgroundColor: '#ECFDF5',
                border: '1px solid #A7F3D0',
                padding: '0.18rem 0.55rem',
                borderRadius: '9999px',
              }}
            >
              Live Sync 3d{lastLiveSync ? ` · ${lastLiveSync}` : ''}
            </span>
            <span style={{ fontSize: '0.74rem', color: 'var(--pub-muted)', fontWeight: 600 }}>
              Total: {filteredParticipants.length} Pasukan
            </span>
          </div>
        </div>

        {/* TABEL DATA PESERTA & STATUS PENILAIAN */}
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
            <thead>
              <tr style={{ backgroundColor: 'var(--pub-canvas)', borderBottom: '2px solid var(--pub-line)' }}>
                <th style={{ padding: '0.85rem 1rem', fontWeight: 800, color: 'var(--pub-ink)', fontSize: '0.8rem', textTransform: 'uppercase' }}>
                  No. Urut
                </th>
                <th style={{ padding: '0.85rem 1rem', fontWeight: 800, color: 'var(--pub-ink)', fontSize: '0.8rem', textTransform: 'uppercase' }}>
                  Asal Sekolah & Nama Pasukan
                </th>
                <th style={{ padding: '0.85rem 1rem', fontWeight: 800, color: 'var(--pub-ink)', fontSize: '0.8rem', textTransform: 'uppercase' }}>
                  Komandan Peleton
                </th>
                <th style={{ padding: '0.85rem 1rem', fontWeight: 800, color: 'var(--pub-ink)', fontSize: '0.8rem', textTransform: 'uppercase' }}>
                  Posisi Alur DP
                </th>
                <th style={{ padding: '0.85rem 1rem', fontWeight: 800, color: 'var(--pub-ink)', fontSize: '0.8rem', textTransform: 'uppercase' }}>
                  Status Penilaian
                </th>
                <th style={{ padding: '0.85rem 1rem', fontWeight: 800, color: 'var(--pub-ink)', fontSize: '0.8rem', textTransform: 'uppercase', textAlign: 'center' }}>
                  Aksi Juri
                </th>
              </tr>
            </thead>
            <tbody>
              {participantsLoading ? (
                <TableRowsSkeleton rows={5} cols={6} />
              ) : participantsError ? (
                <tr>
                  <td colSpan={6} style={{ padding: '2rem 1rem', textAlign: 'center' }}>
                    <div style={{ color: '#B91C1C', fontWeight: 700, marginBottom: '0.5rem' }}>
                      {participantsError}
                    </div>
                    <button
                      type="button"
                      onClick={handleRefreshParticipants}
                      className="pub-btn-outline"
                      style={{ fontSize: '0.8rem', padding: '0.4rem 0.9rem' }}
                    >
                      Coba Muat Ulang
                    </button>
                  </td>
                </tr>
              ) : filteredParticipants.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '2.5rem 1rem', textAlign: 'center', color: 'var(--pub-muted)' }}>
                    <div style={{ fontWeight: 700, color: 'var(--pub-ink)', marginBottom: '0.25rem' }}>
                      Belum ada peserta terdaftar pada kategori ini
                    </div>
                    <div style={{ fontSize: '0.8rem' }}>
                      Pastikan Admin Panitia telah memvalidasi peserta pada event {activeJuriEvent?.name || 'ini'}.
                    </div>
                  </td>
                </tr>
              ) : (
                filteredParticipants.map((p) => {
                const queuedOffline = offlineQueueByTeamId.get(p.id);
                const hasLocalDraft = localDraftTeamIds.has(p.id) && !p.isScored && !queuedOffline;
                const isAtStagePos = Boolean(p.isStagePos || p.isScoringOpen);
                const isTeamOpen = Boolean(p.isScoringOpen);
                const isPendingSync = Boolean(queuedOffline && !p.isScored) || Boolean(p.isPendingOfflineSync);
                const isFinished = p.isScored || Boolean(queuedOffline);
                const displayTotalScore = p.isScored ? p.totalScore : queuedOffline?.totalScore ?? p.totalScore;

                return (
                  <tr
                    key={p.id}
                    style={{
                      borderBottom: '1px solid var(--pub-line)',
                      backgroundColor: isAtStagePos && !isFinished ? '#FFF7ED' : 'transparent',
                      transition: 'background-color 0.15s ease',
                    }}
                  >
                    {/* No Urut */}
                    <td style={{ padding: '1rem', fontWeight: 800 }} className="tabular-nums">
                      <span
                        style={{
                          backgroundColor: isAtStagePos && !isFinished ? 'var(--pub-coral)' : 'var(--pub-canvas)',
                          color: isAtStagePos && !isFinished ? '#FFFFFF' : 'var(--pub-ink)',
                          padding: '0.3rem 0.65rem',
                          borderRadius: '8px',
                          border: '1px solid var(--pub-line)',
                          fontSize: '0.9rem',
                        }}
                      >
                        {p.orderNumber}
                      </span>
                    </td>

                    {/* Sekolah & Pasukan */}
                    <td style={{ padding: '1rem' }}>
                      <div style={{ fontWeight: 800, color: 'var(--pub-ink)', fontSize: '0.95rem' }}>
                        {p.school}
                      </div>
                      <div style={{ fontSize: '0.775rem', color: 'var(--pub-muted)', marginTop: '0.15rem' }}>
                        {p.teamName} • {p.members} Pasukan
                      </div>
                    </td>

                    {/* Danton */}
                    <td style={{ padding: '1rem', color: 'var(--pub-ink)' }}>
                      <div style={{ fontWeight: 600 }}>{p.danton}</div>
                      <div style={{ fontSize: '0.725rem', color: 'var(--pub-muted)' }}>Komandan Peleton</div>
                    </td>

                    {/* Posisi DP */}
                    <td style={{ padding: '1rem' }}>
                      {(() => {
                        const isArenaPos = Boolean(p.isStagePos);
                        const isPrepPos = !isArenaPos && (p.currentPos === 'POS 03' || p.currentPos === 'POS 02');
                        return (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.35rem',
                              backgroundColor: isArenaPos
                                ? '#FEE2E2'
                                : isPrepPos
                                ? '#FEF3C7'
                                : '#F1F5F9',
                              color: isArenaPos
                                ? '#DC2626'
                                : isPrepPos
                                ? '#B45309'
                                : '#475569',
                              padding: '0.25rem 0.65rem',
                              borderRadius: '6px',
                              fontSize: '0.75rem',
                              fontWeight: 700,
                            }}
                          >
                            {isArenaPos && <Play size={11} fill="#DC2626" />}
                            {p.posLabel}
                          </span>
                        );
                      })()}
                    </td>

                    {/* Status Penilaian (Locking Flow) */}
                    <td style={{ padding: '1rem' }}>
                      {isFinished ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                          {isPendingSync ? (
                            <span
                              style={{
                                backgroundColor: '#FFFBEB',
                                color: '#B45309',
                                padding: '0.3rem 0.65rem',
                                borderRadius: '9999px',
                                fontSize: '0.74rem',
                                fontWeight: 800,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.35rem',
                                border: '1px solid #FDE68A',
                                width: 'fit-content',
                              }}
                            >
                              <WifiOff size={12} />
                              <span>Tersimpan Offline · Menunggu Sinyal</span>
                            </span>
                          ) : (
                            <span
                              style={{
                                backgroundColor: '#ECFDF5',
                                color: '#047857',
                                padding: '0.3rem 0.65rem',
                                borderRadius: '9999px',
                                fontSize: '0.75rem',
                                fontWeight: 800,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.35rem',
                                border: '1px solid #A7F3D0',
                                width: 'fit-content',
                              }}
                            >
                              <CheckCircle size={13} />
                              <span>Selesai Dinilai ✓</span>
                            </span>
                          )}
                          <span style={{ fontSize: '0.725rem', color: 'var(--pub-muted)', fontWeight: 600 }}>
                            Skor: <strong style={{ color: isPendingSync ? '#B45309' : 'var(--pub-teal)' }}>{displayTotalScore} Pts</strong>{' '}
                            {isPendingSync ? '(Antrean Offline)' : p.scoreData?.scoredAt ? `(${p.scoreData.scoredAt})` : ''}
                          </span>
                        </div>
                      ) : isAtStagePos ? (
                        isTeamOpen ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                          <span
                            style={{
                              backgroundColor: '#FEF2F2',
                              color: '#DC2626',
                              border: '1.5px solid #FECACA',
                              padding: '0.35rem 0.75rem',
                              borderRadius: '9999px',
                              fontSize: '0.775rem',
                              fontWeight: 800,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.4rem',
                              boxShadow: '0 2px 6px rgba(220, 38, 38, 0.15)',
                              width: 'fit-content',
                            }}
                          >
                            <span
                              style={{
                                width: '8px',
                                height: '8px',
                                borderRadius: '50%',
                                backgroundColor: '#DC2626',
                                animation: 'pulse 1s infinite',
                              }}
                            />
                            <span>{hasLocalDraft ? 'LANJUTKAN DRAFT' : 'MULAI PENILAIAN'}</span>
                          </span>
                          {hasLocalDraft && (
                            <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#0F766E' }}>
                              ● Draft skor tersimpan di perangkat
                            </span>
                          )}
                          </div>
                        ) : (
                          <span
                            style={{
                              backgroundColor: '#FEF3C7',
                              color: '#B45309',
                              border: '1.5px solid #FDE68A',
                              padding: '0.35rem 0.75rem',
                              borderRadius: '9999px',
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.4rem',
                            }}
                          >
                            <Lock size={12} />
                            <span>{p.requiredStageLabel ? `Menunggu ${p.requiredStageLabel}` : `Menunggu Buka Pos 0${stageDpOrder}`}</span>
                          </span>
                        )
                      ) : (
                        <span
                          style={{
                            backgroundColor: '#F1F5F9',
                            color: '#64748B',
                            padding: '0.25rem 0.65rem',
                            borderRadius: '9999px',
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.35rem',
                          }}
                        >
                          <Lock size={12} />
                          <span>Terkunci ({p.currentPos})</span>
                        </span>
                      )}
                    </td>

                    {/* Aksi Juri */}
                    <td style={{ padding: '1rem', textAlign: 'center' }}>
                      {isFinished ? (
                        <button
                          type="button"
                          onClick={() => setViewingTeam(p)}
                          className="pub-btn-outline"
                          style={{ fontSize: '0.775rem', padding: '0.4rem 0.85rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                          title="Lihat rincian nilai yang sudah dikunci (hanya baca)"
                        >
                          <Eye size={13} />
                          <span>Lihat Nilai</span>
                        </button>
                      ) : isAtStagePos ? (
                        isTeamOpen ? (
                          <button
                            type="button"
                            onClick={() => handleStartScoring(p)}
                            className="pub-btn-coral"
                            style={{
                              fontSize: '0.825rem',
                              padding: '0.55rem 1.15rem',
                              fontWeight: 800,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.45rem',
                              boxShadow: '0 4px 12px rgba(201, 75, 60, 0.3)',
                            }}
                          >
                            <span>Mulai Penilaian</span>
                            <ChevronRight size={15} />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleStartScoring(p)}
                            style={{
                              fontSize: '0.8rem',
                              padding: '0.5rem 0.95rem',
                              fontWeight: 700,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.35rem',
                              backgroundColor: '#FEF3C7',
                              color: '#B45309',
                              border: '1px solid #F59E0B',
                              borderRadius: '8px',
                              cursor: 'pointer',
                            }}
                            title="Menunggu Petugas Pos Arena Utama membuka penilaian Juri"
                          >
                            <Lock size={13} />
                            <span>Menunggu Buka Arena</span>
                          </button>
                        )
                      ) : (
                        <button
                          type="button"
                          disabled
                          style={{
                            fontSize: '0.775rem',
                            padding: '0.45rem 0.85rem',
                            borderRadius: '8px',
                            border: '1px solid #E2E8F0',
                            backgroundColor: '#F8FAFC',
                            color: '#94A3B8',
                            cursor: 'not-allowed',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.35rem',
                          }}
                          title={`Pasukan belum masuk Pos 0${stageDpOrder} (Arena Lapangan)`}
                        >
                          <Lock size={12} />
                          <span>Terkunci</span>
                        </button>
                      )}
                    </td>
                  </tr>
                );
              }))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL LIHAT NILAI (READ-ONLY — TERKUNCI SETELAH SUBMIT) */}
      {viewingTeam && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(3px)',
            zIndex: 100000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1.25rem',
          }}
          onClick={() => setViewingTeam(null)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              maxWidth: '640px',
              width: '100%',
              maxHeight: '85vh',
              overflowY: 'auto',
              padding: '1.75rem',
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.25)',
              borderTop: '5px solid #059669',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', marginBottom: '1rem' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.25rem' }}>
                  <span
                    style={{
                      backgroundColor: '#ECFDF5',
                      color: '#047857',
                      border: '1px solid #A7F3D0',
                      padding: '0.18rem 0.55rem',
                      borderRadius: '9999px',
                      fontSize: '0.7rem',
                      fontWeight: 800,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.3rem',
                    }}
                  >
                    <Lock size={11} />
                    <span>TERKUNCI • HANYA BACA</span>
                  </span>
                  <span style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>
                    No. Urut {viewingTeam.orderNumber}
                  </span>
                </div>
                <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#0F172A' }}>
                  {viewingTeam.school}
                </h3>
                <p style={{ margin: '0.15rem 0 0 0', fontSize: '0.825rem', color: '#64748B' }}>
                  {viewingTeam.teamName} • Danton: {viewingTeam.danton}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingTeam(null)}
                style={{
                  background: '#F1F5F9',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '0.4rem',
                  color: '#475569',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                aria-label="Tutup"
              >
                <X size={18} />
              </button>
            </div>

            <div
              style={{
                backgroundColor: '#FFFBEB',
                border: '1px solid #FDE68A',
                borderRadius: '10px',
                padding: '0.75rem 0.95rem',
                fontSize: '0.78rem',
                color: '#92400E',
                marginBottom: '1rem',
                lineHeight: 1.45,
              }}
            >
              Nilai ini telah disubmit & dikunci di database demi menjaga transparansi. Apabila terdapat kesalahan input (human error), silakan konfirmasi secara lisan kepada <strong>Admin Panitia</strong> untuk melakukan koreksi.
            </div>

            <div style={{ border: '1px solid #E2E8F0', borderRadius: '10px', overflow: 'hidden', marginBottom: '1rem' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.825rem' }}>
                <thead>
                  <tr style={{ backgroundColor: '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}>
                    <th style={{ padding: '0.65rem 0.85rem', textAlign: 'left', fontWeight: 800, color: '#334155' }}>No</th>
                    <th style={{ padding: '0.65rem 0.85rem', textAlign: 'left', fontWeight: 800, color: '#334155' }}>Aba-Aba / Kriteria</th>
                    <th style={{ padding: '0.65rem 0.85rem', textAlign: 'right', fontWeight: 800, color: '#334155' }}>Nilai</th>
                  </tr>
                </thead>
                <tbody>
                  {juriCriteria.map((crit, idx) => {
                    const val = viewingTeam.scoreData?.scores?.[crit.id];
                    return (
                      <tr key={crit.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                        <td style={{ padding: '0.6rem 0.85rem', color: '#64748B', fontWeight: 700 }}>{idx + 1}</td>
                        <td style={{ padding: '0.6rem 0.85rem', color: '#0F172A', fontWeight: 600 }}>
                          {crit.name}
                          <div style={{ fontSize: '0.7rem', color: '#64748B' }}>{crit.category}</div>
                        </td>
                        <td style={{ padding: '0.6rem 0.85rem', textAlign: 'right', fontWeight: 800, color: '#0D9488' }} className="tabular-nums">
                          {val !== undefined && val !== null ? val : '-'}
                        </td>
                      </tr>
                    );
                  })}
                  <tr style={{ backgroundColor: '#ECFDF5' }}>
                    <td colSpan={2} style={{ padding: '0.75rem 0.85rem', fontWeight: 800, color: '#065F46' }}>
                      Total Skor ({activeJudge.name})
                    </td>
                    <td style={{ padding: '0.75rem 0.85rem', textAlign: 'right', fontWeight: 900, fontSize: '1rem', color: '#047857' }} className="tabular-nums">
                      {viewingTeam.totalScore ?? 0} Pts
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {(viewingTeam.scoreData?.feedback || viewingTeam.scoreData?.audioStorageUrl) && (
              <div
                style={{
                  backgroundColor: '#FEF2F2',
                  border: '1px solid #FECACA',
                  borderRadius: '10px',
                  padding: '0.85rem 1rem',
                  marginBottom: '1rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.6rem',
                }}
              >
                <div style={{ fontSize: '0.725rem', fontWeight: 800, color: '#B91C1C', textTransform: 'uppercase' }}>
                  Evaluasi & Rekaman Suara Dewan Juri:
                </div>
                {viewingTeam.scoreData?.audioStorageUrl && (
                  <audio
                    controls
                    src={viewingTeam.scoreData.audioStorageUrl}
                    style={{ width: '100%', height: '36px' }}
                  />
                )}
                {viewingTeam.scoreData?.feedback && (
                  <p style={{ margin: 0, fontSize: '0.825rem', color: '#450A0A', lineHeight: 1.5, whiteSpace: 'pre-line' }}>
                    {viewingTeam.scoreData.feedback}
                  </p>
                )}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => setViewingTeam(null)}
                className="pub-btn-outline"
                style={{ padding: '0.55rem 1.25rem', fontSize: '0.85rem', fontWeight: 700 }}
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
