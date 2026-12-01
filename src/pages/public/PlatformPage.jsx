import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronDown,
  Smartphone,
  ShieldCheck,
  FileCheck2,
  Check,
} from 'lucide-react';

import imgPeserta from '../../assets/platform/01-peserta.jpg';
import imgPanitia from '../../assets/platform/02-panitia.jpg';
import imgLapangan from '../../assets/platform/03-lapangan.jpg';
import imgJuri from '../../assets/platform/04-juri.jpg';
import imgHasil from '../../assets/platform/05-hasil.jpg';

const PLATFORM_ITEMS = [
  {
    num: '01.',
    roleTag: 'Portal Peserta',
    title: 'Portal Peserta & Profil Kontingen',
    image: imgPeserta,
    imageAlt: 'Persiapan berkas dan profil pasukan Paskibra bersama pembina menggunakan tablet',
    desc: 'Sekolah cukup melengkapi Profil Kontingen dan pas foto anggota satu kali. Saat mendaftar lomba baru, data pasukan otomatis siap dipakai—lengkap dengan unggah berkas digital, baca Juknis langsung tanpa unduh, dan notifikasi status real-time.',
    points: [
      'Bank pas foto & data anggota sekali isi',
      'Baca Juknis resmi langsung di portal',
      'Notifikasi verifikasi & jadwal tampil',
    ],
  },
  {
    num: '02.',
    roleTag: 'Admin Panitia',
    title: 'Kontrol Event & Verifikasi Panitia',
    image: imgPanitia,
    imageAlt: 'Panitia lomba meninjau kelengkapan berkas dan persiapan event di meja kendali',
    desc: 'Satu ruang kendali untuk memeriksa berkas pendaftar, mengatur kategori dan kuota lomba, mengunggah banner serta Juknis resmi, hingga mengunci rubrik penilaian sebelum hari pelaksanaan agar seluruh aturan berjalan konsisten.',
    points: [
      'Verifikasi berkas peserta terpusat',
      'Kunci kriteria nilai & alur sebelum Hari H',
      'Pantau persentase kesiapan event',
    ],
  },
  {
    num: '03.',
    roleTag: 'Operasional Hari H',
    title: 'Alur Lapangan & Antrean Pos DP',
    image: imgLapangan,
    imageAlt: 'Pasukan Paskibra berbaris tertib di area persiapan dipandu panitia lapangan',
    desc: 'Mengatur perpindahan kontingen dari pemeriksaan dokumen, sesi foto resmi, pemanasan, hingga arena tampil secara tertib. Setiap pos terhubung otomatis sehingga tidak ada penumpukan tim maupun salah panggil di area transit.',
    points: [
      'Sirkulasi tertib satu tim per pos',
      'Sinkron langsung dengan status panggilan',
      'Riwayat perpindahan tercatat rapi',
    ],
  },
  {
    num: '04.',
    roleTag: 'Dewan Juri',
    title: 'Penjurian Digital & Evaluasi Suara AI',
    image: imgJuri,
    imageAlt: 'Dewan juri fokus menilai penampilan pasukan Paskibra menggunakan tablet di tepi lapangan',
    desc: 'Layar penilaian sentuh yang ringan dan nyaman digunakan di tablet maupun smartphone tepi lapangan. Juri cukup menekan skor tiap aba-aba dan merekam catatan suara yang otomatis dirapikan AI menjadi evaluasi tertulis yang jelas.',
    points: [
      'Input nilai cepat ramah layar sentuh',
      'Catatan suara dirapikan otomatis oleh AI',
      'Jeda koreksi singkat sebelum nilai dikunci',
    ],
  },
  {
    num: '05.',
    roleTag: 'Publikasi Resmi',
    title: 'Rekap Otomatis & Publikasi Hasil',
    image: imgHasil,
    imageAlt: 'Deretan piala kejuaraan Paskibra dan tablet klasemen resmi di meja upacara',
    desc: 'Nilai dari seluruh dewan juri terhimpun dan terhitung otomatis tanpa kalkulator manual. Panitia dapat meninjau klasemen akhir sebelum dipublikasikan secara transparan beserta lembar evaluasi resmi untuk bahan pembinaan sekolah.',
    points: [
      'Kalkulasi nilai & penalti tanpa hitung manual',
      'Publikasi klasemen resmi dalam satu klik',
      'Lembar evaluasi langsung diterima kontingen',
    ],
  },
];

const RELIABILITY_PILLARS = [
  {
    icon: Smartphone,
    title: 'Siap di HP, Tablet & Desktop',
    desc: 'Tata letak otomatis menyesuaikan layar potret maupun lanskap tanpa perlu mengunduh aplikasi berat.',
  },
  {
    icon: ShieldCheck,
    title: 'Hak Akses Ketat per Peran',
    desc: 'Peserta, Panitia, Petugas Pos DP, Dewan Juri, dan Super Admin hanya dapat mengakses ruang kerja sesuai wewenangnya.',
  },
  {
    icon: FileCheck2,
    title: 'Transparan & Tercatat Rapi',
    desc: 'Kriteria nilai terkunci sebelum lomba dimulai dan setiap perubahan status maupun penilaian memiliki riwayat yang jelas.',
  },
];

export default function PlatformPage() {
  const [activeIdx, setActiveIdx] = useState(0);

  const handleRowEnter = (idx) => {
    if (typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      setActiveIdx(idx);
    }
  };

  const handleRowClick = (idx) => {
    setActiveIdx((prev) => (prev === idx ? idx : idx));
  };

  const handleRowToggleClick = (idx) => {
    if (typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      setActiveIdx(idx);
    } else {
      setActiveIdx((prev) => (prev === idx ? -1 : idx));
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', backgroundColor: 'var(--pub-canvas)' }}>
      {/* ============================================================ */}
      {/* 1. EDITORIAL HEADER + INTERACTIVE EXPANDING ACCORDION        */}
      {/* ============================================================ */}
      <section style={{ padding: '4.5rem 0 5rem', backgroundColor: 'var(--pub-canvas)', borderBottom: '1px solid var(--pub-line)' }}>
        <div className="pub-container">
          {/* Editorial 2-Col Top Header */}
          <div className="plat-header-grid">
            <div>
              <div
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.76rem',
                  fontWeight: 600,
                  color: 'var(--pub-coral)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.1em',
                  marginBottom: '0.85rem',
                }}
              >
                [PLATFORM KOMPAS]
              </div>
              <h1
                className="pub-heading"
                style={{
                  fontSize: 'clamp(2.25rem, 4.8vw, 3.65rem)',
                  fontWeight: 800,
                  color: 'var(--pub-ink)',
                  lineHeight: 1.04,
                  letterSpacing: '-0.04em',
                  margin: 0,
                }}
              >
                Satu ekosistem,<br />
                lima ruang kerja<br />
                yang terhubung.
              </h1>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <p
                style={{
                  fontSize: '1rem',
                  color: 'var(--pub-ink-soft)',
                  lineHeight: 1.7,
                  margin: 0,
                }}
              >
                KOMPAS menyatukan persiapan kontingen, verifikasi panitia, alur lapangan, penjurian digital, dan publikasi klasemen dalam satu sistem yang tenang, terukur, dan mudah diikuti.
              </p>
              <div
                className="plat-hint-label"
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.74rem',
                  color: 'var(--pub-muted)',
                  letterSpacing: '0.03em',
                }}
              >
                Arahkan kursor atau ketuk tiap bagian untuk melihat detailnya.
              </div>
            </div>
          </div>

          {/* Interactive Expanding Accordion List */}
          <div className="plat-accordion-list">
            {PLATFORM_ITEMS.map((item, idx) => {
              const isActive = activeIdx === idx;
              return (
                <div
                  key={item.num}
                  className={`plat-row${isActive ? ' is-active' : ''}`}
                  onMouseEnter={() => handleRowEnter(idx)}
                  onClick={() => handleRowToggleClick(idx)}
                  role="button"
                  tabIndex={0}
                  aria-expanded={isActive}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleRowClick(idx);
                    }
                  }}
                >
                  <div className="plat-row-grid">
                    {/* Col 1: Title + Smooth Expanding Details */}
                    <div className="plat-col-content">
                      <div className="plat-title-row">
                        <h2 className="plat-row-title pub-heading">{item.title}</h2>
                        <div className="plat-title-meta">
                          <span className="plat-role-tag">{item.roleTag}</span>
                          <span className="plat-mobile-chevron" aria-hidden="true">
                            <ChevronDown size={18} />
                          </span>
                        </div>
                      </div>

                      <div className="plat-collapse-wrap">
                        <div className="plat-collapse-inner">
                          <div className="plat-detail-body">
                            <p className="plat-row-desc">{item.desc}</p>
                            <div className="plat-points-list">
                              {item.points.map((pt, pIdx) => (
                                <div key={pIdx} className="plat-point-item">
                                  <span className="plat-point-icon">
                                    <Check size={12} strokeWidth={2.75} />
                                  </span>
                                  <span>{pt}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Col 2: Smooth Expanding Editorial Photo */}
                    <div className="plat-col-media">
                      <div className="plat-collapse-wrap">
                        <div className="plat-collapse-inner">
                          <div className="plat-photo-frame">
                            <img
                              src={item.image}
                              alt={item.imageAlt}
                              className="plat-photo-img"
                              loading={idx === 0 ? 'eager' : 'lazy'}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* 2. KEANDALAN & KESIAPAN PERANGKAT                            */}
      {/* ============================================================ */}
      <section style={{ padding: '4.5rem 0', backgroundColor: 'var(--pub-surface)', borderBottom: '1px solid var(--pub-line)' }}>
        <div className="pub-container">
          <div style={{ marginBottom: '2.25rem', maxWidth: '620px' }}>
            <div
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '0.75rem',
                fontWeight: 600,
                color: 'var(--pub-coral)',
                textTransform: 'uppercase',
                letterSpacing: '0.1em',
                marginBottom: '0.6rem',
              }}
            >
              STANDAR OPERASIONAL
            </div>
            <h2
              className="pub-heading"
              style={{
                fontSize: 'clamp(1.65rem, 3vw, 2.25rem)',
                fontWeight: 800,
                color: 'var(--pub-ink)',
                lineHeight: 1.2,
                letterSpacing: '-0.025em',
                margin: 0,
              }}
            >
              Dirancang tenang di layar, tangguh di lapangan.
            </h2>
          </div>

          <div className="plat-pillars-grid">
            {RELIABILITY_PILLARS.map((pillar, idx) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={idx}
                  style={{
                    backgroundColor: 'var(--pub-canvas)',
                    border: '1px solid var(--pub-line)',
                    borderRadius: '18px',
                    padding: '1.65rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.85rem',
                  }}
                >
                  <div
                    style={{
                      width: '42px',
                      height: '42px',
                      borderRadius: '12px',
                      backgroundColor: '#FEF2F0',
                      border: '1px solid #F9D6D1',
                      color: '#C94B3C',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Icon size={20} strokeWidth={2} />
                  </div>
                  <h3
                    className="pub-heading"
                    style={{
                      fontSize: '1.1rem',
                      fontWeight: 800,
                      color: 'var(--pub-ink)',
                      margin: 0,
                    }}
                  >
                    {pillar.title}
                  </h3>
                  <p
                    style={{
                      fontSize: '0.9rem',
                      color: 'var(--pub-ink-soft)',
                      lineHeight: 1.65,
                      margin: 0,
                    }}
                  >
                    {pillar.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* 3. CTA 2 JALUR (PESERTA & PENYELENGGARA)                     */}
      {/* ============================================================ */}
      <section style={{ padding: '4.5rem 0', backgroundColor: 'var(--pub-canvas)' }}>
        <div className="pub-container">
          <div
            style={{
              backgroundColor: 'var(--pub-navy)',
              borderRadius: '24px',
              padding: 'clamp(2rem, 4vw, 3.25rem) clamp(1.5rem, 4vw, 3rem)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '2rem',
              boxShadow: '0 20px 44px -16px rgba(15, 29, 51, 0.3)',
            }}
          >
            <div style={{ maxWidth: '560px' }}>
              <div
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.73rem',
                  fontWeight: 600,
                  color: '#F3A69B',
                  textTransform: 'uppercase',
                  letterSpacing: '0.1em',
                  marginBottom: '0.65rem',
                }}
              >
                MULAI DENGAN KOMPAS
              </div>
              <h2
                className="pub-heading"
                style={{
                  fontSize: 'clamp(1.55rem, 3vw, 2.15rem)',
                  fontWeight: 800,
                  color: '#FFFFFF',
                  lineHeight: 1.2,
                  margin: '0 0 0.7rem 0',
                  letterSpacing: '-0.02em',
                }}
              >
                Siap membawa kompetisi Paskibra ke standar baru?
              </h2>
              <p style={{ fontSize: '0.94rem', color: '#CBD5E1', lineHeight: 1.65, margin: 0 }}>
                Jelajahi lomba resmi yang sedang dibuka atau ajukan penyelenggaraan event sekolah dan instansi Anda bersama tim KOMPAS.
              </p>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem', alignItems: 'center' }}>
              <Link
                to="/event"
                className="pub-btn-coral"
                style={{ padding: '0.8rem 1.5rem', fontSize: '0.9rem' }}
              >
                <span>Lihat Event Aktif</span>
                <ArrowRight size={16} />
              </Link>
              <Link
                to="/untuk-penyelenggara"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  padding: '0.8rem 1.4rem',
                  borderRadius: 'var(--pub-radius-pill)',
                  border: '1px solid rgba(255, 255, 255, 0.24)',
                  backgroundColor: 'rgba(255, 255, 255, 0.06)',
                  color: '#FFFFFF',
                  fontFamily: 'var(--font-heading)',
                  fontSize: '0.9rem',
                  fontWeight: 600,
                  textDecoration: 'none',
                }}
              >
                <span>Ajukan Event</span>
                <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <style>{`
        .plat-header-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
          gap: 2.5rem;
          align-items: end;
          margin-bottom: 3.25rem;
        }

        .plat-accordion-list {
          display: flex;
          flex-direction: column;
          border-top: 1px solid var(--pub-line);
        }

        .plat-row {
          border-bottom: 1px solid var(--pub-line);
          padding: 1.75rem 1.5rem;
          border-radius: 0;
          background-color: transparent;
          cursor: pointer;
          outline: none;
          transition:
            background-color 0.42s cubic-bezier(0.22, 1, 0.36, 1),
            padding 0.44s cubic-bezier(0.22, 1, 0.36, 1),
            border-radius 0.42s cubic-bezier(0.22, 1, 0.36, 1),
            box-shadow 0.42s cubic-bezier(0.22, 1, 0.36, 1),
            margin 0.42s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .plat-row:focus-visible {
          box-shadow: 0 0 0 2px var(--pub-coral);
          border-radius: 16px;
        }

        .plat-row.is-active {
          background-color: var(--pub-surface);
          padding: 2.15rem 1.75rem;
          border-radius: 20px;
          border-bottom-color: transparent;
          margin: 0.45rem 0;
          box-shadow: 0 18px 44px -18px rgba(23, 32, 51, 0.12), 0 0 0 1px var(--pub-line);
        }

        .plat-row-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.3fr) minmax(260px, 0.9fr);
          gap: 2.25rem;
          align-items: start;
        }

        .plat-title-meta {
          display: inline-flex;
          align-items: center;
          gap: 0.5rem;
          flex-shrink: 0;
        }

        .plat-mobile-chevron {
          display: none;
          color: var(--pub-muted);
          transition: transform 0.38s cubic-bezier(0.22, 1, 0.36, 1), color 0.3s ease;
        }

        .plat-row.is-active .plat-mobile-chevron {
          transform: rotate(180deg);
          color: var(--pub-coral);
        }

        /* Silky Grid-Row Curtain Expansion (persis video referensi) */
        .plat-collapse-wrap {
          display: grid;
          grid-template-rows: 0fr;
          opacity: 0;
          transition:
            grid-template-rows 0.52s cubic-bezier(0.22, 1, 0.36, 1),
            opacity 0.42s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .plat-row.is-active .plat-collapse-wrap {
          grid-template-rows: 1fr;
          opacity: 1;
        }

        .plat-collapse-inner {
          overflow: hidden;
          min-height: 0;
        }

        .plat-photo-frame {
          border-radius: 14px;
          overflow: hidden;
          border: 1px solid rgba(23, 32, 51, 0.08);
          background-color: var(--pub-sand);
          aspect-ratio: 4 / 3;
          box-shadow: 0 12px 28px -12px rgba(23, 32, 51, 0.18);
          transform: translateY(8px) scale(0.97);
          transition: transform 0.56s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .plat-row.is-active .plat-photo-frame {
          transform: translateY(0) scale(1);
        }

        .plat-photo-img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
          filter: saturate(0.92) contrast(0.98);
          transform: scale(1.04);
          transition: transform 0.65s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .plat-row.is-active .plat-photo-img {
          transform: scale(1);
        }

        .plat-col-content {
          display: flex;
          flex-direction: column;
        }

        .plat-title-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 0.75rem;
          flex-wrap: wrap;
        }

        .plat-row-title {
          font-size: clamp(1.25rem, 2.2vw, 1.65rem);
          font-weight: 700;
          letter-spacing: -0.025em;
          line-height: 1.25;
          margin: 0;
          color: rgba(23, 32, 51, 0.44);
          transition: color 0.38s ease;
        }

        .plat-row.is-active .plat-row-title {
          color: var(--pub-ink);
        }

        .plat-role-tag {
          font-family: var(--font-mono);
          font-size: 0.7rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          padding: 0.24rem 0.62rem;
          border-radius: 999px;
          background-color: transparent;
          border: 1px solid rgba(23, 32, 51, 0.12);
          color: rgba(23, 32, 51, 0.45);
          transition: all 0.35s ease;
          flex-shrink: 0;
        }

        .plat-row.is-active .plat-role-tag {
          background-color: #FEF2F0;
          border-color: #F9D6D1;
          color: #C94B3C;
        }

        .plat-detail-body {
          padding-top: 1rem;
          display: flex;
          flex-direction: column;
          gap: 1.15rem;
        }

        .plat-row-desc {
          font-size: 0.94rem;
          color: var(--pub-ink-soft);
          line-height: 1.7;
          margin: 0;
        }

        .plat-points-list {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
          padding-top: 0.85rem;
          border-top: 1px solid var(--pub-line);
        }

        .plat-point-item {
          display: flex;
          align-items: center;
          gap: 0.6rem;
          font-size: 0.85rem;
          font-weight: 600;
          color: var(--pub-ink);
        }

        .plat-point-icon {
          width: 20px;
          height: 20px;
          border-radius: 50%;
          background-color: #FEF2F0;
          border: 1px solid #F9D6D1;
          color: #C94B3C;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .plat-pillars-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 1.25rem;
        }

        /* Tablet Portrait & Below (<= 899px) */
        @media (max-width: 899px) {
          .plat-header-grid {
            grid-template-columns: 1fr;
            gap: 1.25rem;
            margin-bottom: 2.25rem;
          }

          .plat-row {
            padding: 1.35rem 1rem;
          }

          .plat-row.is-active {
            padding: 1.5rem 1.25rem;
          }

          .plat-row-grid {
            grid-template-columns: 1fr;
            gap: 0;
          }

          .plat-mobile-chevron {
            display: inline-flex;
          }

          .plat-row.is-active .plat-photo-frame {
            margin-top: 1.15rem;
            aspect-ratio: 16 / 10;
          }

          .plat-pillars-grid {
            grid-template-columns: 1fr;
            gap: 1rem;
          }
        }

        @media (min-width: 640px) and (max-width: 899px) {
          .plat-pillars-grid {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .plat-row,
          .plat-collapse-wrap,
          .plat-photo-frame,
          .plat-photo-img,
          .plat-row-title {
            transition: none !important;
          }
        }
      `}</style>
    </div>
  );
}
