import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Eye, EyeOff, KeyRound, Mail, ChevronDown, Loader2 } from 'lucide-react';
import PaskibraFormationLoop from '../../components/public/PaskibraFormationLoop';

export default function LoginPage() {
  const { login, loginWithJudgePin, register, error } = useAuth();
  const navigate = useNavigate();
  const [isRegister, setIsRegister] = useState(false);
  const [loginMode, setLoginMode] = useState('email'); // 'email' | 'juri_pin'
  const [showPassword, setShowPassword] = useState(false);
  const [showQuickAccess, setShowQuickAccess] = useState(false);

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    fullName: '',
    schoolName: '',
  });
  const [availableEvents, setAvailableEvents] = useState([]);
  const [pinEventId, setPinEventId] = useState('evt-lkbb-2026');
  const [judgePin, setJudgePin] = useState('');
  const [loading, setLoading] = useState(false);
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    if (loginMode !== 'juri_pin' || availableEvents.length > 0) return;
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
        console.warn('Failed loading events for judge PIN login:', err);
      }
    };
    loadEvents();
    return () => {
      cancelled = true;
    };
  }, [loginMode, availableEvents.length]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError('');
    setLoading(true);

    try {
      if (!isRegister && loginMode === 'juri_pin') {
        await loginWithJudgePin(pinEventId, judgePin);
      } else if (isRegister) {
        await register(formData);
      } else {
        await login(formData.email, formData.password);
      }
      navigate('/dashboard');
    } catch (err) {
      setLocalError(err.message || 'Gagal autentikasi.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = async (email, password = 'password123') => {
    setLocalError('');
    setFormData((prev) => ({ ...prev, email, password }));
    setLoading(true);
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setLocalError(err.message || 'Gagal autentikasi.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickJudgePin = async (eventId, pin) => {
    setLocalError('');
    setLoading(true);
    try {
      await loginWithJudgePin(eventId, pin);
      navigate('/dashboard');
    } catch (err) {
      setLocalError(err.message || 'Gagal login juri.');
    } finally {
      setLoading(false);
    }
  };

  const isFormReady =
    !isRegister && loginMode === 'juri_pin'
      ? judgePin.length === 4
      : isRegister
        ? Boolean(formData.fullName.trim() && formData.schoolName.trim() && formData.email.trim() && formData.password.trim())
        : Boolean(formData.email.trim() && formData.password.trim());

  return (
    <section className="login-page-stage">
      <div className="pub-container">
        <div className="login-split-root">
          {/* ================================================================= */}
          {/* LEFT CARD: CLEAN FORM ON WARM CANVAS (MATCHES NAVBAR)             */}
          {/* ================================================================= */}
          <div className="login-left-pane">
            {/* Centered Form Core */}
            <div className="login-form-core">
              <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
                <span className="login-eyebrow-pill">
                  Portal Autentikasi KOMPAS
                </span>
                <h1 className="pub-heading login-main-heading">
                  {isRegister ? 'Buat akun kontingen' : 'Selamat datang kembali'}
                </h1>
                <p className="login-sub-copy">
              {isRegister ? (
                <>
                  Sudah punya akun KOMPAS?{' '}
                  <button
                    type="button"
                    className="login-inline-link"
                    onClick={() => {
                      setIsRegister(false);
                      setLocalError('');
                    }}
                  >
                    Masuk
                  </button>
                </>
              ) : (
                <>
                  Masukkan kredensial Anda atau{' '}
                  <button
                    type="button"
                    className="login-inline-link"
                    onClick={() => {
                      setIsRegister(true);
                      setLocalError('');
                    }}
                  >
                    daftar akun
                  </button>
                </>
              )}
            </p>
          </div>

          {/* Subtle Mode Pill: Akun Email vs PIN Juri */}
          {!isRegister && (
            <div className="login-mode-switch">
              <button
                type="button"
                onClick={() => {
                  setLoginMode('email');
                  setLocalError('');
                }}
                className={`login-mode-btn${loginMode === 'email' ? ' is-active' : ''}`}
              >
                <Mail size={13} />
                <span>Akun Email</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setLoginMode('juri_pin');
                  setLocalError('');
                }}
                className={`login-mode-btn${loginMode === 'juri_pin' ? ' is-active is-coral' : ''}`}
              >
                <KeyRound size={13} />
                <span>PIN Juri</span>
              </button>
            </div>
          )}

          {/* Error Alert */}
          {(localError || error) && (
            <div className="login-error-box">
              {localError || error}
            </div>
          )}

          {/* Auth Form */}
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
            {!isRegister && loginMode === 'juri_pin' ? (
              <>
                <select
                  value={pinEventId}
                  onChange={(e) => setPinEventId(e.target.value)}
                  className="login-pill-input"
                  aria-label="Pilih Event Penugasan"
                  style={{ fontWeight: 600 }}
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

                <div className="login-input-wrap">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    inputMode="numeric"
                    pattern="\d{4}"
                    minLength={4}
                    maxLength={4}
                    required
                    placeholder="PIN 4 digit Dewan Juri"
                    value={judgePin}
                    onChange={(e) => setJudgePin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    className="login-pill-input login-input-with-eye"
                    style={{ fontFamily: 'var(--font-mono)', letterSpacing: '0.18em', fontWeight: 700 }}
                  />
                  <button
                    type="button"
                    className="login-eye-btn"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Sembunyikan PIN' : 'Tampilkan PIN'}
                  >
                    {showPassword ? <Eye size={17} /> : <EyeOff size={17} />}
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className={`login-submit-pill${isFormReady ? ' is-ready' : ''}`}
                >
                  {loading ? (
                    <>
                      <Loader2 size={16} className="spin" />
                      <span>Memverifikasi PIN...</span>
                    </>
                  ) : (
                    <span>Verifikasi & Masuk Juri</span>
                  )}
                </button>
              </>
            ) : (
              <>
                {isRegister && (
                  <>
                    <input
                      type="text"
                      required
                      placeholder="Nama lengkap pembina / official"
                      value={formData.fullName}
                      onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                      className="login-pill-input"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Asal pangkalan sekolah (mis. SMAN 1 Jakarta)"
                      value={formData.schoolName}
                      onChange={(e) => setFormData({ ...formData, schoolName: e.target.value })}
                      className="login-pill-input"
                    />
                  </>
                )}

                <input
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="Email akun KOMPAS"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="login-pill-input"
                />

                <div className="login-input-wrap">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete={isRegister ? 'new-password' : 'current-password'}
                    placeholder="Kata sandi"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="login-pill-input login-input-with-eye"
                  />
                  <button
                    type="button"
                    className="login-eye-btn"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  >
                    {showPassword ? <Eye size={17} /> : <EyeOff size={17} />}
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className={`login-submit-pill${isFormReady ? ' is-ready' : ''}`}
                >
                  {loading ? (
                    <>
                      <Loader2 size={16} className="spin" />
                      <span>Memproses...</span>
                    </>
                  ) : (
                    <span>{isRegister ? 'Daftar Sekarang' : 'Lanjutkan'}</span>
                  )}
                </button>
              </>
            )}
          </form>

          {/* Discreet Collapsible Quick Login (tetap dipertahankan untuk kemudahan pengujian) */}
          {!isRegister && (
            <div style={{ marginTop: '1.15rem', textAlign: 'center' }}>
              <button
                type="button"
                onClick={() => setShowQuickAccess((v) => !v)}
                className="login-quick-toggle"
              >
                <span>Akses Cepat Role (Pengujian)</span>
                <ChevronDown
                  size={14}
                  style={{
                    transform: showQuickAccess ? 'rotate(180deg)' : 'none',
                    transition: 'transform 0.25s ease',
                  }}
                />
              </button>

              {showQuickAccess && (
                <div className="login-quick-drawer">
                  <div className="login-quick-group-label" style={{ color: 'var(--pub-coral)' }}>
                    Pos DP · LKBB Nasional
                  </div>
                  <div className="login-quick-grid-2">
                    <button type="button" onClick={() => handleQuickLogin('dp1@kompas.id')} className="login-quick-btn">
                      Pos 1: Dokumen
                    </button>
                    <button type="button" onClick={() => handleQuickLogin('dp2@kompas.id')} className="login-quick-btn">
                      Pos 2: Photoshoot
                    </button>
                    <button type="button" onClick={() => handleQuickLogin('dp3@kompas.id')} className="login-quick-btn">
                      Pos 3: Persiapan
                    </button>
                    <button type="button" onClick={() => handleQuickLogin('dp4@kompas.id')} className="login-quick-btn">
                      Pos 4: Panggung
                    </button>
                  </div>

                  <div className="login-quick-group-label" style={{ color: '#0369A1', marginTop: '0.65rem' }}>
                    Pos DP &amp; Juri · FORDA Jateng
                  </div>
                  <div className="login-quick-grid-2">
                    <button type="button" onClick={() => handleQuickLogin('dp1.forda@kompas.id')} className="login-quick-btn">
                      DP 1 FORDA
                    </button>
                    <button type="button" onClick={() => handleQuickLogin('dp2.forda@kompas.id')} className="login-quick-btn">
                      DP 2 FORDA
                    </button>
                    <button type="button" onClick={() => handleQuickLogin('dp3.forda@kompas.id')} className="login-quick-btn">
                      DP 3 FORDA
                    </button>
                    <button type="button" onClick={() => handleQuickLogin('dp4.forda@kompas.id')} className="login-quick-btn">
                      DP 4 FORDA
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickJudgePin('0b85acba-5fc6-4861-b0ce-e35a3bf4cc19', '1310')}
                      className="login-quick-btn"
                      style={{ gridColumn: '1 / -1', borderColor: '#bae6fd', color: '#0369A1', fontWeight: 700 }}
                    >
                      Juri FORDA (PIN 1310)
                    </button>
                  </div>

                  <div className="login-quick-group-label" style={{ marginTop: '0.65rem' }}>
                    Role Utama
                  </div>
                  <div className="login-quick-grid-2">
                    <button type="button" onClick={() => handleQuickLogin('admin@kompas.id')} className="login-quick-btn">
                      Super Admin
                    </button>
                    <button type="button" onClick={() => handleQuickLogin('panitia@kompas.id')} className="login-quick-btn">
                      Admin Panitia
                    </button>
                    <button type="button" onClick={() => handleQuickLogin('juri1@kompas.id')} className="login-quick-btn">
                      Dewan Juri 1
                    </button>
                    <button type="button" onClick={() => handleQuickLogin('peserta@kompas.id')} className="login-quick-btn">
                      Peserta SMAN 1
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
            </div>
          </div>

          {/* ================================================================= */}
          {/* RIGHT FRAME: 15-DOT PASKIBRA CHOREOGRAPHY STAGE                   */}
          {/* ================================================================= */}
          <div className="login-right-pane">
            <PaskibraFormationLoop />
          </div>
        </div>
      </div>

      <style>{`
        .login-page-stage {
          min-height: calc(100dvh - 76px);
          background-color: var(--pub-canvas);
          display: flex;
          align-items: center;
          padding: 1.5rem 0 2.75rem;
        }

        .login-page-stage > .pub-container {
          width: 100%;
        }

        .login-split-root {
          display: grid;
          grid-template-columns: minmax(0, 440px) minmax(0, 1fr);
          gap: 1.75rem;
          align-items: stretch;
          max-width: 1120px;
          margin: 0 auto;
        }

        .login-left-pane {
          background-color: var(--pub-surface);
          border: 1px solid var(--pub-line);
          border-radius: 24px;
          box-shadow: 0 14px 36px -12px rgba(23, 32, 51, 0.08);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 2.35rem 2rem;
        }

        .login-eyebrow-pill {
          display: inline-flex;
          align-items: center;
          padding: 0.28rem 0.72rem;
          margin-bottom: 0.75rem;
          border-radius: 999px;
          background-color: var(--pub-canvas);
          border: 1px solid var(--pub-line);
          font-family: var(--font-mono);
          font-size: 0.67rem;
          font-weight: 600;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: var(--pub-muted);
        }

        .login-form-core {
          width: 100%;
          max-width: 368px;
        }

        .login-main-heading {
          font-size: 1.6rem;
          font-weight: 800;
          letter-spacing: -0.03em;
          color: var(--pub-ink);
          margin: 0 0 0.35rem 0;
        }

        .login-sub-copy {
          font-size: 0.875rem;
          color: var(--pub-muted);
          margin: 0;
          line-height: 1.5;
        }

        .login-inline-link {
          background: none;
          border: none;
          padding: 0;
          color: var(--pub-ink);
          font-weight: 700;
          font-size: inherit;
          font-family: inherit;
          cursor: pointer;
          text-decoration: underline;
          text-underline-offset: 3px;
          text-decoration-color: rgba(201, 75, 60, 0.45);
          transition: color 0.15s ease;
        }

        .login-inline-link:hover {
          color: var(--pub-coral);
        }

        .login-mode-switch {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 0.3rem;
          padding: 0.25rem;
          border-radius: 12px;
          background-color: var(--pub-canvas);
          border: 1px solid var(--pub-line);
          margin-bottom: 1rem;
        }

        .login-mode-btn {
          border: none;
          border-radius: 9px;
          padding: 0.48rem 0.65rem;
          background: transparent;
          color: var(--pub-muted);
          font-family: var(--font-heading);
          font-size: 0.78rem;
          font-weight: 700;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 0.35rem;
          transition: all 0.18s ease;
        }

        .login-mode-btn.is-active {
          background-color: #FFFFFF;
          color: var(--pub-ink);
          box-shadow: 0 1px 4px rgba(23, 32, 51, 0.08);
        }

        .login-mode-btn.is-active.is-coral {
          color: var(--pub-coral);
        }

        .login-error-box {
          padding: 0.7rem 0.95rem;
          border-radius: 12px;
          background-color: #FEF2F2;
          color: #B91C1C;
          border: 1px solid #FECACA;
          font-size: 0.81rem;
          font-weight: 500;
          margin-bottom: 0.9rem;
          text-align: center;
        }

        .login-input-wrap {
          position: relative;
          width: 100%;
        }

        .login-pill-input {
          width: 100%;
          height: 48px;
          padding: 0 1rem;
          border-radius: 14px;
          border: 1px solid var(--pub-line);
          background-color: #FFFFFF;
          color: var(--pub-ink);
          font-family: var(--font-sans);
          font-size: 0.9rem;
          outline: none;
          transition: border-color 0.18s ease, box-shadow 0.18s ease, background-color 0.18s ease;
        }

        .login-pill-input::placeholder {
          color: #94A3B8;
        }

        .login-pill-input:focus {
          border-color: var(--pub-coral);
          background-color: #FFFEFC;
          box-shadow: 0 0 0 3px rgba(201, 75, 60, 0.1);
        }

        .login-input-with-eye {
          padding-right: 2.9rem;
        }

        .login-eye-btn {
          position: absolute;
          top: 50%;
          right: 0.65rem;
          transform: translateY(-50%);
          width: 34px;
          height: 34px;
          border: none;
          border-radius: 9px;
          background: transparent;
          color: #64748B;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: color 0.15s ease, background-color 0.15s ease;
        }

        .login-eye-btn:hover {
          color: var(--pub-ink);
          background-color: var(--pub-canvas);
        }

        .login-submit-pill {
          width: 100%;
          height: 48px;
          margin-top: 0.35rem;
          border-radius: 999px;
          border: none;
          background-color: var(--pub-navy);
          color: #FFFFFF;
          font-family: var(--font-heading);
          font-size: 0.92rem;
          font-weight: 700;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 0.45rem;
          box-shadow: 0 8px 20px -8px rgba(23, 42, 70, 0.42);
          transition: background-color 0.22s ease, color 0.22s ease, transform 0.15s ease, box-shadow 0.22s ease;
        }

        .login-submit-pill:hover:not(:disabled) {
          background-color: var(--pub-navy-dark);
          transform: translateY(-1px);
        }

        .login-submit-pill.is-ready {
          background-color: var(--pub-coral);
          color: #FFFFFF;
          box-shadow: 0 8px 22px -6px rgba(201, 75, 60, 0.48);
        }

        .login-submit-pill.is-ready:hover:not(:disabled) {
          background-color: var(--pub-coral-dark);
          transform: translateY(-1px);
        }

        .login-submit-pill:active:not(:disabled) {
          transform: scale(0.985);
        }

        .login-submit-pill:disabled {
          opacity: 0.7;
          cursor: wait;
        }

        .login-quick-toggle {
          background: none;
          border: none;
          color: var(--pub-muted);
          font-family: var(--font-sans);
          font-size: 0.8rem;
          font-weight: 600;
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
          cursor: pointer;
          padding: 0.35rem 0.65rem;
          border-radius: 999px;
          transition: color 0.15s ease, background-color 0.15s ease;
        }

        .login-quick-toggle:hover {
          color: var(--pub-ink);
          background-color: var(--pub-canvas);
        }

        .login-quick-drawer {
          margin-top: 0.65rem;
          padding: 0.9rem;
          border-radius: 14px;
          background-color: var(--pub-canvas);
          border: 1px solid var(--pub-line);
          text-align: left;
          animation: fadeIn 0.22s ease;
        }

        .login-quick-group-label {
          font-family: var(--font-mono);
          font-size: 0.66rem;
          font-weight: 700;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          color: var(--pub-muted);
          margin-bottom: 0.35rem;
        }

        .login-quick-grid-2 {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 0.38rem;
        }

        .login-quick-btn {
          padding: 0.42rem 0.55rem;
          border-radius: 8px;
          border: 1px solid var(--pub-line);
          background-color: #FFFFFF;
          color: var(--pub-ink);
          font-family: var(--font-sans);
          font-size: 0.74rem;
          font-weight: 600;
          cursor: pointer;
          text-align: left;
          transition: border-color 0.15s ease, color 0.15s ease, background-color 0.15s ease;
        }

        .login-quick-btn:hover {
          border-color: var(--pub-coral);
          color: var(--pub-coral);
          background-color: #FFF9F8;
        }

        .login-right-pane {
          position: relative;
          min-height: 540px;
          border-radius: 24px;
          overflow: hidden;
          border: 1px solid rgba(23, 42, 70, 0.14);
          box-shadow: 0 20px 44px -14px rgba(15, 29, 51, 0.26);
        }

        /* Tablet Portrait & Smartphone (<= 899px) */
        @media (max-width: 899px) {
          .login-page-stage {
            align-items: flex-start;
            min-height: auto;
            padding: 1rem 0 2.25rem;
          }

          .login-split-root {
            grid-template-columns: 1fr;
            gap: 1.25rem;
          }

          .login-left-pane {
            padding: 1.75rem 1.25rem;
            border-radius: 20px;
          }

          .login-right-pane {
            min-height: 300px;
            height: 300px;
            border-radius: 20px;
          }
        }

        @media (max-height: 500px) and (orientation: landscape) {
          .login-page-stage {
            padding: 0.75rem 0 1.5rem;
          }
          .login-split-root {
            grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
            gap: 1rem;
          }
          .login-left-pane {
            padding: 1.25rem;
          }
          .login-right-pane {
            min-height: 360px;
            height: auto;
          }
        }
      `}</style>
    </section>
  );
}
