import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { X, ShieldCheck, FileText, Compass } from 'lucide-react';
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
  const location = useLocation();
  const navigate = useNavigate();
  const [legalModal, setLegalModal] = useState(null); // 'privacy' | 'terms' | null
  const dashboardTarget = user ? '/dashboard' : '/login';

  const jumpToSection = (hashId) => {
    if (location.pathname === '/') {
      const target = document.getElementById(hashId);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    navigate('/');
    window.setTimeout(() => {
      const target = document.getElementById(hashId);
      if (target) target.scrollIntoView({ behavior: 'smooth' });
    }, 120);
  };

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
          backgroundColor: '#131E2E',
          color: '#D6D3D1',
          paddingTop: '3.25rem',
          paddingBottom: '2.5rem',
        }}
      >
        <div className="pub-container">
          {/* 4-Column Footer Grid (Matching New Editorial Design) */}
          <div className="kmp-footer-grid">
            {/* Column 1: Brand */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', color: '#FFFFFF' }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '32px',
                    height: '32px',
                    borderRadius: '8px',
                    backgroundColor: 'rgba(255, 255, 255, 0.1)',
                  }}
                >
                  <Compass size={16} color="#FFFFFF" />
                </span>
                <span style={{ fontFamily: 'var(--font-heading)', fontSize: '0.92rem', fontWeight: 700, letterSpacing: '-0.01em' }}>
                  KOMPAS
                </span>
              </div>
              <p style={{ marginTop: '0.85rem', fontSize: '0.76rem', lineHeight: 1.65, color: '#94A3B8', marginBottom: 0, maxWidth: '250px' }}>
                Sistem penilaian dan penguncian workflow operasional lomba Paskibra berbasis PWA dengan dukungan AI-Assisted Feedback.
              </p>
            </div>

            {/* Column 2: Navigasi */}
            <div>
              <p className="kmp-footer-col-title">Navigasi</p>
              <ul className="kmp-footer-list">
                <li>
                  <button type="button" onClick={() => jumpToSection('kompetisi')} className="kmp-footer-btn-link">
                    Daftar Kompetisi
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => jumpToSection('alur')} className="kmp-footer-btn-link">
                    Alur Operasional
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => jumpToSection('peran')} className="kmp-footer-btn-link">
                    Akses Peran
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => jumpToSection('faq')} className="kmp-footer-btn-link">
                    FAQ
                  </button>
                </li>
              </ul>
            </div>

            {/* Column 3: Modul Sistem */}
            <div>
              <p className="kmp-footer-col-title">Modul Sistem</p>
              <ul className="kmp-footer-list">
                <li>
                  <Link to="/cara-kerja" className="kmp-footer-link">
                    Penguncian Pos DP 1&ndash;4
                  </Link>
                </li>
                <li>
                  <Link to="/platform" className="kmp-footer-link">
                    E-Scoring Lapangan
                  </Link>
                </li>
                <li>
                  <Link to="/platform" className="kmp-footer-link">
                    AI Voice Feedback
                  </Link>
                </li>
                <li>
                  <Link to="/event" className="kmp-footer-link">
                    Rekap Real-Time
                  </Link>
                </li>
              </ul>
            </div>

            {/* Column 4: Akses Cepat */}
            <div>
              <p className="kmp-footer-col-title">Akses Cepat</p>
              <ul className="kmp-footer-list">
                <li>
                  <Link to={dashboardTarget} className="kmp-footer-link">
                    {user ? 'Buka Portal' : 'Masuk Portal'}
                  </Link>
                </li>
                <li>
                  <Link to="/untuk-penyelenggara" className="kmp-footer-link">
                    Ajukan Event Baru
                  </Link>
                </li>
                <li>
                  <button type="button" onClick={() => setLegalModal('privacy')} className="kmp-footer-btn-link">
                    Kebijakan Privasi
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => setLegalModal('terms')} className="kmp-footer-btn-link">
                    Syarat &amp; Ketentuan
                  </button>
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="kmp-footer-bottom">
            <p style={{ margin: 0 }}>
              &copy; {new Date().getFullYear()} KOMPAS &mdash; Portal Operasional Kompetisi Paskibra.
            </p>
            <p style={{ margin: 0 }}>
              Mitra riset: Paguyuban Pembaris Brebes
            </p>
          </div>
        </div>

        <style>{`
          .kmp-footer-grid {
            display: grid;
            grid-template-columns: repeat(4, minmax(0, 1fr));
            gap: 2rem;
          }
          .kmp-footer-col-title {
            margin: 0;
            font-size: 0.72rem;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.08em;
            color: #FFFFFF;
          }
          .kmp-footer-list {
            list-style: none;
            padding: 0;
            margin: 0.75rem 0 0 0;
            display: flex;
            flex-direction: column;
            gap: 0.5rem;
          }
          .kmp-footer-link,
          .kmp-footer-btn-link {
            font-size: 0.78rem;
            color: #94A3B8;
            text-decoration: none;
            background: none;
            border: none;
            padding: 0;
            font-family: inherit;
            cursor: pointer;
            text-align: left;
            transition: color 0.15s ease;
          }
          .kmp-footer-link:hover,
          .kmp-footer-btn-link:hover {
            color: #FFFFFF;
          }
          .kmp-footer-bottom {
            margin-top: 2.5rem;
            padding-top: 1.5rem;
            border-top: 1px solid rgba(255, 255, 255, 0.1);
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: space-between;
            gap: 0.75rem;
            font-size: 0.76rem;
            color: #94A3B8;
          }
          @media (max-width: 900px) {
            .kmp-footer-grid {
              grid-template-columns: repeat(2, minmax(0, 1fr));
            }
          }
          @media (max-width: 560px) {
            .kmp-footer-grid {
              grid-template-columns: 1fr;
            }
          }
        `}</style>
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
