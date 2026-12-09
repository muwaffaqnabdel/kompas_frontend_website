import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import PanitiaDPHeader from './panitia-dp/PanitiaDPHeader';
import PanitiaDPWorkstation from './panitia-dp/PanitiaDPWorkstation';
import PanitiaDPQueue from './panitia-dp/PanitiaDPQueue';
import PanitiaDPTransitionLogs from './panitia-dp/PanitiaDPTransitionLogs';
import { formatDurationClock, formatDurationReadable, computeElapsedSeconds } from '../../utils/formatDuration';

const STORAGE_KEY_PARTICIPANTS = 'kompas_panitia_participants_data';
const STORAGE_KEY_TRANSITION_LOGS = 'kompas_dp_transition_logs';

const FORDA_EVENT_ID = '0b85acba-5fc6-4861-b0ce-e35a3bf4cc19';
const LKBB_EVENT_ID = '08007fe4-8f16-4324-b815-2cb8ead844af';

// Data Pasukan Resmi FORDA Jawa Tengah 2026
const DEFAULT_FORDA_PARTICIPANTS = [
  {
    id: 'part-forda-1',
    queueNumber: '01',
    teamName: 'PASKIBRA GARUDA PANDANARAN',
    schoolName: 'SMAN 1 Semarang',
    status: 'VALIDATED',
    docsCount: '3/3 Lengkap',
    documents: [
      { id: 'doc-1', title: 'File Kartu Pelajar (16 Anggota)', fileName: '16_Kartu_Pelajar_Pasukan_Semarang.pdf', status: 'VERIFIED', size: '3.4 MB' },
      { id: 'doc-2', title: 'Surat Tugas & Rekomendasi Kepala Sekolah', fileName: 'Surat_Tugas_Kepsek_SMAN1_Semarang.pdf', status: 'VERIFIED', size: '1.2 MB' },
      { id: 'doc-3', title: 'Formulir Pendaftaran & Pakta Integritas', fileName: 'Pakta_Integritas_Forda_Semarang.pdf', status: 'VERIFIED', size: '850 KB' },
    ],
  },
  {
    id: 'part-forda-2',
    queueNumber: '02',
    teamName: 'KARTIKA CANDRADIMUKA',
    schoolName: 'SMA Taruna Nusantara Magelang',
    status: 'VALIDATED',
    docsCount: '3/3 Lengkap',
    documents: [
      { id: 'doc-1', title: 'File Kartu Pelajar (16 Anggota)', fileName: '16_Kartu_Pelajar_Taruna.pdf', status: 'VERIFIED', size: '3.6 MB' },
      { id: 'doc-2', title: 'Surat Tugas & Rekomendasi Kepala Sekolah', fileName: 'Surat_Tugas_Kepsek_Taruna.pdf', status: 'VERIFIED', size: '1.4 MB' },
      { id: 'doc-3', title: 'Formulir Pendaftaran & Pakta Integritas', fileName: 'Pakta_Integritas_Forda_Taruna.pdf', status: 'VERIFIED', size: '890 KB' },
    ],
  },
  {
    id: 'part-forda-3',
    queueNumber: '03',
    teamName: 'SURYA KUSUMA',
    schoolName: 'SMAN 1 Surakarta',
    status: 'VALIDATED',
    docsCount: '3/3 Lengkap',
    documents: [
      { id: 'doc-1', title: 'File Kartu Pelajar (16 Anggota)', fileName: '16_Kartu_Pelajar_Surakarta.pdf', status: 'VERIFIED', size: '3.1 MB' },
      { id: 'doc-2', title: 'Surat Tugas & Rekomendasi Kepala Sekolah', fileName: 'Surat_Tugas_Kepsek_Surakarta.pdf', status: 'VERIFIED', size: '1.1 MB' },
      { id: 'doc-3', title: 'Formulir Pendaftaran & Pakta Integritas', fileName: 'Pakta_Integritas_Forda_Surakarta.pdf', status: 'VERIFIED', size: '820 KB' },
    ],
  },
  {
    id: 'part-forda-4',
    queueNumber: '04',
    teamName: 'LASKAR MENARA',
    schoolName: 'SMKN 2 Kudus',
    status: 'VALIDATED',
    docsCount: '3/3 Lengkap',
    documents: [
      { id: 'doc-1', title: 'File Kartu Pelajar (16 Anggota)', fileName: '16_Kartu_Pelajar_Kudus.pdf', status: 'VERIFIED', size: '3.2 MB' },
      { id: 'doc-2', title: 'Surat Tugas & Rekomendasi Kepala Sekolah', fileName: 'Surat_Tugas_Kepsek_Kudus.pdf', status: 'VERIFIED', size: '1.3 MB' },
      { id: 'doc-3', title: 'Formulir Pendaftaran & Pakta Integritas', fileName: 'Pakta_Integritas_Forda_Kudus.pdf', status: 'VERIFIED', size: '840 KB' },
    ],
  },
];

const OPERATORS_MAP = {
  // LKBB
  [LKBB_EVENT_ID]: {
    1: 'Budi Santoso (Petugas Dokumen)',
    2: 'Siti Rahma (Petugas Photoshoot)',
    3: 'Agus Wijaya (Petugas Persiapan & Warm Up)',
    4: 'Hendro Kusuma (Pimpinan Arena Utama)',
  },
  // FORDA
  [FORDA_EVENT_ID]: {
    1: 'Ahmad Fauzi (Petugas Dokumen FORDA)',
    2: 'Rian Firmansyah (Petugas Photoshoot FORDA)',
    3: 'Dewi Anggraini (Petugas Persiapan FORDA)',
    4: 'Kapten Joko (Pimpinan Lapangan FORDA)',
  },
};

function formatWibTime(dateVal = new Date()) {
  try {
    return (
      new Date(dateVal).toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Asia/Jakarta',
      }) + ' WIB'
    );
  } catch {
    return '-';
  }
}

const getInitialFlowState = () => ({
  pos1: null,
  pos2: null,
  pos3: null,
  pos4: null,
  calledTeamIds: [],
  transferredToPos2TeamIds: [],
  completedTeamIds: [],
  isJuriScoringOpen: false,
});

// Setup BroadcastChannel untuk sinkronisasi instan antar-tab/antar-window tanpa delay
let flowBroadcastChannel = null;
try {
  if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
    flowBroadcastChannel = new BroadcastChannel('kompas_dp_flow_channel');
  }
} catch (e) {
  console.warn('BroadcastChannel not supported:', e);
}

export default function PanitiaDPView({ activeTab = 'workstation' }) {
  const { user } = useAuth();

  // Deteksi Event & Pos dari akun login jika tersedia
  const userAssignedEvent = user?.assignedEvents?.[0];
  const initialEventId = userAssignedEvent?.eventId || FORDA_EVENT_ID;
  const initialPosIndex = userAssignedEvent?.assignedDp?.orderIndex || 1;

  const [availableEvents, setAvailableEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState(initialEventId);
  const [posIndex, setPosIndex] = useState(initialPosIndex);
  const [dpStatus, setDpStatus] = useState('IN_PROGRESS'); // WAITING, IN_PROGRESS, COMPLETED, BLOCKED
  const [targetDpCapacity, setTargetDpCapacity] = useState('AVAILABLE'); // AVAILABLE or FULL
  const [notification, setNotification] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState(() => new Date().toLocaleTimeString('id-ID') + ' WIB');
  const [participants, setParticipants] = useState([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const [dpStatusLoaded, setDpStatusLoaded] = useState(false);
  const [isMoveSaving, setIsMoveSaving] = useState(false);
  const [callingTeamId, setCallingTeamId] = useState(null);

  // Refs pencegah race condition & kehilangan state saat berpindah pos DP 1-4
  const posIndexRef = useRef(posIndex);
  posIndexRef.current = posIndex;
  const timerMutationSeqRef = useRef(0);
  const timerInFlightRef = useRef(false);
  const timerGraceUntilRef = useRef(0);
  const flowMutationSeqRef = useRef(0);
  const flowInFlightCountRef = useRef(0);
  const flowGraceUntilRef = useRef(0);
  const moveQueueRef = useRef(Promise.resolve());
  const statusFetchSeqRef = useRef(0);

  // Synchronized Flow State across Pos 1 -> 2 -> 3 -> 4 & Juri (100% dari Database, tanpa reset saat pindah tab pos)
  const [flowState, setFlowState] = useState(() => getInitialFlowState());
  const flowStateRef = useRef(flowState);
  flowStateRef.current = flowState;

  const updateFlowState = (updater) => {
    const prev = flowStateRef.current;
    const nextState = typeof updater === 'function' ? updater(prev) : updater;
    flowStateRef.current = nextState;
    setFlowState(nextState);
    try {
      flowBroadcastChannel?.postMessage({
        type: 'FLOW_UPDATED',
        eventId: selectedEventId,
        data: nextState,
      });
      setLastSyncTime(new Date().toLocaleTimeString('id-ID') + ' WIB');
    } catch (e) {
      console.warn('Failed broadcasting flow state:', e);
    }
    return nextState;
  };

  const saveFlowState = (newState) => {
    updateFlowState(() => newState);
  };

  // State Riwayat Transisi (100% DB via GET /api/dp/logs)
  const [transitionLogs, setTransitionLogs] = useState([]);

  const fetchTransitionLogs = async (targetEventId = selectedEventId, { silent = false } = {}) => {
    if (!targetEventId) return;
    if (!silent) setLogsLoading(true);
    try {
      const res = await fetch(
        `/api/dp/logs?eventId=${encodeURIComponent(targetEventId)}`,
        { credentials: 'include' }
      );
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.logs)) {
        setTransitionLogs(data.logs);
      }
    } catch (err) {
      console.warn('Gagal memuat log transisi DB:', err);
    } finally {
      if (!silent) setLogsLoading(false);
    }
  };

  // Muat daftar event dari DB sesuai cakupan RBAC (Super Admin: semua; Panitia DP/Admin: hanya event penugasannya)
  useEffect(() => {
    let cancelled = false;
    const isSuperAdminUser = user?.globalRole === 'SUPER_ADMIN';
    const assignedEventIds = new Set(
      (user?.assignedEvents || [])
        .filter((ae) => ae.role === 'PANITIA_DP' || ae.role === 'ADMIN_PANITIA')
        .map((ae) => ae.eventId)
    );

    const loadEvents = async () => {
      try {
        const res = await fetch('/api/events', { credentials: 'include' });
        const data = await res.json();
        if (!cancelled && res.ok && data.success && Array.isArray(data.events)) {
          const scopedEvents =
            isSuperAdminUser || assignedEventIds.size === 0
              ? data.events
              : data.events.filter((ev) => assignedEventIds.has(ev.id));

          setAvailableEvents(scopedEvents);
          setSelectedEventId((prev) => {
            if (prev && scopedEvents.some((ev) => ev.id === prev)) return prev;
            if (userAssignedEvent?.eventId && scopedEvents.some((ev) => ev.id === userAssignedEvent.eventId)) {
              return userAssignedEvent.eventId;
            }
            return scopedEvents[0]?.id || prev;
          });
        }
      } catch (err) {
        console.warn('Gagal memuat daftar event DB:', err);
      }
    };
    loadEvents();
    return () => {
      cancelled = true;
    };
  }, [user?.globalRole, user?.assignedEvents, userAssignedEvent?.eventId]);

  useEffect(() => {
    fetchTransitionLogs(selectedEventId, { silent: activeTab !== 'logs' });
  }, [selectedEventId, activeTab]);

  // Perbarui saat profil login berganti
  useEffect(() => {
    if (userAssignedEvent?.eventId) {
      setSelectedEventId(userAssignedEvent.eventId);
    }
    if (userAssignedEvent?.assignedDp?.orderIndex) {
      setPosIndex(userAssignedEvent.assignedDp.orderIndex);
    }
  }, [user]);

  // Helper cek dan auto-unblock jika pos tujuan yang sebelumnya penuh kini sudah kosong
  const checkAutoUnblock = (newFlow) => {
    const activePos = posIndexRef.current;
    if (activePos === 1 && !newFlow.pos2) {
      setDpStatus((prev) => {
        if (prev === 'BLOCKED') {
          setNotification({
            type: 'success',
            msg: '🟢 Pos 02 (Photoshoot) kini telah STERIL & KOSONG! Anda dapat mengklik tombol "Selesai Verifikasi & Alirkan ke Pos DP 2" sekarang.',
          });
          return 'IN_PROGRESS';
        }
        return prev;
      });
    } else if (activePos === 2 && !newFlow.pos3) {
      setDpStatus((prev) => {
        if (prev === 'BLOCKED') {
          setNotification({
            type: 'success',
            msg: '🟢 Pos 03 (Persiapan) kini telah STERIL & KOSONG! Anda dapat mengklik tombol alirkan sekarang untuk memasukkan pasukan.',
          });
          return 'IN_PROGRESS';
        }
        return prev;
      });
    } else if (activePos === 3 && !newFlow.pos4) {
      setDpStatus((prev) => {
        if (prev === 'BLOCKED') {
          setNotification({
            type: 'success',
            msg: '🟢 Pos 04 (Panggung Utama) kini telah STERIL & BEBAS! Anda dapat mengklik tombol alirkan sekarang untuk memasukkan pasukan ke arena.',
          });
          return 'IN_PROGRESS';
        }
        return prev;
      });
    }
  };

  // Reset status lokal HANYA saat event berubah (TIDAK saat pindah tab Pos 1/2/3/4!) & dengarkan BroadcastChannel antar-tab
  useEffect(() => {
    const initial = getInitialFlowState();
    flowStateRef.current = initial;
    setFlowState(initial);
    setDpStatusLoaded(false);

    const handleChannelMsg = (msg) => {
      if (msg.data?.type === 'FLOW_UPDATED' && msg.data?.eventId === selectedEventId && msg.data?.data) {
        flowStateRef.current = msg.data.data;
        setFlowState(msg.data.data);
        checkAutoUnblock(msg.data.data);
        setLastSyncTime(new Date().toLocaleTimeString('id-ID') + ' WIB');
      }
    };

    flowBroadcastChannel?.addEventListener('message', handleChannelMsg);

    return () => {
      flowBroadcastChannel?.removeEventListener('message', handleChannelMsg);
    };
  }, [selectedEventId]);

  // Background auto-polling heartbeat (setiap 3 detik) dari backend DB untuk sinkronisasi multi-device
  const handleRefreshData = async (isManual = false) => {
    if (!isManual && (flowInFlightCountRef.current > 0 || Date.now() < flowGraceUntilRef.current)) {
      return;
    }
    if (isManual) setIsRefreshing(true);
    const fetchSeq = ++statusFetchSeqRef.current;
    const mutationSeqAtStart = timerMutationSeqRef.current;
    const flowSeqAtStart = flowMutationSeqRef.current;
    try {
      const res = await fetch(
        `/api/dp/status?eventId=${encodeURIComponent(selectedEventId)}`,
        { credentials: 'include' }
      );
      const data = await res.json();
      if (fetchSeq !== statusFetchSeqRef.current) return;
      if (
        !isManual &&
        (flowSeqAtStart !== flowMutationSeqRef.current ||
          flowInFlightCountRef.current > 0 ||
          Date.now() < flowGraceUntilRef.current)
      ) {
        return;
      }
      if (res.ok && data.success && data.flowState) {
        setFlowState((prev) => {
          const activePosIds = [
            data.flowState.pos1?.id,
            data.flowState.pos2?.id,
            data.flowState.pos3?.id,
            data.flowState.pos4?.id,
          ].filter(Boolean);
          const completedIds = Array.isArray(data.flowState.completedTeamIds)
            ? data.flowState.completedTeamIds
            : [];
          const syncedCalledIds = Array.from(new Set([...activePosIds, ...completedIds]));
          const syncedTransferredIds = Array.from(
            new Set([
              data.flowState.pos2?.id,
              data.flowState.pos3?.id,
              data.flowState.pos4?.id,
              ...completedIds,
            ].filter(Boolean))
          );

          // Lindungi state timer Pos 4 lokal dari respons polling lama saat mutasi timer baru/sedang berjalan
          const shouldPreserveLocalTimer =
            mutationSeqAtStart !== timerMutationSeqRef.current ||
            timerInFlightRef.current ||
            Date.now() < timerGraceUntilRef.current;

          let nextPos4 = data.flowState.pos4 || null;
          if (shouldPreserveLocalTimer && prev.pos4 && nextPos4 && prev.pos4.id === nextPos4.id) {
            nextPos4 = {
              ...nextPos4,
              timerStatus: prev.pos4.timerStatus,
              timerStartedAt: prev.pos4.timerStartedAt,
              timerStoppedAt: prev.pos4.timerStoppedAt,
              timerDurationSec: prev.pos4.timerDurationSec,
            };
          }

          const merged = {
            ...prev,
            pos1: data.flowState.pos1 || null,
            pos2: data.flowState.pos2 || null,
            pos3: data.flowState.pos3 || null,
            pos4: nextPos4,
            calledTeamIds: syncedCalledIds,
            transferredToPos2TeamIds: syncedTransferredIds,
            completedTeamIds: completedIds,
            isJuriScoringOpen: Boolean(data.flowState.isJuriScoringOpen),
          };
          flowStateRef.current = merged;
          checkAutoUnblock(merged);
          return merged;
        });
        setDpStatusLoaded(true);
        setLastSyncTime(new Date().toLocaleTimeString('id-ID') + ' WIB');
      }
    } catch (e) {
      console.warn('Sync refresh error:', e);
    } finally {
      if (isManual) {
        setTimeout(() => {
          setIsRefreshing(false);
          setNotification({
            type: 'success',
            msg: '✓ Data posisi dan alur antrean seluruh pos berhasil disegarkan dari server.',
          });
        }, 200);
      }
    }
  };

  useEffect(() => {
    handleRefreshData(false);
    const timer = setInterval(() => {
      handleRefreshData(false);
    }, 3000);
    return () => clearInterval(timer);
  }, [selectedEventId]);

  // Ambil data peserta event TERVALIDASI untuk Pos DP Pengecekan Dokumen (100% DB)
  useEffect(() => {
    const fetchParticipants = async () => {
      try {
        const res = await fetch(
          `/api/dp/doc-check/participants?eventId=${encodeURIComponent(selectedEventId)}`,
          { credentials: 'include' }
        );
        const data = await res.json();
        if (res.ok && data.success && Array.isArray(data.participants)) {
          setParticipants(data.participants);
          return;
        }
      } catch (err) {
        console.warn('API Doc Check offline:', err);
      }
      setParticipants([]);
    };

    fetchParticipants();
    const poll = setInterval(fetchParticipants, 6000);
    window.addEventListener('kompas_participants_updated', fetchParticipants);
    return () => {
      clearInterval(poll);
      window.removeEventListener('kompas_participants_updated', fetchParticipants);
    };
  }, [selectedEventId]);

  // Nama Event & hak ganti event dinamis dari DB
  const canSwitchEvent =
    user?.globalRole === 'SUPER_ADMIN' ||
    !userAssignedEvent?.eventId ||
    (user?.assignedEvents?.length || 0) > 1;
  const activeEventObj = availableEvents.find((ev) => ev.id === selectedEventId) || null;
  const eventName =
    activeEventObj?.name ||
    userAssignedEvent?.eventName ||
    'Event Lomba';

  // Nama Operator
  const operatorName =
    user?.fullName ||
    OPERATORS_MAP[selectedEventId]?.[posIndex] ||
    `Petugas Pos 0${posIndex}`;

  // Helper catat log transisi (optimistic + sinkronisasi otomatis dari DB)
  const addTransitionLog = (action, actionType, team) => {
    const timeStr = formatWibTime(new Date());
    const newLog = {
      id: `log-${Date.now()}`,
      time: timeStr,
      orderNumber: team?.queueNumber || team?.orderNumber || '—',
      teamName: team?.teamName || 'PASKIBRA',
      school: team?.schoolName || team?.school || 'Sekolah',
      action,
      actionType,
      operator: operatorName,
      status: actionType === 'JURI_OPEN' ? 'AKTIF' : 'SUKSES',
    };
    setTransitionLogs((prev) => [newLog, ...prev]);
    setTimeout(() => {
      fetchTransitionLogs(selectedEventId, { silent: true });
    }, 600);
  };

  // Tim aktif di pos saat ini sesuai sinkronisasi alur
  const currentActiveTeam =
    posIndex === 1
      ? flowState.pos1
      : posIndex === 2
      ? flowState.pos2
      : posIndex === 3
      ? flowState.pos3
      : flowState.pos4;

  // Reset status alert saat pindah pos/event, dan pulihkan dpStatus saat tim baru masuk ke pos ini
  useEffect(() => {
    setNotification(null);
    setDpStatus('IN_PROGRESS');
  }, [posIndex, selectedEventId]);

  useEffect(() => {
    if (currentActiveTeam?.id) {
      setDpStatus('IN_PROGRESS');
    }
  }, [currentActiveTeam?.id]);

  // Tim antrean untuk Pos 2, 3, 4 (Memberikan visibilitas posisi setiap pasukan secara real-time)
  const queueTeams = participants.map((p) => {
    let statusText = 'Area Tunggu Registrasi';
    if (flowState.completedTeamIds?.includes(p.id)) {
      statusText = '✓ Selesai Tampil (Keluar Arena)';
    } else if (flowState.pos4?.id === p.id) {
      statusText = '🏟️ Sedang Tampil di Pos 04 (Arena)';
    } else if (flowState.pos3?.id === p.id) {
      statusText = '🔥 Sedang Persiapan di Pos 03';
    } else if (flowState.pos2?.id === p.id) {
      statusText = '📸 Sedang Photoshoot di Pos 02';
    } else if (flowState.pos1?.id === p.id) {
      statusText = '📄 Sedang Verifikasi di Pos 01';
    } else if (flowState.transferredToPos2TeamIds?.includes(p.id)) {
      statusText = 'Lolos dari Pos 01';
    }

    return {
      order: p.queueNumber || '01',
      teamName: p.teamName,
      school: p.schoolName || p.school,
      members: 16,
      status: statusText,
      isCurrentActive: currentActiveTeam?.id === p.id,
    };
  });

  // ==============================================================
  // HELPER SINKRONISASI PERPINDAHAN POS KE SERVER (KONFIRMASI DB DULU AGAR PASTI TERSIMPAN)
  // ==============================================================
  const syncDpMoveToServer = ({ participantId, toDpIndex }) => {
    const myFlowSeq = ++flowMutationSeqRef.current;
    flowInFlightCountRef.current += 1;
    flowGraceUntilRef.current = Date.now() + 8000;

    const task = moveQueueRef.current.then(async () => {
      try {
        const res = await fetch('/api/dp/move', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            eventId: selectedEventId,
            participantId,
            toDpIndex,
            operatorName,
          }),
        });
        const data = await res.json();
        if (myFlowSeq !== flowMutationSeqRef.current) {
          return { ok: true, stale: true, data };
        }
        if (!res.ok || !data.success) {
          setDpStatus(data.blocked ? 'BLOCKED' : 'IN_PROGRESS');
          setNotification({
            type: 'danger',
            msg: data.message || `Gagal memindahkan pasukan ke Pos 0${toDpIndex} di server.`,
          });
          return { ok: false, blocked: Boolean(data.blocked), data };
        }
        try {
          window.dispatchEvent(new Event('kompas_participants_updated'));
        } catch {}
        return { ok: true, data };
      } catch (err) {
        console.warn('Failed syncing DP move to backend:', err);
        setNotification({
          type: 'danger',
          msg: 'Gagal terhubung ke server saat memindahkan posisi pasukan. Silakan coba lagi.',
        });
        return { ok: false, error: err };
      } finally {
        flowInFlightCountRef.current = Math.max(0, flowInFlightCountRef.current - 1);
        if (flowInFlightCountRef.current === 0) {
          flowGraceUntilRef.current = Date.now() + 800;
        }
      }
    });

    moveQueueRef.current = task.catch(() => {});
    return task;
  };

  // ==============================================================
  // AKSI 1: PANGGIL PESERTA KE POS 1 (DOKUMEN)
  // ==============================================================
  const handleCallParticipant = async (team) => {
    if (callingTeamId || isMoveSaving) return;
    const latestFlow = flowStateRef.current;
    if (latestFlow.pos1) {
      setNotification({
        type: 'danger',
        msg: `PERINGATAN: Pos 01 sedang memverifikasi ${latestFlow.pos1.teamName}. Selesaikan verifikasi atau alirkan tim aktif terlebih dahulu.`,
      });
      return;
    }

    setCallingTeamId(team.id);
    try {
      const result = await syncDpMoveToServer({
        participantId: team.id,
        toDpIndex: 1,
      });
      if (!result.ok || result.stale) return;

      const nowIso = new Date().toISOString();
      const stampedTeam = {
        ...team,
        enteredAt: nowIso,
        entryTime: formatWibTime(nowIso),
      };

      updateFlowState((prev) => ({
        ...prev,
        pos1: stampedTeam,
        calledTeamIds: Array.from(new Set([...(prev.calledTeamIds || []), team.id])),
      }));
      setDpStatusLoaded(true);
      setDpStatus('IN_PROGRESS');
      setNotification({
        type: 'success',
        msg: `📢 Notifikasi Terkirim: Pasukan ${team.teamName} (${team.schoolName || team.school}) berhasil dipanggil masuk ke Pos 01 untuk verifikasi berkas fisik.`,
      });

      addTransitionLog(
        `📢 Notifikasi Panggilan Masuk ke Pos 01 (Dokumen)`,
        'CALL_POS1',
        team
      );
    } finally {
      setCallingTeamId(null);
    }
  };

  // ==============================================================
  // AKSI 2: KONTROL TIMER PENAMPILAN PASUKAN (KHUSUS POS 4)
  // ==============================================================
  const handleDp4TimerAction = async (action = 'START') => {
    if (!currentActiveTeam) return;
    const normalizedAction = String(action || 'START').toUpperCase();
    const currentStatus = currentActiveTeam.timerStatus || 'IDLE';

    // Abaikan klik ganda pada status yang sudah sama (mis. klik Start saat sudah RUNNING)
    if (
      (normalizedAction === 'START' && currentStatus === 'RUNNING') ||
      (normalizedAction === 'STOP' && currentStatus === 'STOPPED') ||
      (normalizedAction === 'RESET' && currentStatus === 'IDLE')
    ) {
      return;
    }

    const nowIso = new Date().toISOString();
    const mySeq = ++timerMutationSeqRef.current;
    timerInFlightRef.current = true;
    timerGraceUntilRef.current = Date.now() + 5000;

    const prevPos4Snapshot = flowState.pos4 ? { ...flowState.pos4 } : null;

    // Update UI secara instan (tanpa blocking/dimming) memakai state updater fungsional
    updateFlowState((prev) => {
      const basePos4 = prev.pos4 ? { ...prev.pos4 } : { ...currentActiveTeam };
      let optimisticPos4 = basePos4;
      if (normalizedAction === 'START') {
        optimisticPos4 = {
          ...basePos4,
          timerStatus: 'RUNNING',
          timerStartedAt: nowIso,
          timerStoppedAt: null,
          timerDurationSec: null,
        };
      } else if (normalizedAction === 'STOP') {
        const startIso = basePos4.timerStartedAt || nowIso;
        const elapsedSec = computeElapsedSeconds(startIso, nowIso);
        optimisticPos4 = {
          ...basePos4,
          timerStatus: 'STOPPED',
          timerStartedAt: startIso,
          timerStoppedAt: nowIso,
          timerDurationSec: elapsedSec,
        };
      } else {
        optimisticPos4 = {
          ...basePos4,
          timerStatus: 'IDLE',
          timerStartedAt: null,
          timerStoppedAt: null,
          timerDurationSec: null,
        };
      }
      return {
        ...prev,
        pos4: optimisticPos4,
        isJuriScoringOpen: true,
      };
    });

    try {
      const res = await fetch('/api/dp/timer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          eventId: selectedEventId,
          participantId: currentActiveTeam.id,
          action: normalizedAction,
          clientTimestamp: nowIso,
          operatorName,
        }),
      });
      const data = await res.json();

      // Jika sudah ada aksi timer lebih baru dari user, jangan timpa state terbaru
      if (mySeq !== timerMutationSeqRef.current) return;

      if (!res.ok || !data.success) {
        if (prevPos4Snapshot) {
          updateFlowState((prev) => ({ ...prev, pos4: prevPos4Snapshot }));
        }
        setNotification({
          type: 'danger',
          msg: data.message || 'Gagal memperbarui timer penampilan di server.',
        });
        return;
      }

      updateFlowState((prev) => {
        if (!prev.pos4 || prev.pos4.id !== currentActiveTeam.id) return prev;
        return {
          ...prev,
          pos4: {
            ...prev.pos4,
            timerStatus: data.timerStatus || prev.pos4.timerStatus,
            timerStartedAt: data.timerStartedAt !== undefined ? data.timerStartedAt : prev.pos4.timerStartedAt,
            timerStoppedAt: data.timerStoppedAt !== undefined ? data.timerStoppedAt : prev.pos4.timerStoppedAt,
            timerDurationSec: data.durationSeconds !== undefined ? data.durationSeconds : prev.pos4.timerDurationSec,
          },
          isJuriScoringOpen: true,
        };
      });

      const finalDurSec = data.durationSeconds;
      const durBadge = finalDurSec != null ? ` (${formatDurationClock(finalDurSec)})` : '';

      addTransitionLog(
        normalizedAction === 'START'
          ? `⏱️ Timer Penampilan Dimulai (Pos 04)`
          : normalizedAction === 'STOP'
          ? `⏹️ Timer Penampilan Dihentikan${durBadge}`
          : `↺ Timer Penampilan Direset (Pos 04)`,
        `TIMER_${normalizedAction}`,
        currentActiveTeam
      );
    } catch (err) {
      console.warn('Failed syncing DP 4 timer action to backend:', err);
    } finally {
      if (mySeq === timerMutationSeqRef.current) {
        timerInFlightRef.current = false;
        timerGraceUntilRef.current = Date.now() + 2500;
      }
    }
  };

  // ==============================================================
  // AKSI 3: SELESAI POS DP & ALIRKAN PASUKAN DENGAN ATOMIC LOCK (TERKONFIRMASI DB)
  // ==============================================================
  const handleFinishDP = async () => {
    if (isMoveSaving || callingTeamId) return;
    const latestFlow = flowStateRef.current;
    const activeTeamAtPos =
      posIndex === 1
        ? latestFlow.pos1
        : posIndex === 2
        ? latestFlow.pos2
        : posIndex === 3
        ? latestFlow.pos3
        : latestFlow.pos4;
    if (!activeTeamAtPos) return;

    if (posIndex === 1) {
      if (latestFlow.pos2) {
        setDpStatus('BLOCKED');
        setNotification({
          type: 'danger',
          msg: `⛔ PERINGATAN ATOMIC LOCK: Pos 02 (Photoshoot) sedang terisi pasukan "${latestFlow.pos2.teamName}"! Pasukan "${activeTeamAtPos.teamName}" tertahan di Pos 01 sampai Pos 02 mengalirkan timnya ke Pos 03.`,
        });
        return;
      }

      setIsMoveSaving(true);
      try {
        const result = await syncDpMoveToServer({
          participantId: activeTeamAtPos.id,
          toDpIndex: 2,
        });
        if (!result.ok || result.stale) return;

        const nowIso = new Date().toISOString();
        updateFlowState((prev) => ({
          ...prev,
          pos1: null,
          pos2: { ...activeTeamAtPos, enteredAt: nowIso, entryTime: formatWibTime(nowIso) },
          transferredToPos2TeamIds: Array.from(
            new Set([...(prev.transferredToPos2TeamIds || []), activeTeamAtPos.id])
          ),
        }));
        setDpStatus('COMPLETED');
        setNotification({
          type: 'success',
          msg: `SUKSES: Berkas kontingen ${activeTeamAtPos.teamName} diverifikasi sah! Pasukan dialirkan ke Pos 02 (Photoshoot). Silakan panggil tim berikutnya pada antrean Pos 01 atau buka Pos 02.`,
        });

        addTransitionLog(
          `➡️ Transisi dari Pos 01 ke Pos 02 (Photoshoot)`,
          'MOVE_POS2',
          activeTeamAtPos
        );
      } finally {
        setIsMoveSaving(false);
      }
    } else if (posIndex === 2) {
      if (latestFlow.pos3) {
        setDpStatus('BLOCKED');
        setNotification({
          type: 'danger',
          msg: `⛔ PERINGATAN ATOMIC LOCK: Pos 03 (Persiapan) sedang terisi pasukan "${latestFlow.pos3.teamName}"! Pasukan "${activeTeamAtPos.teamName}" tertahan di Pos 02 sampai Pos 03 mengalirkan timnya ke Pos 04.`,
        });
        return;
      }

      setIsMoveSaving(true);
      try {
        const result = await syncDpMoveToServer({
          participantId: activeTeamAtPos.id,
          toDpIndex: 3,
        });
        if (!result.ok || result.stale) return;

        const nowIso = new Date().toISOString();
        updateFlowState((prev) => ({
          ...prev,
          pos2: null,
          pos3: { ...activeTeamAtPos, enteredAt: nowIso, entryTime: formatWibTime(nowIso) },
        }));
        setDpStatus('COMPLETED');
        setNotification({
          type: 'success',
          msg: `SUKSES: Sesi foto selesai! Pasukan ${activeTeamAtPos.teamName} dialirkan ke Pos 03 (Daerah Persiapan & Pemanasan). Pos 02 kini steril untuk tim berikutnya.`,
        });

        addTransitionLog(
          `➡️ Transisi dari Pos 02 ke Pos 03 (Persiapan)`,
          'MOVE_POS3',
          activeTeamAtPos
        );
      } finally {
        setIsMoveSaving(false);
      }
    } else if (posIndex === 3) {
      if (latestFlow.pos4) {
        setDpStatus('BLOCKED');
        setNotification({
          type: 'danger',
          msg: `⛔ PERINGATAN ATOMIC LOCK: Pos 04 (Panggung Utama) sedang terisi pasukan "${latestFlow.pos4.teamName}" yang sedang tampil di arena! Pasukan "${activeTeamAtPos.teamName}" tertahan di Pos 03 sampai arena utama selesai.`,
        });
        return;
      }

      setIsMoveSaving(true);
      try {
        const result = await syncDpMoveToServer({
          participantId: activeTeamAtPos.id,
          toDpIndex: 4,
        });
        if (!result.ok || result.stale) return;

        const nowIso = new Date().toISOString();
        updateFlowState((prev) => ({
          ...prev,
          pos3: null,
          pos4: {
            ...activeTeamAtPos,
            enteredAt: nowIso,
            timerStartedAt: null,
            timerStoppedAt: null,
            timerStatus: 'IDLE',
            timerDurationSec: null,
            entryTime: formatWibTime(nowIso),
          },
          isJuriScoringOpen: true,
        }));
        try {
          localStorage.setItem('kompas_dp4_scoring_opened', 'true');
          window.dispatchEvent(new Event('kompas_dp4_scoring_changed'));
        } catch (e) {}

        setDpStatus('COMPLETED');
        setNotification({
          type: 'success',
          msg: `SUKSES: Persiapan tuntas! Pasukan ${activeTeamAtPos.teamName} resmi tersimpan di Pos 04 (Panggung Utama). Penilaian Dewan Juri otomatis terbuka & panel timer Pos 04 siap dimulai.`,
        });

        addTransitionLog(
          `➡️ Transisi dari Pos 03 ke Pos 04 (Panggung Utama · Juri Otomatis Terbuka)`,
          'MOVE_POS4',
          activeTeamAtPos
        );
      } finally {
        setIsMoveSaving(false);
      }
    } else if (posIndex === 4) {
      let recordedDurationSec = null;
      if (activeTeamAtPos.timerStatus === 'STOPPED' && activeTeamAtPos.timerDurationSec != null) {
        recordedDurationSec = Number(activeTeamAtPos.timerDurationSec);
      } else if (activeTeamAtPos.timerStatus === 'RUNNING' && activeTeamAtPos.timerStartedAt) {
        recordedDurationSec = computeElapsedSeconds(activeTeamAtPos.timerStartedAt);
      }

      setIsMoveSaving(true);
      try {
        const result = await syncDpMoveToServer({
          participantId: activeTeamAtPos.id,
          toDpIndex: 5,
        });
        if (!result.ok || result.stale) return;

        if (result.data?.performanceDurationSec != null) {
          recordedDurationSec = Number(result.data.performanceDurationSec);
        }

        updateFlowState((prev) => ({
          ...prev,
          pos4: null,
          isJuriScoringOpen: false,
          completedTeamIds: Array.from(
            new Set([...(prev.completedTeamIds || []), activeTeamAtPos.id])
          ),
        }));
        try {
          localStorage.removeItem('kompas_dp4_scoring_opened');
          window.dispatchEvent(new Event('kompas_dp4_scoring_changed'));
        } catch (e) {}

        const durationText =
          recordedDurationSec != null
            ? ` Durasi penampilan tercatat: ${formatDurationClock(recordedDurationSec)} (${formatDurationReadable(recordedDurationSec)}).`
            : '';

        setDpStatus('COMPLETED');
        setNotification({
          type: 'success',
          msg: `SUKSES: Pasukan ${activeTeamAtPos.teamName} telah selesai tampil dan dibubarkan keluar arena!${durationText} Lapangan utama steril dan siap untuk nomor urut berikutnya.`,
        });
        addTransitionLog(
          `🏁 Pasukan Selesai Tampil & Dibubarkan Keluar Arena${recordedDurationSec != null ? ` (${formatDurationClock(recordedDurationSec)})` : ''}`,
          'FINISH_PERFORMANCE',
          activeTeamAtPos
        );
      } finally {
        setIsMoveSaving(false);
      }
    }
  };

  // ==============================================================
  // AKSI 4: RESET ALUR SIMULASI UNTUK UJI COBA ULANG
  // ==============================================================
  const handleResetFlow = async () => {
    const myFlowSeq = ++flowMutationSeqRef.current;
    flowInFlightCountRef.current += 1;
    flowGraceUntilRef.current = Date.now() + 8000;

    saveFlowState(getInitialFlowState());
    try {
      localStorage.removeItem('kompas_dp4_scoring_opened');
      window.dispatchEvent(new Event('kompas_dp4_scoring_changed'));
    } catch (e) {}

    const task = moveQueueRef.current.then(async () => {
      try {
        await fetch('/api/dp/reset', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ eventId: selectedEventId }),
        });
      } catch (err) {
        console.warn('Failed resetting DP flow on backend:', err);
      } finally {
        flowInFlightCountRef.current = Math.max(0, flowInFlightCountRef.current - 1);
        if (flowInFlightCountRef.current === 0 && myFlowSeq === flowMutationSeqRef.current) {
          flowGraceUntilRef.current = Date.now() + 800;
        }
      }
    });
    moveQueueRef.current = task.catch(() => {});
    await task;

    setDpStatus('IN_PROGRESS');
    setNotification({
      type: 'success',
      msg: `✓ Alur ${eventName} berhasil direset di server! Seluruh pos kini steril dan siap digunakan kembali dari awal Pos 01.`,
    });
  };

  // ==============================================================
  // JIKA SEDANG DI TAB: RIWAYAT TRANSISI
  // ==============================================================
  if (activeTab === 'logs') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem', maxWidth: '1000px', margin: '0 auto', fontFamily: 'var(--font-sans)' }}>
        <PanitiaDPTransitionLogs
          logs={transitionLogs}
          eventName={eventName}
          loading={logsLoading}
          onRefresh={() => fetchTransitionLogs(selectedEventId, { silent: false })}
        />
      </div>
    );
  }

  const activeTeamFull = currentActiveTeam?.id
    ? participants.find((p) => p.id === currentActiveTeam.id) || null
    : null;

  // ==============================================================
  // RENDER TAB: WORKSTATION / ANTREAN PASUKAN
  // ==============================================================
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem', maxWidth: '1000px', margin: '0 auto', fontFamily: 'var(--font-sans)' }}>
      {/* 1. Header Workstation Pos DP dengan Pos Switcher, Event Selector Dinamis DB & Live Sync Control */}
      <PanitiaDPHeader
        posIndex={posIndex}
        onSelectPos={(idx) => setPosIndex(idx)}
        eventId={selectedEventId}
        events={availableEvents}
        canSwitchEvent={canSwitchEvent}
        onSelectEvent={(eId) => setSelectedEventId(eId)}
        eventName={eventName}
        operatorName={operatorName}
        targetDpCapacity={targetDpCapacity}
        onToggleTargetCapacity={() => setTargetDpCapacity(targetDpCapacity === 'AVAILABLE' ? 'FULL' : 'AVAILABLE')}
        onResetFlow={handleResetFlow}
        onRefresh={() => handleRefreshData(true)}
        isRefreshing={isRefreshing}
        lastSyncTime={lastSyncTime}
      />

      {/* 2. Kartu Workstation Spesifik (Pos 1 Dokumen vs Pos 2 Photoshoot vs Pos 3 Persiapan vs Pos 4 Panggung) */}
      <PanitiaDPWorkstation
        posIndex={posIndex}
        notification={notification}
        dpStatus={dpStatus}
        onFinishDP={handleFinishDP}
        teamName={currentActiveTeam?.teamName}
        school={currentActiveTeam?.schoolName || currentActiveTeam?.school}
        orderNumber={currentActiveTeam?.queueNumber || currentActiveTeam?.orderNumber}
        members={activeTeamFull?.membersCount ?? currentActiveTeam?.membersCount ?? currentActiveTeam?.members ?? 16}
        entryTime={
          currentActiveTeam?.entryTime ||
          (currentActiveTeam?.enteredAt ? formatWibTime(currentActiveTeam.enteredAt) : '-')
        }
        activeTeamData={activeTeamFull}
        allParticipants={participants}
        dp4TimerState={
          posIndex === 4 && currentActiveTeam
            ? {
                status:
                  currentActiveTeam.timerStatus ||
                  (currentActiveTeam.timerStartedAt
                    ? currentActiveTeam.timerStoppedAt
                      ? 'STOPPED'
                      : 'RUNNING'
                    : 'IDLE'),
                startedAt: currentActiveTeam.timerStartedAt || null,
                stoppedAt: currentActiveTeam.timerStoppedAt || null,
                durationSeconds: currentActiveTeam.timerDurationSec ?? null,
              }
            : null
        }
        dp4TimerBusy={false}
        onDp4TimerAction={handleDp4TimerAction}
        isMoveSaving={isMoveSaving}
      />

      {/* 3. Antrean Tim: Seluruh Peserta di Pos 1 vs Status Alur Real-time di Pos 2, 3, 4 */}
      <PanitiaDPQueue
        posIndex={posIndex}
        title={`Antrean Tim Menunggu Masuk ke Pos 0${posIndex}`}
        queueItems={queueTeams}
        allParticipants={participants}
        activeTeamId={currentActiveTeam?.id}
        calledTeamIds={flowState.calledTeamIds || []}
        transferredTeamIds={flowState.transferredToPos2TeamIds || []}
        dpStatusLoaded={dpStatusLoaded}
        callingTeamId={callingTeamId}
        onCallParticipant={handleCallParticipant}
      />
    </div>
  );
}
