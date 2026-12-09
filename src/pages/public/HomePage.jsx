import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Users,
  Calendar,
  ChevronRight,
  Play,
  Mic,
  Check,
  RotateCcw,
  CheckCircle2,
  Plus,
  Minus,
} from 'lucide-react';
import { getStoredBanner } from '../../data/publicEvents';

// ---------------------------------------------------------------------------
// FORMATION BACKGROUND PARALLAX (PASKIBRA MARCHING FORMATION DOTS & LINES)
// ---------------------------------------------------------------------------
function FormationBackgroundParallax({ scrollY, isMobile, prefersReducedMotion }) {
  if (prefersReducedMotion) return null;

  // Desktop: 2 layer dengan kecepatan pergerakan berbeda untuk kedalaman visual
  // Layer 1: Formasi titik barisan (Shaf & Banjar) bergerak santai (0.05x)
  // Layer 2: Garis geometri pandu lapangan bergerak lebih dalam (0.11x)
  // Mobile: 1 layer sederhana (0.025x) tanpa layer kedua agar ringan
  const offset1 = isMobile ? scrollY * 0.025 : scrollY * 0.05;
  const offset2 = isMobile ? 0 : scrollY * 0.11;

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        pointerEvents: 'none',
        zIndex: 0,
        overflow: 'hidden',
      }}
    >
      {/* LAYER 1: FORMATION DOTS & SHAF/BANJAR GUIDE LINES */}
      <svg
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '140%',
          transform: `translate3d(0, ${-offset1}px, 0)`,
          willChange: 'transform',
        }}
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          {/* Pola Barisan Shaf & Banjar (48px x 48px) */}
          <pattern id="paskibra-shaf-banjar" width="48" height="48" patternUnits="userSpaceOnUse">
            {/* Garis Shaf Horizontal Tipis */}
            <line x1="0" y1="24" x2="48" y2="24" stroke="#172A46" strokeWidth="0.5" strokeDasharray="2 6" opacity="0.04" />
            {/* Garis Banjar Vertikal Tipis */}
            <line x1="24" y1="0" x2="24" y2="48" stroke="#172A46" strokeWidth="0.5" strokeDasharray="2 6" opacity="0.04" />
            {/* Titik Formasi Pasukan (Formation Dot) */}
            <circle cx="24" cy="24" r="1.6" fill="#172A46" opacity="0.065" />
          </pattern>

          {/* Aksentuasi Titik Penjuru & Danton (Interval 192px) */}
          <pattern id="paskibra-danton-accent" width="192" height="192" patternUnits="userSpaceOnUse">
            <circle cx="96" cy="96" r="2.4" fill="#C94B3C" opacity="0.09" />
            <circle cx="96" cy="96" r="6" fill="none" stroke="#C94B3C" strokeWidth="0.5" opacity="0.055" />
          </pattern>
        </defs>

        <rect width="100%" height="100%" fill="url(#paskibra-shaf-banjar)" />
        <rect width="100%" height="100%" fill="url(#paskibra-danton-accent)" />
      </svg>

      {/* LAYER 2 (DESKTOP ONLY): GEOMETRIC FIELD BOUNDARIES & ALIGNMENT ANGLES */}
      {!isMobile && (
        <svg
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '160%',
            transform: `translate3d(0, ${-offset2}px, 0)`,
            willChange: 'transform',
          }}
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Sudut Penjuru & Titik Sumbu Lapangan Paskibra */}
          <g stroke="#1F8A78" strokeWidth="0.75" fill="none" opacity="0.045">
            {/* Sudut Kiri Atas */}
            <path d="M 60 140 L 60 100 L 100 100" />
            {/* Sudut Kanan Atas */}
            <path d="M 1180 140 L 1180 100 L 1140 100" />

            {/* Sumbu Simetri Formasi */}
            <line x1="620" y1="480" x2="620" y2="520" strokeDasharray="3 3" />
            <line x1="600" y1="500" x2="640" y2="500" strokeDasharray="3 3" />
            <circle cx="620" cy="500" r="14" strokeDasharray="2 3" />

            {/* Sudut Bawah */}
            <path d="M 80 1100 L 80 1140 L 120 1140" />
            <path d="M 1160 1100 L 1160 1140 L 1120 1140" />
          </g>

          {/* Garis Diagonal Formasi Berdisiplin */}
          <g stroke="#172A46" strokeWidth="0.5" strokeDasharray="4 8" opacity="0.03">
            <line x1="120" y1="240" x2="320" y2="440" />
            <line x1="1120" y1="240" x2="920" y2="440" />
            <line x1="160" y1="1300" x2="360" y2="1500" />
            <line x1="1080" y1="1300" x2="880" y2="1500" />
          </g>
        </svg>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// ANIMATED COUNT-UP NUMBER (TABULAR, SMOOTH EASE-OUT, NO FLICKER ON REVALIDATE)
// ---------------------------------------------------------------------------
const HOME_STATS_CACHE_KEY = 'kompas_home_stats_v1';

function readCachedHomeStats() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(HOME_STATS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed.totalTeams === 'number' &&
      typeof parsed.activeEventsCount === 'number'
    ) {
      return parsed;
    }
  } catch {}
  return null;
}

function saveCachedHomeStats(totalTeams, activeEventsCount) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      HOME_STATS_CACHE_KEY,
      JSON.stringify({ totalTeams, activeEventsCount, updatedAt: Date.now() })
    );
  } catch {}
}

function AnimatedStatNumber({ target = 0, suffix = '', active = false, reducedMotion = false, duration = 1100 }) {
  const [displayValue, setDisplayValue] = useState(0);
  const currentValRef = useRef(0);

  useEffect(() => {
    const endVal = Math.max(0, Number(target) || 0);
    if (!active) return;

    const startVal = currentValRef.current;
    if (reducedMotion || endVal === startVal) {
      currentValRef.current = endVal;
      setDisplayValue(endVal);
      return;
    }

    let rafId = null;
    const startTime = performance.now();
    const delta = endVal - startVal;

    const tick = (now) => {
      const progress = Math.min(1, (now - startTime) / duration);
      // Cubic ease-out for crisp deceleration like Voiceflow stats
      const eased = 1 - Math.pow(1 - progress, 3);
      const nextVal = Math.round(startVal + eased * delta);
      currentValRef.current = nextVal;
      setDisplayValue(nextVal);
      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        currentValRef.current = endVal;
        setDisplayValue(endVal);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [target, active, reducedMotion, duration]);

  return (
    <span className="tabular-nums">
      {displayValue.toLocaleString('id-ID')}
      {suffix && (
        <span style={{ color: 'var(--pub-coral)', marginLeft: '0.02em' }}>
          {suffix}
        </span>
      )}
    </span>
  );
}

export default function HomePage() {
  const [activeRole, setActiveRole] = useState('penyelenggara');
  const [openFaqIndex, setOpenFaqIndex] = useState(0);
  const [eventFilter, setEventFilter] = useState('semua');
  const [activeFeature, setActiveFeature] = useState('dp');
  const [dpStep, setDpStep] = useState(0);
  const [scores, setScores] = useState({ pbb: 88, varfor: 84, danton: 91 });
  const [voiceApproved, setVoiceApproved] = useState(false);
  const [rekapCategory, setRekapCategory] = useState('umum');
  const [homeToast, setHomeToast] = useState('');
  const homeToastTimerRef = useRef(null);

  // Parallax & Device Responsive State
  const [scrollY, setScrollY] = useState(0);
  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth < 768);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  // Hero Card 3D Tilt State (Mouse-driven)
  const [heroTilt, setHeroTilt] = useState({ x: 0, y: 0, active: false });
  const heroCardRef = useRef(null);

  // Stats Count-Up Trigger State + Instant SWR Cache
  const statsSectionRef = useRef(null);
  const [statsInView, setStatsInView] = useState(false);
  const [liveStats, setLiveStats] = useState(() => readCachedHomeStats());

  // Live DB Events State
  const [dbEvents, setDbEvents] = useState([]);
  const [eventsLoaded, setEventsLoaded] = useState(false);

  useEffect(() => {
    const node = statsSectionRef.current;
    if (!node) return;

    const checkVisible = () => {
      const rect = node.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.95 && rect.bottom > 0) {
        setStatsInView(true);
        return true;
      }
      return false;
    };

    if (checkVisible() || typeof IntersectionObserver === 'undefined') {
      setStatsInView(true);
      return;
    }

    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setStatsInView(true);
          obs.disconnect();
        }
      },
      { threshold: 0.05 }
    );
    obs.observe(node);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    let active = true;
    let retryTimer = null;

    // 1. Fast-path count query khusus Stats Bar (10x lebih cepat dari full events join)
    const loadFastStats = async () => {
      try {
        const res = await fetch('/api/events?stats=1', { cache: 'no-store' });
        const data = await res.json();
        if (
          active &&
          res.ok &&
          data.success &&
          data.stats &&
          typeof data.stats.totalTeams === 'number' &&
          typeof data.stats.activeEventsCount === 'number'
        ) {
          setLiveStats(data.stats);
          saveCachedHomeStats(data.stats.totalTeams, data.stats.activeEventsCount);
        }
      } catch {
        // Fallback otomatis akan diisi dari loadPublicEvents di bawah
      }
    };

    // 2. Full public events list (untuk section Event Aktif & sinkronisasi akhir)
    const loadPublicEvents = async (attempt = 0) => {
      try {
        const res = await fetch('/api/events', { cache: 'no-store' });
        const data = await res.json();
        if (active && res.ok && data.success && Array.isArray(data.events)) {
          setDbEvents(data.events);
          setEventsLoaded(true);
          const totalTeams = data.events.reduce(
            (sum, ev) =>
              sum +
              Number(
                ev.totalParticipantsCount ??
                  ev._count?.participants ??
                  (Array.isArray(ev.participants) ? ev.participants.length : 0) ??
                  0
              ),
            0
          );
          const activeEventsCount = data.events.filter((ev) => ev.status !== 'ARCHIVED').length;
          setLiveStats({ totalTeams, activeEventsCount });
          saveCachedHomeStats(totalTeams, activeEventsCount);
          return;
        }
        throw new Error(data?.message || `HTTP ${res.status}`);
      } catch (err) {
        console.warn(`[HomePage] Failed fetching /api/events (attempt ${attempt + 1}):`, err);
        if (active && attempt < 3) {
          retryTimer = window.setTimeout(() => {
            loadPublicEvents(attempt + 1);
          }, (attempt + 1) * 1500);
        } else if (active) {
          setEventsLoaded(true);
        }
      }
    };

    loadFastStats();
    loadPublicEvents(0);

    const handleFocusRetry = () => {
      setDbEvents((curr) => {
        if (curr.length === 0) {
          loadFastStats();
          loadPublicEvents(0);
        }
        return curr;
      });
    };
    window.addEventListener('focus', handleFocusRetry);

    return () => {
      active = false;
      if (retryTimer) window.clearTimeout(retryTimer);
      window.removeEventListener('focus', handleFocusRetry);
    };
  }, []);

  // Stacked Event Card Data in Hero (Statis agar tampil instan tanpa loading saat web dibuka)
  const [heroCardIndex, setHeroCardIndex] = useState(0);
  const heroStackedCards = [
    {
      num: '01',
      category: 'BARIS BERBARIS & PASKIBRA',
      title: 'LKBB Nasional Paskibra 2026',
      date: '15 Nov 2026',
      location: 'GOR Remaja Jakarta Timur',
      registered: '32 kuota pangkalan',
      statusText: 'PENDAFTARAN DIBUKA',
      statusBg: '#DDF4EC',
      statusColor: '#176F5B',
      statusBorder: '#BCE8DB',
      link: '/event',
      gradient: 'linear-gradient(115deg, #DE7E5D 0%, #D88967 32%, #5E4E5C 70%, #202737 100%)',
      backColor: '#1E695A',
    },
    {
      num: '02',
      category: 'KOMPETISI PELAJAR DAERAH',
      title: 'Festival Baris Berbaris Nusantara',
      date: '05 Des 2026',
      location: 'Semarang, Jawa Tengah',
      registered: '40 kuota pangkalan',
      statusText: 'PENDAFTARAN DIBUKA',
      statusBg: '#DDF4EC',
      statusColor: '#176F5B',
      statusBorder: '#BCE8DB',
      link: '/event',
      gradient: 'linear-gradient(115deg, #2D6A4F 0%, #205942 35%, #183F30 70%, #0D261C 100%)',
      backColor: '#8C3026',
    },
    {
      num: '03',
      category: 'VARIASI FORMASI PELAJAR',
      title: 'Piala Walikota Paskibra 2026',
      date: '28 Des 2026',
      location: 'Stadion Patriot, Bekasi',
      registered: '32 kuota pangkalan',
      statusText: 'SEGERA DIBUKA',
      statusBg: '#FEF3C7',
      statusColor: '#B46A1A',
      statusBorder: '#FDE68A',
      link: '/event',
      gradient: 'linear-gradient(115deg, #C94B3C 0%, #B84335 35%, #593333 70%, #1A212E 100%)',
      backColor: '#1A2F4C',
    },
  ];

  const currentHeroCard = heroStackedCards[heroCardIndex] || heroStackedCards[0];

  const platformStats = useMemo(() => {
    const fallbackTotalTeams = dbEvents.reduce(
      (sum, ev) =>
        sum +
        Number(
          ev.totalParticipantsCount ??
            ev._count?.participants ??
            (Array.isArray(ev.participants) ? ev.participants.length : 0) ??
            0
        ),
      0
    );
    const fallbackActiveEvents = dbEvents.filter((ev) => ev.status !== 'ARCHIVED').length;

    const totalTeams = liveStats ? liveStats.totalTeams : fallbackTotalTeams;
    const activeEventsCount = liveStats ? liveStats.activeEventsCount : fallbackActiveEvents;
    const statsReady = Boolean(liveStats) || eventsLoaded;

    return [
      {
        target: statsReady ? totalTeams : 0,
        suffix: '',
        label: 'Tim terdaftar',
        ready: statsReady,
        duration: 950,
      },
      {
        target: statsReady ? activeEventsCount : 0,
        suffix: '',
        label: 'Event aktif',
        ready: statsReady,
        duration: 1050,
      },
      {
        target: 100,
        suffix: '%',
        label: 'Penjurian & rekap digital',
        ready: statsReady,
        duration: 1200,
      },
    ];
  }, [dbEvents, eventsLoaded, liveStats]);

  // Event cards terstruktur untuk section Kompetisi aktif & terbaru (Sinkron DB + Filter)
  const competitionCards = useMemo(() => {
    const formatShortDate = (val) => {
      if (!val) return 'Jadwal menyusul';
      try {
        return new Date(val).toLocaleDateString('id-ID', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        });
      } catch {
        return String(val);
      }
    };

    const mapEventStatus = (rawStatus) => {
      if (rawStatus === 'REGISTRATION_OPEN') {
        return { status: 'dibuka', statusLabel: 'Pendaftaran Dibuka' };
      }
      if (
        rawStatus === 'LIVE' ||
        rawStatus === 'SCORING_REVIEW' ||
        rawStatus === 'SCHEDULING' ||
        rawStatus === 'TECHNICAL_MEETING' ||
        rawStatus === 'VALIDATION'
      ) {
        return {
          status: 'berlangsung',
          statusLabel: rawStatus === 'LIVE' ? 'Sedang Berlangsung' : rawStatus === 'SCORING_REVIEW' ? 'Rekap Penilaian' : 'Tahap Persiapan',
        };
      }
      if (rawStatus === 'PUBLISHED' || rawStatus === 'ARCHIVED') {
        return {
          status: 'selesai',
          statusLabel: rawStatus === 'PUBLISHED' ? 'Selesai • Hasil Tersedia' : 'Selesai • Rekap Tersedia',
        };
      }
      return { status: 'dibuka', statusLabel: 'Pendaftaran Dibuka' };
    };

    return dbEvents.map((ev) => {
      const { status, statusLabel } = mapEventStatus(ev.status);
      const totalTeams = ev.totalParticipantsCount ?? ev._count?.participants ?? 0;
      const quotaLabel = ev.maxQuota
        ? `${totalTeams} / ${ev.maxQuota} Pleton`
        : totalTeams > 0
          ? `${totalTeams} Pleton Aktif`
          : 'Kuota Terbuka';
      const categoryLabel =
        Array.isArray(ev.categories) && ev.categories.length > 0
          ? ev.categories.slice(0, 2).join(' & ')
          : 'SMA/SMK/MA Sederajat';
      const bannerUrl =
        ev.bannerUrl ||
        (ev.slug ? getStoredBanner(ev.slug) : null) ||
        (ev.id ? getStoredBanner(ev.id) : null);

      return {
        id: ev.id,
        title: ev.name,
        organizer: ev.organizerName || 'Panitia Penyelenggara Resmi',
        date: formatShortDate(ev.eventDate),
        location: ev.location || 'Lokasi menyusul',
        category: categoryLabel,
        status,
        statusLabel,
        teams: quotaLabel,
        image: bannerUrl || null,
        link: `/event/${ev.slug || ev.id}`,
        summary:
          ev.description ||
          'Kompetisi baris-berbaris resmi dengan sistem penguncian DP 1–DP 4 dan rekap penilaian digital.',
      };
    });
  }, [dbEvents]);

  const filteredCompetitions = useMemo(() => {
    if (eventFilter === 'semua') return competitionCards.slice(0, 3);
    return competitionCards.filter((ev) => ev.status === eventFilter);
  }, [competitionCards, eventFilter]);

  // Role showcase data (Section 3 — Akses Berbasis Peran)
  const roleShowcase = {
    penyelenggara: {
      title: 'Penyelenggara / Admin Panitia',
      headline: 'Kendali penuh atas struktur event, kuota pleton, dan pembagian akses panitia.',
      moduleName: 'Dashboard Multi-Event',
      moduleNote: 'Atur jadwal tampil, daftar juri, dan pantau progres lapangan dalam satu layar.',
      points: [
        'Konfigurasi kategori lomba, rubrik penilaian, dan nomor urut tampil pleton.',
        'Pemantauan status seluruh pos persiapan (DP 1–DP 4) secara langsung.',
        'Validasi akhir rekap juara dan publikasi hasil resmi ke peserta.',
      ],
    },
    panitia: {
      title: 'Panitia Pos DP (DP 1–DP 4)',
      headline: 'Alur antrean yang terkunci ketat sehingga tidak ada penumpukan pleton di lapangan.',
      moduleName: 'Kontrol Penguncian Pos',
      moduleNote: 'Kapasitas 1 pleton per pos dengan perpindahan berurutan DP 1 ke DP 4.',
      points: [
        'Konfirmasi kehadiran dan kelengkapan berkas pasukan di DP 1.',
        'Pindahkan pleton ke pos berikutnya hanya jika pos tujuan dalam status kosong.',
        'Otomatis memicu aktivasi lembar nilai juri saat pleton masuk DP 4 / Lapangan.',
      ],
    },
    juri: {
      title: 'Dewan Juri',
      headline: 'Fokus penuh pada penampilan pasukan tanpa terbebani rekap kertas manual.',
      moduleName: 'E-Scoring & Voice Feedback',
      moduleNote: 'Lembar nilai dinamis sesuai pleton aktif + catatan suara berbasis AI.',
      points: [
        'Input nilai langsung dari tablet atau ponsel dengan validasi rentang poin otomatis.',
        'Rekam masukan lisan yang dirapikan AI menjadi istilah Paskibra formal.',
        'Tinjau dan setujui (human-in-the-loop) setiap catatan sebelum diterbitkan ke tim.',
      ],
    },
    peserta: {
      title: 'Peserta & Pelatih',
      headline: 'Kepastian jadwal tampil dan umpan balik evaluasi yang jelas setelah berlomba.',
      moduleName: 'Portal Tim & Evaluasi',
      moduleNote: 'Pantau panggilan pos persiapan dan unduh catatan resmi dari juri.',
      points: [
        'Pendaftaran pleton, unggah berkas pasukan, dan pantau status verifikasi.',
        'Lihat posisi antrean pos DP secara real-time agar tim siap tepat waktu.',
        'Akses rincian nilai dan catatan evaluasi terstruktur sebagai bahan latihan.',
      ],
    },
  };

  const currentRole = roleShowcase[activeRole] || roleShowcase.penyelenggara;

  const DP_SIM_SNAPSHOTS = [
    [
      { pos: 'DP 1', desc: 'Cek Berkas & Seragam', team: 'SMK N 1 Bulakamba (#10)', occupied: true },
      { pos: 'DP 2', desc: 'Persiapan Pasukan', team: 'SMP N 2 Brebes (#09)', occupied: true },
      { pos: 'DP 3', desc: 'Tunggu Masuk Arena', team: 'MAN 1 Brebes (#08)', occupied: true },
      { pos: 'DP 4 / Lapangan', desc: 'Sedang Tampil & Dinilai', team: 'SMA N 1 Brebes (#07)', occupied: true },
    ],
    [
      { pos: 'DP 1', desc: 'Cek Berkas & Seragam', team: 'Kosong — Siap Terima Tim', occupied: false },
      { pos: 'DP 2', desc: 'Persiapan Pasukan', team: 'SMK N 1 Bulakamba (#10)', occupied: true },
      { pos: 'DP 3', desc: 'Tunggu Masuk Arena', team: 'SMP N 2 Brebes (#09)', occupied: true },
      { pos: 'DP 4 / Lapangan', desc: 'Sedang Tampil & Dinilai', team: 'MAN 1 Brebes (#08)', occupied: true },
    ],
    [
      { pos: 'DP 1', desc: 'Cek Berkas & Seragam', team: 'SMA N 2 Brebes (#11)', occupied: true },
      { pos: 'DP 2', desc: 'Persiapan Pasukan', team: 'Kosong — Siap Terima Tim', occupied: false },
      { pos: 'DP 3', desc: 'Tunggu Masuk Arena', team: 'SMK N 1 Bulakamba (#10)', occupied: true },
      { pos: 'DP 4 / Lapangan', desc: 'Sedang Tampil & Dinilai', team: 'SMP N 2 Brebes (#09)', occupied: true },
    ],
  ];

  const REKAP_DATA = {
    umum: [
      { rank: 1, team: 'SMA N 1 Brebes', no: '#07', score: 912 },
      { rank: 2, team: 'MAN 1 Brebes', no: '#08', score: 896 },
      { rank: 3, team: 'SMK N 1 Bulakamba', no: '#10', score: 881 },
      { rank: 4, team: 'SMA N 2 Brebes', no: '#11', score: 867 },
    ],
    pbb: [
      { rank: 1, team: 'SMA N 1 Brebes', no: '#07', score: 468 },
      { rank: 2, team: 'SMK N 1 Bulakamba', no: '#10', score: 459 },
      { rank: 3, team: 'MAN 1 Brebes', no: '#08', score: 452 },
      { rank: 4, team: 'SMA N 2 Brebes', no: '#11', score: 441 },
    ],
    danton: [
      { rank: 1, team: 'MAN 1 Brebes', no: '#08', score: 94 },
      { rank: 2, team: 'SMA N 1 Brebes', no: '#07', score: 91 },
      { rank: 3, team: 'SMA N 2 Brebes', no: '#11', score: 88 },
      { rank: 4, team: 'SMK N 1 Bulakamba', no: '#10', score: 86 },
    ],
  };

  const FEATURE_TABS = [
    {
      id: 'dp',
      title: 'Penguncian Pos DP 1–DP 4',
      desc: 'Setiap pos persiapan dikunci untuk satu pleton pada satu waktu agar perpindahan peserta ke lapangan tetap tertib.',
      barLabel: 'kompas.app / operasional-pos-dp',
    },
    {
      id: 'scoring',
      title: 'E-Scoring Lapangan',
      desc: 'Lembar nilai juri aktif otomatis begitu pleton masuk DP 4 / Lapangan—tanpa kertas tercecer atau salah input nomor urut.',
      barLabel: 'kompas.app / juri / e-scoring',
    },
    {
      id: 'voice',
      title: 'AI-Assisted Voice Feedback',
      desc: 'Juri cukup merekam evaluasi lisan; sistem merapikannya ke istilah Paskibra baku untuk ditinjau dan disetujui juri.',
      barLabel: 'kompas.app / juri / voice-feedback',
    },
    {
      id: 'rekap',
      title: 'Rekap & Transparansi Hasil',
      desc: 'Akumulasi nilai per kategori terhitung otomatis secara real-time, mempercepat validasi hingga pengumuman juara.',
      barLabel: 'kompas.app / rekap-realtime',
    },
  ];

  // FAQ List (Section 4 — FAQ Minimalis)
  const faqs = [
    {
      q: 'Apakah juri dan panitia harus menginstal aplikasi dari Play Store?',
      a: 'Tidak perlu. KOMPAS dibangun sebagai Progressive Web App (PWA) yang dapat langsung dibuka lewat browser ponsel atau tablet dan dipasang ke layar utama seperti aplikasi biasa.',
    },
    {
      q: 'Bagaimana sistem penguncian Pos DP 1–DP 4 bekerja di lapangan?',
      a: 'Setiap pos memiliki kapasitas maksimal satu pleton. Panitia tidak dapat memajukan tim berikutnya sebelum pos di depannya benar-benar kosong, sehingga alur masuk lapangan tetap teratur dan sinkron dengan layar juri.',
    },
    {
      q: 'Apakah catatan evaluasi dari AI langsung terkirim ke peserta tanpa dicek?',
      a: 'Tidak. Sistem AI hanya membantu mentranskrip dan merapikan catatan suara juri ke istilah Paskibra yang baku. Juri tetap memegang kendali penuh untuk mengedit dan menyetujui catatan sebelum bisa dilihat peserta.',
    },
    {
      q: 'Bisakah satu akun penyelenggara mengelola lebih dari satu kompetisi?',
      a: 'Bisa. KOMPAS mendukung manajemen multi-event dengan pemisahan peran (Penyelenggara, Panitia Pos, Juri, dan Peserta) yang terisolasi untuk masing-masing kompetisi.',
    },
  ];

  const triggerHomeToast = (msg) => {
    setHomeToast(msg);
    if (homeToastTimerRef.current) window.clearTimeout(homeToastTimerRef.current);
    homeToastTimerRef.current = window.setTimeout(() => setHomeToast(''), 2600);
  };

  useEffect(() => {
    return () => {
      if (homeToastTimerRef.current) window.clearTimeout(homeToastTimerRef.current);
    };
  }, []);

  // ---------------------------------------------------------------------------
  // SCROLL PARALLAX, RESIZE & PREFERS-REDUCED-MOTION LISTENER
  // ---------------------------------------------------------------------------
  useEffect(() => {
    // 1. Cek prefers-reduced-motion listener
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleMotionChange = (e) => setPrefersReducedMotion(e.matches);
    motionQuery.addEventListener('change', handleMotionChange);

    // 2. Cek ukuran layar mobile listener
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    window.addEventListener('resize', handleResize, { passive: true });

    // 3. Scroll Parallax menggunakan requestAnimationFrame
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          setScrollY(window.scrollY);
          ticking = false;
        });
        ticking = true;
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      motionQuery.removeEventListener('change', handleMotionChange);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  // ---------------------------------------------------------------------------
  // SCROLL REVEAL OBSERVER (INTERSECTION OBSERVER)
  // ---------------------------------------------------------------------------
  useEffect(() => {
    if (prefersReducedMotion) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('pub-revealed');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -30px 0px' }
    );

    const revealElements = document.querySelectorAll('.pub-reveal-on-scroll:not(.pub-revealed)');
    revealElements.forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, [prefersReducedMotion, filteredCompetitions.length]);

  // ---------------------------------------------------------------------------
  // HERO MOUSE MOVE 3D TILT HANDLERS (DESKTOP ONLY)
  // ---------------------------------------------------------------------------
  const handleHeroMouseMove = (e) => {
    if (isMobile || prefersReducedMotion || !heroCardRef.current) return;
    const rect = heroCardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left - rect.width / 2) / (rect.width / 2); // -1 to 1
    const y = (e.clientY - rect.top - rect.height / 2) / (rect.height / 2); // -1 to 1

    setHeroTilt({
      x: -y * 5, // Rotasi X (tilt atas-bawah)
      y: x * 5,  // Rotasi Y (tilt kiri-kanan)
      active: true,
    });
  };

  const handleHeroMouseLeave = () => {
    setHeroTilt({ x: 0, y: 0, active: false });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', position: 'relative' }}>
      {/* ===================================================================== */}
      {/* FORMATION BACKGROUND PARALLAX (DEKORATIF PASKIBRA SHAF & BANJAR)       */}
      {/* ===================================================================== */}
      <FormationBackgroundParallax
        scrollY={scrollY}
        isMobile={isMobile}
        prefersReducedMotion={prefersReducedMotion}
      />

      {/* ===================================================================== */}
      {/* CSS INTERAKSI, SCROLL REVEAL & MICRO-ANIMATION MODERN                */}
      {/* ===================================================================== */}
      <style>{`
        /* Scroll Reveal Utility */
        .pub-reveal-on-scroll {
          opacity: 0;
          transform: translateY(18px);
          transition: opacity 0.45s cubic-bezier(0.16, 1, 0.3, 1), transform 0.45s cubic-bezier(0.16, 1, 0.3, 1);
          will-change: opacity, transform;
        }

        .pub-reveal-on-scroll.pub-revealed {
          opacity: 1;
          transform: translateY(0);
        }

        /* Stagger Delays */
        .pub-stagger-1 { transition-delay: 60ms; }
        .pub-stagger-2 { transition-delay: 130ms; }
        .pub-stagger-3 { transition-delay: 200ms; }
        .pub-stagger-4 { transition-delay: 270ms; }

        /* Button Micro-interactions (Desktop & Touch) */
        .pub-btn-interactive {
          transition: transform 0.18s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.18s ease, background-color 0.18s ease;
        }

        @media (hover: hover) and (pointer: fine) {
          .pub-btn-interactive:hover {
            transform: translateY(-2px);
          }
          .pub-btn-interactive:hover .pub-arrow-icon {
            transform: translateX(3px);
          }
        }

        .pub-btn-interactive:active {
          transform: translateY(0) scale(0.98);
        }

        .pub-arrow-icon {
          transition: transform 0.18s ease;
        }

        /* Interactive Problem Cards (Kenapa KOMPAS) */
        .pub-problem-item {
          transition: transform 0.22s cubic-bezier(0.16, 1, 0.3, 1);
          border-radius: 8px;
          padding: 0.5rem;
          margin: -0.5rem;
        }

        @media (hover: hover) and (pointer: fine) {
          .pub-problem-item:hover {
            transform: translateY(-3px);
          }
          .pub-problem-item:hover .pub-problem-line {
            transform: scaleX(1.04);
            filter: brightness(1.15);
          }
          .pub-problem-item:hover .pub-problem-number {
            transform: scale(1.05);
          }
        }

        .pub-problem-line {
          transition: transform 0.25s ease, filter 0.25s ease;
          transform-origin: left center;
        }

        .pub-problem-number {
          transition: transform 0.25s ease;
          display: inline-block;
        }

        /* Interactive Dark Quadrant Grid Items */
        .pub-quadrant-cell {
          transition: background-color 0.22s ease;
        }

        @media (hover: hover) and (pointer: fine) {
          .pub-quadrant-cell:hover {
            background-color: rgba(255, 255, 255, 0.035);
          }
          .pub-quadrant-cell:hover .pub-quadrant-icon {
            transform: scale(1.1) translateY(-2px);
          }
        }

        .pub-quadrant-icon {
          transition: transform 0.22s cubic-bezier(0.16, 1, 0.3, 1);
        }

        /* Interactive Process Steps (Bento 2x2 Connected Grid) */
        .pub-process-header {
          display: grid;
          grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
          gap: 2.25rem;
          align-items: end;
          margin-bottom: 2.5rem;
        }

        .pub-process-bento-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 1.35rem;
        }

        .pub-process-card {
          position: relative;
          display: flex;
          flex-direction: column;
          padding: 1.75rem 1.85rem;
          background-color: var(--pub-surface);
          border: 1px solid var(--pub-line);
          border-radius: 20px;
          box-shadow: 0 4px 16px -6px rgba(23, 32, 51, 0.05);
          transition: transform 0.24s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.24s ease, border-color 0.24s ease;
          overflow: hidden;
        }

        .pub-process-card::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 3px;
          background-color: var(--step-accent, var(--pub-coral));
          opacity: 0.85;
          transition: opacity 0.2s ease, height 0.2s ease;
        }

        .pub-process-icon-box {
          transition: transform 0.24s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .pub-process-next-arrow {
          transition: transform 0.22s ease;
        }

        @media (hover: hover) and (pointer: fine) {
          .pub-process-card:hover {
            transform: translateY(-4px);
            border-color: var(--step-border, var(--pub-line));
            box-shadow: 0 14px 32px -10px rgba(23, 32, 51, 0.11);
          }
          .pub-process-card:hover .pub-process-icon-box {
            transform: scale(1.06);
          }
          .pub-process-card:hover .pub-process-next-arrow {
            transform: translateX(3px);
          }
        }

        .pub-step-num {
          transition: transform 0.2s ease;
          display: inline-block;
        }

        @media (max-width: 860px) {
          .pub-process-header {
            grid-template-columns: 1fr;
            gap: 1.15rem;
            margin-bottom: 2rem;
          }
        }

        @media (max-width: 679px) {
          .pub-process-bento-grid {
            grid-template-columns: 1fr;
            gap: 1rem;
          }
          .pub-process-card {
            padding: 1.35rem 1.35rem;
            border-radius: 16px;
          }
        }

        /* Monumental 3-Column Count-Up Stats Bar */
        .pub-stats-section {
          padding: 3.15rem 0;
        }

        .pub-stats-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          align-items: center;
        }

        .pub-stat-item {
          text-align: center;
          padding: 0.5rem 1.5rem;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 0.55rem;
        }

        .pub-stat-item + .pub-stat-item {
          border-left: 1px solid var(--pub-line);
        }

        .pub-stat-value {
          font-family: var(--font-heading);
          font-size: clamp(2.45rem, 4.8vw, 3.85rem);
          font-weight: 800;
          line-height: 1;
          letter-spacing: -0.045em;
          color: var(--pub-ink);
        }

        .pub-stat-label {
          font-family: var(--font-sans);
          font-size: 0.9rem;
          font-weight: 500;
          color: var(--pub-muted);
          letter-spacing: -0.005em;
        }

        @media (max-width: 639px) {
          .pub-stats-section {
            padding: 2.15rem 0;
          }
          .pub-stat-item {
            padding: 0.4rem 0.6rem;
          }
          .pub-stat-value {
            font-size: clamp(2rem, 8vw, 2.55rem);
          }
          .pub-stat-label {
            font-size: 0.78rem;
          }
        }

        @media (max-width: 479px) {
          .pub-stats-grid {
            grid-template-columns: 1fr;
          }
          .pub-stat-item {
            padding: 1.1rem 0.5rem;
          }
          .pub-stat-item + .pub-stat-item {
            border-left: none;
            border-top: 1px solid var(--pub-line);
          }
        }

        /* Interactive Event Cards */
        .pub-event-banner-wrap {
          overflow: hidden;
          border-radius: 18px;
        }

        .pub-event-banner-inner {
          transition: transform 0.35s cubic-bezier(0.16, 1, 0.3, 1);
        }

        @media (hover: hover) and (pointer: fine) {
          .pub-card-hover:hover .pub-event-banner-inner {
            transform: scale(1.025);
          }
          .pub-card-hover:hover .pub-event-arrow-circle {
            transform: translate(2px, -2px);
          }
        }

        .pub-event-arrow-circle {
          transition: transform 0.2s ease, background-color 0.2s ease;
        }

        /* Touch Feedback for Mobile */
        @media (hover: none) {
          .pub-touch-tap:active {
            transform: scale(0.985);
            opacity: 0.93;
            transition: transform 0.1s ease;
          }
        }

        /* Accessibility: Prefers Reduced Motion Override */
        @media (prefers-reduced-motion: reduce) {
          * {
            animation-duration: 0.001ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: 0.001ms !important;
            scroll-behavior: auto !important;
            transform: none !important;
          }
          .pub-reveal-on-scroll {
            opacity: 1 !important;
            transform: none !important;
          }
        }
      `}</style>

      {/* ============================================================ */}
      {/* 1. HERO SECTION (Split: Left Big Headline + Right Stacked)  */}
      {/* ============================================================ */}
      <section style={{ paddingTop: '3.5rem', paddingBottom: '4.5rem', backgroundColor: 'transparent', position: 'relative', zIndex: 1 }}>
        <div className="pub-container">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '3.5rem',
              alignItems: 'center',
            }}
          >
            {/* Left Column: Headlines & Actions */}
            <div className="pub-reveal-on-scroll pub-stagger-1">
              {/* Eyebrow */}
              <div
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  color: 'var(--pub-coral)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.1em',
                  marginBottom: '1rem',
                }}
              >
                SATU ALUR UNTUK SEMUA
              </div>

              {/* Main Headline */}
              <h1
                style={{
                  fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
                  fontWeight: 800,
                  fontSize: 'clamp(2.9rem, 5.8vw, 4.6rem)',
                  lineHeight: 0.95,
                  letterSpacing: '-0.055em',
                  color: 'var(--pub-navy-dark, #0F1D33)',
                  marginBottom: '1.5rem',
                }}
              >
                Satu alur untuk<br />
                <span style={{ color: 'var(--pub-coral, #E06D53)' }}>kompetisi</span> yang<br />
                lebih jelas.
              </h1>

              {/* Subheadline */}
              <p
                style={{
                  fontSize: '1.05rem',
                  color: 'var(--pub-ink-soft)',
                  lineHeight: 1.65,
                  marginBottom: '2.25rem',
                  maxWidth: '500px',
                }}
              >
                Peserta tahu harus ke mana. Panitia tahu apa yang harus dilakukan. Dari pendaftaran sampai hasil akhir, setiap tahap punya jejak yang jelas.
              </p>

              {/* Action Buttons */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem', alignItems: 'center' }}>
                <Link to="/event" className="pub-btn-coral pub-btn-interactive" style={{ padding: '0.8rem 1.6rem' }}>
                  <span>Mulai jelajahi event</span>
                  <ArrowRight size={16} className="pub-arrow-icon" />
                </Link>
                <Link to="/cara-kerja" className="pub-btn-outline pub-btn-interactive" style={{ padding: '0.8rem 1.4rem' }}>
                  <span>Pelajari cara kerjanya</span>
                  <ArrowRight size={14} className="pub-arrow-icon" />
                </Link>
              </div>
            </div>

            {/* Right Column: THE STACKED EVENT CARDS DENGAN MOUSE PARALLAX & 3D TILT */}
            <div
              ref={heroCardRef}
              onMouseMove={handleHeroMouseMove}
              onMouseLeave={handleHeroMouseLeave}
              className="pub-reveal-on-scroll pub-stagger-2"
              style={{ position: 'relative' }}
            >
              <div
                style={{
                  position: 'relative',
                  maxWidth: '520px',
                  margin: '0 auto',
                  cursor: 'pointer',
                  perspective: '1000px',
                }}
                onClick={() => setHeroCardIndex((prev) => (prev + 1) % heroStackedCards.length)}
                title="Klik untuk melihat event berikutnya dalam tumpukan kartu"
              >
                {/* Green Card in the Back (Tilted dengan Diferensial Parallax) */}
                <div
                  style={{
                    position: 'absolute',
                    top: '-14px',
                    right: '-14px',
                    left: '16px',
                    bottom: '-12px',
                    backgroundColor: currentHeroCard.backColor,
                    borderRadius: '28px',
                    transform: heroTilt.active
                      ? `rotate(2.8deg) translate(${-heroTilt.y * 1.2}px, ${-heroTilt.x * 1.2}px)`
                      : 'rotate(2.8deg)',
                    zIndex: 1,
                    boxShadow: '0 16px 36px -10px rgba(0, 0, 0, 0.15)',
                    transition: heroTilt.active ? 'transform 0.12s ease-out' : 'all 0.45s cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                />

                {/* Mustard Sticker (Top Right): RAPI TERARAH SIAP (Floating Parallax) */}
                <div
                  style={{
                    position: 'absolute',
                    top: '-24px',
                    right: '-20px',
                    zIndex: 10,
                    backgroundColor: '#E5A849',
                    borderRadius: '16px',
                    padding: '14px 16px',
                    boxShadow: '0 8px 20px -2px rgba(0, 0, 0, 0.2)',
                    transform: heroTilt.active
                      ? `rotate(11deg) translate(${heroTilt.y * 1.6}px, ${heroTilt.x * 1.6}px)`
                      : 'rotate(11deg)',
                    pointerEvents: 'none',
                    transition: heroTilt.active ? 'transform 0.1s ease-out' : 'transform 0.45s cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                >
                  <div
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.75rem',
                      fontWeight: 800,
                      lineHeight: 1.25,
                      color: '#172033',
                      textAlign: 'center',
                      letterSpacing: '0.04em',
                    }}
                  >
                    RAPI<br />TERARAH<br />SIAP
                  </div>
                </div>

                {/* Front White/Cream Card (3D Tilt Responsif) */}
                <div
                  className="pub-animate-fade pub-touch-tap"
                  key={heroCardIndex}
                  style={{
                    position: 'relative',
                    zIndex: 2,
                    backgroundColor: '#FFFFFF',
                    borderRadius: '28px',
                    padding: '1.75rem 2rem',
                    border: '1px solid rgba(228, 222, 212, 0.85)',
                    boxShadow: heroTilt.active
                      ? '0 24px 48px -12px rgba(23, 32, 51, 0.14)'
                      : '0 20px 40px -12px rgba(23, 32, 51, 0.08)',
                    transform: heroTilt.active
                      ? `rotateX(${heroTilt.x}deg) rotateY(${heroTilt.y}deg) translateZ(6px)`
                      : 'rotateX(0deg) rotateY(0deg)',
                    transformStyle: 'preserve-3d',
                    transition: heroTilt.active ? 'transform 0.08s ease-out' : 'transform 0.45s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.3s ease',
                  }}
                >
                  {/* Top Row: EVENT BOARD / 01 & Status Badge */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        color: 'var(--pub-coral)',
                        letterSpacing: '0.1em',
                        textTransform: 'uppercase',
                      }}
                    >
                      EVENT BOARD / {currentHeroCard.num}
                    </div>

                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        padding: '0.25rem 0.75rem',
                        borderRadius: '999px',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.6875rem',
                        fontWeight: 600,
                        backgroundColor: currentHeroCard.statusBg,
                        color: currentHeroCard.statusColor,
                        border: `1px solid ${currentHeroCard.statusBorder}`,
                        letterSpacing: '0.04em',
                      }}
                    >
                      {currentHeroCard.statusText}
                    </span>
                  </div>

                  {/* Gradient / Image Banner Box */}
                  <div
                    style={{
                      marginTop: '1.25rem',
                      marginBottom: '1.5rem',
                      background: currentHeroCard.gradient,
                      borderRadius: '18px',
                      padding: '1.75rem 1.85rem',
                      color: '#FFFFFF',
                      boxShadow: 'inset 0 1px 1px rgba(255, 255, 255, 0.15)',
                      position: 'relative',
                      overflow: 'hidden',
                    }}
                  >
                    {currentHeroCard.bannerUrl && (
                      <>
                        <img
                          src={currentHeroCard.bannerUrl}
                          alt={currentHeroCard.title}
                          style={{
                            position: 'absolute',
                            inset: 0,
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                            display: 'block',
                          }}
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                        <div
                          style={{
                            position: 'absolute',
                            inset: 0,
                            background: 'linear-gradient(180deg, rgba(15, 29, 51, 0.35) 0%, rgba(15, 29, 51, 0.82) 100%)',
                            pointerEvents: 'none',
                          }}
                        />
                      </>
                    )}
                    <div
                      style={{
                        position: 'relative',
                        zIndex: 1,
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.6875rem',
                        fontWeight: 600,
                        color: 'rgba(255, 255, 255, 0.88)',
                        letterSpacing: '0.1em',
                        textTransform: 'uppercase',
                        marginBottom: '0.65rem',
                      }}
                    >
                      {currentHeroCard.category}
                    </div>

                    <h3
                      className="pub-heading"
                      style={{
                        position: 'relative',
                        zIndex: 1,
                        fontSize: 'clamp(1.4rem, 2.8vw, 1.85rem)',
                        fontWeight: 800,
                        color: '#FFFFFF',
                        lineHeight: 1.15,
                        margin: 0,
                      }}
                    >
                      {currentHeroCard.title}
                    </h3>
                  </div>

                  {/* Metadata Row: TANGGAL & LOKASI */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(2, 1fr)',
                      gap: '1rem',
                      marginBottom: '1.25rem',
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontSize: '0.6875rem',
                          fontFamily: 'var(--font-mono)',
                          color: 'var(--pub-muted)',
                          textTransform: 'uppercase',
                          letterSpacing: '0.08em',
                          marginBottom: '0.2rem',
                          fontWeight: 600,
                        }}
                      >
                        TANGGAL
                      </div>
                      <div style={{ fontFamily: 'var(--font-heading)', fontSize: '1.05rem', fontWeight: 800, color: 'var(--pub-ink)' }}>
                        {currentHeroCard.date}
                      </div>
                    </div>

                    <div>
                      <div
                        style={{
                          fontSize: '0.6875rem',
                          fontFamily: 'var(--font-mono)',
                          color: 'var(--pub-muted)',
                          textTransform: 'uppercase',
                          letterSpacing: '0.08em',
                          marginBottom: '0.2rem',
                          fontWeight: 600,
                        }}
                      >
                        LOKASI
                      </div>
                      <div style={{ fontFamily: 'var(--font-heading)', fontSize: '1.05rem', fontWeight: 800, color: 'var(--pub-ink)' }}>
                        {currentHeroCard.location}
                      </div>
                    </div>
                  </div>

                  {/* Divider */}
                  <div style={{ height: '1px', backgroundColor: '#EFEAE2', marginBottom: '1.25rem' }} />

                  {/* Bottom Row: Registered & Circle Arrow */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ fontSize: '0.9rem', color: '#64748B', fontWeight: 500 }}>
                      {currentHeroCard.registered}
                    </div>

                    <Link
                      to={currentHeroCard.link}
                      onClick={(e) => e.stopPropagation()}
                      style={{
                        width: '42px',
                        height: '42px',
                        borderRadius: '50%',
                        backgroundColor: '#172033',
                        color: '#FFFFFF',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        textDecoration: 'none',
                        transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                      }}
                      className="pub-btn-interactive"
                      title="Lihat Detail Event"
                    >
                      <ArrowUpRight size={19} className="pub-arrow-icon" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* 2. STATS / TRUST BAR (Monumental 3-Column Count-Up Stats)    */}
      {/* ============================================================ */}
      <section
        ref={statsSectionRef}
        className="pub-stats-section"
        style={{
          backgroundColor: 'var(--pub-surface)',
          borderTop: '1px solid var(--pub-line)',
          borderBottom: '1px solid var(--pub-line)',
          position: 'relative',
          zIndex: 1,
        }}
      >
        <div className="pub-container" style={{ maxWidth: '960px' }}>
          <div className="pub-stats-grid">
            {platformStats.map((item, idx) => (
              <div
                key={idx}
                className={`pub-stat-item pub-reveal-on-scroll pub-stagger-${idx + 1}`}
              >
                <div className="pub-stat-value">
                  <AnimatedStatNumber
                    target={item.target}
                    suffix={item.suffix}
                    active={statsInView && item.ready}
                    reducedMotion={prefersReducedMotion}
                    duration={item.duration}
                  />
                </div>
                <div className="pub-stat-label">{item.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* 3. DAFTAR KOMPETISI (TEPAT DI BAWAH STATISTIK)               */}
      {/* ============================================================ */}
      <section id="kompetisi" className="kmp-paper-grid kmp-section-events">
        <div aria-hidden="true" className="kmp-pulse-layer">
          <span className="kmp-grid-pulse-x pine" style={{ top: '112px', animationDelay: '-3s' }} />
          <span className="kmp-grid-pulse-y" style={{ right: '112px', animationDelay: '-4s' }} />
        </div>

        <div className="pub-container kmp-z1">
          <div className="kmp-section-header-row">
            <div>
              <p className="kmp-eyebrow">Kompetisi</p>
              <h2 className="pub-heading kmp-h2">Kompetisi aktif &amp; terbaru</h2>
            </div>

            <div className="kmp-pill-group" role="tablist" aria-label="Filter status kompetisi">
              {[
                { id: 'semua', label: 'Semua' },
                { id: 'dibuka', label: 'Dibuka' },
                { id: 'berlangsung', label: 'Berlangsung' },
                { id: 'selesai', label: 'Selesai' },
              ].map((tab) => {
                const active = eventFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setEventFilter(tab.id)}
                    className={`kmp-pill-btn${active ? ' is-active' : ''}`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {!eventsLoaded && competitionCards.length === 0 ? (
            <div className="kmp-events-loading-grid">
              <div className="kmp-event-skeleton is-main" />
              <div className="kmp-event-skeleton-col">
                <div className="kmp-event-skeleton" />
                <div className="kmp-event-skeleton" />
              </div>
            </div>
          ) : filteredCompetitions.length === 0 ? (
            <div className="kmp-empty-events-box">
              <p className="kmp-empty-events-text">
                Belum ada kompetisi dengan status tersebut saat ini.
              </p>
              <button
                type="button"
                onClick={() => setEventFilter('semua')}
                className="kmp-outline-btn"
              >
                Tampilkan Semua Kompetisi
              </button>
            </div>
          ) : eventFilter === 'semua' ? (
            <div className="kmp-events-asymmetric">
              {filteredCompetitions[0] && (() => {
                const main = filteredCompetitions[0];
                return (
                  <Link to={main.link} className="kmp-event-card kmp-event-main">
                    <div className="kmp-event-media-lg">
                      {main.image ? (
                        <img
                          src={main.image}
                          alt={main.title}
                          className="kmp-event-img"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                      ) : (
                        <div className="kmp-event-fallback-banner">
                          <span className="kmp-event-fallback-kicker">{main.organizer}</span>
                          <span className="kmp-event-fallback-title">{main.title}</span>
                        </div>
                      )}
                      <span className={`kmp-status-floating is-${main.status}`}>
                        <span className="kmp-status-dot" />
                        {main.statusLabel}
                      </span>
                    </div>

                    <div className="kmp-event-body">
                      <div>
                        <p className="kmp-event-org">{main.organizer}</p>
                        <h3 className="pub-heading kmp-event-title-lg">{main.title}</h3>
                        <p className="kmp-event-summary">{main.summary}</p>
                      </div>
                      <div className="kmp-event-footer">
                        <div className="kmp-event-meta-list">
                          <span className="kmp-meta-item">
                            <Calendar size={14} />
                            {main.date}
                          </span>
                          <span className="kmp-meta-item">
                            <Users size={14} />
                            {main.teams}
                          </span>
                        </div>
                        <span className="kmp-event-link-cta">
                          Detail <ArrowUpRight size={14} />
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })()}

              {filteredCompetitions.length > 1 && (
                <div className="kmp-events-side-stack">
                  {filteredCompetitions.slice(1, 3).map((ev) => (
                    <Link key={ev.id} to={ev.link} className="kmp-event-card kmp-event-side">
                      {ev.image ? (
                        <div className="kmp-event-media-sm">
                          <img
                            src={ev.image}
                            alt={ev.title}
                            className="kmp-event-img"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                          />
                        </div>
                      ) : (
                        <div className="kmp-event-gradient-head">
                          <span className="kmp-event-cat-kicker">{ev.category}</span>
                        </div>
                      )}

                      <div className="kmp-event-side-body">
                        <div>
                          <div className="kmp-side-top-meta">
                            <span className={`kmp-status-pill is-${ev.status}`}>{ev.statusLabel}</span>
                            <span className="kmp-side-date">{ev.date}</span>
                          </div>
                          <h3 className="pub-heading kmp-event-title-sm">{ev.title}</h3>
                          <p className="kmp-event-location">{ev.location}</p>
                        </div>
                        <div className="kmp-event-side-footer">
                          <span>{ev.teams}</span>
                          <span className="kmp-event-link-cta">
                            Lihat <ArrowUpRight size={14} />
                          </span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="kmp-events-filtered-grid">
              {filteredCompetitions.map((ev) => (
                <Link key={ev.id} to={ev.link} className="kmp-event-card kmp-panel-fade">
                  {ev.image ? (
                    <div className="kmp-event-media-md">
                      <img
                        src={ev.image}
                        alt={ev.title}
                        className="kmp-event-img"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    </div>
                  ) : (
                    <div className="kmp-event-gradient-head is-tall">
                      <span className="kmp-event-cat-kicker">{ev.organizer}</span>
                    </div>
                  )}
                  <div className="kmp-event-side-body">
                    <div>
                      <span className={`kmp-status-pill is-${ev.status}`}>{ev.statusLabel}</span>
                      <h3 className="pub-heading kmp-event-title-md">{ev.title}</h3>
                      <p className="kmp-event-summary-sm">{ev.summary}</p>
                    </div>
                    <div className="kmp-event-side-footer">
                      <span>{ev.date} &bull; {ev.teams}</span>
                      <span className="kmp-event-link-cta">
                        Detail <ArrowUpRight size={14} />
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ============================================================ */}
      {/* 4. ALUR OPERASIONAL INTERAKTIF (TANPA NOMOR 01-04)           */}
      {/* ============================================================ */}
      <section id="alur" className="kmp-section-flow">
        <div className="pub-container">
          <div className="kmp-flow-intro">
            <p className="kmp-eyebrow">Alur Operasional</p>
            <h2 className="pub-heading kmp-h2">Satu alur dari pos persiapan hingga rekap hasil.</h2>
            <p className="kmp-lead">
              Pilih setiap tahapan di bawah untuk melihat bagaimana panitia, juri, dan sistem bekerja selaras di hari lomba.
            </p>
          </div>

          <div className="kmp-flow-grid">
            {/* Left: Feature Tabs */}
            <div className="kmp-feature-tabs">
              {FEATURE_TABS.map((tab) => {
                const isActive = activeFeature === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveFeature(tab.id)}
                    className={`kmp-feature-tab${isActive ? ' is-active' : ''}`}
                  >
                    <div className="kmp-feature-tab-copy">
                      <p className="kmp-feature-tab-title">{tab.title}</p>
                      <p className="kmp-feature-tab-desc">{tab.desc}</p>
                    </div>
                    <ChevronRight size={16} className="kmp-feature-tab-arrow" />
                  </button>
                );
              })}
            </div>

            {/* Right: Interactive Preview Window */}
            <div className="kmp-preview-col">
              <div className="kmp-preview-window">
                <div className="kmp-preview-topbar">
                  <div className="kmp-preview-dots" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </div>
                  <span className="kmp-preview-url">
                    {FEATURE_TABS.find((t) => t.id === activeFeature)?.barLabel || 'kompas.app / operasional-pos-dp'}
                  </span>
                  <span className="kmp-preview-live">
                    <span className="kmp-preview-live-dot" />
                    Simulasi Aktif
                  </span>
                </div>

                <div className="kmp-preview-body">
                  {activeFeature === 'dp' && (
                    <div key={`dp-${dpStep}`} className="kmp-panel-fade">
                      <div className="kmp-sim-head">
                        <div>
                          <p className="kmp-sim-title">Status Pos Persiapan (Kapasitas 1 Tim / Pos)</p>
                          <p className="kmp-sim-sub">LKBB &ldquo;ENDOG ASIN&rdquo; Brebes &bull; Sesi Pagi</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setDpStep((prev) => (prev + 1) % DP_SIM_SNAPSHOTS.length);
                            triggerHomeToast('Antrean pos DP diperbarui (1 pleton per pos).');
                          }}
                          className="kmp-dark-btn"
                        >
                          <Play size={12} />
                          Majukan Antrean
                        </button>
                      </div>

                      <div className="kmp-dp-sim-grid">
                        {DP_SIM_SNAPSHOTS[dpStep].map((st) => (
                          <div key={st.pos} className={`kmp-dp-sim-card${st.occupied ? ' is-occupied' : ' is-empty'}`}>
                            <div className="kmp-dp-sim-row">
                              <span className="kmp-dp-sim-pos">{st.pos}</span>
                              <span className={`kmp-dp-sim-badge${st.occupied ? ' is-occupied' : ' is-empty'}`}>
                                {st.occupied ? 'Terkunci (1/1)' : 'Kosong (0/1)'}
                              </span>
                            </div>
                            <p className="kmp-dp-sim-desc">{st.desc}</p>
                            <p className={`kmp-dp-sim-team${st.occupied ? ' is-occupied' : ' is-empty'}`}>
                              {st.team}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeFeature === 'scoring' && (
                    <div key="scoring" className="kmp-panel-fade">
                      <div className="kmp-score-head">
                        <div>
                          <p className="kmp-sim-title">SMA N 1 Brebes &mdash; No. Urut #07</p>
                          <p className="kmp-score-auto-note">Aktif otomatis dari DP 4 / Lapangan</p>
                        </div>
                        <div className="kmp-score-total-wrap">
                          <p className="kmp-score-total-label">Subtotal</p>
                          <p className="kmp-score-total-val tabular-nums">
                            {scores.pbb + scores.varfor + scores.danton}
                          </p>
                        </div>
                      </div>

                      <div className="kmp-score-sliders">
                        {[
                          { key: 'pbb', label: 'PBB Dasar & Kerapian Langkah' },
                          { key: 'varfor', label: 'Variasi & Formasi' },
                          { key: 'danton', label: 'Penguasaan Lapangan Danton' },
                        ].map((item) => (
                          <div key={item.key}>
                            <div className="kmp-slider-label-row">
                              <span className="kmp-slider-name">{item.label}</span>
                              <span className="kmp-slider-val tabular-nums">{scores[item.key]} / 100</span>
                            </div>
                            <input
                              type="range"
                              min={60}
                              max={100}
                              value={scores[item.key]}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                setScores((prev) => ({ ...prev, [item.key]: val }));
                              }}
                              className="kmp-range-input"
                              aria-label={item.label}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeFeature === 'voice' && (
                    <div key="voice" className="kmp-panel-fade kmp-voice-stack">
                      <div className="kmp-voice-raw-card">
                        <div className="kmp-voice-raw-label">
                          <Mic size={14} color="#C84B31" />
                          <span>Transkrip Suara Juri (Mentah)</span>
                        </div>
                        <p className="kmp-voice-raw-quote">
                          &ldquo;Pasukan tujuh tadi haluan kirinya agak melebar pas belok, tapi suara dantonnya lantang dan hentakan langkah tegapnya sudah kompak.&rdquo;
                        </p>
                      </div>

                      <div className={`kmp-voice-draft-card${voiceApproved ? ' is-approved' : ''}`}>
                        <div className="kmp-voice-draft-head">
                          <span className="kmp-sim-title">Draft Evaluasi Formal (AI-Assisted)</span>
                          <span className={`kmp-voice-status-pill${voiceApproved ? ' is-approved' : ''}`}>
                            {voiceApproved ? 'Disetujui Juri' : 'Menunggu Validasi'}
                          </span>
                        </div>
                        <ul className="kmp-voice-bullets">
                          <li>
                            <strong>Kelebihan:</strong> Artikulasi aba-aba Danton tegas dan keserempakan hentakan langkah tegap terjaga.
                          </li>
                          <li>
                            <strong>Perbaikan:</strong> Jaga poros dan kerapatan saf saat manuver <em>Haluan Kiri</em> agar barisan tidak melebar.
                          </li>
                        </ul>
                        <div className="kmp-voice-actions">
                          <button
                            type="button"
                            onClick={() => {
                              setVoiceApproved((prev) => {
                                const next = !prev;
                                triggerHomeToast(
                                  next
                                    ? 'Catatan juri disetujui dan siap dibagikan.'
                                    : 'Status persetujuan dibatalkan.'
                                );
                                return next;
                              });
                            }}
                            className={`kmp-voice-toggle-btn${voiceApproved ? ' is-approved' : ''}`}
                          >
                            {voiceApproved ? <RotateCcw size={14} /> : <Check size={14} />}
                            <span>{voiceApproved ? 'Batalkan Persetujuan' : 'Setujui Catatan Juri'}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeFeature === 'rekap' && (
                    <div key={`rekap-${rekapCategory}`} className="kmp-panel-fade">
                      <div className="kmp-sim-head">
                        <p className="kmp-sim-title">Peringkat Sementara (Tervalidasi)</p>
                        <div className="kmp-rekap-tabs">
                          {[
                            { id: 'umum', label: 'Umum' },
                            { id: 'pbb', label: 'PBB' },
                            { id: 'danton', label: 'Danton' },
                          ].map((cat) => (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => setRekapCategory(cat.id)}
                              className={`kmp-rekap-tab${rekapCategory === cat.id ? ' is-active' : ''}`}
                            >
                              {cat.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="kmp-rekap-table-wrap">
                        <table className="kmp-rekap-table">
                          <thead>
                            <tr>
                              <th>Peringkat</th>
                              <th>Pleton</th>
                              <th className="is-right">Total Nilai</th>
                            </tr>
                          </thead>
                          <tbody>
                            {(REKAP_DATA[rekapCategory] || REKAP_DATA.umum).map((row) => (
                              <tr key={row.no}>
                                <td className={`kmp-rekap-rank tabular-nums${row.rank === 1 ? ' is-first' : ''}`}>
                                  #{row.rank}
                                </td>
                                <td className="kmp-rekap-team">
                                  {row.team} <span className="kmp-rekap-no">{row.no}</span>
                                </td>
                                <td className="kmp-rekap-score tabular-nums is-right">{row.score}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* 5. AKSES BERBASIS PERAN (RINGKAS, LATAR TERANG CLEAN)        */}
      {/* ============================================================ */}
      <section id="peran" className="kmp-paper-grid kmp-section-roles">
        <div aria-hidden="true" className="kmp-pulse-layer">
          <span className="kmp-grid-pulse-x" style={{ top: '140px', animationDelay: '-6s' }} />
          <svg className="kmp-compass-deco" viewBox="0 0 240 240" fill="none">
            <g className="kmp-compass-ring-cw">
              <circle cx="120" cy="120" r="108" stroke="currentColor" strokeWidth="1" strokeDasharray="3 7" />
              <circle cx="120" cy="120" r="76" stroke="#1F7A63" strokeWidth="1" />
            </g>
          </svg>
        </div>

        <div className="pub-container kmp-z1">
          <div className="kmp-section-header-row">
            <div>
              <p className="kmp-eyebrow">Akses Berbasis Peran</p>
              <h2 className="pub-heading kmp-h2">Setiap peran melihat tepat apa yang dibutuhkan.</h2>
            </div>

            <div className="kmp-pill-group" role="tablist" aria-label="Pilih peran pengguna">
              {[
                { id: 'penyelenggara', label: 'Penyelenggara' },
                { id: 'panitia', label: 'Panitia Pos DP' },
                { id: 'juri', label: 'Juri' },
                { id: 'peserta', label: 'Peserta' },
              ].map((tab) => {
                const active = activeRole === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveRole(tab.id)}
                    className={`kmp-pill-btn is-role${active ? ' is-active' : ''}`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="kmp-role-card">
            <div key={activeRole} className="kmp-panel-fade kmp-role-grid">
              <div className="kmp-role-left">
                <p className="kmp-role-kicker">{currentRole.title}</p>
                <h3 className="pub-heading kmp-role-headline">{currentRole.headline}</h3>
                <ul className="kmp-role-points">
                  {currentRole.points.map((pt, idx) => (
                    <li key={idx} className="kmp-role-point">
                      <CheckCircle2 size={16} className="kmp-role-check" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="kmp-role-right">
                <div className="kmp-role-module-box">
                  <div className="kmp-role-module-top">
                    <span className="kmp-role-module-label">Ruang Kerja Utama</span>
                    <span className="kmp-rbac-badge">RBAC Terisolasi</span>
                  </div>
                  <p className="kmp-role-module-name">{currentRole.moduleName}</p>
                  <p className="kmp-role-module-note">{currentRole.moduleNote}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* 6. FAQ MINIMALIS + CTA MENYATU                               */}
      {/* ============================================================ */}
      <section id="faq" className="kmp-section-faq">
        <div className="pub-container">
          <div className="kmp-faq-layout">
            <div className="kmp-faq-side">
              <p className="kmp-eyebrow">FAQ</p>
              <h2 className="pub-heading kmp-h2">Hal yang sering ditanyakan.</h2>
              <p className="kmp-faq-sub">
                Jawaban singkat seputar penggunaan KOMPAS untuk panitia lomba, juri, dan tim peserta.
              </p>
            </div>

            <div className="kmp-faq-list">
              {faqs.map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div key={idx} className="kmp-faq-item" data-open={isOpen}>
                    <button
                      type="button"
                      onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                      aria-expanded={isOpen}
                      className="kmp-faq-trigger"
                    >
                      <span className="kmp-faq-q">{item.q}</span>
                      <span className="kmp-faq-icon" aria-hidden="true">
                        {isOpen ? <Minus size={16} /> : <Plus size={16} />}
                      </span>
                    </button>
                    <div className="kmp-accordion-content">
                      <div className="kmp-accordion-inner">
                        <p className="kmp-faq-a">{item.a}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* CTA Menyatu */}
          <div className="kmp-cta-box">
            <div className="kmp-cta-copy">
              <h3 className="pub-heading kmp-cta-title">Siap menjalankan kompetisi yang lebih tertib?</h3>
              <p className="kmp-cta-desc">
                Diskusikan kebutuhan event Paskibra Anda dan mulai atur alur pos serta e-scoring dalam satu platform.
              </p>
            </div>
            <div className="kmp-cta-actions">
              <Link to="/untuk-penyelenggara" className="kmp-cta-primary">
                Ajukan Event
              </Link>
              <a href="#alur" className="kmp-cta-secondary">
                Coba Simulasi
              </a>
            </div>
          </div>
        </div>
      </section>

      {homeToast && (
        <div className="kmp-toast" role="status" aria-live="polite">
          {homeToast}
        </div>
      )}

      <style>{`
        .kmp-z1 {
          position: relative;
          z-index: 1;
        }
        .kmp-paper-grid {
          background-color: #FAF9F6;
          background-image:
            linear-gradient(to right, rgba(19, 30, 46, 0.035) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(19, 30, 46, 0.035) 1px, transparent 1px);
          background-size: 28px 28px;
          position: relative;
          z-index: 1;
          overflow: hidden;
        }
        .kmp-pulse-layer {
          pointer-events: none;
          position: absolute;
          inset: 0;
          overflow: hidden;
        }
        .kmp-grid-pulse-x {
          position: absolute;
          left: 0;
          height: 1.5px;
          width: 180px;
          background: linear-gradient(90deg, transparent, rgba(200, 75, 49, 0.35), transparent);
          animation: kmpGridPulseX 11s linear infinite;
        }
        .kmp-grid-pulse-x.pine {
          background: linear-gradient(90deg, transparent, rgba(31, 122, 99, 0.3), transparent);
          animation-duration: 14s;
        }
        .kmp-grid-pulse-y {
          position: absolute;
          top: 0;
          width: 1.5px;
          height: 150px;
          background: linear-gradient(180deg, transparent, rgba(19, 30, 46, 0.22), transparent);
          animation: kmpGridPulseY 13s linear infinite;
        }
        .kmp-compass-deco {
          position: absolute;
          left: -96px;
          bottom: -96px;
          width: 288px;
          height: 288px;
          color: #131E2E;
          opacity: 0.06;
        }
        .kmp-compass-ring-cw {
          transform-origin: center;
          animation: kmpCompassSpin 64s linear infinite;
        }
        @keyframes kmpGridPulseX {
          0% { transform: translateX(-25%); opacity: 0; }
          15% { opacity: 1; }
          85% { opacity: 1; }
          100% { transform: translateX(125vw); opacity: 0; }
        }
        @keyframes kmpGridPulseY {
          0% { transform: translateY(-25%); opacity: 0; }
          15% { opacity: 1; }
          85% { opacity: 1; }
          100% { transform: translateY(125%); opacity: 0; }
        }
        @keyframes kmpCompassSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes kmpFadeSlide {
          from { opacity: 0; transform: translateY(4px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .kmp-panel-fade {
          animation: kmpFadeSlide 0.22s ease-out;
        }

        /* Section Common Typography */
        .kmp-eyebrow {
          margin: 0;
          font-size: 0.75rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.14em;
          color: #C84B31;
        }
        .kmp-h2 {
          margin: 0.375rem 0 0 0;
          font-size: clamp(1.55rem, 2.7vw, 1.95rem);
          font-weight: 700;
          letter-spacing: -0.025em;
          color: #131E2E;
          line-height: 1.2;
        }
        .kmp-lead {
          margin: 0.625rem 0 0 0;
          font-size: 0.95rem;
          line-height: 1.65;
          color: #5A6472;
        }
        .kmp-section-header-row {
          display: flex;
          flex-wrap: wrap;
          align-items: flex-end;
          justify-content: space-between;
          gap: 1.25rem;
        }
        .kmp-pill-group {
          display: inline-flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 0.375rem;
          border-radius: 12px;
          border: 1px solid #E7E5E4;
          background-color: #FFFFFF;
          padding: 0.25rem;
        }
        .kmp-pill-btn {
          border: none;
          border-radius: 8px;
          padding: 0.42rem 0.85rem;
          font-size: 0.75rem;
          font-weight: 600;
          background: transparent;
          color: #5A6472;
          cursor: pointer;
          transition: background-color 0.15s ease, color 0.15s ease;
        }
        .kmp-pill-btn.is-role {
          padding: 0.42rem 0.9rem;
        }
        .kmp-pill-btn:hover {
          color: #131E2E;
        }
        .kmp-pill-btn.is-active {
          background-color: #131E2E;
          color: #FFFFFF;
        }

        /* Section 3: Events */
        .kmp-section-events {
          padding: 4.5rem 0;
        }
        .kmp-events-asymmetric {
          margin-top: 2rem;
          display: grid;
          grid-template-columns: repeat(12, minmax(0, 1fr));
          gap: 1.25rem;
        }
        .kmp-event-main {
          grid-column: span 7 / span 7;
        }
        .kmp-events-side-stack {
          grid-column: span 5 / span 5;
          display: flex;
          flex-direction: column;
          gap: 1.25rem;
        }
        .kmp-events-filtered-grid {
          margin-top: 2rem;
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 1.25rem;
        }
        .kmp-event-card {
          display: flex;
          flex-direction: column;
          overflow: hidden;
          border-radius: 16px;
          border: 1px solid rgba(231, 229, 228, 0.95);
          background-color: #FFFFFF;
          box-shadow: 0 1px 3px rgba(19, 30, 46, 0.05);
          text-decoration: none;
          color: inherit;
          transition: border-color 0.2s ease, box-shadow 0.2s ease;
        }
        .kmp-event-side {
          flex: 1;
        }
        .kmp-event-card:hover {
          border-color: #D6D3D1;
          box-shadow: 0 10px 24px -8px rgba(19, 30, 46, 0.12);
        }
        .kmp-event-media-lg {
          position: relative;
          aspect-ratio: 16 / 9;
          width: 100%;
          overflow: hidden;
          background: linear-gradient(135deg, #131E2E 0%, #22344D 55%, #C84B31 100%);
        }
        .kmp-event-media-sm {
          position: relative;
          height: 144px;
          width: 100%;
          overflow: hidden;
          background-color: #E7E5E4;
        }
        .kmp-event-media-md {
          position: relative;
          height: 176px;
          width: 100%;
          overflow: hidden;
          background-color: #E7E5E4;
        }
        .kmp-event-img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
          transition: transform 0.3s ease;
        }
        .kmp-event-card:hover .kmp-event-img {
          transform: scale(1.02);
        }
        .kmp-event-fallback-banner {
          position: absolute;
          inset: 0;
          display: flex;
          flex-direction: column;
          justify-content: flex-end;
          padding: 1.5rem;
          color: #FFFFFF;
          background: linear-gradient(125deg, #131E2E 0%, #243752 55%, #C84B31 100%);
        }
        .kmp-event-fallback-kicker {
          font-size: 0.72rem;
          font-weight: 600;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: rgba(255, 255, 255, 0.75);
        }
        .kmp-event-fallback-title {
          margin-top: 0.35rem;
          font-family: var(--font-heading);
          font-size: 1.35rem;
          font-weight: 700;
        }
        .kmp-event-gradient-head {
          display: flex;
          height: 96px;
          align-items: flex-end;
          padding: 0.875rem 1.25rem;
          color: #FFFFFF;
          background: linear-gradient(90deg, #131E2E 0%, #22344D 55%, #C84B31 100%);
        }
        .kmp-event-gradient-head.is-tall {
          height: 112px;
        }
        .kmp-event-cat-kicker {
          font-size: 0.6875rem;
          font-weight: 600;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: rgba(255, 255, 255, 0.82);
        }
        .kmp-status-floating {
          position: absolute;
          left: 1rem;
          top: 1rem;
          display: inline-flex;
          align-items: center;
          gap: 0.375rem;
          border-radius: 999px;
          background-color: rgba(255, 255, 255, 0.95);
          padding: 0.28rem 0.75rem;
          font-size: 0.75rem;
          font-weight: 600;
          color: #1F7A63;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
          backdrop-filter: blur(4px);
        }
        .kmp-status-floating.is-berlangsung {
          color: #C84B31;
        }
        .kmp-status-floating.is-selesai {
          color: #5A6472;
        }
        .kmp-status-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background-color: currentColor;
        }
        .kmp-status-pill {
          display: inline-flex;
          border-radius: 999px;
          padding: 0.2rem 0.625rem;
          font-size: 0.6875rem;
          font-weight: 600;
          background-color: #F5F5F4;
          color: #5A6472;
        }
        .kmp-status-pill.is-dibuka {
          background-color: #ECF7F4;
          color: #1F7A63;
        }
        .kmp-status-pill.is-berlangsung {
          background-color: #FDF1EE;
          color: #C84B31;
        }
        .kmp-event-body {
          display: flex;
          flex: 1;
          flex-direction: column;
          justify-content: space-between;
          padding: 1.5rem;
        }
        .kmp-event-side-body {
          display: flex;
          flex: 1;
          flex-direction: column;
          justify-content: space-between;
          padding: 1.25rem;
        }
        .kmp-event-org {
          margin: 0;
          font-size: 0.75rem;
          font-weight: 500;
          color: #5A6472;
        }
        .kmp-event-title-lg {
          margin: 0.25rem 0 0 0;
          font-size: 1.25rem;
          font-weight: 700;
          color: #131E2E;
          transition: color 0.15s ease;
        }
        .kmp-event-title-sm {
          margin: 0.6rem 0 0 0;
          font-size: 1rem;
          font-weight: 700;
          color: #131E2E;
          transition: color 0.15s ease;
        }
        .kmp-event-title-md {
          margin: 0.6rem 0 0 0;
          font-size: 1.125rem;
          font-weight: 700;
          color: #131E2E;
          transition: color 0.15s ease;
        }
        .kmp-event-card:hover .kmp-event-title-lg,
        .kmp-event-card:hover .kmp-event-title-sm,
        .kmp-event-card:hover .kmp-event-title-md {
          color: #C84B31;
        }
        .kmp-event-summary {
          margin: 0.5rem 0 0 0;
          font-size: 0.875rem;
          line-height: 1.6;
          color: #5A6472;
        }
        .kmp-event-summary-sm {
          margin: 0.375rem 0 0 0;
          font-size: 0.75rem;
          line-height: 1.55;
          color: #5A6472;
        }
        .kmp-event-location {
          margin: 0.25rem 0 0 0;
          font-size: 0.75rem;
          color: #5A6472;
        }
        .kmp-side-top-meta {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 0.5rem;
        }
        .kmp-side-date {
          font-size: 0.6875rem;
          color: #5A6472;
        }
        .kmp-event-footer {
          margin-top: 1.25rem;
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 0.75rem;
          border-top: 1px solid #F5F5F4;
          padding-top: 1rem;
          font-size: 0.75rem;
          color: #5A6472;
        }
        .kmp-event-side-footer {
          margin-top: 1rem;
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-top: 1px solid #F5F5F4;
          padding-top: 0.75rem;
          font-size: 0.75rem;
          color: #5A6472;
        }
        .kmp-event-meta-list {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 1rem;
        }
        .kmp-meta-item {
          display: inline-flex;
          align-items: center;
          gap: 0.375rem;
        }
        .kmp-event-link-cta {
          display: inline-flex;
          align-items: center;
          gap: 0.25rem;
          font-weight: 600;
          color: #131E2E;
          transition: color 0.15s ease;
        }
        .kmp-event-card:hover .kmp-event-link-cta {
          color: #C84B31;
        }
        .kmp-empty-events-box {
          margin-top: 2rem;
          border-radius: 16px;
          border: 1px dashed #D6D3D1;
          background-color: #FFFFFF;
          padding: 2.5rem 1.5rem;
          text-align: center;
        }
        .kmp-empty-events-text {
          margin: 0 0 1rem 0;
          font-size: 0.9rem;
          color: #5A6472;
        }
        .kmp-outline-btn {
          border: 1px solid #D6D3D1;
          border-radius: 8px;
          background-color: #FFFFFF;
          padding: 0.5rem 1rem;
          font-size: 0.8rem;
          font-weight: 600;
          color: #131E2E;
          cursor: pointer;
        }
        .kmp-events-loading-grid {
          margin-top: 2rem;
          display: grid;
          grid-template-columns: repeat(12, minmax(0, 1fr));
          gap: 1.25rem;
        }
        .kmp-event-skeleton {
          height: 210px;
          border-radius: 16px;
          background: linear-gradient(90deg, #EFECE6 25%, #F6F4EF 50%, #EFECE6 75%);
          background-size: 200% 100%;
          animation: kmpShimmer 1.4s infinite;
        }
        .kmp-event-skeleton.is-main {
          grid-column: span 7 / span 7;
          height: 440px;
        }
        .kmp-event-skeleton-col {
          grid-column: span 5 / span 5;
          display: flex;
          flex-direction: column;
          gap: 1.25rem;
        }
        @keyframes kmpShimmer {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }

        /* Section 4: Alur Operasional */
        .kmp-section-flow {
          position: relative;
          z-index: 1;
          background-color: #FFFFFF;
          border-top: 1px solid rgba(231, 229, 228, 0.85);
          border-bottom: 1px solid rgba(231, 229, 228, 0.85);
          padding: 5.5rem 0;
        }
        .kmp-flow-intro {
          max-width: 672px;
        }
        .kmp-flow-grid {
          margin-top: 2.5rem;
          display: grid;
          grid-template-columns: repeat(12, minmax(0, 1fr));
          align-items: start;
          gap: 2.5rem;
        }
        .kmp-feature-tabs {
          grid-column: span 5 / span 5;
          display: flex;
          flex-direction: column;
          border-top: 1px solid rgba(231, 229, 228, 0.75);
          border-bottom: 1px solid rgba(231, 229, 228, 0.75);
        }
        .kmp-feature-tab {
          display: flex;
          width: 100%;
          align-items: flex-start;
          gap: 0.875rem;
          border: none;
          border-bottom: 1px solid rgba(231, 229, 228, 0.75);
          border-left: 2px solid transparent;
          background: transparent;
          padding: 1rem;
          text-align: left;
          cursor: pointer;
          transition: background-color 0.15s ease, border-color 0.15s ease;
        }
        .kmp-feature-tab:last-child {
          border-bottom: none;
        }
        .kmp-feature-tab:hover {
          background-color: #FAFAF9;
        }
        .kmp-feature-tab.is-active {
          border-left-color: #C84B31;
          background-color: rgba(250, 249, 246, 0.85);
        }
        .kmp-feature-tab-copy {
          flex: 1;
          min-width: 0;
        }
        .kmp-feature-tab-title {
          margin: 0;
          font-size: 0.875rem;
          font-weight: 700;
          color: #131E2E;
        }
        .kmp-feature-tab-desc {
          margin: 0.25rem 0 0 0;
          font-size: 0.75rem;
          line-height: 1.6;
          color: #5A6472;
        }
        .kmp-feature-tab-arrow {
          margin-top: 2px;
          flex-shrink: 0;
          color: #D6D3D1;
          transition: color 0.15s ease;
        }
        .kmp-feature-tab.is-active .kmp-feature-tab-arrow {
          color: #C84B31;
        }
        .kmp-preview-col {
          grid-column: span 7 / span 7;
        }
        .kmp-preview-window {
          overflow: hidden;
          border-radius: 16px;
          border: 1px solid #E7E5E4;
          background-color: #FAF9F6;
          box-shadow: 0 1px 4px rgba(19, 30, 46, 0.05);
        }
        .kmp-preview-topbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-bottom: 1px solid rgba(231, 229, 228, 0.85);
          background-color: #FFFFFF;
          padding: 0.75rem 1rem;
        }
        .kmp-preview-dots {
          display: flex;
          align-items: center;
          gap: 0.375rem;
        }
        .kmp-preview-dots span {
          width: 10px;
          height: 10px;
          border-radius: 50%;
          background-color: #D6D3D1;
        }
        .kmp-preview-url {
          font-size: 11px;
          font-weight: 500;
          color: #5A6472;
        }
        .kmp-preview-live {
          display: inline-flex;
          align-items: center;
          gap: 0.3rem;
          font-size: 11px;
          font-weight: 600;
          color: #1F7A63;
        }
        .kmp-preview-live-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background-color: #1F7A63;
        }
        .kmp-preview-body {
          padding: 1.5rem;
        }
        .kmp-sim-head {
          margin-bottom: 1rem;
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 0.5rem;
        }
        .kmp-sim-title {
          margin: 0;
          font-size: 0.75rem;
          font-weight: 700;
          color: #131E2E;
        }
        .kmp-sim-sub {
          margin: 0.15rem 0 0 0;
          font-size: 11px;
          color: #5A6472;
        }
        .kmp-dark-btn {
          display: inline-flex;
          align-items: center;
          gap: 0.375rem;
          border: none;
          border-radius: 8px;
          background-color: #131E2E;
          padding: 0.4rem 0.75rem;
          font-size: 0.75rem;
          font-weight: 600;
          color: #FFFFFF;
          cursor: pointer;
          transition: background-color 0.15s ease;
        }
        .kmp-dark-btn:hover {
          background-color: rgba(19, 30, 46, 0.9);
        }
        .kmp-dp-sim-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 0.75rem;
        }
        .kmp-dp-sim-card {
          border-radius: 12px;
          padding: 0.875rem;
        }
        .kmp-dp-sim-card.is-occupied {
          border: 1px solid #E7E5E4;
          background-color: #FFFFFF;
        }
        .kmp-dp-sim-card.is-empty {
          border: 1px dashed rgba(31, 122, 99, 0.5);
          background-color: rgba(236, 247, 244, 0.45);
        }
        .kmp-dp-sim-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 0.5rem;
        }
        .kmp-dp-sim-pos {
          font-size: 0.75rem;
          font-weight: 700;
          color: #131E2E;
        }
        .kmp-dp-sim-badge {
          border-radius: 999px;
          padding: 0.15rem 0.5rem;
          font-size: 10px;
          font-weight: 600;
        }
        .kmp-dp-sim-badge.is-occupied {
          background-color: #F5F5F4;
          color: #131E2E;
        }
        .kmp-dp-sim-badge.is-empty {
          background-color: #ECF7F4;
          color: #1F7A63;
        }
        .kmp-dp-sim-desc {
          margin: 0.2rem 0 0 0;
          font-size: 11px;
          color: #5A6472;
        }
        .kmp-dp-sim-team {
          margin: 0.65rem 0 0 0;
          font-size: 0.75rem;
          font-weight: 600;
        }
        .kmp-dp-sim-team.is-occupied {
          color: #C84B31;
        }
        .kmp-dp-sim-team.is-empty {
          color: #1F7A63;
        }

        /* Tab 2: E-Scoring */
        .kmp-score-head {
          margin-bottom: 1rem;
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-bottom: 1px solid #E7E5E4;
          padding-bottom: 0.75rem;
        }
        .kmp-score-auto-note {
          margin: 0.15rem 0 0 0;
          font-size: 11px;
          font-weight: 600;
          color: #1F7A63;
        }
        .kmp-score-total-wrap {
          text-align: right;
        }
        .kmp-score-total-label {
          margin: 0;
          font-size: 10px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          color: #5A6472;
        }
        .kmp-score-total-val {
          margin: 0;
          font-size: 1.3rem;
          font-weight: 800;
          color: #C84B31;
          line-height: 1.2;
        }
        .kmp-score-sliders {
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }
        .kmp-slider-label-row {
          margin-bottom: 0.25rem;
          display: flex;
          justify-content: space-between;
          font-size: 0.75rem;
        }
        .kmp-slider-name {
          font-weight: 500;
          color: #131E2E;
        }
        .kmp-slider-val {
          font-weight: 700;
          color: #131E2E;
        }
        .kmp-range-input {
          width: 100%;
          height: 6px;
          cursor: pointer;
          accent-color: #C84B31;
        }

        /* Tab 3: Voice Feedback */
        .kmp-voice-stack {
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }
        .kmp-voice-raw-card {
          border-radius: 12px;
          border: 1px solid #E7E5E4;
          background-color: #FFFFFF;
          padding: 0.875rem;
        }
        .kmp-voice-raw-label {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          font-size: 11px;
          font-weight: 600;
          color: #5A6472;
        }
        .kmp-voice-raw-quote {
          margin: 0.4rem 0 0 0;
          font-size: 0.75rem;
          font-style: italic;
          line-height: 1.6;
          color: #5A6472;
        }
        .kmp-voice-draft-card {
          border-radius: 12px;
          border: 1px solid #E7E5E4;
          background-color: #FFFFFF;
          padding: 1rem;
        }
        .kmp-voice-draft-card.is-approved {
          border-color: rgba(31, 122, 99, 0.4);
          background-color: rgba(236, 247, 244, 0.45);
        }
        .kmp-voice-draft-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 0.5rem;
        }
        .kmp-voice-status-pill {
          border-radius: 999px;
          background-color: #F5F5F4;
          color: #5A6472;
          padding: 0.15rem 0.5rem;
          font-size: 10px;
          font-weight: 600;
        }
        .kmp-voice-status-pill.is-approved {
          background-color: #1F7A63;
          color: #FFFFFF;
        }
        .kmp-voice-bullets {
          margin: 0.65rem 0 0 0;
          padding: 0;
          list-style: none;
          display: flex;
          flex-direction: column;
          gap: 0.4rem;
          font-size: 0.75rem;
          line-height: 1.55;
          color: #131E2E;
        }
        .kmp-voice-actions {
          margin-top: 1rem;
          display: flex;
          justify-content: flex-end;
        }
        .kmp-voice-toggle-btn {
          display: inline-flex;
          align-items: center;
          gap: 0.375rem;
          border: none;
          border-radius: 8px;
          background-color: #C84B31;
          padding: 0.42rem 0.875rem;
          font-size: 0.75rem;
          font-weight: 600;
          color: #FFFFFF;
          cursor: pointer;
          transition: background-color 0.15s ease;
        }
        .kmp-voice-toggle-btn:hover {
          background-color: #AC3B23;
        }
        .kmp-voice-toggle-btn.is-approved {
          border: 1px solid #D6D3D1;
          background-color: #FFFFFF;
          color: #131E2E;
        }
        .kmp-voice-toggle-btn.is-approved:hover {
          background-color: #FAFAF9;
        }

        /* Tab 4: Rekap */
        .kmp-rekap-tabs {
          display: inline-flex;
          border-radius: 8px;
          border: 1px solid #E7E5E4;
          background-color: #FFFFFF;
          padding: 2px;
        }
        .kmp-rekap-tab {
          border: none;
          border-radius: 6px;
          background: transparent;
          padding: 0.25rem 0.625rem;
          font-size: 11px;
          font-weight: 600;
          color: #5A6472;
          cursor: pointer;
        }
        .kmp-rekap-tab:hover {
          color: #131E2E;
        }
        .kmp-rekap-tab.is-active {
          background-color: #131E2E;
          color: #FFFFFF;
        }
        .kmp-rekap-table-wrap {
          overflow: hidden;
          border-radius: 12px;
          border: 1px solid #E7E5E4;
          background-color: #FFFFFF;
        }
        .kmp-rekap-table {
          width: 100%;
          border-collapse: collapse;
          text-align: left;
          font-size: 0.75rem;
        }
        .kmp-rekap-table thead tr {
          border-bottom: 1px solid #E7E5E4;
          background-color: #FAF9F6;
          font-size: 11px;
          color: #5A6472;
        }
        .kmp-rekap-table th {
          padding: 0.625rem 0.875rem;
          font-weight: 600;
        }
        .kmp-rekap-table td {
          padding: 0.625rem 0.875rem;
          border-top: 1px solid #F5F5F4;
        }
        .kmp-rekap-table .is-right {
          text-align: right;
        }
        .kmp-rekap-rank {
          font-weight: 700;
          color: #131E2E;
        }
        .kmp-rekap-rank.is-first {
          color: #C84B31;
        }
        .kmp-rekap-team {
          font-weight: 500;
          color: #131E2E;
        }
        .kmp-rekap-no {
          color: #5A6472;
        }
        .kmp-rekap-score {
          font-weight: 700;
          color: #131E2E;
        }

        /* Section 5: Roles */
        .kmp-section-roles {
          padding: 4.5rem 0;
        }
        .kmp-role-card {
          margin-top: 2rem;
          border-radius: 16px;
          border: 1px solid rgba(231, 229, 228, 0.9);
          background-color: #FFFFFF;
          padding: 2rem;
          box-shadow: 0 1px 4px rgba(19, 30, 46, 0.04);
        }
        .kmp-role-grid {
          display: grid;
          grid-template-columns: repeat(12, minmax(0, 1fr));
          align-items: center;
          gap: 2rem;
        }
        .kmp-role-left {
          grid-column: span 7 / span 7;
        }
        .kmp-role-kicker {
          margin: 0;
          font-size: 0.75rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: #C84B31;
        }
        .kmp-role-headline {
          margin: 0.5rem 0 0 0;
          font-size: clamp(1.25rem, 2.2vw, 1.5rem);
          font-weight: 700;
          line-height: 1.35;
          color: #131E2E;
        }
        .kmp-role-points {
          margin: 1.25rem 0 0 0;
          padding: 0;
          list-style: none;
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
        }
        .kmp-role-point {
          display: flex;
          align-items: flex-start;
          gap: 0.625rem;
          font-size: 0.875rem;
          line-height: 1.55;
          color: #5A6472;
        }
        .kmp-role-check {
          margin-top: 2px;
          flex-shrink: 0;
          color: #1F7A63;
        }
        .kmp-role-right {
          grid-column: span 5 / span 5;
        }
        .kmp-role-module-box {
          border-radius: 12px;
          border: 1px solid #E7E5E4;
          background-color: #FAF9F6;
          padding: 1.25rem;
        }
        .kmp-role-module-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 0.5rem;
        }
        .kmp-role-module-label {
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          color: #5A6472;
        }
        .kmp-rbac-badge {
          border-radius: 999px;
          background-color: #ECF7F4;
          color: #1F7A63;
          padding: 0.15rem 0.625rem;
          font-size: 11px;
          font-weight: 600;
        }
        .kmp-role-module-name {
          margin: 0.55rem 0 0 0;
          font-size: 1rem;
          font-weight: 700;
          color: #131E2E;
        }
        .kmp-role-module-note {
          margin: 0.375rem 0 0 0;
          font-size: 0.75rem;
          line-height: 1.6;
          color: #5A6472;
        }

        /* Section 6: FAQ + CTA Menyatu */
        .kmp-section-faq {
          position: relative;
          z-index: 1;
          background-color: #FFFFFF;
          border-top: 1px solid rgba(231, 229, 228, 0.85);
          padding: 4.5rem 0;
        }
        .kmp-faq-layout {
          display: grid;
          grid-template-columns: repeat(12, minmax(0, 1fr));
          gap: 2.5rem;
        }
        .kmp-faq-side {
          grid-column: span 4 / span 4;
        }
        .kmp-faq-sub {
          margin: 0.625rem 0 0 0;
          font-size: 0.875rem;
          line-height: 1.65;
          color: #5A6472;
        }
        .kmp-faq-list {
          grid-column: span 8 / span 8;
          border-top: 1px solid #E7E5E4;
          border-bottom: 1px solid #E7E5E4;
        }
        .kmp-faq-item {
          padding: 1rem 0;
          border-bottom: 1px solid #E7E5E4;
        }
        .kmp-faq-item:last-child {
          border-bottom: none;
        }
        .kmp-faq-trigger {
          display: flex;
          width: 100%;
          align-items: center;
          justify-content: space-between;
          gap: 1rem;
          background: none;
          border: none;
          padding: 0;
          text-align: left;
          cursor: pointer;
        }
        .kmp-faq-q {
          font-size: 0.95rem;
          font-weight: 600;
          color: #131E2E;
          line-height: 1.45;
        }
        .kmp-faq-icon {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 24px;
          height: 24px;
          border-radius: 6px;
          color: #5A6472;
          flex-shrink: 0;
          transition: background-color 0.15s ease, color 0.15s ease;
        }
        .kmp-faq-trigger:hover .kmp-faq-icon {
          background-color: #F5F5F4;
          color: #131E2E;
        }
        .kmp-accordion-content {
          display: grid;
          grid-template-rows: 0fr;
          transition: grid-template-rows 0.22s ease;
        }
        .kmp-faq-item[data-open="true"] .kmp-accordion-content {
          grid-template-rows: 1fr;
        }
        .kmp-accordion-inner {
          overflow: hidden;
        }
        .kmp-faq-a {
          margin: 0;
          padding-top: 0.625rem;
          padding-right: 2rem;
          font-size: 0.875rem;
          line-height: 1.65;
          color: #5A6472;
        }

        /* CTA Menyatu */
        .kmp-cta-box {
          margin-top: 4rem;
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 1.5rem;
          border-radius: 16px;
          border: 1px solid #E7E5E4;
          background-color: #FAF9F6;
          padding: 2rem;
        }
        .kmp-cta-copy {
          max-width: 576px;
        }
        .kmp-cta-title {
          margin: 0;
          font-size: clamp(1.25rem, 2.2vw, 1.5rem);
          font-weight: 700;
          color: #131E2E;
        }
        .kmp-cta-desc {
          margin: 0.375rem 0 0 0;
          font-size: 0.875rem;
          line-height: 1.6;
          color: #5A6472;
        }
        .kmp-cta-actions {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 0.75rem;
          flex-shrink: 0;
        }
        .kmp-cta-primary {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border-radius: 8px;
          background-color: #C84B31;
          padding: 0.625rem 1.25rem;
          font-size: 0.875rem;
          font-weight: 600;
          color: #FFFFFF;
          text-decoration: none;
          box-shadow: 0 1px 3px rgba(200, 75, 49, 0.25);
          transition: background-color 0.15s ease;
        }
        .kmp-cta-primary:hover {
          background-color: #AC3B23;
        }
        .kmp-cta-secondary {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border-radius: 8px;
          border: 1px solid #D6D3D1;
          background-color: #FFFFFF;
          padding: 0.625rem 1rem;
          font-size: 0.875rem;
          font-weight: 600;
          color: #131E2E;
          text-decoration: none;
          transition: background-color 0.15s ease;
        }
        .kmp-cta-secondary:hover {
          background-color: #FAFAF9;
        }

        .kmp-toast {
          position: fixed;
          right: 1.25rem;
          bottom: 1.25rem;
          z-index: 60;
          border-radius: 12px;
          background-color: #131E2E;
          padding: 0.75rem 1rem;
          font-size: 0.75rem;
          font-weight: 500;
          color: #FFFFFF;
          box-shadow: 0 10px 25px rgba(19, 30, 46, 0.25);
          pointer-events: none;
        }

        @media (max-width: 1023px) {
          .kmp-event-main,
          .kmp-events-side-stack,
          .kmp-event-skeleton.is-main,
          .kmp-event-skeleton-col,
          .kmp-feature-tabs,
          .kmp-preview-col,
          .kmp-role-left,
          .kmp-role-right,
          .kmp-faq-side,
          .kmp-faq-list {
            grid-column: span 12 / span 12;
          }
          .kmp-events-filtered-grid {
            grid-template-columns: 1fr;
          }
          .kmp-flow-grid,
          .kmp-role-grid,
          .kmp-faq-layout {
            gap: 1.75rem;
          }
        }

        @media (max-width: 639px) {
          .kmp-section-events,
          .kmp-section-roles,
          .kmp-section-faq {
            padding: 3.25rem 0;
          }
          .kmp-section-flow {
            padding: 3.5rem 0;
          }
          .kmp-dp-sim-grid {
            grid-template-columns: 1fr;
          }
          .kmp-role-card,
          .kmp-cta-box,
          .kmp-preview-body {
            padding: 1.25rem;
          }
          .kmp-faq-a {
            padding-right: 0;
          }
        }
      `}</style>
    </div>
  );
}
