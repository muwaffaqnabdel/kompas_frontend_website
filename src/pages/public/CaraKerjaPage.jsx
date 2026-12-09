import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

// ---------------------------------------------------------------------------
// 15 TITIK FORMASI PASKIBRA (3 SHAF x 5 BANJAR)
// Koordinat tersebar sesuai denah SS #1 -> menyatu menjadi grid 3x5 sesuai SS #2
// Index 2 = baris depan paling tengah (Row 0, Col 2) -> titik fokus utama!
// ---------------------------------------------------------------------------
const FORMATION_DOTS = [
  // Row 0 (Shaf Depan — 5 titik)
  { id: 0, sx: -1.48, sy: -1.12, gx: -2, gy: -1, driftPhase: 0.4 },
  { id: 1, sx: -0.62, sy: -1.06, gx: -1, gy: -1, driftPhase: 1.7 },
  { id: 2, sx: -0.06, sy: -1.10, gx: 0, gy: -1, driftPhase: 2.9, isFocal: true }, // Titik tengah paling depan
  { id: 3, sx: 0.72, sy: -1.08, gx: 1, gy: -1, driftPhase: 4.1 },
  { id: 4, sx: 2.04, sy: -1.06, gx: 2, gy: -1, driftPhase: 5.3 },

  // Row 1 (Shaf Tengah — 5 titik)
  { id: 5, sx: -2.22, sy: 0.02, gx: -2, gy: 0, driftPhase: 1.1 },
  { id: 6, sx: -0.06, sy: 0.04, gx: -1, gy: 0, driftPhase: 2.4 },
  { id: 7, sx: 0.46, sy: -0.01, gx: 0, gy: 0, driftPhase: 3.6 },
  { id: 8, sx: 1.52, sy: 0.05, gx: 1, gy: 0, driftPhase: 4.8 },
  { id: 9, sx: 2.04, sy: 0.01, gx: 2, gy: 0, driftPhase: 0.9 },

  // Row 2 (Shaf Belakang — 5 titik)
  { id: 10, sx: -1.70, sy: 1.12, gx: -2, gy: 1, driftPhase: 2.1 },
  { id: 11, sx: -1.16, sy: 1.10, gx: -1, gy: 1, driftPhase: 3.3 },
  { id: 12, sx: -0.34, sy: 1.15, gx: 0, gy: 1, driftPhase: 4.5 },
  { id: 13, sx: 0.46, sy: 1.09, gx: 1, gy: 1, driftPhase: 5.7 },
  { id: 14, sx: 1.24, sy: 1.13, gx: 2, gy: 1, driftPhase: 1.5 },
];

// ---------------------------------------------------------------------------
// 5 TAHAP CARA KERJA KOMPAS (MUNCUL BERURUTAN DARI TITIK TENGAH DEPAN)
// ---------------------------------------------------------------------------
const WORKFLOW_STEPS = [
  {
    stepNum: '1/5',
    phase: 'PRA-EVENT · REGISTRASI',
    title: 'Menyiapkan event dan pendaftaran kontingen dalam satu pintu.',
    desc: 'Penyelenggara menetapkan kategori, kuota, dan dokumen Juknis resmi. Sekolah melengkapi Profil Kontingen sekali saja lalu mendaftar dan mengunggah berkas digital tanpa berpindah-pindah grup.',
  },
  {
    stepNum: '2/5',
    phase: 'PERSIAPAN · TECHNICAL MEETING',
    title: 'Verifikasi berkas transparan dan penguncian aturan sebelum Hari H.',
    desc: 'Admin Panitia memeriksa kelengkapan setiap pasukan secara terstruktur, menetapkan nomor urut tampil saat Technical Meeting, lalu mengunci kriteria penilaian serta alur pos agar adil bagi semua tim.',
  },
  {
    stepNum: '3/5',
    phase: 'HARI H · ALUR LAPANGAN',
    title: 'Sirkulasi pasukan tertib melewati 4 Pos Persiapan tanpa bentrok.',
    desc: 'Setiap pasukan bergerak teratur dari pemeriksaan dokumen, sesi foto resmi, area pemanasan, hingga arena tampil. Satu tim per pos memastikan lapangan tenang dan jadwal berjalan tepat waktu.',
  },
  {
    stepNum: '4/5',
    phase: 'PENJURIAN · DIGITAL & AI',
    title: 'Dewan Juri fokus menilai lewat layar sentuh dan evaluasi suara AI.',
    desc: 'Nilai tiap aba-aba dimasukkan langsung melalui tablet atau smartphone di tepi lapangan, sementara catatan suara juri otomatis dirapikan AI menjadi evaluasi tertulis yang jelas dan edukatif.',
  },
  {
    stepNum: '5/5',
    phase: 'PASCA-EVENT · PUBLIKASI',
    title: 'Rekapitulasi otomatis dan publikasi klasemen resmi tanpa salah hitung.',
    desc: 'Seluruh skor juri dan penalti terhitung otomatis oleh sistem. Panitia memublikasikan klasemen akhir secara terbuka dan setiap kontingen langsung menerima lembar evaluasi untuk pembinaan.',
  },
];

const NAV_CHAPTERS = [
  { label: 'Pembuka', targetP: 0.2 },
  { label: 'Latar', targetP: 1.45 },
  { label: 'Terpisah', targetP: 2.5 },
  { label: 'Kesatuan', targetP: 3.72 },
  { label: '1/5', targetP: 4.72 },
  { label: '2/5', targetP: 5.55 },
  { label: '3/5', targetP: 6.55 },
  { label: '4/5', targetP: 7.55 },
  { label: '5/5', targetP: 8.6 },
];

const TOTAL_BEATS = 9;

// Math helpers
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOutCubic = (t) => 1 - Math.pow(1 - clamp01(t), 3);
const easeInOutCubic = (t) => {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

// Envelope opacity helper (fade in -> hold -> fade out)
function beatOpacity(p, fadeInStart, fadeInEnd, fadeOutStart, fadeOutEnd) {
  if (p < fadeInStart || p > fadeOutEnd) return 0;
  if (p < fadeInEnd) return easeOutCubic((p - fadeInStart) / (fadeInEnd - fadeInStart));
  if (p > fadeOutStart) return 1 - easeOutCubic((p - fadeOutStart) / (fadeOutEnd - fadeOutStart));
  return 1;
}

export default function CaraKerjaPage() {
  const trackRef = useRef(null);
  const [smoothP, setSmoothP] = useState(0);
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));

  const targetPRef = useRef(0);
  const currentPRef = useRef(0);

  // Pantau ukuran layar agar jarak 15 titik selalu proporsional (HP/Tablet/Desktop)
  useEffect(() => {
    const onResize = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Scroll-driven damped RAF loop (silky inertia seperti Savor / Apple)
  useEffect(() => {
    let rafId = null;
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const computeTargetP = () => {
      const track = trackRef.current;
      if (!track) return 0;
      const rect = track.getBoundingClientRect();
      const navHeight = 76;
      const stageHeight = Math.max(320, window.innerHeight - navHeight);
      const scrollable = Math.max(1, track.offsetHeight - stageHeight);
      const scrolled = Math.max(0, navHeight - rect.top);
      return clamp01(scrolled / scrollable) * TOTAL_BEATS;
    };

    const onScroll = () => {
      targetPRef.current = computeTargetP();
    };

    targetPRef.current = computeTargetP();
    currentPRef.current = targetPRef.current;
    setSmoothP(targetPRef.current);

    const tick = () => {
      const target = targetPRef.current;
      const curr = currentPRef.current;
      const diff = target - curr;

      if (reducedMotion || Math.abs(diff) < 0.0008) {
        if (curr !== target) {
          currentPRef.current = target;
          setSmoothP(target);
        }
      } else {
        const next = curr + diff * 0.14;
        currentPRef.current = next;
        setSmoothP(next);
      }
      rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  // Klik chapter di sisi kanan/bawah untuk loncat halus ke tahap tertentu
  const jumpToBeat = useCallback((targetBeat) => {
    const track = trackRef.current;
    if (!track) return;
    const navHeight = 76;
    const stageHeight = Math.max(320, window.innerHeight - navHeight);
    const scrollable = Math.max(1, track.offsetHeight - stageHeight);
    const trackTop = track.getBoundingClientRect().top + window.scrollY;
    const destY = trackTop - navHeight + (targetBeat / TOTAL_BEATS) * scrollable;
    window.scrollTo({ top: Math.max(0, destY), behavior: 'smooth' });
  }, []);

  const p = smoothP;

  // Responsive formation spacing (menyesuaikan HP Portrait, HP Landscape, Tablet, Desktop)
  const isCompactPhone = viewport.w < 540;
  const isShortLandscape = viewport.h < 520;
  const colGap = isCompactPhone
    ? Math.max(46, Math.min(64, (viewport.w - 72) / 4.8))
    : Math.max(66, Math.min(104, viewport.w * 0.082));
  const rowGap = isShortLandscape
    ? Math.max(36, viewport.h * 0.12)
    : isCompactPhone
      ? Math.max(46, Math.min(60, viewport.h * 0.08))
      : Math.max(54, Math.min(78, viewport.h * 0.095));

  // Posisi vertikal titik fokus paling depan saat menjadi anchor di atas bracket ( ... )
  const stageH = Math.max(360, viewport.h - 76);
  const focalAnchorY = isShortLandscape
    ? -Math.min(130, stageH * 0.34)
    : -Math.min(205, stageH * 0.31);

  // -------------------------------------------------------------------------
  // KOREOGRAFI TIAP BEAT (0 -> 9)
  // -------------------------------------------------------------------------
  // Beat 0: Chapter Title ("I — Cara Kerja")
  const introOpacity = beatOpacity(p, -0.5, 0.0, 0.62, 0.96);
  const introY = p > 0.62 ? -easeOutCubic((p - 0.62) / 0.36) * 34 : 0;

  // Beat 1: Vertical hairline + Opening poetic statement
  const introLineGrow = easeOutCubic(clamp01((p - 0.85) / 0.35));
  const introLineRetract = easeOutCubic(clamp01((p - 1.78) / 0.25));
  const introLineScaleY = Math.max(0, introLineGrow * (1 - introLineRetract));
  const statementOpacity = beatOpacity(p, 1.02, 1.32, 1.74, 2.02);
  const statementY =
    p < 1.32
      ? (1 - easeOutCubic((p - 1.02) / 0.3)) * 22
      : p > 1.74
        ? -easeOutCubic((p - 1.74) / 0.28) * 18
        : 0;

  // Beat 2 & 3: 15 Paskibra Formation Dots
  const dotsEnterT = clamp01((p - 1.98) / 0.38);
  const scatterCaptionOpacity = beatOpacity(p, 2.04, 2.34, 2.84, 3.10);
  const convergeT = easeInOutCubic(clamp01((p - 2.98) / 0.58));
  const uniteCaptionOpacity = beatOpacity(p, 3.14, 3.44, 3.92, 4.16);
  const gridLinesOpacity =
    easeOutCubic(clamp01((convergeT - 0.68) / 0.32)) *
    (1 - easeOutCubic(clamp01((p - 3.96) / 0.22)));

  // Beat 4+: Focus on Front-Center Dot (index 2) -> vertical stem -> curved arcs -> 5 steps
  const focusT = easeInOutCubic(clamp01((p - 4.02) / 0.42));
  const nonFocalFade = 1 - easeOutCubic(clamp01((p - 3.98) / 0.28));
  const focalStemT = easeOutCubic(clamp01((p - 4.26) / 0.28));
  const bracketOpenT = easeOutCubic(clamp01((p - 4.38) / 0.34));

  // Hitung langkah aktif Cara Kerja (0..4 untuk p = 4.0..9.0)
  const activeNavIdx = Math.min(
    NAV_CHAPTERS.length - 1,
    Math.max(0, Math.floor(p + 0.08))
  );

  // Soft ambient parallax shift untuk latar fluid navy
  const bgShiftY = -p * 12;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', backgroundColor: 'var(--pub-canvas)' }}>
      {/* ================================================================= */}
      {/* 1. CINEMATIC SCROLLYTELLING TRACK (9 BEATS)                       */}
      {/* ================================================================= */}
      <section ref={trackRef} className="ck-story-track" aria-label="Alur Interaktif Cara Kerja KOMPAS">
        <div className="ck-story-stage">
          {/* Atmospheric Fluid Deep Navy Background (selaras video & Navy KOMPAS) */}
          <div className="ck-bg-atmosphere" aria-hidden="true">
            <div
              className="ck-bg-silk ck-bg-silk-1"
              style={{ transform: `translate3d(0, ${bgShiftY}px, 0) scale(${1 + p * 0.015})` }}
            />
            <div
              className="ck-bg-silk ck-bg-silk-2"
              style={{ transform: `translate3d(0, ${-bgShiftY * 0.7}px, 0)` }}
            />
            <div className="ck-bg-vignette" />
          </div>

          {/* --------------------------------------------------------------- */}
          {/* BEAT 0: CHAPTER TITLE ("I — Cara Kerja")                        */}
          {/* --------------------------------------------------------------- */}
          {introOpacity > 0.005 && (
            <div
              className="ck-layer ck-center-col"
              style={{
                opacity: introOpacity,
                transform: `translate3d(0, ${introY}px, 0)`,
                pointerEvents: introOpacity > 0.5 ? 'auto' : 'none',
              }}
            >
              <div className="ck-chapter-lockup">
                <div className="ck-chapter-side-label">
                  <span>ALUR</span>
                  <span>RESMI</span>
                  <span>KOMPETISI</span>
                  <span>KOMPAS</span>
                </div>
                <div className="ck-chapter-roman">I</div>
              </div>

              <h1 className="ck-chapter-title">Cara Kerja</h1>

              <div
                className="ck-scroll-cue"
                style={{ opacity: clamp01(1 - p / 0.45) }}
              >
                <span className="ck-scroll-cue-text">Gulir perlahan ke bawah</span>
                <span className="ck-scroll-cue-line" />
              </div>
            </div>
          )}

          {/* --------------------------------------------------------------- */}
          {/* BEAT 1: TOP HAIRLINE + EDITORIAL STATEMENT                      */}
          {/* --------------------------------------------------------------- */}
          {introLineScaleY > 0.005 && (
            <div
              className="ck-top-hairline"
              style={{
                transform: `translateX(-50%) scaleY(${introLineScaleY})`,
              }}
              aria-hidden="true"
            />
          )}

          {statementOpacity > 0.005 && (
            <div
              className="ck-layer ck-center-col"
              style={{
                opacity: statementOpacity,
                transform: `translate3d(0, ${statementY}px, 0)`,
                padding: '0 1.5rem',
              }}
            >
              <p className="ck-editorial-statement">
                Setiap kompetisi Paskibra berawal dari banyak proses yang selama ini berjalan terpisah—pendaftaran, verifikasi berkas, antrean lapangan, hingga rekap penilaian juri.
              </p>
            </div>
          )}

          {/* --------------------------------------------------------------- */}
          {/* BEAT 2, 3, 4+: 15 TITIK FORMASI PASKIBRA + TITIK FOKUS DEPAN    */}
          {/* --------------------------------------------------------------- */}
          {p >= 1.95 && (
            <div className="ck-layer ck-dots-stage" aria-hidden="true">
              {/* Caption Beat 2: "Fitur yang berdiri sendiri-sendiri" */}
              {scatterCaptionOpacity > 0.005 && (
                <div
                  className="ck-formation-caption"
                  style={{
                    opacity: scatterCaptionOpacity,
                    transform: `translate3d(-50%, ${(1 - scatterCaptionOpacity) * 10}px, 0)`,
                  }}
                >
                  <span className="ck-caption-eyebrow">SEBELUM KOMPAS</span>
                  <h2 className="ck-caption-heading">Fitur yang berdiri sendiri-sendiri</h2>
                </div>
              )}

              {/* Caption Beat 3: "Digabungkan menjadi satu kesatuan" */}
              {uniteCaptionOpacity > 0.005 && (
                <div
                  className="ck-formation-caption"
                  style={{
                    opacity: uniteCaptionOpacity,
                    transform: `translate3d(-50%, ${(1 - uniteCaptionOpacity) * 10}px, 0)`,
                  }}
                >
                  <span className="ck-caption-eyebrow ck-caption-eyebrow-coral">DALAM SATU FORMASI</span>
                  <h2 className="ck-caption-heading">Digabungkan menjadi satu kesatuan</h2>
                </div>
              )}

              {/* Garis panduan halus 3 Shaf x 5 Banjar saat formasi menyatu */}
              {gridLinesOpacity > 0.01 && (
                <div
                  className="ck-formation-guides"
                  style={{
                    width: `${colGap * 4}px`,
                    height: `${rowGap * 2}px`,
                    opacity: gridLinesOpacity,
                  }}
                >
                  {/* 3 garis shaf horizontal */}
                  <span className="ck-guide-h" style={{ top: '0%' }} />
                  <span className="ck-guide-h" style={{ top: '50%' }} />
                  <span className="ck-guide-h" style={{ top: '100%' }} />
                  {/* 5 garis banjar vertikal */}
                  <span className="ck-guide-v" style={{ left: '0%' }} />
                  <span className="ck-guide-v" style={{ left: '25%' }} />
                  <span className="ck-guide-v" style={{ left: '50%' }} />
                  <span className="ck-guide-v" style={{ left: '75%' }} />
                  <span className="ck-guide-v" style={{ left: '100%' }} />
                </div>
              )}

              {/* 15 Titik Pasukan Paskibra */}
              {FORMATION_DOTS.map((dot, idx) => {
                // Staggered smooth entrance untuk 15 titik di Beat 2
                const dotAppear = easeOutCubic(clamp01((dotsEnterT * 1.45) - idx * 0.028));

                // Interpolasi posisi: Scattered (SS #1) -> Aligned 3x5 Grid (SS #2)
                const baseX = lerp(dot.sx, dot.gx, convergeT) * colGap;
                const baseY = lerp(dot.sy, dot.gy, convergeT) * rowGap + (isShortLandscape ? 18 : 26);

                // Jika ini titik tengah paling depan (index 2), meluncur ke anchor atas saat Beat 4+
                const finalX = dot.isFocal ? lerp(baseX, 0, focusT) : baseX;
                const finalY = dot.isFocal
                  ? lerp(baseY, focalAnchorY, focusT)
                  : baseY + (1 - nonFocalFade) * 18;

                const dotOpacity = dot.isFocal
                  ? dotAppear
                  : dotAppear * nonFocalFade;

                if (dotOpacity <= 0.005) return null;

                const isFocalActive = dot.isFocal && focusT > 0.15;
                const scale = dot.isFocal
                  ? lerp(1, 1.32, focusT)
                  : lerp(0.82, 1, dotAppear) * lerp(0.6, 1, nonFocalFade);

                return (
                  <span
                    key={dot.id}
                    className={`ck-formation-dot${isFocalActive ? ' is-focal' : ''}`}
                    style={{
                      opacity: dotOpacity,
                      transform: `translate3d(${finalX}px, ${finalY}px, 0) translate(-50%, -50%) scale(${scale})`,
                    }}
                  />
                );
              })}

              {/* Label halus tepat di bawah titik fokus saat baru diangkat (transisi Beat 4) */}
              {focusT > 0.25 && bracketOpenT < 0.85 && (
                <div
                  className="ck-focal-micro-label"
                  style={{
                    transform: `translate3d(-50%, ${focalAnchorY + 18}px, 0)`,
                    opacity: clamp01((focusT - 0.25) / 0.35) * (1 - clamp01((bracketOpenT - 0.25) / 0.6)),
                  }}
                >
                  TITIK KENDALI KOMPAS
                </div>
              )}

              {/* Garis vertikal turun dari 1 titik tengah paling depan menuju panel proses */}
              {focalStemT > 0.005 && (
                <div
                  className="ck-focal-stem"
                  style={{
                    top: `calc(50% + ${focalAnchorY + 12}px)`,
                    height: `${isShortLandscape ? 38 : 66}px`,
                    transform: `translateX(-50%) scaleY(${focalStemT})`,
                  }}
                />
              )}
            </div>
          )}

          {/* --------------------------------------------------------------- */}
          {/* BEAT 4–8: CURVED BRACKET FRAME ( ... ) + 5 LANGKAH CARA KERJA   */}
          {/* --------------------------------------------------------------- */}
          {bracketOpenT > 0.005 && (
            <div
              className="ck-layer ck-process-stage"
              style={{
                opacity: bracketOpenT,
                paddingTop: `${isShortLandscape ? 78 : 112}px`,
              }}
            >
              <div className="ck-bracket-shell">
                {/* Kurva Kiri & Kanan elegan persis video (00:16–00:18) */}
                <svg
                  className="ck-bracket-arc ck-bracket-arc-left"
                  viewBox="0 0 64 280"
                  fill="none"
                  aria-hidden="true"
                  style={{
                    transform: `translateX(${(1 - bracketOpenT) * 28}px)`,
                    opacity: bracketOpenT * 0.72,
                  }}
                >
                  <path
                    d="M 56 8 C 12 68, 12 212, 56 272"
                    stroke="rgba(23, 42, 70, 0.36)"
                    strokeWidth="1.35"
                    strokeLinecap="round"
                  />
                </svg>

                <svg
                  className="ck-bracket-arc ck-bracket-arc-right"
                  viewBox="0 0 64 280"
                  fill="none"
                  aria-hidden="true"
                  style={{
                    transform: `translateX(${-(1 - bracketOpenT) * 28}px)`,
                    opacity: bracketOpenT * 0.72,
                  }}
                >
                  <path
                    d="M 8 8 C 52 68, 52 212, 8 272"
                    stroke="rgba(23, 42, 70, 0.36)"
                    strokeWidth="1.35"
                    strokeLinecap="round"
                  />
                </svg>

                {/* Konten 5 Langkah Cara Kerja (Cross-fade + Masked Glide) */}
                <div className="ck-step-stack">
                  {WORKFLOW_STEPS.map((step, sIdx) => {
                    const beatStart = 4 + sIdx;
                    const isFirst = sIdx === 0;
                    const isLast = sIdx === WORKFLOW_STEPS.length - 1;

                    const fadeInStart = isFirst ? 4.44 : beatStart - 0.12;
                    const fadeInEnd = isFirst ? 4.72 : beatStart + 0.22;
                    const fadeOutStart = isLast ? 9.5 : beatStart + 0.78;
                    const fadeOutEnd = isLast ? 9.8 : beatStart + 1.05;

                    const opacity = beatOpacity(p, fadeInStart, fadeInEnd, fadeOutStart, fadeOutEnd);
                    if (opacity <= 0.005) return null;

                    const enterY = p < fadeInEnd ? (1 - easeOutCubic((p - fadeInStart) / (fadeInEnd - fadeInStart))) * 22 : 0;
                    const exitY = !isLast && p > fadeOutStart ? -easeOutCubic((p - fadeOutStart) / (fadeOutEnd - fadeOutStart)) * 20 : 0;

                    return (
                      <div
                        key={step.stepNum}
                        className="ck-step-card"
                        style={{
                          opacity,
                          transform: `translate3d(0, ${enterY + exitY}px, 0)`,
                          pointerEvents: opacity > 0.6 ? 'auto' : 'none',
                        }}
                      >
                        <div className="ck-step-pill">{step.stepNum}</div>
                        <div className="ck-step-phase">{step.phase}</div>
                        <h2 className="ck-step-title">{step.title}</h2>
                        <p className="ck-step-desc">{step.desc}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* --------------------------------------------------------------- */}
          {/* DISCREET PROGRESS NAVIGATOR (KLIK/TAP LONCAT KE TAHAP MANA SAJA) */}
          {/* --------------------------------------------------------------- */}
          <nav className="ck-progress-rail" aria-label="Navigasi tahapan cerita">
            {NAV_CHAPTERS.map((ch, idx) => {
              const isCurrent = activeNavIdx === idx;
              return (
                <button
                  key={ch.label}
                  type="button"
                  onClick={() => jumpToBeat(ch.targetP)}
                  className={`ck-rail-btn${isCurrent ? ' is-current' : ''}`}
                  title={ch.label}
                  aria-label={`Lompat ke ${ch.label}`}
                >
                  <span className="ck-rail-label">{ch.label}</span>
                  <span className="ck-rail-dot" />
                </button>
              );
            })}
          </nav>

          {/* Compact Mobile Progress Bar di bagian bawah layar */}
          <div className="ck-mobile-progress" aria-hidden="true">
            <div className="ck-mobile-progress-track">
              <div
                className="ck-mobile-progress-fill"
                style={{ width: `${clamp01(p / TOTAL_BEATS) * 100}%` }}
              />
            </div>
            <span className="ck-mobile-progress-text">
              {NAV_CHAPTERS[activeNavIdx]?.label}
            </span>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 2. CLOSING CTA SECTION (TRANSISI HALUS KE TEMA WARM KOMPAS)       */}
      {/* ================================================================= */}
      <section style={{ padding: '5rem 0', backgroundColor: 'var(--pub-canvas)', borderTop: '1px solid var(--pub-line)' }}>
        <div className="pub-container">
          <div
            style={{
              backgroundColor: 'var(--pub-navy)',
              borderRadius: '24px',
              padding: 'clamp(2.25rem, 4.5vw, 3.5rem) clamp(1.5rem, 4vw, 3.25rem)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '2rem',
              boxShadow: '0 22px 48px -18px rgba(12, 23, 40, 0.35)',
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
                SIAP DIJALANKAN
              </div>
              <h2
                className="pub-heading"
                style={{
                  fontSize: 'clamp(1.6rem, 3vw, 2.25rem)',
                  fontWeight: 800,
                  color: '#FFFFFF',
                  lineHeight: 1.2,
                  margin: '0 0 0.75rem 0',
                  letterSpacing: '-0.025em',
                }}
              >
                Bawa alur kompetisi yang tertib ke event Paskibra Anda.
              </h2>
              <p style={{ fontSize: '0.95rem', color: '#CBD5E1', lineHeight: 1.65, margin: 0 }}>
                Lihat kompetisi yang sedang membuka pendaftaran atau hubungi tim KOMPAS untuk menyiapkan ruang kerja panitia Anda.
              </p>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem', alignItems: 'center' }}>
              <Link
                to="/event"
                className="pub-btn-coral"
                style={{ padding: '0.82rem 1.55rem', fontSize: '0.9rem' }}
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
                  padding: '0.82rem 1.45rem',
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
        .ck-story-track {
          position: relative;
          height: 920vh;
          background-color: var(--pub-canvas);
          color: var(--pub-ink);
        }

        .ck-story-stage {
          position: sticky;
          top: 76px;
          height: calc(100dvh - 76px);
          width: 100%;
          overflow: hidden;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        /* Atmospheric Silk Background — 100% senada warna navbar (#F7F5F0) tanpa garis sambung */
        .ck-bg-atmosphere {
          position: absolute;
          inset: 0;
          overflow: hidden;
          background-color: var(--pub-canvas);
        }

        .ck-bg-silk {
          position: absolute;
          inset: -20%;
          pointer-events: none;
          will-change: transform;
        }

        .ck-bg-silk-1 {
          background:
            radial-gradient(52% 40% at 24% 32%, rgba(255, 255, 255, 0.72) 0%, transparent 70%),
            radial-gradient(46% 42% at 78% 64%, rgba(23, 42, 70, 0.04) 0%, transparent 72%),
            radial-gradient(36% 32% at 50% 24%, rgba(201, 75, 60, 0.035) 0%, transparent 70%);
          filter: blur(26px);
        }

        .ck-bg-silk-2 {
          background:
            repeating-linear-gradient(
              118deg,
              rgba(23, 42, 70, 0.018) 0px,
              rgba(23, 42, 70, 0.018) 2px,
              transparent 2px,
              transparent 68px
            );
          opacity: 0.75;
        }

        .ck-bg-vignette {
          position: absolute;
          inset: 0;
          background: radial-gradient(circle at center, rgba(255, 255, 255, 0.25) 0%, transparent 75%);
          pointer-events: none;
        }

        /* Shared Centered Layers */
        .ck-layer {
          position: absolute;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          pointer-events: none;
        }

        .ck-center-col {
          flex-direction: column;
          text-align: center;
        }

        /* Beat 0: Chapter Lockup ("I" + "Cara Kerja") */
        .ck-chapter-lockup {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.85rem;
          margin-bottom: 0.35rem;
        }

        .ck-chapter-side-label {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 0.18rem;
          font-family: var(--font-mono);
          font-size: 0.62rem;
          letter-spacing: 0.16em;
          color: var(--pub-muted);
          line-height: 1.25;
        }

        .ck-chapter-roman {
          font-family: 'Instrument Serif', Georgia, serif;
          font-size: clamp(4.2rem, 9vw, 6.8rem);
          font-weight: 400;
          line-height: 0.85;
          color: var(--pub-navy);
          letter-spacing: -0.02em;
        }

        .ck-chapter-title {
          font-family: 'Instrument Serif', Georgia, serif;
          font-size: clamp(3.3rem, 8.8vw, 6.4rem);
          font-weight: 400;
          line-height: 1;
          letter-spacing: -0.02em;
          color: var(--pub-ink);
          margin: 0;
        }

        .ck-scroll-cue {
          position: absolute;
          bottom: clamp(1.5rem, 4vh, 2.75rem);
          left: 50%;
          transform: translateX(-50%);
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.6rem;
        }

        .ck-scroll-cue-text {
          font-family: var(--font-mono);
          font-size: 0.68rem;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: var(--pub-muted);
        }

        .ck-scroll-cue-line {
          width: 1px;
          height: 28px;
          background: linear-gradient(180deg, rgba(23, 42, 70, 0.72) 0%, rgba(23, 42, 70, 0) 100%);
          animation: ckCuePulse 2s ease-in-out infinite;
        }

        @keyframes ckCuePulse {
          0%, 100% { transform: scaleY(0.75); opacity: 0.45; }
          50% { transform: scaleY(1); opacity: 0.95; }
        }

        /* Beat 1: Top Hairline + Statement */
        .ck-top-hairline {
          position: absolute;
          top: 0;
          left: 50%;
          width: 1px;
          height: clamp(95px, 28vh, 240px);
          background: linear-gradient(180deg, rgba(23, 42, 70, 0.12) 0%, rgba(23, 42, 70, 0.62) 100%);
          transform-origin: top center;
          pointer-events: none;
        }

        .ck-editorial-statement {
          font-family: 'Instrument Serif', Georgia, serif;
          font-size: clamp(1.65rem, 3.5vw, 2.7rem);
          font-weight: 400;
          line-height: 1.32;
          letter-spacing: -0.01em;
          color: var(--pub-ink);
          max-width: 720px;
          margin: 0;
        }

        /* Beat 2 & 3: 15 Formation Dots Stage */
        .ck-dots-stage {
          position: absolute;
          inset: 0;
        }

        .ck-formation-caption {
          position: absolute;
          top: clamp(1.75rem, 11vh, 6.2rem);
          left: 50%;
          text-align: center;
          width: min(92vw, 620px);
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.45rem;
        }

        .ck-caption-eyebrow {
          font-family: var(--font-mono);
          font-size: 0.7rem;
          font-weight: 600;
          letter-spacing: 0.15em;
          text-transform: uppercase;
          color: var(--pub-muted);
        }

        .ck-caption-eyebrow-coral {
          color: var(--pub-coral);
        }

        .ck-caption-heading {
          font-family: 'Instrument Serif', Georgia, serif;
          font-size: clamp(1.75rem, 3.6vw, 2.75rem);
          font-weight: 400;
          line-height: 1.15;
          color: var(--pub-ink);
          margin: 0;
        }

        .ck-formation-guides {
          position: absolute;
          top: calc(50% + 26px);
          left: 50%;
          transform: translate(-50%, -50%);
          pointer-events: none;
        }

        .ck-guide-h {
          position: absolute;
          left: 0;
          right: 0;
          height: 1px;
          background: linear-gradient(90deg, transparent 0%, rgba(23, 42, 70, 0.18) 15%, rgba(23, 42, 70, 0.18) 85%, transparent 100%);
        }

        .ck-guide-v {
          position: absolute;
          top: 0;
          bottom: 0;
          width: 1px;
          background: linear-gradient(180deg, transparent 0%, rgba(23, 42, 70, 0.18) 15%, rgba(23, 42, 70, 0.18) 85%, transparent 100%);
        }

        /* 15 Titik Biru Navy KOMPAS */
        .ck-formation-dot {
          position: absolute;
          top: 50%;
          left: 50%;
          width: 9px;
          height: 9px;
          border-radius: 50%;
          background-color: #172A46;
          box-shadow: 0 2px 10px rgba(23, 42, 70, 0.28);
          will-change: transform, opacity;
        }

        .ck-formation-dot.is-focal {
          background-color: #172A46;
          box-shadow: 0 0 0 4px rgba(23, 42, 70, 0.14), 0 0 18px rgba(23, 42, 70, 0.32);
        }

        .ck-focal-micro-label {
          position: absolute;
          top: 50%;
          left: 50%;
          font-family: var(--font-mono);
          font-size: 0.68rem;
          font-weight: 600;
          letter-spacing: 0.14em;
          color: var(--pub-navy);
          white-space: nowrap;
        }

        .ck-focal-stem {
          position: absolute;
          left: 50%;
          width: 1px;
          background: linear-gradient(180deg, rgba(23, 42, 70, 0.72) 0%, rgba(23, 42, 70, 0.22) 100%);
          transform-origin: top center;
          will-change: transform;
        }

        /* Beat 4–8: Iconic Curved Bracket Shell ( ... ) */
        .ck-process-stage {
          padding-left: 1.25rem;
          padding-right: 1.25rem;
          box-sizing: border-box;
        }

        .ck-bracket-shell {
          position: relative;
          width: min(760px, 100%);
          min-height: clamp(230px, 36vh, 300px);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 1.75rem clamp(1.5rem, 6vw, 4.75rem);
        }

        .ck-bracket-arc {
          position: absolute;
          top: 50%;
          width: clamp(32px, 5vw, 58px);
          margin-top: -135px;
          height: 270px;
          pointer-events: none;
          will-change: transform, opacity;
        }

        .ck-bracket-arc-left {
          left: 0;
        }

        .ck-bracket-arc-right {
          right: 0;
        }

        .ck-step-stack {
          position: relative;
          width: 100%;
          min-height: 210px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .ck-step-card {
          position: absolute;
          inset: 0;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          will-change: transform, opacity;
        }

        .ck-step-pill {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 0.22rem 0.72rem;
          border-radius: 999px;
          border: 1px solid rgba(23, 42, 70, 0.22);
          background-color: rgba(255, 255, 255, 0.75);
          font-family: var(--font-mono);
          font-size: 0.72rem;
          font-weight: 600;
          color: var(--pub-navy);
          letter-spacing: 0.06em;
          margin-bottom: 0.65rem;
        }

        .ck-step-phase {
          font-family: var(--font-mono);
          font-size: 0.68rem;
          font-weight: 700;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: var(--pub-coral);
          margin-bottom: 0.85rem;
        }

        .ck-step-title {
          font-family: 'Instrument Serif', Georgia, serif;
          font-size: clamp(1.6rem, 3.3vw, 2.55rem);
          font-weight: 400;
          line-height: 1.18;
          letter-spacing: -0.01em;
          color: var(--pub-ink);
          margin: 0 0 1rem 0;
          max-width: 560px;
        }

        .ck-step-desc {
          font-family: var(--font-sans);
          font-size: clamp(0.86rem, 1.35vw, 0.96rem);
          line-height: 1.68;
          color: var(--pub-ink-soft);
          margin: 0;
          max-width: 520px;
        }

        /* Discreet Right Progress Rail (Desktop & Tablet Landscape) */
        .ck-progress-rail {
          position: absolute;
          right: clamp(0.9rem, 2.2vw, 2rem);
          top: 50%;
          transform: translateY(-50%);
          z-index: 20;
          display: flex;
          flex-direction: column;
          gap: 0.48rem;
          align-items: flex-end;
        }

        .ck-rail-btn {
          display: inline-flex;
          align-items: center;
          gap: 0.5rem;
          background: none;
          border: none;
          cursor: pointer;
          padding: 0.2rem 0.25rem;
          color: rgba(23, 32, 51, 0.46);
          transition: color 0.2s ease;
        }

        .ck-rail-btn:hover,
        .ck-rail-btn.is-current {
          color: var(--pub-ink);
        }

        .ck-rail-label {
          font-family: var(--font-mono);
          font-size: 0.64rem;
          font-weight: 600;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          opacity: 0;
          transform: translateX(4px);
          transition: opacity 0.2s ease, transform 0.2s ease;
        }

        .ck-rail-btn:hover .ck-rail-label,
        .ck-rail-btn.is-current .ck-rail-label {
          opacity: 1;
          transform: translateX(0);
        }

        .ck-rail-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background-color: rgba(23, 42, 70, 0.24);
          transition: transform 0.25s ease, background-color 0.25s ease, box-shadow 0.25s ease;
        }

        .ck-rail-btn.is-current .ck-rail-dot {
          background-color: #172A46;
          transform: scale(1.45);
          box-shadow: 0 0 8px rgba(23, 42, 70, 0.4);
        }

        /* Mobile Bottom Progress Pill */
        .ck-mobile-progress {
          display: none;
          position: absolute;
          bottom: max(1rem, env(safe-area-inset-bottom));
          left: 50%;
          transform: translateX(-50%);
          z-index: 20;
          align-items: center;
          gap: 0.65rem;
          padding: 0.42rem 0.88rem;
          border-radius: 999px;
          background-color: rgba(255, 255, 255, 0.86);
          border: 1px solid var(--pub-line);
          box-shadow: 0 6px 18px -6px rgba(23, 32, 51, 0.14);
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
        }

        .ck-mobile-progress-track {
          width: 72px;
          height: 3px;
          border-radius: 999px;
          background-color: rgba(23, 42, 70, 0.14);
          overflow: hidden;
        }

        .ck-mobile-progress-fill {
          height: 100%;
          background-color: #172A46;
          border-radius: 999px;
        }

        .ck-mobile-progress-text {
          font-family: var(--font-mono);
          font-size: 0.66rem;
          font-weight: 600;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: var(--pub-ink);
          white-space: nowrap;
        }

        @media (max-width: 899px) {
          .ck-progress-rail {
            display: none;
          }
          .ck-mobile-progress {
            display: inline-flex;
          }
          .ck-bracket-arc {
            height: 210px;
            margin-top: -105px;
          }
          .ck-bracket-shell {
            padding: 1.25rem 2.25rem;
          }
        }

        @media (max-width: 520px) {
          .ck-story-track {
            height: 820vh;
          }
          .ck-bracket-shell {
            padding: 1rem 1.5rem;
          }
          .ck-bracket-arc {
            width: 24px;
            height: 185px;
            margin-top: -92px;
          }
          .ck-step-stack {
            min-height: 245px;
          }
        }

        @media (max-height: 500px) and (orientation: landscape) {
          .ck-story-track {
            height: 760vh;
          }
          .ck-formation-guides {
            top: calc(50% + 18px);
          }
          .ck-formation-caption {
            top: 0.9rem;
          }
          .ck-caption-heading {
            font-size: 1.45rem;
          }
          .ck-bracket-arc {
            height: 165px;
            margin-top: -82px;
          }
          .ck-step-title {
            font-size: 1.38rem;
            margin-bottom: 0.5rem;
          }
          .ck-step-desc {
            font-size: 0.8rem;
            line-height: 1.5;
          }
          .ck-step-phase {
            margin-bottom: 0.45rem;
          }
          .ck-step-pill {
            margin-bottom: 0.35rem;
          }
        }
      `}</style>
    </div>
  );
}
