import React, { useState } from 'react';
import { KeyRound, RefreshCw, Copy, Check, Eye, EyeOff, X, AlertCircle } from 'lucide-react';

const TEMP_CHARSET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';

function createClientTempPassword(length = 8) {
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += TEMP_CHARSET[Math.floor(Math.random() * TEMP_CHARSET.length)];
  }
  return out;
}

function ResetPasswordDialogContent({
  title,
  roleBadge,
  targetName,
  targetEmail,
  targetSubtitle,
  onClose,
  onConfirm,
}) {
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);

  const handleGenerateRandom = () => {
    setErrorMsg('');
    setPasswordInput(createClientTempPassword(8));
    setShowPassword(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = passwordInput.trim();
    if (trimmed && trimmed.length < 6) {
      setErrorMsg('Password baru minimal 6 karakter.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    try {
      const resData = await onConfirm(trimmed);
      setResult(resData);
    } catch (err) {
      setErrorMsg(err?.message || 'Gagal mereset password akun.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyCredentials = async () => {
    if (!result) return;
    const text = [
      `Informasi Login KOMPAS (${targetName || result.fullName || roleBadge})`,
      `Email: ${result.email || targetEmail}`,
      `Password Baru: ${result.temporaryPassword}`,
      'Segera masuk dan simpan kredensial ini dengan aman.',
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setErrorMsg('Gagal menyalin ke clipboard browser. Silakan salin manual.');
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9998,
        backgroundColor: 'rgba(15, 23, 42, 0.56)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose?.();
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '470px',
          backgroundColor: '#FFFFFF',
          borderRadius: '18px',
          border: '1px solid #E2E8F0',
          boxShadow: '0 24px 60px rgba(15, 23, 42, 0.25)',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '1.1rem 1.35rem',
            borderBottom: '1px solid #F1F5F9',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: '0.75rem',
          }}
        >
          <div>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                fontSize: '0.7rem',
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                color: '#B45309',
                backgroundColor: '#FEF3C7',
                border: '1px solid #FDE68A',
                borderRadius: '999px',
                padding: '0.18rem 0.6rem',
                marginBottom: '0.4rem',
              }}
            >
              <KeyRound size={12} /> {roleBadge}
            </span>
            <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800, color: '#0F172A' }}>
              {title}
            </h3>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Tutup modal reset password"
            style={{
              background: '#F8FAFC',
              border: '1px solid #E2E8F0',
              borderRadius: '8px',
              width: '32px',
              height: '32px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#64748B',
              cursor: submitting ? 'not-allowed' : 'pointer',
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '1.2rem 1.35rem' }}>
          {/* Target account summary */}
          <div
            style={{
              backgroundColor: '#F8FAFC',
              border: '1px solid #E2E8F0',
              borderRadius: '12px',
              padding: '0.8rem 0.95rem',
              marginBottom: '1rem',
            }}
          >
            <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#0F172A' }}>
              {targetName || '-'}
            </div>
            {targetSubtitle && (
              <div style={{ fontSize: '0.76rem', color: '#475569', marginTop: '0.12rem' }}>
                {targetSubtitle}
              </div>
            )}
            <div
              style={{
                fontSize: '0.78rem',
                fontFamily: 'var(--font-mono)',
                color: '#0F172A',
                marginTop: '0.35rem',
                backgroundColor: '#FFFFFF',
                border: '1px solid #E2E8F0',
                borderRadius: '6px',
                padding: '0.25rem 0.5rem',
                display: 'inline-block',
                wordBreak: 'break-all',
              }}
            >
              {targetEmail || 'Email tidak tersedia'}
            </div>
          </div>

          {errorMsg && (
            <div
              style={{
                backgroundColor: '#FEF2F2',
                border: '1px solid #FECACA',
                color: '#B91C1C',
                padding: '0.65rem 0.85rem',
                borderRadius: '10px',
                fontSize: '0.8rem',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
                marginBottom: '0.95rem',
              }}
            >
              <AlertCircle size={15} style={{ flexShrink: 0 }} />
              <span>{errorMsg}</span>
            </div>
          )}

          {result ? (
            <div>
              <div
                style={{
                  backgroundColor: '#ECFDF5',
                  border: '1px solid #A7F3D0',
                  color: '#065F46',
                  borderRadius: '12px',
                  padding: '0.85rem 1rem',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  marginBottom: '0.95rem',
                }}
              >
                Password akun berhasil diperbarui. Kirimkan kredensial baru di bawah ini kepada pemilik akun:
              </div>

              <div
                style={{
                  border: '1px solid #CBD5E1',
                  borderRadius: '12px',
                  padding: '0.9rem 1rem',
                  backgroundColor: '#FFFFFF',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.65rem',
                  marginBottom: '1.1rem',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>
                    Email Login
                  </div>
                  <div
                    style={{
                      fontSize: '0.88rem',
                      fontWeight: 700,
                      color: '#0F172A',
                      fontFamily: 'var(--font-mono)',
                      marginTop: '0.15rem',
                      wordBreak: 'break-all',
                    }}
                  >
                    {result.email || targetEmail}
                  </div>
                </div>

                <div style={{ borderTop: '1px dashed #E2E8F0', paddingTop: '0.6rem' }}>
                  <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>
                    Password Baru
                  </div>
                  <div
                    style={{
                      fontSize: '1.05rem',
                      fontWeight: 800,
                      color: '#0F172A',
                      fontFamily: 'var(--font-mono)',
                      letterSpacing: '0.04em',
                      marginTop: '0.18rem',
                      backgroundColor: '#FEF3C7',
                      border: '1px solid #FDE68A',
                      borderRadius: '8px',
                      padding: '0.4rem 0.65rem',
                      display: 'inline-block',
                    }}
                  >
                    {result.temporaryPassword}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={handleCopyCredentials}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    padding: '0.55rem 0.95rem',
                    borderRadius: '9px',
                    border: copied ? '1px solid #A7F3D0' : '1px solid #CBD5E1',
                    backgroundColor: copied ? '#ECFDF5' : '#FFFFFF',
                    color: copied ? '#047857' : '#0F172A',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {copied ? <Check size={15} /> : <Copy size={15} />}
                  {copied ? 'Info Login Tersalin' : 'Salin Email & Password'}
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className="pub-btn-coral"
                  style={{
                    padding: '0.55rem 1.2rem',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Selesai
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom: '0.95rem' }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '0.35rem',
                    gap: '0.5rem',
                  }}
                >
                  <label
                    htmlFor="reset-password-input"
                    style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}
                  >
                    Password Baru
                  </label>
                  <button
                    type="button"
                    onClick={handleGenerateRandom}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.3rem',
                      background: '#F8FAFC',
                      border: '1px solid #CBD5E1',
                      borderRadius: '7px',
                      padding: '0.24rem 0.55rem',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      color: '#0F172A',
                      cursor: 'pointer',
                    }}
                  >
                    <RefreshCw size={12} /> Buat Password Acak
                  </button>
                </div>

                <div style={{ position: 'relative' }}>
                  <input
                    id="reset-password-input"
                    type={showPassword ? 'text' : 'password'}
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="Kosongkan untuk acak otomatis, atau isi min. 6 karakter"
                    style={{
                      width: '100%',
                      padding: '0.62rem 2.5rem 0.62rem 0.8rem',
                      borderRadius: '10px',
                      border: '1px solid #CBD5E1',
                      fontSize: '0.86rem',
                      fontFamily: showPassword ? 'var(--font-mono)' : 'inherit',
                      boxSizing: 'border-box',
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                    style={{
                      position: 'absolute',
                      right: '0.55rem',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      color: '#64748B',
                      cursor: 'pointer',
                      padding: '0.2rem',
                      display: 'inline-flex',
                    }}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                <div style={{ fontSize: '0.73rem', color: '#64748B', marginTop: '0.4rem', lineHeight: 1.45 }}>
                  Jika dibiarkan kosong, sistem akan membuatkan password sementara 8 karakter secara otomatis dan menampilkannya agar mudah disalin.
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1.15rem' }}>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={onClose}
                  style={{
                    padding: '0.52rem 0.95rem',
                    borderRadius: '9px',
                    border: '1px solid #CBD5E1',
                    backgroundColor: '#FFFFFF',
                    color: '#475569',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    cursor: submitting ? 'not-allowed' : 'pointer',
                  }}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="pub-btn-coral"
                  style={{
                    padding: '0.52rem 1.15rem',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    cursor: submitting ? 'not-allowed' : 'pointer',
                    opacity: submitting ? 0.7 : 1,
                  }}
                >
                  {submitting ? 'Menyimpan...' : 'Simpan Password Baru'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordModal({
  open,
  title = 'Reset Password Akun',
  roleBadge = 'Akun Login',
  targetName = '',
  targetEmail = '',
  targetSubtitle = '',
  onClose,
  onConfirm,
}) {
  if (!open) return null;

  return (
    <ResetPasswordDialogContent
      key={`${targetEmail}-${targetName}`}
      title={title}
      roleBadge={roleBadge}
      targetName={targetName}
      targetEmail={targetEmail}
      targetSubtitle={targetSubtitle}
      onClose={onClose}
      onConfirm={onConfirm}
    />
  );
}
