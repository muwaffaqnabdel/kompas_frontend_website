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
  const [decisionPointsList, setDecisionPointsList] = useState([]);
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
  const statusInFlightRef = useRef(false);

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
  const checkAutoUnblock = (newFlow, dpsMeta = decisionPointsList) => {
    const activePos = posIndexRef.current;
    const totalCount =
      (Array.isArray(dpsMeta) && dpsMeta.length > 0 ? dpsMeta.length : null) ||
      newFlow?.finalDpOrder ||
      4;
    if (activePos >= 1 && activePos < totalCount) {
      const nextOrder = activePos + 1;
      const nextDp = Array.isArray(dpsMeta) ? dpsMeta.find((d) => d.id === nextOrder) : null;
      const nextName = nextDp?.name || `Pos 0${nextOrder}`;
      if (!newFlow[`pos${nextOrder}`]) {
        setDpStatus((prev) => {
          if (prev === 'BLOCKED') {
            setNotification({
              type: 'success',
              msg: `🟢 ${nextName} kini telah STERIL & KOSONG! Anda dapat mengklik tombol alirkan sekarang untuk memasukkan pasukan.`,
            });
            return 'IN_PROGRESS';
          }
          return prev;
        });
      }
    }
  };

  // Reset status lokal HANYA saat event berubah (TIDAK saat pindah tab Pos 1..N!) & dengarkan BroadcastChannel antar-tab
  useEffect(() => {
    const initial = getInitialFlowState();
    flowStateRef.current = initial;
    setFlowState(initial);
    setDecisionPointsList([]);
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

  // Background auto-polling heartbeat (setiap 4 detik) dari backend DB untuk sinkronisasi multi-device
  const handleRefreshData = async (isManual = false) => {
    if (!isManual && (flowInFlightCountRef.current > 0 || Date.now() < flowGraceUntilRef.current)) {
      return;
    }
    if (!isManual && statusInFlightRef.current) {
      return;
    }
    if (isManual) setIsRefreshing(true);
    statusInFlightRef.current = true;
    const fetchSeq = ++statusFetchSeqRef.current;
    const mutationSeqAtStart = timerMutationSeqRef.current;
    const flowSeqAtStart = flowMutationSeqRef.current;
    let refreshSucceeded = false;
    let refreshErrorMsg = '';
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
        const incomingDps = Array.isArray(data.decisionPoints) ? data.decisionPoints : [];
        if (incomingDps.length > 0) {
          setDecisionPointsList(incomingDps);
        }
        const resolvedStageOrder =
          data.stageDpOrder ||
          data.flowState.stageDpOrder ||
          incomingDps.find((d) => d.isStagePos)?.id ||
          incomingDps.length ||
          4;
        const resolvedFinalOrder =
          data.finalDpOrder || data.flowState.finalDpOrder || incomingDps.length || 4;
        const stageKey = `pos${resolvedStageOrder}`;

        setFlowState((prev) => {
          const dynamicPosEntries = {};
          const activePosIds = [];
          const syncedTransferredList = [];
          const maxSlot = Math.max(4, resolvedFinalOrder);
          for (let i = 1; i <= maxSlot; i += 1) {
            const key = `pos${i}`;
            const val = data.flowState[key] || null;
            dynamicPosEntries[key] = val;
            if (val?.id) {
              activePosIds.push(val.id);
              if (i >= 2) syncedTransferredList.push(val.id);
            }
          }

          const completedIds = Array.isArray(data.flowState.completedTeamIds)
            ? data.flowState.completedTeamIds
            : [];
          const syncedCalledIds = Array.from(new Set([...activePosIds, ...completedIds]));
          const syncedTransferredIds = Array.from(
            new Set([...syncedTransferredList, ...completedIds].filter(Boolean))
          );

          // Lindungi state timer Pos Arena Utama lokal dari respons polling lama saat mutasi timer baru/sedang berjalan
          const shouldPreserveLocalTimer =
            mutationSeqAtStart !== timerMutationSeqRef.current ||
            timerInFlightRef.current ||
            Date.now() < timerGraceUntilRef.current;

          let nextStageTeam = dynamicPosEntries[stageKey] || null;
          if (shouldPreserveLocalTimer && prev[stageKey] && nextStageTeam && prev[stageKey].id === nextStageTeam.id) {
            nextStageTeam = {
              ...nextStageTeam,
              timerStatus: prev[stageKey].timerStatus,
              timerStartedAt: prev[stageKey].timerStartedAt,
              timerStoppedAt: prev[stageKey].timerStoppedAt,
              timerDurationSec: prev[stageKey].timerDurationSec,
            };
          }
          dynamicPosEntries[stageKey] = nextStageTeam;

          const merged = {
            ...prev,
            ...dynamicPosEntries,
            stageDpOrder: resolvedStageOrder,
            finalDpOrder: resolvedFinalOrder,
            calledTeamIds: syncedCalledIds,
            transferredToPos2TeamIds: syncedTransferredIds,
            completedTeamIds: completedIds,
            isJuriScoringOpen: Boolean(data.flowState.isJuriScoringOpen),
          };
          flowStateRef.current = merged;
          checkAutoUnblock(merged, incomingDps);
          return merged;
        });
        setDpStatusLoaded(true);
        setLastSyncTime(new Date().toLocaleTimeString('id-ID') + ' WIB');
        refreshSucceeded = true;
      } else {
        refreshErrorMsg = data?.message || 'Gagal memuat status pos DP dari server.';
      }
    } catch (e) {
      console.warn('Sync refresh error:', e);
      refreshErrorMsg = e?.message || 'Koneksi ke server terputus saat memuat status pos DP.';
    } finally {
      if (fetchSeq === statusFetchSeqRef.current) {
        statusInFlightRef.current = false;
      }
      if (isManual) {
        setTimeout(() => {
          setIsRefreshing(false);
          if (refreshSucceeded) {
            setNotification({
              type: 'success',
              msg: '✓ Data posisi dan alur antrean seluruh pos berhasil disegarkan dari server.',
            });
          } else if (refreshErrorMsg) {
            setNotification({
              type: 'danger',
              msg: `Gagal menyegarkan status pos DP: ${refreshErrorMsg}`,
            });
          }
        }, 200);
      }
    }
  };

  useEffect(() => {
    statusInFlightRef.current = false;
    handleRefreshData(false);
    const timer = setInterval(() => {
      handleRefreshData(false);
    }, 4000);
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

  // Metadata Pos DP Dinamis sesuai konfigurasi event
  const sortedDps = Array.isArray(decisionPointsList)
    ? [...decisionPointsList].sort((a, b) => (a.id || 0) - (b.id || 0))
    : [];
  const totalDps = sortedDps.length > 0 ? sortedDps.length : flowState.finalDpOrder || 4;
  const stageDpMeta =
    sortedDps.find(
      (d) => d.isStagePos || String(d.code || '').toUpperCase() === 'STAGE_PERFORMANCE'
    ) ||
    sortedDps[sortedDps.length - 1] ||
    null;
  const stageDpOrder = stageDpMeta?.id || flowState.stageDpOrder || totalDps;
  const currentDpMeta = sortedDps.find((d) => d.id === posIndex) || null;
  const nextDpMeta = sortedDps.find((d) => d.id === posIndex + 1) || null;
  const isCurrentStagePos = Boolean(
    currentDpMeta?.isStagePos ||
      String(currentDpMeta?.code || '').toUpperCase() === 'STAGE_PERFORMANCE' ||
      posIndex === stageDpOrder
  );

  // Pastikan posIndex selalu valid saat pindah event yang jumlah DP-nya berbeda (misal 4 -> 3)
  useEffect(() => {
    if (sortedDps.length > 0 && !sortedDps.some((d) => d.id === posIndex)) {
      setPosIndex(stageDpOrder || sortedDps[0].id || 1);
    }
  }, [sortedDps.length, posIndex, stageDpOrder]);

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
  const currentActiveTeam = flowState[`pos${posIndex}`] || null;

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

  // Tim antrean untuk Pos 2..N (Memberikan visibilitas posisi setiap pasukan secara real-time)
  const queueTeams = participants.map((p) => {
    let statusText = 'Area Tunggu Registrasi';
    if (flowState.completedTeamIds?.includes(p.id)) {
      statusText = '✓ Selesai Tampil (Keluar Arena)';
    } else {
      let matchedActiveText = null;
      const checkOrder = sortedDps.length > 0 ? sortedDps : [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }];
      for (let i = checkOrder.length - 1; i >= 0; i -= 1) {
        const dpItem = checkOrder[i];
        if (flowState[`pos${dpItem.id}`]?.id === p.id) {
          const codeUpper = String(dpItem.code || '').toUpperCase();
          if (dpItem.isStagePos || codeUpper === 'STAGE_PERFORMANCE' || dpItem.id === stageDpOrder) {
            matchedActiveText = `🏟️ Sedang Tampil di Pos 0${dpItem.id} (Arena)`;
          } else if (codeUpper === 'PHOTOSHOOT' || dpItem.id === 2) {
            matchedActiveText = `📸 Sedang Photoshoot di Pos 0${dpItem.id}`;
          } else if (codeUpper === 'DOC_CHECK' || dpItem.id === 1) {
            matchedActiveText = `📄 Sedang Verifikasi di Pos 0${dpItem.id}`;
          } else {
            matchedActiveText = `🔥 Sedang Persiapan di Pos 0${dpItem.id}`;
          }
          break;
        }
      }
      if (matchedActiveText) {
        statusText = matchedActiveText;
      } else if (flowState.transferredToPos2TeamIds?.includes(p.id)) {
        statusText = 'Lolos dari Pos 01';
      }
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
  // AKSI 2: KONTROL TIMER PENAMPILAN PASUKAN (POS ARENA UTAMA)
  // ==============================================================
  const handleDp4TimerAction = async (action = 'START') => {
    if (!currentActiveTeam) return;
    const normalizedAction = String(action || 'START').toUpperCase();
    const currentStatus = currentActiveTeam.timerStatus || 'IDLE';
    const stageKey = `pos${stageDpOrder}`;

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

    const prevStageSnapshot = flowState[stageKey] ? { ...flowState[stageKey] } : null;

    // Update UI secara instan (tanpa blocking/dimming) memakai state updater fungsional
    updateFlowState((prev) => {
      const baseStage = prev[stageKey] ? { ...prev[stageKey] } : { ...currentActiveTeam };
      let optimisticStage = baseStage;
      if (normalizedAction === 'START') {
        optimisticStage = {
          ...baseStage,
          timerStatus: 'RUNNING',
          timerStartedAt: nowIso,
          timerStoppedAt: null,
          timerDurationSec: null,
        };
      } else if (normalizedAction === 'STOP') {
        const startIso = baseStage.timerStartedAt || nowIso;
        const elapsedSec = computeElapsedSeconds(startIso, nowIso);
        optimisticStage = {
          ...baseStage,
          timerStatus: 'STOPPED',
          timerStartedAt: startIso,
          timerStoppedAt: nowIso,
          timerDurationSec: elapsedSec,
        };
      } else {
        optimisticStage = {
          ...baseStage,
          timerStatus: 'IDLE',
          timerStartedAt: null,
          timerStoppedAt: null,
          timerDurationSec: null,
        };
      }
      return {
        ...prev,
        [stageKey]: optimisticStage,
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
        if (prevStageSnapshot) {
          updateFlowState((prev) => ({ ...prev, [stageKey]: prevStageSnapshot }));
        }
        setNotification({
          type: 'danger',
          msg: data.message || 'Gagal memperbarui timer penampilan di server.',
        });
        return;
      }

      updateFlowState((prev) => {
        if (!prev[stageKey] || prev[stageKey].id !== currentActiveTeam.id) return prev;
        return {
          ...prev,
          [stageKey]: {
            ...prev[stageKey],
            timerStatus: data.timerStatus || prev[stageKey].timerStatus,
            timerStartedAt: data.timerStartedAt !== undefined ? data.timerStartedAt : prev[stageKey].timerStartedAt,
            timerStoppedAt: data.timerStoppedAt !== undefined ? data.timerStoppedAt : prev[stageKey].timerStoppedAt,
            timerDurationSec: data.durationSeconds !== undefined ? data.durationSeconds : prev[stageKey].timerDurationSec,
          },
          isJuriScoringOpen: true,
        };
      });

      const finalDurSec = data.durationSeconds;
      const durBadge = finalDurSec != null ? ` (${formatDurationClock(finalDurSec)})` : '';

      addTransitionLog(
        normalizedAction === 'START'
          ? `⏱️ Timer Penampilan Dimulai (Pos 0${stageDpOrder})`
          : normalizedAction === 'STOP'
          ? `⏹️ Timer Penampilan Dihentikan${durBadge}`
          : `↺ Timer Penampilan Direset (Pos 0${stageDpOrder})`,
        `TIMER_${normalizedAction}`,
        currentActiveTeam
      );
    } catch (err) {
      console.warn('Failed syncing stage timer action to backend:', err);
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
    const currentKey = `pos${posIndex}`;
    const activeTeamAtPos = latestFlow[currentKey];
    if (!activeTeamAtPos) return;

    if (isCurrentStagePos || posIndex >= totalDps) {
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
          toDpIndex: totalDps + 1,
        });
        if (!result.ok || result.stale) return;

        if (result.data?.performanceDurationSec != null) {
          recordedDurationSec = Number(result.data.performanceDurationSec);
        }

        updateFlowState((prev) => ({
          ...prev,
          [currentKey]: null,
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
      return;
    }

    const nextOrder = posIndex + 1;
    const nextKey = `pos${nextOrder}`;
    const nextMeta = sortedDps.find((d) => d.id === nextOrder) || null;
    const nextDisplayName = nextMeta?.name || `Pos 0${nextOrder}`;
    const nextIsStage = Boolean(
      nextMeta?.isStagePos ||
        String(nextMeta?.code || '').toUpperCase() === 'STAGE_PERFORMANCE' ||
        nextOrder === stageDpOrder
    );

    if (latestFlow[nextKey]) {
      setDpStatus('BLOCKED');
      setNotification({
        type: 'danger',
        msg: `⛔ PERINGATAN ATOMIC LOCK: ${nextDisplayName} sedang terisi pasukan "${latestFlow[nextKey].teamName}"! Pasukan "${activeTeamAtPos.teamName}" tertahan di Pos 0${posIndex} sampai ${nextDisplayName} selesai.`,
      });
      return;
    }

    setIsMoveSaving(true);
    try {
      const result = await syncDpMoveToServer({
        participantId: activeTeamAtPos.id,
        toDpIndex: nextOrder,
      });
      if (!result.ok || result.stale) return;

      const nowIso = new Date().toISOString();
      const baseNextTeam = {
        ...activeTeamAtPos,
        enteredAt: nowIso,
        entryTime: formatWibTime(nowIso),
      };

      updateFlowState((prev) => ({
        ...prev,
        [currentKey]: null,
        [nextKey]: nextIsStage
          ? {
              ...baseNextTeam,
              timerStartedAt: null,
              timerStoppedAt: null,
              timerStatus: 'IDLE',
              timerDurationSec: null,
            }
          : baseNextTeam,
        ...(posIndex === 1
          ? {
              transferredToPos2TeamIds: Array.from(
                new Set([...(prev.transferredToPos2TeamIds || []), activeTeamAtPos.id])
              ),
            }
          : {}),
        ...(nextIsStage ? { isJuriScoringOpen: true } : {}),
      }));

      if (nextIsStage) {
        try {
          localStorage.setItem('kompas_dp4_scoring_opened', 'true');
          window.dispatchEvent(new Event('kompas_dp4_scoring_changed'));
        } catch (e) {}
      }

      setDpStatus('COMPLETED');
      setNotification({
        type: 'success',
        msg: nextIsStage
          ? `SUKSES: Tahap Pos 0${posIndex} tuntas! Pasukan ${activeTeamAtPos.teamName} resmi tersimpan di ${nextDisplayName}. Penilaian Dewan Juri otomatis terbuka & panel timer Pos 0${nextOrder} siap dimulai.`
          : `SUKSES: Tahap Pos 0${posIndex} tuntas! Pasukan ${activeTeamAtPos.teamName} dialirkan ke ${nextDisplayName}. Pos 0${posIndex} kini steril untuk tim berikutnya.`,
      });

      addTransitionLog(
        nextIsStage
          ? `➡️ Transisi dari Pos 0${posIndex} ke Pos 0${nextOrder} (${nextDisplayName} · Juri Otomatis Terbuka)`
          : `➡️ Transisi dari Pos 0${posIndex} ke Pos 0${nextOrder} (${nextDisplayName})`,
        `MOVE_POS${nextOrder}`,
        activeTeamAtPos
      );
    } finally {
      setIsMoveSaving(false);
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
        decisionPoints={sortedDps}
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

      {/* 2. Kartu Workstation Spesifik (Dinamis Pos 1..N sesuai konfigurasi Event) */}
      <PanitiaDPWorkstation
        posIndex={posIndex}
        decisionPoints={sortedDps}
        isStagePos={isCurrentStagePos}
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
          isCurrentStagePos && currentActiveTeam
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

      {/* 3. Antrean Tim: Seluruh Peserta di Pos 1 vs Status Alur Real-time di Pos 2..N */}
      <PanitiaDPQueue
        posIndex={posIndex}
        decisionPoints={sortedDps}
        stageDpOrder={stageDpOrder}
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
