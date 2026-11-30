import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Download, ExternalLink, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import { SkeletonBox } from './Skeleton';

function detectFileKind(fileName = '', fileUrl = '') {
  const clean = `${String(fileName || '')} ${String(fileUrl || '').split('?')[0]}`.toLowerCase();
  if (/\.(jpg|jpeg|png|webp|gif|bmp)(\s|$)/.test(clean)) return 'image';
  if (/\.pdf(\s|$)/.test(clean)) return 'pdf';
  if (/\.(docx?|xlsx?|pptx?)(\s|$)/.test(clean)) return 'office';
  return 'other';
}

export default function DocumentPreviewModal({ doc, onClose }) {
  const [viewerMode, setViewerMode] = useState('primary'); // 'primary' | 'google'
  const [frameLoading, setFrameLoading] = useState(true);
  const [imgZoom, setImgZoom] = useState(1);

  const fileUrl = doc?.fileUrl || '';
  const fileName = doc?.fileName || doc?.title || 'Dokumen';
  const title = doc?.title || fileName;
  const fileSize = doc?.fileSize || '';
  const kind = detectFileKind(fileName, fileUrl);

  useEffect(() => {
    setViewerMode('primary');
    setFrameLoading(true);
    setImgZoom(1);
  }, [fileUrl]);

  useEffect(() => {
    if (!doc) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose && onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [doc, onClose]);

  if (!doc || !fileUrl) return null;

  const isPublicHttpUrl = /^https?:\/\//i.test(fileUrl) && !/localhost|127\.0\.0\.1/i.test(fileUrl);

  let iframeSrc = '';
  if (kind === 'pdf') {
    iframeSrc =
      viewerMode === 'google' && isPublicHttpUrl
        ? `https://docs.google.com/gview?url=${encodeURIComponent(fileUrl)}&embedded=true`
        : `${fileUrl}#toolbar=1&view=FitH`;
  } else if (kind === 'office' || kind === 'other') {
    if (isPublicHttpUrl) {
      iframeSrc =
        viewerMode === 'google'
          ? `https://docs.google.com/gview?url=${encodeURIComponent(fileUrl)}&embedded=true`
          : `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(fileUrl)}`;
    }
  }

  const modalNode = (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 200000,
        backgroundColor: 'rgba(15, 23, 42, 0.72)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '0.85rem',
        fontFamily: 'var(--font-sans)',
      }}
    >
      <div
        className="kompas-modal-box"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '980px',
          height: 'min(92dvh, 860px)',
          backgroundColor: '#FFFFFF',
          borderRadius: '14px',
          border: '1px solid #E2E8F0',
          boxShadow: '0 28px 70px rgba(15, 23, 42, 0.4)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Header Bar */}
        <div
          style={{
            padding: '0.7rem 0.95rem',
            borderBottom: '1px solid #E2E8F0',
            backgroundColor: '#F8FAFC',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.55rem',
            flexShrink: 0,
          }}
        >
          <div style={{ minWidth: 0, flex: '1 1 180px' }}>
            <div
              style={{
                fontSize: '0.92rem',
                fontWeight: 800,
                color: '#0F172A',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {title}
            </div>
            <div style={{ fontSize: '0.73rem', color: '#64748B', marginTop: '0.1rem' }}>
              {fileName}
              {fileSize ? ` · ${fileSize}` : ''}
              {kind === 'office'
                ? viewerMode === 'google'
                  ? ' · Pratinjau Google Viewer'
                  : ' · Pratinjau Office Online'
                : kind === 'pdf'
                ? ' · Pratinjau PDF'
                : kind === 'image'
                ? ' · Pratinjau Gambar'
                : ''}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
            {/* Kontrol Zoom khusus Gambar */}
            {kind === 'image' && (
              <>
                <button
                  type="button"
                  onClick={() => setImgZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
                  title="Perkecil"
                  style={{
                    padding: '0.38rem 0.5rem',
                    borderRadius: '8px',
                    border: '1px solid #CBD5E1',
                    backgroundColor: '#FFFFFF',
                    color: '#334155',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                  }}
                >
                  <ZoomOut size={14} />
                </button>
                <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#334155', minWidth: '38px', textAlign: 'center' }}>
                  {Math.round(imgZoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setImgZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}
                  title="Perbesar"
                  style={{
                    padding: '0.38rem 0.5rem',
                    borderRadius: '8px',
                    border: '1px solid #CBD5E1',
                    backgroundColor: '#FFFFFF',
                    color: '#334155',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                  }}
                >
                  <ZoomIn size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => setImgZoom(1)}
                  title="Reset Zoom"
                  style={{
                    padding: '0.38rem 0.5rem',
                    borderRadius: '8px',
                    border: '1px solid #CBD5E1',
                    backgroundColor: '#FFFFFF',
                    color: '#334155',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                  }}
                >
                  <RotateCcw size={13} />
                </button>
              </>
            )}

            {/* Toggle Viewer Cadangan untuk Office / PDF */}
            {(kind === 'office' || kind === 'pdf') && isPublicHttpUrl && (
              <button
                type="button"
                onClick={() => {
                  setFrameLoading(true);
                  setViewerMode((prev) => (prev === 'primary' ? 'google' : 'primary'));
                }}
                style={{
                  padding: '0.4rem 0.72rem',
                  borderRadius: '8px',
                  border: '1px solid #CBD5E1',
                  backgroundColor: '#FFFFFF',
                  color: '#334155',
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
                title="Ganti mesin penampil jika pratinjau terasa lambat atau kosong"
              >
                {viewerMode === 'primary'
                  ? 'Mode Google Viewer'
                  : kind === 'office'
                  ? 'Mode Office Viewer'
                  : 'Mode PDF Browser'}
              </button>
            )}

            {/* Tab Baru untuk PDF/Gambar */}
            {(kind === 'pdf' || kind === 'image') && (
              <a
                href={fileUrl}
                target="_blank"
                rel="noreferrer"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                  padding: '0.4rem 0.72rem',
                  borderRadius: '8px',
                  border: '1px solid #CBD5E1',
                  backgroundColor: '#FFFFFF',
                  color: '#334155',
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  textDecoration: 'none',
                }}
              >
                <ExternalLink size={13} />
                <span>Tab Baru</span>
              </a>
            )}

            {/* Unduh File Asli */}
            <a
              href={fileUrl}
              target="_blank"
              rel="noreferrer"
              download={fileName}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem',
                padding: '0.4rem 0.75rem',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                backgroundColor: '#FFFFFF',
                color: '#0F172A',
                fontSize: '0.74rem',
                fontWeight: 700,
                textDecoration: 'none',
              }}
            >
              <Download size={13} />
              <span>Unduh</span>
            </a>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau"
              style={{
                padding: '0.38rem',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                backgroundColor: '#FFFFFF',
                color: '#0F172A',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
              }}
            >
              <X size={17} />
            </button>
          </div>
        </div>

        {/* Viewer Canvas */}
        <div
          style={{
            flex: 1,
            position: 'relative',
            backgroundColor: '#1E293B',
            overflow: kind === 'image' ? 'auto' : 'hidden',
            display: 'flex',
            alignItems: kind === 'image' ? 'center' : 'stretch',
            justifyContent: kind === 'image' ? 'center' : 'stretch',
          }}
        >
          {kind === 'image' ? (
            <div style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'center', minWidth: '100%', minHeight: '100%' }}>
              <img
                src={fileUrl}
                alt={fileName}
                onLoad={() => setFrameLoading(false)}
                style={{
                  maxWidth: imgZoom === 1 ? '100%' : 'none',
                  maxHeight: imgZoom === 1 ? '100%' : 'none',
                  width: imgZoom === 1 ? 'auto' : `${Math.round(imgZoom * 100)}%`,
                  borderRadius: '8px',
                  backgroundColor: '#FFFFFF',
                  boxShadow: '0 10px 30px rgba(0,0,0,0.35)',
                  transition: 'width 0.15s ease',
                }}
              />
            </div>
          ) : iframeSrc ? (
            <>
              {frameLoading && (
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    backgroundColor: '#F8FAFC',
                    padding: '2rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.85rem',
                    zIndex: 2,
                  }}
                >
                  <SkeletonBox width="220px" height="20px" />
                  <SkeletonBox width="100%" height="24px" />
                  <SkeletonBox width="100%" height="100%" radius="12px" />
                </div>
              )}
              <iframe
                key={iframeSrc}
                src={iframeSrc}
                title={title}
                onLoad={() => setFrameLoading(false)}
                style={{
                  width: '100%',
                  height: '100%',
                  border: 'none',
                  backgroundColor: '#FFFFFF',
                }}
              />
            </>
          ) : (
            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '2rem',
                backgroundColor: '#F8FAFC',
                color: '#475569',
                textAlign: 'center',
                gap: '0.75rem',
              }}
            >
              <div style={{ fontWeight: 800, color: '#0F172A' }}>
                Pratinjau langsung tidak tersedia untuk format ini.
              </div>
              <a
                href={fileUrl}
                target="_blank"
                rel="noreferrer"
                download={fileName}
                style={{
                  padding: '0.55rem 1.1rem',
                  borderRadius: '9px',
                  backgroundColor: '#C94B3C',
                  color: '#FFFFFF',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  textDecoration: 'none',
                }}
              >
                Unduh File ({fileName})
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modalNode, document.body);
  }
  return modalNode;
}

