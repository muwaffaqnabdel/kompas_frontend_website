import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Minus, Search, ArrowRight } from 'lucide-react';

const FAQ_CATEGORIES = [
  { id: 'ALL', label: 'Semua' },
  { id: 'REGISTRATION', label: 'Pendaftaran' },
  { id: 'HARI_H', label: 'Hari H & Pos DP' },
  { id: 'JURI', label: 'Penjurian & AI' },
  { id: 'PENYELENGGARA', label: 'Penyelenggara' },
];

const FAQ_DATA = [
  {
    category: 'REGISTRATION',
    q: 'Apa saja berkas wajib yang harus diunggah kontingen saat mendaftar?',
    a: 'Berkas wajib standar mencakup Surat Tugas resmi Kepala Sekolah, susunan 16 pasukan inti beserta cadangan, salinan Kartu Pelajar seluruh anggota, Surat Keterangan Sehat, dan bukti administrasi pendaftaran sesuai ketentuan Juknis event.',
  },
  {
    category: 'REGISTRATION',
    q: 'Bagaimana jika ada berkas yang ditolak oleh panitia verifikator?',
    a: 'Panitia akan mencantumkan catatan revisi spesifik (misalnya foto kartu pelajar kurang jelas). Pembina sekolah langsung menerima notifikasi di Portal Peserta dan dapat mengunggah ulang berkas sebelum pendaftaran ditutup.',
  },
  {
    category: 'HARI_H',
    q: 'Bagaimana sistem alur 4 Pos Daerah Persiapan (DP) bekerja saat Hari H?',
    a: 'Alur 4 Pos DP (Dokumen, Photoshoot, Pemanasan, hingga Arena Tampil) menjaga kapasitas tepat satu tim per pos. Tim di Pos 1 baru bergerak ke Pos 2 ketika Pos 2 sudah kosong, sehingga antrean di area transit tetap tertib tanpa bentrok jadwal.',
  },
  {
    category: 'HARI_H',
    q: 'Berapa menit batas waktu tampil untuk setiap pasukan di lapangan utama?',
    a: 'Durasi tampil mengikuti ketentuan Juknis masing-masing lomba (umumnya 9 menit). Sistem penjurian digital mencatat jalannya sesi tampil dan menerapkan perhitungan penalti waktu secara konsisten jika melewati batas.',
  },
  {
    category: 'JURI',
    q: 'Bagaimana cara Dewan Juri memberikan nilai saat lomba berlangsung?',
    a: 'Setiap juri menggunakan tablet atau smartphone yang terhubung ke ruang penilaian KOMPAS. Juri cukup menekan skor per kriteria aba-aba secara langsung tanpa coretan kertas maupun kalkulator manual.',
  },
  {
    category: 'JURI',
    q: 'Apakah rekaman suara evaluasi juri langsung terdengar oleh peserta?',
    a: 'Tidak. Catatan suara yang didiktekan juri diproses secara privat oleh AI untuk dirapikan menjadi evaluasi tertulis yang santun, terstruktur, dan konstruktif, lalu diterbitkan di lembar hasil akhir kontingen setelah klasemen dipublikasikan.',
  },
  {
    category: 'PENYELENGGARA',
    q: 'Apakah penyelenggara bisa mengubah kriteria penilaian di tengah lomba?',
    a: 'Demi integritas dan keadilan lomba, Admin Panitia mengunci konfigurasi kriteria penilaian serta alur Pos DP sebelum Hari H dimulai. Setelah terkunci, bobot dan daftar kriteria tidak dapat diubah sepihak selama perlombaan berlangsung.',
  },
  {
    category: 'PENYELENGGARA',
    q: 'Apakah peserta harus mengunduh aplikasi tambahan untuk menggunakan KOMPAS?',
    a: 'Tidak perlu. Seluruh portal Peserta, Admin Panitia, Panitia DP, hingga Dewan Juri dapat diakses langsung dari browser di smartphone, tablet, maupun laptop baik dalam tampilan potret maupun lanskap.',
  },
];

export default function FaqPage() {
  const [activeCategory, setActiveCategory] = useState('ALL');
  const [openIndex, setOpenIndex] = useState(0);
  const [search, setSearch] = useState('');

  const filteredFaqs = FAQ_DATA.filter((item) => {
    const matchesCat = activeCategory === 'ALL' || item.category === activeCategory;
    const qLower = search.trim().toLowerCase();
    const matchesSearch =
      !qLower ||
      item.q.toLowerCase().includes(qLower) ||
      item.a.toLowerCase().includes(qLower);
    return matchesCat && matchesSearch;
  });

  const handleCategoryChange = (catId) => {
    setActiveCategory(catId);
    setOpenIndex(0);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', backgroundColor: 'var(--pub-canvas)', minHeight: 'calc(100dvh - 76px)' }}>
      {/* Architectural Dashed Grid FAQ Section */}
      <section className="kfaq-section">
        <div className="pub-container">
          <div className="kfaq-outer-frame">
            {/* Top decorative architectural cap row */}
            <div className="kfaq-cap-row" aria-hidden="true">
              <div className="kfaq-cap-left" />
              <div className="kfaq-cap-right">
                <span className="kfaq-cap-mid-divider" />
              </div>
            </div>

            {/* Main 2-Column Architectural Split */}
            <div className="kfaq-main-grid">
              {/* Left Sticky Column: Eyebrow + Big Title + Minimal Search & Category Filter */}
              <div className="kfaq-left-col">
                <div className="kfaq-sticky-inner">
                  <div className="kfaq-eyebrow">FAQ</div>
                  <h1 className="kfaq-title pub-heading">
                    Panduan seputar<br />
                    KOMPAS.
                  </h1>
                  <p className="kfaq-subtitle">
                    Jawaban ringkas untuk pertanyaan paling umum seputar pendaftaran kontingen, alur lapangan, dan penjurian digital.
                  </p>

                  {/* Minimal Search Input */}
                  <div className="kfaq-search-box">
                    <Search size={15} color="var(--pub-muted)" style={{ flexShrink: 0 }} />
                    <input
                      type="text"
                      placeholder="Cari pertanyaan..."
                      value={search}
                      onChange={(e) => {
                        setSearch(e.target.value);
                        setOpenIndex(0);
                      }}
                      className="kfaq-search-input"
                    />
                  </div>

                  {/* Minimal Category Pills */}
                  <div className="kfaq-cat-list">
                    {FAQ_CATEGORIES.map((cat) => {
                      const isActive = activeCategory === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => handleCategoryChange(cat.id)}
                          className={`kfaq-cat-pill${isActive ? ' is-active' : ''}`}
                        >
                          {cat.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="kfaq-left-cta">
                    <span style={{ fontSize: '0.82rem', color: 'var(--pub-muted)' }}>
                      Masih butuh bantuan khusus?
                    </span>
                    <Link to="/untuk-penyelenggara" className="kfaq-contact-link">
                      <span>Hubungi tim KOMPAS</span>
                      <ArrowRight size={14} />
                    </Link>
                  </div>
                </div>
              </div>

              {/* Right Column: Precision Dashed Q1..Qn Accordion Rows */}
              <div className="kfaq-right-col">
                {filteredFaqs.length > 0 ? (
                  filteredFaqs.map((faq, idx) => {
                    const isOpen = openIndex === idx;
                    return (
                      <div
                        key={`${faq.category}-${idx}`}
                        className={`kfaq-row${isOpen ? ' is-open' : ''}`}
                      >
                        <button
                          type="button"
                          className="kfaq-row-trigger"
                          onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                          aria-expanded={isOpen}
                        >
                          <span className="kfaq-q-index">Q{idx + 1}</span>
                          <span className="kfaq-q-text pub-heading">{faq.q}</span>
                          <span className={`kfaq-toggle-box${isOpen ? ' is-open' : ''}`} aria-hidden="true">
                            {isOpen ? <Minus size={14} strokeWidth={2.4} /> : <Plus size={14} strokeWidth={2.4} />}
                          </span>
                        </button>

                        <div className="kfaq-answer-collapse">
                          <div className="kfaq-answer-inner">
                            <p className="kfaq-answer-text">{faq.a}</p>
                          </div>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="kfaq-empty-state">
                    <p style={{ margin: '0 0 0.75rem 0', color: 'var(--pub-ink-soft)', fontSize: '0.94rem' }}>
                      Tidak ada pertanyaan yang cocok dengan kata kunci &ldquo;{search}&rdquo;.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearch('');
                        setActiveCategory('ALL');
                        setOpenIndex(0);
                      }}
                      className="kfaq-reset-btn"
                    >
                      Tampilkan semua pertanyaan
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Bottom decorative architectural cap row */}
            <div className="kfaq-cap-row kfaq-cap-bottom" aria-hidden="true">
              <div className="kfaq-cap-left" />
              <div className="kfaq-cap-right">
                <span className="kfaq-cap-mid-divider" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <style>{`
        .kfaq-section {
          padding: 3.5rem 0 5rem;
          background-color: var(--pub-canvas);
        }

        .kfaq-outer-frame {
          border-left: 1px dashed #D6CEC2;
          border-right: 1px dashed #D6CEC2;
          background-color: transparent;
        }

        .kfaq-cap-row {
          display: grid;
          grid-template-columns: minmax(260px, 0.42fr) minmax(0, 1fr);
          height: 44px;
          border-bottom: 1px dashed #D6CEC2;
        }

        .kfaq-cap-bottom {
          border-bottom: none;
          border-top: 1px dashed #D6CEC2;
        }

        .kfaq-cap-left {
          border-right: 1px dashed #D6CEC2;
        }

        .kfaq-cap-right {
          position: relative;
        }

        .kfaq-cap-mid-divider {
          position: absolute;
          top: 0;
          bottom: 0;
          left: 50%;
          border-left: 1px dashed #D6CEC2;
        }

        .kfaq-main-grid {
          display: grid;
          grid-template-columns: minmax(260px, 0.42fr) minmax(0, 1fr);
          align-items: stretch;
        }

        .kfaq-left-col {
          border-right: 1px dashed #D6CEC2;
          padding: 2.25rem 2.25rem 2.5rem 1.75rem;
        }

        .kfaq-sticky-inner {
          position: sticky;
          top: 108px;
          display: flex;
          flex-direction: column;
        }

        .kfaq-eyebrow {
          font-family: var(--font-mono);
          font-size: 0.72rem;
          font-weight: 700;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: var(--pub-coral);
          margin-bottom: 0.85rem;
        }

        .kfaq-title {
          font-size: clamp(2rem, 3.6vw, 2.85rem);
          font-weight: 800;
          line-height: 1.08;
          letter-spacing: -0.035em;
          color: var(--pub-ink);
          margin: 0 0 1rem 0;
        }

        .kfaq-subtitle {
          font-size: 0.9rem;
          line-height: 1.65;
          color: var(--pub-ink-soft);
          margin: 0 0 1.5rem 0;
        }

        .kfaq-search-box {
          display: flex;
          align-items: center;
          gap: 0.55rem;
          padding: 0.58rem 0.85rem;
          border-radius: 10px;
          background-color: var(--pub-surface);
          border: 1px solid var(--pub-line);
          margin-bottom: 0.95rem;
          transition: border-color 0.2s ease, box-shadow 0.2s ease;
        }

        .kfaq-search-box:focus-within {
          border-color: var(--pub-coral);
          box-shadow: 0 0 0 3px rgba(201, 75, 60, 0.1);
        }

        .kfaq-search-input {
          border: none;
          background: transparent;
          outline: none;
          width: 100%;
          font-family: var(--font-sans);
          font-size: 0.86rem;
          color: var(--pub-ink);
        }

        .kfaq-cat-list {
          display: flex;
          flex-wrap: wrap;
          gap: 0.4rem;
          margin-bottom: 1.65rem;
        }

        .kfaq-cat-pill {
          font-family: var(--font-mono);
          font-size: 0.72rem;
          font-weight: 600;
          padding: 0.34rem 0.72rem;
          border-radius: 7px;
          border: 1px solid var(--pub-line);
          background-color: var(--pub-surface);
          color: var(--pub-ink-soft);
          cursor: pointer;
          transition: all 0.18s ease;
        }

        .kfaq-cat-pill:hover {
          border-color: var(--pub-coral);
          color: var(--pub-ink);
        }

        .kfaq-cat-pill.is-active {
          background-color: var(--pub-navy);
          border-color: var(--pub-navy);
          color: #FFFFFF;
        }

        .kfaq-left-cta {
          padding-top: 1.25rem;
          border-top: 1px dashed #D6CEC2;
          display: flex;
          flex-direction: column;
          gap: 0.35rem;
        }

        .kfaq-contact-link {
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
          font-family: var(--font-heading);
          font-size: 0.86rem;
          font-weight: 700;
          color: var(--pub-coral);
          text-decoration: none;
        }

        .kfaq-contact-link:hover {
          text-decoration: underline;
        }

        /* Right Column Rows */
        .kfaq-right-col {
          display: flex;
          flex-direction: column;
        }

        .kfaq-row {
          border-bottom: 1px dashed #D6CEC2;
          background-color: transparent;
          transition: background-color 0.25s ease;
        }

        .kfaq-row:last-child {
          border-bottom: none;
        }

        .kfaq-row:hover {
          background-color: rgba(255, 255, 255, 0.45);
        }

        .kfaq-row.is-open {
          background-color: rgba(255, 255, 255, 0.78);
        }

        .kfaq-row-trigger {
          width: 100%;
          display: grid;
          grid-template-columns: 38px minmax(0, 1fr) 32px;
          align-items: center;
          gap: 1rem;
          padding: 1.45rem 1.75rem;
          background: none;
          border: none;
          cursor: pointer;
          text-align: left;
        }

        .kfaq-q-index {
          font-family: var(--font-mono);
          font-size: 0.74rem;
          font-weight: 600;
          color: var(--pub-muted);
          letter-spacing: 0.04em;
          transition: color 0.2s ease;
        }

        .kfaq-row.is-open .kfaq-q-index {
          color: var(--pub-coral);
        }

        .kfaq-q-text {
          font-size: 1.02rem;
          font-weight: 600;
          line-height: 1.45;
          color: var(--pub-ink);
          letter-spacing: -0.015em;
        }

        .kfaq-toggle-box {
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
          transition: background-color 0.22s ease, border-color 0.22s ease, color 0.22s ease, transform 0.22s ease;
        }

        .kfaq-row:hover .kfaq-toggle-box:not(.is-open) {
          border-color: rgba(23, 32, 51, 0.28);
        }

        .kfaq-toggle-box.is-open {
          background-color: var(--pub-coral);
          border-color: var(--pub-coral);
          color: #FFFFFF;
        }

        /* Smooth Accordion Collapse */
        .kfaq-answer-collapse {
          display: grid;
          grid-template-rows: 0fr;
          opacity: 0;
          transition:
            grid-template-rows 0.36s cubic-bezier(0.22, 1, 0.36, 1),
            opacity 0.28s ease;
        }

        .kfaq-row.is-open .kfaq-answer-collapse {
          grid-template-rows: 1fr;
          opacity: 1;
        }

        .kfaq-answer-inner {
          overflow: hidden;
          min-height: 0;
        }

        .kfaq-answer-text {
          margin: 0;
          padding: 0 4.5rem 1.6rem calc(1.75rem + 38px + 1rem);
          font-size: 0.92rem;
          line-height: 1.72;
          color: var(--pub-ink-soft);
        }

        .kfaq-empty-state {
          padding: 3.25rem 2rem;
          text-align: center;
        }

        .kfaq-reset-btn {
          font-family: var(--font-heading);
          font-size: 0.84rem;
          font-weight: 700;
          padding: 0.5rem 1rem;
          border-radius: 8px;
          border: 1px solid var(--pub-line);
          background-color: var(--pub-surface);
          color: var(--pub-ink);
          cursor: pointer;
        }

        /* Tablet Portrait & Below (<= 880px) */
        @media (max-width: 880px) {
          .kfaq-section {
            padding: 2rem 0 3.5rem;
          }

          .kfaq-cap-row {
            display: none;
          }

          .kfaq-outer-frame {
            border-top: 1px dashed #D6CEC2;
            border-bottom: 1px dashed #D6CEC2;
          }

          .kfaq-main-grid {
            grid-template-columns: 1fr;
          }

          .kfaq-left-col {
            border-right: none;
            border-bottom: 1px dashed #D6CEC2;
            padding: 1.75rem 1.25rem;
          }

          .kfaq-sticky-inner {
            position: static;
          }

          .kfaq-row-trigger {
            grid-template-columns: 30px minmax(0, 1fr) 30px;
            gap: 0.75rem;
            padding: 1.2rem 1.15rem;
          }

          .kfaq-q-text {
            font-size: 0.95rem;
          }

          .kfaq-answer-text {
            padding: 0 1.25rem 1.35rem calc(1.15rem + 30px + 0.75rem);
            font-size: 0.88rem;
          }
        }

        @media (max-width: 480px) {
          .kfaq-answer-text {
            padding: 0 1.1rem 1.25rem 1.1rem;
          }
        }
      `}</style>
    </div>
  );
}
