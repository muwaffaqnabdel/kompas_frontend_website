import React, { useState, useEffect, useRef } from 'react';
import { Calendar, ChevronDown, Check, MapPin, Loader2, Search } from 'lucide-react';

const STATUS_BADGE_MAP = {
  REGISTRATION_OPEN: { label: 'Dibuka', bg: '#ECFDF5', color: '#047857' },
  RUNNING: { label: 'Berlangsung', bg: '#FEF3C7', color: '#B45309' },
  TECHNICAL_MEETING: { label: 'Tech. Meeting', bg: '#EFF6FF', color: '#1D4ED8' },
  SCORING_REVIEW: { label: 'Rekap Nilai', bg: '#F5F3FF', color: '#6D28D9' },
  PUBLISHED: { label: 'Selesai', bg: '#F1F5F9', color: '#475569' },
};

function formatShortDate(val) {
  if (!val) return '';
  try {
    return new Date(val).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

export default function JudgeEventSelector({
  events = [],
  loading = false,
  value = '',
  onChange,
  compact = false,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const handleOutside = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const selectedEvent = events.find((ev) => ev.id === value || ev.slug === value) || events[0] || null;

  const filtered = query.trim()
    ? events.filter((ev) => {
        const q = query.trim().toLowerCase();
        return (
          String(ev.name || '').toLowerCase().includes(q) ||
          String(ev.location || '').toLowerCase().includes(q)
        );
      })
    : events;

  return (
    <div ref={rootRef} style={{ position: 'relative', width: '100%' }}>
      <button
        type="button"
        onClick={() => !loading && events.length > 0 && setOpen((v) => !v)}
        disabled={loading}
        aria-haspopup="listbox"
        aria-expanded={open}
        style={{
          width: '100%',
          minHeight: compact ? '44px' : '50px',
          padding: compact ? '0.5rem 0.85rem' : '0.55rem 0.95rem',
          borderRadius: compact ? '10px' : '14px',
          border: open ? '1.5px solid var(--pub-coral, #C94B3C)' : '1px solid var(--pub-line, #E2E8F0)',
          backgroundColor: '#FFFFFF',
          color: 'var(--pub-ink, #0F172A)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.65rem',
          cursor: loading ? 'wait' : events.length > 0 ? 'pointer' : 'default',
          textAlign: 'left',
          boxShadow: open ? '0 0 0 3px rgba(201, 75, 60, 0.1)' : 'none',
          transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', minWidth: 0, flex: 1 }}>
          <div
            style={{
              width: '30px',
              height: '30px',
              borderRadius: '8px',
              backgroundColor: '#FFF1F0',
              color: '#C94B3C',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            {loading ? <Loader2 size={15} className="spin" /> : <Calendar size={15} />}
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div
              style={{
                fontSize: '0.86rem',
                fontWeight: 700,
                color: selectedEvent ? '#0F172A' : '#64748B',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {loading
                ? 'Memuat daftar event...'
                : selectedEvent
                ? selectedEvent.name
                : 'Belum ada event tersedia'}
            </div>
            {selectedEvent && (
              <div
                style={{
                  fontSize: '0.7rem',
                  color: '#64748B',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  marginTop: '0.08rem',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {selectedEvent.location && <span>{selectedEvent.location}</span>}
                {selectedEvent.location && selectedEvent.eventDate && <span>·</span>}
                {selectedEvent.eventDate && <span>{formatShortDate(selectedEvent.eventDate)}</span>}
              </div>
            )}
          </div>
        </div>

        <ChevronDown
          size={16}
          color="#64748B"
          style={{
            flexShrink: 0,
            transform: open ? 'rotate(180deg)' : 'none',
            transition: 'transform 0.18s ease',
          }}
        />
      </button>

      {open && events.length > 0 && (
        <div
          role="listbox"
          style={{
            position: 'absolute',
            top: 'calc(100% + 6px)',
            left: 0,
            right: 0,
            zIndex: 50,
            backgroundColor: '#FFFFFF',
            borderRadius: '14px',
            border: '1px solid #E2E8F0',
            boxShadow: '0 16px 36px -8px rgba(15, 23, 42, 0.2)',
            overflow: 'hidden',
          }}
        >
          {events.length > 4 && (
            <div style={{ padding: '0.55rem 0.65rem', borderBottom: '1px solid #F1F5F9', backgroundColor: '#F8FAFC' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E2E8F0',
                  borderRadius: '8px',
                  padding: '0.35rem 0.6rem',
                }}
              >
                <Search size={13} color="#94A3B8" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Cari nama event atau kota..."
                  style={{
                    border: 'none',
                    outline: 'none',
                    width: '100%',
                    fontSize: '0.78rem',
                    color: '#0F172A',
                  }}
                />
              </div>
            </div>
          )}

          <div style={{ maxHeight: '240px', overflowY: 'auto', padding: '0.35rem' }}>
            {filtered.length === 0 ? (
              <div style={{ padding: '0.9rem', textAlign: 'center', fontSize: '0.78rem', color: '#64748B' }}>
                Event tidak ditemukan.
              </div>
            ) : (
              filtered.map((ev) => {
                const isSelected = selectedEvent?.id === ev.id;
                const badge = STATUS_BADGE_MAP[ev.status] || {
                  label: ev.status || 'Aktif',
                  bg: '#F1F5F9',
                  color: '#475569',
                };
                return (
                  <button
                    key={ev.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onChange && onChange(ev.id);
                      setOpen(false);
                      setQuery('');
                    }}
                    style={{
                      width: '100%',
                      padding: '0.6rem 0.75rem',
                      borderRadius: '10px',
                      border: 'none',
                      backgroundColor: isSelected ? '#FFF5F4' : 'transparent',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.6rem',
                      cursor: 'pointer',
                      textAlign: 'left',
                      transition: 'background-color 0.12s ease',
                    }}
                  >
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                        <span
                          style={{
                            fontSize: '0.84rem',
                            fontWeight: isSelected ? 800 : 700,
                            color: isSelected ? '#C94B3C' : '#0F172A',
                          }}
                        >
                          {ev.name}
                        </span>
                        <span
                          style={{
                            fontSize: '0.64rem',
                            fontWeight: 700,
                            padding: '0.1rem 0.42rem',
                            borderRadius: '999px',
                            backgroundColor: badge.bg,
                            color: badge.color,
                          }}
                        >
                          {badge.label}
                        </span>
                      </div>
                      {(ev.location || ev.eventDate) && (
                        <div
                          style={{
                            fontSize: '0.71rem',
                            color: '#64748B',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.3rem',
                            marginTop: '0.16rem',
                          }}
                        >
                          {ev.location && (
                            <>
                              <MapPin size={11} />
                              <span>{ev.location}</span>
                            </>
                          )}
                          {ev.location && ev.eventDate && <span>·</span>}
                          {ev.eventDate && <span>{formatShortDate(ev.eventDate)}</span>}
                        </div>
                      )}
                    </div>

                    {isSelected && <Check size={16} color="#C94B3C" style={{ flexShrink: 0 }} />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

