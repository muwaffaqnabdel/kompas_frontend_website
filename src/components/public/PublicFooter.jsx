import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, X, ShieldCheck, FileText } from 'lucide-react';
import kompasLogo from '../../assets/kompas-logo.png';
import { useAuth } from '../../context/AuthContext';

const LEGAL_DOCS = {
  privacy: {
    eyebrow: 'KEBIJAKAN PRIVASI',
    title: 'Kebijakan Privasi KOMPAS',
    icon: ShieldCheck,
    updated: 'Berlaku untuk seluruh pengguna platform KOMPAS',
    sections: [
      {
        heading: '1. Data yang Dikumpulkan',
        body: 'KOMPAS hanya mengumpulkan informasi yang dibutuhkan untuk operasional kompetisi Paskibra, meliputi nama penanggung jawab, email, nomor kontak, data kontingen sekolah, pas foto dan kartu pelajar anggota pasukan, dokumen pendaftaran resmi, serta rekaman penilaian dewan juri.',
      },
      {
        heading: '2. Penggunaan & Perlindungan Data',
        body: 'Seluruh berkas peserta disimpan terenkripsi pada penyimpanan cloud resmi dan hanya dapat diakses oleh pihak berwenang sesuai peran (Peserta pemilik data, Admin Panitia penyelenggara event terkait, dan Super Admin sistem). KOMPAS tidak pernah menjual atau membagikan data siswa kepada pihak ketiga komersial.',
      },
      {
        heading: '3. Evaluasi Suara AI Dewan Juri',
        body: 'Catatan suara evaluasi yang direkam oleh dewan juri diproses secara privat untuk menghasilkan ringkasan evaluasi tertulis bagi pembinaan kontingen dan tidak dipublikasikan secara bebas ke publik.',
      },
      {
        heading: '4. Hak Akses & Penghapusan Data',
        body: 'Pembina sekolah maupun penyelenggara event dapat mengajukan pembaruan atau penghapusan dokumen kontingen setelah masa arsip lomba selesai melalui email halo@kompas.id.',
      },
    ],
  },
  terms: {
    eyebrow: 'SYARAT & KETENTUAN',
    title: 'Syarat & Ketentuan Penggunaan',
    icon: FileText,
    updated: 'Pedoman penggunaan portal publik & operasional KOMPAS',
    sections: [
      {
        heading: '1. Keaslian Data & Akun',
        body: 'Setiap perwakilan kontingen sekolah dan panitia penyelenggara bertanggung jawab atas kebenaran data, berkas pendaftaran, serta kerahasiaan akun dan kata sandi masing-masing.',
      },
      {
        heading: '2. Integritas Penilaian & Penguncian Aturan',
        body: 'Penyelenggara wajib menetapkan dan mengunci kriteria penilaian serta alur Pos DP sebelum hari pelaksanaan lomba. Setelah dikunci, kriteria tidak dapat diubah secara sepihak selama kompetisi berlangsung demi menjamin asas keadilan.',
      },
      {
        heading: '3. Kepatuhan Petunjuk Teknis (Juknis)',
        body: 'Seluruh keputusan teknis perlombaan, batas waktu tampil, kuota pasukan, dan ketentuan penalti mengacu pada dokumen Juknis resmi yang diunggah oleh masing-masing penyelenggara event.',
      },
      {
        heading: '4. Hak Akses Berbasis Peran',
        body: 'Pengguna dilarang mencoba mengakses halaman, API, atau data milik peran maupun event lain di luar kewenangan akunnya. Setiap aktivitas operasional strategis tercatat dalam jejak audit sistem.',
      },
    ],
  },
};

export default function PublicFooter() {
  const { user } = useAuth();
  const [legalModal, setLegalModal] = useState(null); // 'privacy' | 'terms' | null
  const dashboardTarget = user ? '/dashboard' : '/login';

  useEffect(() => {
    if (!legalModal) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setLegalModal(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [legalModal]);

  const activeDoc = legalModal ? LEGAL_DOCS[legalModal] : null;
  const ActiveIcon = activeDoc?.icon || ShieldCheck;

  return (
    <>
      <footer
        style={{
          backgroundColor: 'var(--pub-navy)',
          color: '#F8FAFC',
          paddingTop: '4.5rem',
          paddingBottom: '3rem',
          borderTop: '1px solid rgba(255, 255, 255, 0.1)',
        }}
      >
        <div className="pub-container">
          {/* Main Grid Columns */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '2.5rem',
              paddingBottom: '3.5rem',
              borderBottom: '1px solid rgba(255, 255, 255, 0.12)',
            }}
          >
            {/* Brand Column */}
            <div style={{ maxWidth: '320px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '1rem' }}>
                <img
                  src={kompasLogo}
                  alt="KOMPAS"
                  style={{
                    width: '34px',
                    height: '34px',
                    borderRadius: '8px',
                    display: 'block',
                    objectFit: 'cover',
                    border: '1px solid rgba(255, 255, 255, 0.16)',
                  }}
                />
                <span
                  style={{
                    fontFamily: 'var(--font-heading)',
                    fontSize: '1.35rem',
                    fontWeight: 800,
                    color: '#FFFFFF',
                    letterSpacing: '-0.02em',
                  }}
                >
                  KOMPAS<span style={{ color: 'var(--pub-coral)' }}>.</span>
                </span>
              </div>
              <p style={{ fontSize: '0.875rem', color: '#94A3B8', lineHeight: 1.6, marginBottom: '1.25rem' }}>
                Platform terintegrasi untuk membantu penyelenggara menjalankan kompetisi Paskibra dengan lebih rapi, transparan, dan terkendali—dari pendaftaran sampai hasil akhir.
              </p>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem', color: '#CBD5E1', backgroundColor: 'rgba(255, 255, 255, 0.08)', padding: '0.3rem 0.65rem', borderRadius: '4px' }}>
                <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#10B981' }} />
                <span>Sistem Operasional Aktif</span>
              </div>
            </div>

            {/* Platform Column */}
            <div>
              <h4 style={{ fontFamily: 'var(--font-heading)', fontSize: '0.9375rem', fontWeight: 700, color: '#FFFFFF', marginBottom: '1rem' }}>
                Platform
              </h4>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.65rem', fontSize: '0.875rem' }}>
                <li>
                  <Link to="/platform" style={{ color: '#94A3B8', textDecoration: 'none', transition: 'color 0.15s ease' }}>
                    Overview Fitur
                  </Link>
                </li>
                <li>
                  <Link to="/cara-kerja" style={{ color: '#94A3B8', textDecoration: 'none', transition: 'color 0.15s ease' }}>
                    Alur Operasional 4 Pos DP
                  </Link>
                </li>
                <li>
                  <Link to="/platform" style={{ color: '#94A3B8', textDecoration: 'none', transition: 'color 0.15s ease' }}>
                    Penjurian Digital & Evaluasi AI
                  </Link>
                </li>
                <li>
                  <Link to={dashboardTarget} style={{ color: '#F87171', fontWeight: 600, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                    <span>{user ? 'Buka Dashboard Operasional' : 'Masuk Dashboard Operasional'}</span>
                    <ArrowUpRight size={14} />
                  </Link>
                </li>
              </ul>
            </div>

            {/* Event & Peserta Column */}
            <div>
              <h4 style={{ fontFamily: 'var(--font-heading)', fontSize: '0.9375rem', fontWeight: 700, color: '#FFFFFF', marginBottom: '1rem' }}>
                Event & Peserta
              </h4>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.65rem', fontSize: '0.875rem' }}>
                <li>
                  <Link to="/event" style={{ color: '#94A3B8', textDecoration: 'none', transition: 'color 0.15s ease' }}>
                    Katalog Lomba Aktif
                  </Link>
                </li>
                <li>
                  <Link to="/event" style={{ color: '#94A3B8', textDecoration: 'none', transition: 'color 0.15s ease' }}>
                    Jadwal & Juknis Resmi
                  </Link>
                </li>
                <li>
                  <Link to="/faq" style={{ color: '#94A3B8', textDecoration: 'none', transition: 'color 0.15s ease' }}>
                    Panduan Pendaftaran & Berkas
                  </Link>
                </li>
                <li>
                  <Link to="/login" style={{ color: '#94A3B8', textDecoration: 'none', transition: 'color 0.15s ease' }}>
                    Portal Kontingen Sekolah
                  </Link>
                </li>
              </ul>
            </div>

            {/* Penyelenggara & Kontak Column */}
            <div>
              <h4 style={{ fontFamily: 'var(--font-heading)', fontSize: '0.9375rem', fontWeight: 700, color: '#FFFFFF', marginBottom: '1rem' }}>
                Untuk Penyelenggara
              </h4>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.65rem', fontSize: '0.875rem' }}>
                <li>
                  <Link to="/untuk-penyelenggara" style={{ color: '#94A3B8', textDecoration: 'none', transition: 'color 0.15s ease' }}>
                    Mulai Selenggarakan Lomba
                  </Link>
                </li>
                <li>
                  <Link to="/untuk-penyelenggara" style={{ color: '#94A3B8', textDecoration: 'none', transition: 'color 0.15s ease' }}>
                    Konsultasi Konfigurasi Event
                  </Link>
                </li>
                <li>
                  <Link to="/faq" style={{ color: '#94A3B8', textDecoration: 'none', transition: 'color 0.15s ease' }}>
                    Pertanyaan Umum (FAQ)
                  </Link>
                </li>
                <li>
                  <a href="mailto:halo@kompas.id" style={{ color: '#94A3B8', textDecoration: 'none', transition: 'color 0.15s ease' }}>
                    halo@kompas.id
                  </a>
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom Bar */}
          <div
            style={{
              paddingTop: '2rem',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '1rem',
              fontSize: '0.8125rem',
              color: '#64748B',
            }}
          >
            <div>
              &copy; {new Date().getFullYear()} KOMPAS. Platform Manajemen Kompetisi Paskibra Indonesia.
            </div>

            <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '1.5rem' }}>
              <button
                type="button"
                onClick={() => setLegalModal('privacy')}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  color: '#94A3B8',
                  fontSize: 'inherit',
                  fontFamily: 'inherit',
                  cursor: 'pointer',
                }}
              >
                Kebijakan Privasi
              </button>
              <button
                type="button"
                onClick={() => setLegalModal('terms')}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  color: '#94A3B8',
                  fontSize: 'inherit',
                  fontFamily: 'inherit',
                  cursor: 'pointer',
                }}
              >
                Syarat & Ketentuan
              </button>
              <Link to={dashboardTarget} style={{ color: '#CBD5E1', textDecoration: 'none', fontWeight: 600 }}>
                Akses Internal
              </Link>
            </div>
          </div>
        </div>
      </footer>

      {/* Modal Kebijakan Privasi & Syarat Ketentuan */}
      {activeDoc && (
        <div
          onClick={() => setLegalModal(null)}
          role="dialog"
          aria-modal="true"
          aria-label={activeDoc.title}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1400,
            backgroundColor: 'rgba(15, 23, 42, 0.45)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
            fontFamily: 'var(--font-sans)',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="kompas-modal-box"
            style={{
              maxWidth: '580px',
              backgroundColor: 'var(--pub-surface)',
              borderRadius: '20px',
              border: '1px solid var(--pub-line)',
              boxShadow: '0 24px 64px -12px rgba(15, 23, 42, 0.35)',
            }}
          >
            {/* Header */}
            <div
              style={{
                padding: '1.25rem 1.5rem',
                borderBottom: '1px solid var(--pub-line)',
                backgroundColor: 'var(--pub-canvas)',
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: '1rem',
                flexShrink: 0,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                <div
                  style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '11px',
                    backgroundColor: '#FEF2F0',
                    border: '1px solid #F9D6D1',
                    color: '#C94B3C',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <ActiveIcon size={19} />
                </div>
                <div>
                  <div
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      color: 'var(--pub-coral)',
                      letterSpacing: '0.08em',
                    }}
                  >
                    {activeDoc.eyebrow}
                  </div>
                  <h3
                    className="pub-heading"
                    style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--pub-ink)', margin: '0.15rem 0 0 0' }}
                  >
                    {activeDoc.title}
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setLegalModal(null)}
                aria-label="Tutup jendela"
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  border: '1px solid var(--pub-line)',
                  backgroundColor: '#FFFFFF',
                  color: 'var(--pub-ink-soft)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                <X size={16} />
              </button>
            </div>

            {/* Body */}
            <div style={{ padding: '1.35rem 1.5rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
              <div style={{ fontSize: '0.78rem', color: 'var(--pub-muted)', fontFamily: 'var(--font-mono)' }}>
                {activeDoc.updated}
              </div>

              {activeDoc.sections.map((sec, i) => (
                <div key={i}>
                  <h4
                    className="pub-heading"
                    style={{ fontSize: '0.94rem', fontWeight: 700, color: 'var(--pub-ink)', margin: '0 0 0.3rem 0' }}
                  >
                    {sec.heading}
                  </h4>
                  <p style={{ fontSize: '0.87rem', color: 'var(--pub-ink-soft)', lineHeight: 1.65, margin: 0 }}>
                    {sec.body}
                  </p>
                </div>
              ))}
            </div>

            {/* Footer */}
            <div
              style={{
                padding: '0.95rem 1.5rem',
                borderTop: '1px solid var(--pub-line)',
                backgroundColor: 'var(--pub-canvas)',
                display: 'flex',
                justifyContent: 'flex-end',
                flexShrink: 0,
              }}
            >
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="pub-btn-coral"
                style={{ fontSize: '0.84rem', padding: '0.55rem 1.25rem' }}
              >
                Mengerti & Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
