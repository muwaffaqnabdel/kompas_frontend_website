import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  FileText,
  Layers,
  ClipboardCheck,
  Users,
  Calendar,
  MapPin,
  Trophy,
  Plus,
  Minus,
} from 'lucide-react';
import { getStoredBanner } from '../../data/publicEvents';
import { useAuth } from '../../context/AuthContext';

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
  const { user } = useAuth();
  const [activeRole, setActiveRole] = useState('penyelenggara');
  const [openFaqIndex, setOpenFaqIndex] = useState(0);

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

  // Featured Event Cards untuk Section 7 (Dinamis dari Database)
  const featuredEventCards = useMemo(() => {
    const palettes = [
      {
        gradient: 'linear-gradient(115deg, #DE7E5D 0%, #D88967 32%, #5E4E5C 70%, #202737 100%)',
      },
      {
        gradient: 'linear-gradient(115deg, #2D6A4F 0%, #205942 35%, #183F30 70%, #0D261C 100%)',
      },
      {
        gradient: 'linear-gradient(115deg, #C94B3C 0%, #B84335 35%, #593333 70%, #1A212E 100%)',
      },
    ];

    const statusBadgeStyle = (status) => {
      if (status === 'REGISTRATION_OPEN' || status === 'LIVE') {
        return {
          statusText: status === 'LIVE' ? 'SEDANG BERLANGSUNG' : 'PENDAFTARAN DIBUKA',
          badgeClass: 'pub-badge-open',
        };
      }
      if (status === 'PUBLISHED' || status === 'ARCHIVED') {
        return {
          statusText: status === 'PUBLISHED' ? 'HASIL DIPUBLIKASI' : 'SELESAI / ARSIP',
          badgeClass: 'pub-badge-closed',
        };
      }
      return {
        statusText: status === 'VALIDATION' ? 'TAHAP VALIDASI' : status === 'TECHNICAL_MEETING' ? 'TECHNICAL MEETING' : 'SEGERA DIBUKA',
        badgeClass: 'pub-badge-soon',
      };
    };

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

    if (dbEvents.length === 0) {
      return [
        {
          id: 'kompas-placeholder',
          num: '01',
          category: 'KOMPETISI PASKIBRA RESMI',
          title: 'Katalog Event KOMPAS',
          desc: 'Jelajahi kompetisi baris-berbaris resmi dengan pendaftaran terpusat dan penjurian digital transparan.',
          date: 'Terjadwal Resmi',
          location: 'Indonesia',
          registered: 'Lihat katalog resmi',
          statusText: 'PLATFORM RESMI',
          badgeClass: 'pub-badge-open',
          link: '/event',
          bannerUrl: null,
          ...palettes[0],
        },
      ];
    }

    return dbEvents.slice(0, 3).map((ev, idx) => {
      const palette = palettes[idx % palettes.length];
      const badge = statusBadgeStyle(ev.status);
      const totalTeams = ev.totalParticipantsCount ?? ev._count?.participants ?? 0;
      const categoryLabel =
        Array.isArray(ev.categories) && ev.categories.length > 0
          ? ev.categories.slice(0, 2).join(' · ').toUpperCase()
          : 'BARIS BERBARIS & PASKIBRA';
      const bannerUrl =
        ev.bannerUrl ||
        (ev.slug ? getStoredBanner(ev.slug) : null) ||
        (ev.id ? getStoredBanner(ev.id) : null);

      return {
        id: ev.id,
        num: String(idx + 1).padStart(2, '0'),
        category: categoryLabel,
        title: ev.name,
        desc:
          ev.description ||
          'Kompetisi baris-berbaris resmi terintegrasi dengan pendaftaran digital dan penilaian transparan Dewan Juri.',
        date: formatShortDate(ev.eventDate),
        location: ev.location || 'Lokasi menyusul',
        registered: totalTeams > 0 ? `${totalTeams} tim terdaftar` : 'Pendaftaran dibuka',
        link: `/event/${ev.slug || ev.id}`,
        bannerUrl,
        ...badge,
        ...palette,
      };
    });
  }, [dbEvents]);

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

  // Role showcase data
  const roleShowcase = {
    penyelenggara: {
      num: '01',
      title: 'Lihat gambaran besarnya.',
      desc: 'Pantau semua event dalam satu layar. Tahu persis event mana yang butuh perhatian, mana yang siap jalan, dan riwayat audit lengkap tanpa sengketa.',
      tags: ['Status event real-time', 'Jejak audit lengkap', 'Konfigurasi fleksibel'],
      badgeColor: 'var(--pub-teal)',
      badgeBg: 'var(--pub-teal-light)',
    },
    admin: {
      num: '02',
      title: 'Alur kerja yang teratur dan terukur.',
      desc: 'Verifikasi berkas peserta tanpa kebingungan, kunci kriteria nilai sebelum lomba dimulai, dan kelola kapasitas 4 pos DP secara terpusat.',
      tags: ['Validasi berkas instan', 'Kunci kriteria nilai', 'Kontrol 4 Pos DP'],
      badgeColor: 'var(--pub-coral)',
      badgeBg: 'var(--pub-coral-pale)',
    },
    juri: {
      num: '03',
      title: 'Fokus pada substansi penilaian.',
      desc: 'Lembar penilaian digital di genggaman Anda. Rekam catatan suara evaluasi secara langsung tanpa terdistraksi kalkulasi hitung manual.',
      tags: ['Skor instan per kriteria', 'AI Voice Note transkrip', 'Buffer koreksi 5 detik'],
      badgeColor: 'var(--pub-amber)',
      badgeBg: '#FEF3C7',
    },
    peserta: {
      num: '04',
      title: 'Kejelasan di setiap langkah kompetisi.',
      desc: 'Peserta tahu persis jadwal tampil, status kelengkapan berkas, nomor urut panggilan pos DP, hingga evaluasi juri secara transparan.',
      tags: ['Portal mandiri kontingen', 'Notifikasi jadwal tampil', 'Transparansi nilai akhir'],
      badgeColor: '#2563EB',
      badgeBg: '#DBEAFE',
    },
  };

  const currentRole = roleShowcase[activeRole];

  // Process / Timeline Steps (Bento 2x2 Connected Grid - Seragam Coral KOMPAS)
  const processSteps = [
    {
      num: '01',
      title: 'Daftar',
      role: 'Kontingen & Panitia',
      output: 'Berkas Terverifikasi',
      icon: FileText,
      desc: 'Pendaftaran tim sekolah, unggah berkas digital (surat tugas, kartu pelajar, surat keterangan), dan verifikasi panitia terpusat.',
    },
    {
      num: '02',
      title: 'Technical Meeting',
      role: 'Pembina & Panitia',
      output: 'Nomor Urut Tampil',
      icon: Calendar,
      desc: 'Finalisasi daftar pasukan, akses juknis resmi, penentuan nomor urut tampil saat Technical Meeting, dan konfirmasi jadwal gladi.',
    },
    {
      num: '03',
      title: 'Penilaian Lapangan',
      role: 'Dewan Juri & Lapangan',
      output: 'Skor & Evaluasi Suara AI',
      icon: ClipboardCheck,
      desc: 'Pemanggilan pasukan yang teratur menuju arena, input skor digital cepat oleh dewan juri, serta perekaman catatan evaluasi suara AI.',
    },
    {
      num: '04',
      title: 'Hasil & Evaluasi',
      role: 'Semua Pihak',
      output: 'Klasemen & Lembar Resmi',
      icon: Trophy,
      desc: 'Rekapitulasi nilai otomatis tanpa kalkulator manual, publikasi klasemen transparan, dan unduh lembar evaluasi resmi untuk pembinaan.',
    },
  ];

  // FAQ List
  const faqs = [
    {
      q: 'Apakah peserta perlu membuat akun untuk mendaftar?',
      a: 'Ya, perwakilan atau pembina kontingen sekolah cukup membuat satu akun tim untuk mengunggah dokumen, memantau verifikasi berkas, dan menerima nomor urut tampil resmi.',
    },
    {
      q: 'Apakah alur lomba bisa disesuaikan dengan kebutuhan kami?',
      a: 'Bisa. Penyelenggara dapat menyesuaikan kriteria penilaian, jumlah anggota pasukan, serta konfigurasi pos daerah persiapan (DP) sesuai petunjuk teknis masing-masing lomba.',
    },
    {
      q: 'Bagaimana cara kerja penilaian dewan juri?',
      a: 'Dewan juri menginput nilai melalui tablet/smartphone secara langsung di pinggir lapangan. Skor dikalkulasi otomatis dan catatan suara evaluasi dirapikan oleh AI.',
    },
    {
      q: 'Apakah data dan dokumen peserta tersimpan aman?',
      a: 'Seluruh data kontingen, kartu pelajar, surat tugas, dan riwayat penilaian tersimpan dengan enkripsi aman di cloud dengan jejak audit yang tidak bisa dimanipulasi.',
    },
  ];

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
  }, [prefersReducedMotion, featuredEventCards.length]);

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
      {/* 3. PROBLEM SECTION ("Kompetisi besar tidak harus terasa berantakan.") */}
      {/* ============================================================ */}
      <section
        style={{
          padding: '6rem 0',
          backgroundColor: 'transparent',
          borderBottom: '1px solid var(--pub-line)',
          position: 'relative',
          zIndex: 1,
        }}
      >
        <div className="pub-container">
          <div className="pub-problem-grid">
            {/* Left Big Title */}
            <div className="pub-reveal-on-scroll">
              <div
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  color: 'var(--pub-coral, #E06D53)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.12em',
                  marginBottom: '1.25rem',
                }}
              >
                KENAPA KOMPAS
              </div>
              <h2
                style={{
                  fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
                  fontWeight: 800,
                  fontSize: 'clamp(1.75rem, 2.6vw, 2.35rem)',
                  lineHeight: 1.05,
                  letterSpacing: '-0.045em',
                  color: 'var(--pub-navy-dark, #0F1D33)',
                  margin: 0,
                }}
              >
                <span className="kompas-nowrap-reset" style={{ display: 'block', whiteSpace: 'nowrap' }}>Kompetisi besar</span>
                <span className="kompas-nowrap-reset" style={{ display: 'block', whiteSpace: 'nowrap' }}>tidak harus terasa</span>
                <span className="kompas-nowrap-reset" style={{ display: 'block', whiteSpace: 'nowrap' }}>berantakan.</span>
              </h2>
            </div>

            {/* Right 3 Horizontal Items with Colored Top Border */}
            <div className="pub-problem-cards" style={{ paddingTop: '0.25rem' }}>
              {[
                {
                  accent: 'var(--pub-coral, #E06D53)',
                  number: '01',
                  title: 'Info tercecer',
                  desc: 'Peserta membuka banyak tautan hanya untuk menemukan satu jawaban.',
                },
                {
                  accent: 'var(--pub-teal, #1F8A78)',
                  number: '02',
                  title: 'Tahap tidak terlihat',
                  desc: 'Panitia dan peserta sama-sama sulit melihat posisi mereka.',
                },
                {
                  accent: 'var(--pub-amber, #C7832F)',
                  number: '03',
                  title: 'Pekerjaan berulang',
                  desc: 'Tim menghabiskan energi untuk koordinasi, bukan untuk event.',
                },
              ].map((item, idx) => (
                <div
                  key={idx}
                  className={`pub-problem-item pub-reveal-on-scroll pub-stagger-${idx + 1}`}
                  style={{ display: 'flex', flexDirection: 'column' }}
                >
                  {/* Top Colored Accent Rule */}
                  <div
                    className="pub-problem-line"
                    style={{
                      height: '2px',
                      backgroundColor: item.accent,
                      width: '100%',
                      marginBottom: '1.75rem',
                    }}
                  />

                  {/* Mono Number */}
                  <div
                    className="pub-problem-number"
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: '1.5rem',
                      fontWeight: 500,
                      color: item.accent,
                      marginBottom: '1.5rem',
                      lineHeight: 1,
                    }}
                  >
                    {item.number}
                  </div>

                  {/* Title */}
                  <h3
                    style={{
                      fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
                      fontWeight: 700,
                      fontSize: '1.15rem',
                      letterSpacing: '-0.025em',
                      color: 'var(--pub-navy-dark, #0F1D33)',
                      marginBottom: '0.75rem',
                      lineHeight: 1.25,
                      margin: '0 0 0.75rem 0',
                    }}
                  >
                    {item.title}
                  </h3>

                  {/* Description */}
                  <p
                    style={{
                      fontFamily: 'var(--font-sans)',
                      fontSize: '0.875rem',
                      color: 'var(--pub-ink-soft, #596780)',
                      lineHeight: 1.6,
                      margin: 0,
                    }}
                  >
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* 4. DARK NAVY SECTION ("Struktur yang membantu orang bergerak") */}
      {/* ============================================================ */}
      <section style={{ padding: '5.5rem 0', backgroundColor: '#141E2E', color: '#FFFFFF', position: 'relative', zIndex: 1 }}>
        <div className="pub-container">
          <div className="pub-reveal-on-scroll" style={{ maxWidth: '960px', margin: '0 auto 2.5rem' }}>
            <div
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '0.75rem',
                fontWeight: 600,
                color: 'var(--pub-coral-pale)',
                textTransform: 'uppercase',
                letterSpacing: '0.1em',
                marginBottom: '0.75rem',
              }}
            >
              BAGAIMANA KAMI MEMBANTU
            </div>
            <h2
              className="pub-heading"
              style={{
                fontSize: 'clamp(2rem, 3.8vw, 2.75rem)',
                color: '#FFFFFF',
                lineHeight: 1.2,
              }}
            >
              Struktur yang membantu<br />
              orang bergerak.
            </h2>
          </div>

          {/* Unified 2x2 Dark Quadrant Card */}
          <div
            className="pub-reveal-on-scroll pub-stagger-1"
            style={{
              maxWidth: '960px',
              margin: '0 auto',
              backgroundColor: '#1E2D42',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: '26px',
              overflow: 'hidden',
              boxShadow: '0 20px 48px -12px rgba(0, 0, 0, 0.35)',
            }}
          >
            <div className="pub-quadrant-grid">
              {/* Quadrant 01: Registrasi lebih siap */}
              <div
                className="pub-quadrant-cell"
                style={{
                  padding: '2.75rem 3rem',
                  borderRight: '1px solid rgba(255, 255, 255, 0.08)',
                  borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem' }}>
                  <FileText className="pub-quadrant-icon" size={26} color="#E07153" strokeWidth={1.8} />
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8125rem', color: '#64748B', fontWeight: 600 }}>
                    01
                  </span>
                </div>
                <h3 className="pub-heading" style={{ fontSize: '1.45rem', fontWeight: 800, color: '#FFFFFF', marginBottom: '0.75rem', letterSpacing: '-0.02em' }}>
                  Registrasi lebih siap
                </h3>
                <p style={{ fontSize: '0.9375rem', color: '#94A3B8', lineHeight: 1.65, margin: 0, maxWidth: '380px' }}>
                  Formulir, persyaratan, dan status pendaftaran berada di tempat yang peserta pahami.
                </p>
              </div>

              {/* Quadrant 02: Alur yang terlihat */}
              <div
                className="pub-quadrant-cell"
                style={{
                  padding: '2.75rem 3rem',
                  borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem' }}>
                  <Layers className="pub-quadrant-icon" size={26} color="#2DD4BF" strokeWidth={1.8} />
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8125rem', color: '#64748B', fontWeight: 600 }}>
                    02
                  </span>
                </div>
                <h3 className="pub-heading" style={{ fontSize: '1.45rem', fontWeight: 800, color: '#FFFFFF', marginBottom: '0.75rem', letterSpacing: '-0.02em' }}>
                  Alur yang terlihat
                </h3>
                <p style={{ fontSize: '0.9375rem', color: '#94A3B8', lineHeight: 1.65, margin: 0, maxWidth: '380px' }}>
                  Setiap fase punya konteks, tenggat, dan langkah yang mudah diikuti.
                </p>
              </div>

              {/* Quadrant 03: Penilaian terarah */}
              <div
                className="pub-quadrant-cell"
                style={{
                  padding: '2.75rem 3rem',
                  borderRight: '1px solid rgba(255, 255, 255, 0.08)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem' }}>
                  <ClipboardCheck className="pub-quadrant-icon" size={26} color="#FBBF24" strokeWidth={1.8} />
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8125rem', color: '#64748B', fontWeight: 600 }}>
                    03
                  </span>
                </div>
                <h3 className="pub-heading" style={{ fontSize: '1.45rem', fontWeight: 800, color: '#FFFFFF', marginBottom: '0.75rem', letterSpacing: '-0.02em' }}>
                  Penilaian terarah
                </h3>
                <p style={{ fontSize: '0.9375rem', color: '#94A3B8', lineHeight: 1.65, margin: 0, maxWidth: '380px' }}>
                  Juri fokus menilai. Panitia mendapat ringkasan yang siap dipakai.
                </p>
              </div>

              {/* Quadrant 04: Komunikasi tidak hilang */}
              <div
                className="pub-quadrant-cell"
                style={{
                  padding: '2.75rem 3rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem' }}>
                  <Users className="pub-quadrant-icon" size={26} color="#E07153" strokeWidth={1.8} />
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8125rem', color: '#64748B', fontWeight: 600 }}>
                    04
                  </span>
                </div>
                <h3 className="pub-heading" style={{ fontSize: '1.45rem', fontWeight: 800, color: '#FFFFFF', marginBottom: '0.75rem', letterSpacing: '-0.02em' }}>
                  Komunikasi tidak hilang
                </h3>
                <p style={{ fontSize: '0.9375rem', color: '#94A3B8', lineHeight: 1.65, margin: 0, maxWidth: '380px' }}>
                  Peserta tahu siapa yang bisa dihubungi dan kapan harus bertindak.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* 5. PROCESS SECTION ("Satu garis besar, banyak langkah ringan") */}
      {/* ============================================================ */}
      <section style={{ padding: '5.25rem 0', backgroundColor: 'transparent', borderBottom: '1px solid var(--pub-line)', position: 'relative', zIndex: 1 }}>
        <div className="pub-container">
          {/* Balanced Top Header: Title Left + Intro Right */}
          <div className="pub-process-header pub-reveal-on-scroll">
            <div>
              <div
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  color: 'var(--pub-coral)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.1em',
                  marginBottom: '0.75rem',
                }}
              >
                TAHAPAN LOMBA
              </div>
              <h2
                className="pub-heading"
                style={{
                  fontSize: 'clamp(1.95rem, 3.6vw, 2.75rem)',
                  lineHeight: 1.16,
                  color: 'var(--pub-ink)',
                  margin: 0,
                  letterSpacing: '-0.025em',
                }}
              >
                Satu garis besar,<br />
                banyak langkah yang lebih ringan.
              </h2>
            </div>

              <div>
                <p
                  style={{
                    fontSize: '0.95rem',
                    color: 'var(--pub-ink-soft)',
                    lineHeight: 1.65,
                    margin: 0,
                  }}
                >
                  Empat fase terhubung dari pendaftaran kontingen hingga pengumuman juara — setiap pihak tahu langkah berikutnya tanpa kebingungan.
                </p>
              </div>
            </div>

            {/* 2x2 Connected Bento Grid (Seragam Coral Tahap 1) */}
            <div className="pub-process-bento-grid">
              {processSteps.map((step, idx) => {
                const StepIcon = step.icon;
                return (
                  <div
                    key={step.num}
                    className={`pub-process-card pub-reveal-on-scroll pub-stagger-${idx + 1}`}
                    style={{
                      '--step-accent': '#C94B3C',
                      '--step-border': '#F9D6D1',
                      cursor: 'default',
                    }}
                  >
                    {/* Top Row: Icon + Judul Tahap langsung + Nomor Pojok 01–04 */}
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '1rem',
                        marginBottom: '1.15rem',
                      }}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem', minWidth: 0 }}>
                          <div
                            className="pub-process-icon-box"
                            style={{
                              width: '44px',
                              height: '44px',
                              borderRadius: '12px',
                              backgroundColor: '#FEF2F0',
                              border: '1px solid #F9D6D1',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: '#C94B3C',
                              flexShrink: 0,
                            }}
                          >
                            <StepIcon size={20} strokeWidth={2} />
                          </div>

                          <h3
                            className="pub-heading"
                            style={{
                              fontSize: '1.25rem',
                              fontWeight: 800,
                              color: 'var(--pub-ink)',
                              margin: 0,
                              letterSpacing: '-0.02em',
                              lineHeight: 1.25,
                            }}
                          >
                            {step.title}
                          </h3>
                        </div>

                        <span
                          className="pub-step-num"
                          style={{
                            fontFamily: 'var(--font-mono)',
                            fontSize: '1.75rem',
                            fontWeight: 800,
                            lineHeight: 1,
                            letterSpacing: '-0.04em',
                            color: 'rgba(23, 32, 51, 0.12)',
                            userSelect: 'none',
                            flexShrink: 0,
                          }}
                        >
                          {step.num}
                        </span>
                      </div>

                      {/* Body Description */}
                      <p
                        style={{
                          fontSize: '0.92rem',
                          color: 'var(--pub-ink-soft)',
                          lineHeight: 1.65,
                          margin: '0 0 1.4rem 0',
                        }}
                      >
                        {step.desc}
                      </p>

                      {/* Footer Meta: Role & Output */}
                      <div
                        style={{
                          marginTop: 'auto',
                          paddingTop: '1rem',
                          borderTop: '1px solid var(--pub-line)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: '0.6rem',
                        }}
                      >
                        <span
                          style={{
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            color: 'var(--pub-muted)',
                          }}
                        >
                          {step.role}
                        </span>

                        <span
                          style={{
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            color: '#C94B3C',
                            backgroundColor: '#FEF2F0',
                            border: '1px solid #F9D6D1',
                            padding: '0.26rem 0.65rem',
                            borderRadius: '999px',
                          }}
                        >
                          {step.output}
                        </span>
                      </div>
                    </div>
                    );
            })}
                  </div>
        </div>
          </section>

          {/* ============================================================ */}
          {/* 6. ROLE SHOWCASE ("Semua orang punya konteks")               */}
          {/* ============================================================ */}
          <section style={{ padding: '5.5rem 0', backgroundColor: '#EDE7DC', borderBottom: '1px solid var(--pub-line)', position: 'relative', zIndex: 1 }}>
            <div className="pub-container" style={{ maxWidth: '980px' }}>
              <div className="pub-reveal-on-scroll" style={{ marginBottom: '2.5rem' }}>
                <div
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    color: 'var(--pub-coral)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.1em',
                    marginBottom: '0.75rem',
                  }}
                >
                  UNTUK SETIAP PERAN
                </div>
                <h2
                  className="pub-heading"
                  style={{
                    fontSize: 'clamp(2rem, 3.8vw, 2.75rem)',
                    lineHeight: 1.2,
                    color: 'var(--pub-ink)',
                    marginBottom: '1.75rem',
                  }}
                >
                  Semua orang punya konteks.<br />
                  Semua orang perlu kejelasan.
                </h2>

                {/* Segmented control tabs dengan Transisi Halus */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                  {[
                    { id: 'penyelenggara', label: 'Penyelenggara' },
                    { id: 'admin', label: 'Admin Panitia' },
                    { id: 'juri', label: 'Juri' },
                    { id: 'peserta', label: 'Peserta' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveRole(tab.id)}
                      className="pub-btn-interactive"
                      style={{
                        fontFamily: 'var(--font-heading)',
                        fontSize: '0.875rem',
                        fontWeight: 600,
                        padding: '0.55rem 1.25rem',
                        borderRadius: 'var(--pub-radius-pill)',
                        border: 'none',
                        backgroundColor: activeRole === tab.id ? '#172033' : 'rgba(255, 255, 255, 0.6)',
                        color: activeRole === tab.id ? '#FFFFFF' : 'var(--pub-ink)',
                        cursor: 'pointer',
                        boxShadow: activeRole === tab.id ? '0 4px 12px rgba(23, 32, 51, 0.2)' : 'none',
                      }}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Role Card */}
              <div
                className="pub-animate-fade pub-reveal-on-scroll pub-stagger-1"
                key={activeRole}
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '24px',
                  padding: '2.75rem',
                  boxShadow: '0 12px 32px -8px rgba(23, 32, 51, 0.08)',
                  border: '1px solid rgba(228, 222, 212, 0.8)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.25rem' }}>
                  <span
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: '1.5rem',
                      fontWeight: 800,
                      color: 'var(--pub-coral)',
                    }}
                  >
                    {currentRole.num}
                  </span>
                  <h3 className="pub-heading" style={{ fontSize: '1.65rem', color: 'var(--pub-ink)', margin: 0 }}>
                    {currentRole.title}
                  </h3>
                </div>

                <p style={{ fontSize: '1rem', color: 'var(--pub-ink-soft)', lineHeight: 1.65, marginBottom: '2rem', maxWidth: '720px' }}>
                  {currentRole.desc}
                </p>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', marginBottom: '2rem' }}>
                  {currentRole.tags.map((tag, tIdx) => (
                    <span
                      key={tIdx}
                      style={{
                        fontSize: '0.8125rem',
                        fontWeight: 600,
                        backgroundColor: 'var(--pub-canvas)',
                        color: 'var(--pub-ink)',
                        padding: '0.45rem 0.95rem',
                        borderRadius: '8px',
                        border: '1px solid var(--pub-line)',
                      }}
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                <Link
                  to={user ? '/dashboard' : '/login'}
                  className="pub-btn-coral pub-btn-interactive"
                  style={{ fontSize: '0.875rem', padding: '0.65rem 1.4rem' }}
                >
                  <span>{user ? 'Buka Dashboard Workspace' : 'Masuk untuk Mengakses Dashboard'}</span>
                  <ArrowRight size={15} className="pub-arrow-icon" />
                </Link>
              </div>
            </div>
          </section>

          {/* ============================================================ */}
          {/* 7. FEATURED EVENTS ("Temukan ruang untuk mulai")             */}
          {/* ============================================================ */}
          <section style={{ padding: '5.5rem 0', backgroundColor: 'transparent', borderBottom: '1px solid var(--pub-line)', position: 'relative', zIndex: 1 }}>
            <div className="pub-container">
              <div className="pub-reveal-on-scroll" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '2.5rem' }}>
                <div>
                  <div
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      color: 'var(--pub-coral)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.1em',
                      marginBottom: '0.5rem',
                    }}
                  >
                    EVENT AKTIF
                  </div>
                  <h2 className="pub-heading" style={{ fontSize: 'clamp(2rem, 3.8vw, 2.75rem)', color: 'var(--pub-ink)' }}>
                    Temukan ruang untuk mulai.
                  </h2>
                </div>

                <Link
                  to="/event"
                  className="pub-btn-interactive"
                  style={{
                    fontSize: '0.9rem',
                    fontWeight: 700,
                    color: 'var(--pub-ink)',
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                  }}
                >
                  <span>Lihat semua event</span>
                  <ArrowRight size={15} className="pub-arrow-icon" />
                </Link>
              </div>

              {/* Dynamic Asymmetric Featured Events Grid (from Database) */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: featuredEventCards.length > 1 ? 'repeat(auto-fit, minmax(320px, 1fr))' : '1fr',
                  gap: '2rem',
                }}
              >
                {/* Card 1 (Prominent Hero Event) */}
                {featuredEventCards[0] && (
                  <Link
                    to={featuredEventCards[0].link}
                    style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}
                  >
                    <div
                      className="pub-card pub-card-hover pub-reveal-on-scroll pub-stagger-1 pub-touch-tap"
                      style={{
                        backgroundColor: 'var(--pub-surface)',
                        borderRadius: '24px',
                        padding: '1.75rem',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        height: '100%',
                      }}
                    >
                      <div>
                        <div className="pub-event-banner-wrap" style={{ marginBottom: '1.5rem' }}>
                          <div
                            className="pub-event-banner-inner"
                            style={{
                              background: featuredEventCards[0].gradient,
                              padding: '1.75rem',
                              color: '#FFFFFF',
                              position: 'relative',
                              borderRadius: '18px',
                              overflow: 'hidden',
                            }}
                          >
                            {featuredEventCards[0].bannerUrl && (
                              <>
                                <img
                                  src={featuredEventCards[0].bannerUrl}
                                  alt={featuredEventCards[0].title}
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
                                    background: 'linear-gradient(180deg, rgba(15, 29, 51, 0.3) 0%, rgba(15, 29, 51, 0.84) 100%)',
                                    pointerEvents: 'none',
                                  }}
                                />
                              </>
                            )}
                            <div style={{ position: 'relative', zIndex: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.6875rem', letterSpacing: '0.1em', textTransform: 'uppercase', opacity: 0.9 }}>
                                {featuredEventCards[0].category}
                              </span>
                              <span
                                style={{
                                  width: '28px',
                                  height: '28px',
                                  borderRadius: '50%',
                                  backgroundColor: 'rgba(255, 255, 255, 0.2)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontSize: '0.75rem',
                                  fontFamily: 'var(--font-mono)',
                                  fontWeight: 700,
                                }}
                              >
                                {featuredEventCards[0].num}
                              </span>
                            </div>

                            <h3 className="pub-heading" style={{ position: 'relative', zIndex: 1, fontSize: '1.65rem', color: '#FFFFFF', margin: '0 0 1.25rem 0' }}>
                              {featuredEventCards[0].title}
                            </h3>

                            <div style={{ position: 'relative', zIndex: 1, display: 'flex', justifyContent: 'flex-end' }}>
                              <div className="pub-event-arrow-circle" style={{ width: '36px', height: '36px', borderRadius: '50%', backgroundColor: '#FFFFFF', color: '#172033', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <ArrowUpRight size={18} />
                              </div>
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                          <span className={featuredEventCards[0].badgeClass || 'pub-badge-open'}>
                            {featuredEventCards[0].statusText}
                          </span>
                        </div>

                        <p style={{ fontSize: '0.875rem', color: 'var(--pub-ink-soft)', lineHeight: 1.6, marginBottom: '1.25rem' }}>
                          {featuredEventCards[0].desc}
                        </p>
                      </div>

                      <div style={{ paddingTop: '1rem', borderTop: '1px solid var(--pub-line)', fontSize: '0.8125rem', color: 'var(--pub-muted)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                          <Calendar size={14} color="var(--pub-coral)" />
                          {featuredEventCards[0].date}
                        </span>
                        <span>{featuredEventCards[0].registered}</span>
                      </div>
                    </div>
                  </Link>
                )}

                {/* Right Column Stack (Card 2 & Card 3 from DB) */}
                {featuredEventCards.length > 1 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                    {featuredEventCards.slice(1, 3).map((card, idx) => (
                      <Link
                        key={card.id}
                        to={card.link}
                        style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}
                      >
                        <div
                          className={`pub-card pub-card-hover pub-reveal-on-scroll pub-stagger-${idx + 2} pub-touch-tap`}
                          style={{
                            backgroundColor: 'var(--pub-surface)',
                            borderRadius: '24px',
                            padding: '1.5rem',
                          }}
                        >
                          <div className="pub-event-banner-wrap" style={{ marginBottom: '1rem' }}>
                            <div
                              className="pub-event-banner-inner"
                              style={{
                                background: card.gradient,
                                padding: '1.25rem 1.5rem',
                                color: '#FFFFFF',
                                borderRadius: '16px',
                                position: 'relative',
                                overflow: 'hidden',
                              }}
                            >
                              {card.bannerUrl && (
                                <>
                                  <img
                                    src={card.bannerUrl}
                                    alt={card.title}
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
                                      background: 'linear-gradient(180deg, rgba(15, 29, 51, 0.3) 0%, rgba(15, 29, 51, 0.84) 100%)',
                                      pointerEvents: 'none',
                                    }}
                                  />
                                </>
                              )}
                              <div style={{ position: 'relative', zIndex: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.6875rem', letterSpacing: '0.1em', opacity: 0.9 }}>
                                  {card.category}
                                </span>
                                <span style={{ width: '26px', height: '26px', borderRadius: '50%', backgroundColor: 'rgba(255, 255, 255, 0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontFamily: 'var(--font-mono)' }}>
                                  {card.num}
                                </span>
                              </div>
                              <h4 className="pub-heading" style={{ position: 'relative', zIndex: 1, fontSize: '1.25rem', color: '#FFFFFF', margin: 0 }}>
                                {card.title}
                              </h4>
                            </div>
                          </div>

                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                            <span className={card.badgeClass || 'pub-badge-open'}>{card.statusText}</span>
                            <span style={{ fontSize: '0.8125rem', color: 'var(--pub-muted)', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                              <MapPin size={13} color="var(--pub-coral)" />
                              {card.location}
                            </span>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* ============================================================ */}
          {/* 8. CORAL CTA BANNER ("Event Anda layak punya alur")          */}
          {/* ============================================================ */}
          <section style={{ padding: '4.5rem 0', backgroundColor: 'transparent', position: 'relative', zIndex: 1 }}>
            <div className="pub-container" style={{ maxWidth: '1020px' }}>
              <div
                className="pub-reveal-on-scroll"
                style={{
                  backgroundColor: 'var(--pub-coral)',
                  borderRadius: '28px',
                  padding: '4rem 3.5rem',
                  color: '#FFFFFF',
                  boxShadow: '0 20px 48px -10px rgba(201, 75, 60, 0.35)',
                }}
              >
                <div
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    color: 'rgba(255, 255, 255, 0.85)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.1em',
                    marginBottom: '1rem',
                  }}
                >
                  MULAI SEKARANG
                </div>

                <h2
                  className="pub-heading"
                  style={{
                    fontSize: 'clamp(2rem, 4.2vw, 3.2rem)',
                    color: '#FFFFFF',
                    lineHeight: 1.15,
                    marginBottom: '1.25rem',
                    letterSpacing: '-0.02em',
                  }}
                >
                  Event Anda layak punya alur<br />
                  yang sebaik idenya.
                </h2>

                <p
                  style={{
                    fontSize: '1.05rem',
                    color: 'rgba(255, 255, 255, 0.9)',
                    lineHeight: 1.65,
                    maxWidth: '600px',
                    marginBottom: '2.5rem',
                  }}
                >
                  Kurangi beban koordinasi manual. Beri pengalaman yang lebih baik untuk peserta, juri, dan tim kepanitiaan Anda.
                </p>

                <Link
                  to="/untuk-penyelenggara"
                  className="pub-btn-interactive"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    fontFamily: 'var(--font-heading)',
                    fontSize: '1rem',
                    fontWeight: 700,
                    backgroundColor: '#141E2E',
                    color: '#FFFFFF',
                    padding: '0.85rem 1.85rem',
                    borderRadius: 'var(--pub-radius-pill)',
                    textDecoration: 'none',
                    boxShadow: '0 8px 24px rgba(20, 30, 46, 0.3)',
                  }}
                >
                  <span>Mulai kelola event</span>
                  <ArrowRight size={16} className="pub-arrow-icon" />
                </Link>
              </div>
            </div>
          </section>

          {/* ============================================================ */}
          {/* 9. FAQ SECTION (Architectural Dashed Grid — Legend Style)    */}
          {/* ============================================================ */}
          <section style={{ padding: '4.5rem 0 6rem', backgroundColor: 'transparent', position: 'relative', zIndex: 1 }}>
            <div className="pub-container">
              <div className="pub-hfaq-frame pub-reveal-on-scroll">
                {/* Top decorative architectural cap row */}
                <div className="pub-hfaq-cap-row" aria-hidden="true">
                  <div className="pub-hfaq-cap-left" />
                  <div className="pub-hfaq-cap-right">
                    <span className="pub-hfaq-cap-mid" />
                  </div>
                </div>

                {/* Main 2-Column Split */}
                <div className="pub-hfaq-grid">
                  {/* Left Headline */}
                  <div className="pub-hfaq-left">
                    <div
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        color: 'var(--pub-coral)',
                        textTransform: 'uppercase',
                        letterSpacing: '0.12em',
                        marginBottom: '0.85rem',
                      }}
                    >
                      FAQ
                    </div>
                    <h2
                      className="pub-heading"
                      style={{
                        fontSize: 'clamp(1.95rem, 3.6vw, 2.7rem)',
                        lineHeight: 1.1,
                        letterSpacing: '-0.03em',
                        color: 'var(--pub-ink)',
                        margin: '0 0 1.25rem 0',
                      }}
                    >
                      Hal yang mungkin<br />
                      ingin Anda tahu.
                    </h2>
                    <Link
                      to="/faq"
                      className="pub-btn-interactive"
                      style={{
                        fontSize: '0.85rem',
                        fontWeight: 700,
                        color: 'var(--pub-coral)',
                        textDecoration: 'none',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                      }}
                    >
                      <span>Lihat seluruh pertanyaan di halaman FAQ</span>
                      <ArrowRight size={14} className="pub-arrow-icon" />
                    </Link>
                  </div>

                  {/* Right Dashed Q1..Qn Accordion Rows */}
                  <div className="pub-hfaq-right">
                    {faqs.map((faq, idx) => {
                      const isOpen = openFaqIndex === idx;
                      return (
                        <div
                          key={idx}
                          className={`pub-hfaq-row${isOpen ? ' is-open' : ''}`}
                        >
                          <button
                            type="button"
                            className="pub-hfaq-trigger"
                            onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                            aria-expanded={isOpen}
                          >
                            <span className="pub-hfaq-qnum">Q{idx + 1}</span>
                            <span className="pub-hfaq-qtitle pub-heading">{faq.q}</span>
                            <span className={`pub-hfaq-btn-box${isOpen ? ' is-open' : ''}`} aria-hidden="true">
                              {isOpen ? <Minus size={14} strokeWidth={2.4} /> : <Plus size={14} strokeWidth={2.4} />}
                            </span>
                          </button>

                          <div className="pub-hfaq-collapse">
                            <div className="pub-hfaq-collapse-inner">
                              <p className="pub-hfaq-answer">{faq.a}</p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Bottom decorative architectural cap row */}
                <div className="pub-hfaq-cap-row pub-hfaq-cap-bottom" aria-hidden="true">
                  <div className="pub-hfaq-cap-left" />
                  <div className="pub-hfaq-cap-right">
                    <span className="pub-hfaq-cap-mid" />
                  </div>
                </div>
              </div>
            </div>

            <style>{`
              .pub-hfaq-frame {
                border-left: 1px dashed #D6CEC2;
                border-right: 1px dashed #D6CEC2;
              }
              .pub-hfaq-cap-row {
                display: grid;
                grid-template-columns: minmax(250px, 0.42fr) minmax(0, 1fr);
                height: 38px;
                border-bottom: 1px dashed #D6CEC2;
              }
              .pub-hfaq-cap-bottom {
                border-bottom: none;
                border-top: 1px dashed #D6CEC2;
              }
              .pub-hfaq-cap-left {
                border-right: 1px dashed #D6CEC2;
              }
              .pub-hfaq-cap-right {
                position: relative;
              }
              .pub-hfaq-cap-mid {
                position: absolute;
                top: 0;
                bottom: 0;
                left: 50%;
                border-left: 1px dashed #D6CEC2;
              }
              .pub-hfaq-grid {
                display: grid;
                grid-template-columns: minmax(250px, 0.42fr) minmax(0, 1fr);
                align-items: stretch;
              }
              .pub-hfaq-left {
                border-right: 1px dashed #D6CEC2;
                padding: 2rem 2rem 2.25rem 1.75rem;
              }
              .pub-hfaq-right {
                display: flex;
                flex-direction: column;
              }
              .pub-hfaq-row {
                border-bottom: 1px dashed #D6CEC2;
                transition: background-color 0.24s ease;
              }
              .pub-hfaq-row:last-child {
                border-bottom: none;
              }
              .pub-hfaq-row:hover {
                background-color: rgba(255, 255, 255, 0.48);
              }
              .pub-hfaq-row.is-open {
                background-color: rgba(255, 255, 255, 0.78);
              }
              .pub-hfaq-trigger {
                width: 100%;
                display: grid;
                grid-template-columns: 36px minmax(0, 1fr) 32px;
                align-items: center;
                gap: 1rem;
                padding: 1.4rem 1.65rem;
                background: none;
                border: none;
                cursor: pointer;
                text-align: left;
              }
              .pub-hfaq-qnum {
                font-family: var(--font-mono);
                font-size: 0.74rem;
                font-weight: 600;
                color: var(--pub-muted);
                transition: color 0.2s ease;
              }
              .pub-hfaq-row.is-open .pub-hfaq-qnum {
                color: var(--pub-coral);
              }
              .pub-hfaq-qtitle {
                font-size: 1rem;
                font-weight: 600;
                line-height: 1.45;
                color: var(--pub-ink);
                letter-spacing: -0.015em;
              }
              .pub-hfaq-btn-box {
                width: 30px;
                height: 30px;
                border-radius: 7px;
                border: 1px solid var(--pub-line);
                background-color: var(--pub-surface);
                color: var(--pub-ink);
                display: inline-flex;
                align-items: center;
                justify-content: center;
                flex-shrink: 0;
                transition: background-color 0.2s ease, border-color 0.2s ease, color 0.2s ease;
              }
              .pub-hfaq-btn-box.is-open {
                background-color: var(--pub-coral);
                border-color: var(--pub-coral);
                color: #FFFFFF;
              }
              .pub-hfaq-collapse {
                display: grid;
                grid-template-rows: 0fr;
                opacity: 0;
                transition: grid-template-rows 0.36s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.28s ease;
              }
              .pub-hfaq-row.is-open .pub-hfaq-collapse {
                grid-template-rows: 1fr;
                opacity: 1;
              }
              .pub-hfaq-collapse-inner {
                overflow: hidden;
                min-height: 0;
              }
              .pub-hfaq-answer {
                margin: 0;
                padding: 0 4.25rem 1.5rem calc(1.65rem + 36px + 1rem);
                font-size: 0.9rem;
                line-height: 1.7;
                color: var(--pub-ink-soft);
              }
              @media (max-width: 860px) {
                .pub-hfaq-cap-row { display: none; }
                .pub-hfaq-frame {
                  border-top: 1px dashed #D6CEC2;
                  border-bottom: 1px dashed #D6CEC2;
                }
                .pub-hfaq-grid { grid-template-columns: 1fr; }
                .pub-hfaq-left {
                  border-right: none;
                  border-bottom: 1px dashed #D6CEC2;
                  padding: 1.5rem 1.15rem;
                }
                .pub-hfaq-trigger {
                  grid-template-columns: 30px minmax(0, 1fr) 30px;
                  gap: 0.75rem;
                  padding: 1.15rem 1.1rem;
                }
                .pub-hfaq-qtitle { font-size: 0.94rem; }
                .pub-hfaq-answer {
                  padding: 0 1.15rem 1.25rem calc(1.1rem + 30px + 0.75rem);
                  font-size: 0.87rem;
                }
              }
              @media (max-width: 480px) {
                .pub-hfaq-answer { padding: 0 1rem 1.2rem 1rem; }
              }
            `}</style>
          </section>
        </div>
        );
}
