import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

/**
 * Menampilkan teks Ringkasan AI dengan mode ringkas (3 baris) dan tombol "Baca selengkapnya"
 * agar daftar evaluasi dari banyak juri tetap rapi dan mudah dipindai.
 */
export default function ExpandableAiSummary({
  text,
  title = 'Ringkasan AI',
  compact = false,
}) {
  const [expanded, setExpanded] = useState(false);

  if (!text || !String(text).trim()) return null;

  const trimmed = String(text).trim();
  const nonEmptyLines = trimmed.split(/\r?\n/).filter((line) => line.trim().length > 0);
  const isCollapsible = nonEmptyLines.length > 3 || trimmed.length > 220;
  const shouldClamp = isCollapsible && !expanded;

  return (
    <div
      style={{
        backgroundColor: '#FFFFFF',
        border: '1px solid #F1F5F9',
        borderRadius: compact ? '9px' : '10px',
        padding: compact ? '0.75rem 0.9rem' : '0.85rem 1rem',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.5rem',
          marginBottom: '0.35rem',
        }}
      >
        <span
          style={{
            fontSize: '0.7rem',
            fontWeight: 800,
            color: '#64748B',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
          }}
        >
          {title}
        </span>
        {isCollapsible && !expanded && nonEmptyLines.length > 1 && (
          <span
            style={{
              fontSize: '0.68rem',
              fontWeight: 600,
              color: '#94A3B8',
            }}
          >
            {nonEmptyLines.length} poin evaluasi
          </span>
        )}
      </div>

      <div
        style={{
          fontSize: compact ? '0.84rem' : '0.86rem',
          lineHeight: compact ? 1.6 : 1.65,
          color: '#1E293B',
          whiteSpace: 'pre-line',
          ...(shouldClamp
            ? {
                display: '-webkit-box',
                WebkitLineClamp: 3,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
              }
            : {}),
        }}
      >
        {trimmed}
      </div>

      {isCollapsible && (
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          style={{
            marginTop: '0.5rem',
            padding: 0,
            border: 'none',
            background: 'transparent',
            color: '#C94B3C',
            fontSize: '0.76rem',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.25rem',
          }}
        >
          <span>{expanded ? 'Tampilkan lebih ringkas' : 'Baca selengkapnya'}</span>
          {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
      )}
    </div>
  );
}

