import React, { useEffect, useRef } from 'react';

// 15 Titik Formasi Pasukan Paskibra
// - Scattered: 3 baris renggang tidak rata
// - Bersaf: 3 shaf (baris) x 5 banjar (kolom) horizontal
// - Berbanjar: 5 baris x 3 kolom vertikal
const DOTS = [
  // Row 0 (Shaf depan)
  { id: 0, sx: -1.52, sy: -1.18, bfx: -2, bfy: -1, bjx: -1, bjy: -2, phase: 0.3 },
  { id: 1, sx: -0.64, sy: -1.08, bfx: -1, bfy: -1, bjx: 0, bjy: -2, phase: 1.4 },
  { id: 2, sx: -0.05, sy: -1.14, bfx: 0, bfy: -1, bjx: 1, bjy: -2, phase: 2.5, isLead: true },
  { id: 3, sx: 0.78, sy: -1.10, bfx: 1, bfy: -1, bjx: -1, bjy: -1, phase: 3.6 },
  { id: 4, sx: 1.92, sy: -1.06, bfx: 2, bfy: -1, bjx: 0, bjy: -1, phase: 4.7 },

  // Row 1 (Shaf tengah)
  { id: 5, sx: -2.05, sy: 0.04, bfx: -2, bfy: 0, bjx: 1, bjy: -1, phase: 0.9 },
  { id: 6, sx: -0.10, sy: 0.06, bfx: -1, bfy: 0, bjx: -1, bjy: 0, phase: 2.0 },
  { id: 7, sx: 0.48, sy: -0.03, bfx: 0, bfy: 0, bjx: 0, bjy: 0, phase: 3.1 },
  { id: 8, sx: 1.46, sy: 0.06, bfx: 1, bfy: 0, bjx: 1, bjy: 0, phase: 4.2 },
  { id: 9, sx: 1.98, sy: -0.02, bfx: 2, bfy: 0, bjx: -1, bjy: 1, phase: 5.3 },

  // Row 2 (Shaf belakang)
  { id: 10, sx: -1.68, sy: 1.15, bfx: -2, bfy: 1, bjx: 0, bjy: 1, phase: 1.7 },
  { id: 11, sx: -1.10, sy: 1.10, bfx: -1, bfy: 1, bjx: 1, bjy: 1, phase: 2.8 },
  { id: 12, sx: -0.32, sy: 1.18, bfx: 0, bfy: 1, bjx: -1, bjy: 2, phase: 3.9 },
  { id: 13, sx: 0.52, sy: 1.10, bfx: 1, bfy: 1, bjx: 0, bjy: 2, phase: 5.0 },
  { id: 14, sx: 1.32, sy: 1.14, bfx: 2, bfy: 1, bjx: 1, bjy: 2, phase: 0.6 },
];

const CYCLE_SEC = 20;

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeInOutCubic = (t) => {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

export default function PaskibraFormationLoop() {
  const arenaRef = useRef(null);
  const dotElsRef = useRef([]);
  const bersafGuideRef = useRef(null);
  const banjarGuideRef = useRef(null);

  useEffect(() => {
    let rafId = null;
    const startTs = performance.now();
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const renderFrame = (now) => {
      const arena = arenaRef.current;
      if (!arena) {
        rafId = window.requestAnimationFrame(renderFrame);
        return;
      }

      const elapsedSec = reducedMotion ? 4.8 : ((now - startTs) / 1000) % CYCLE_SEC;

      const rect = arena.getBoundingClientRect();
      const w = Math.max(220, rect.width);
      const h = Math.max(160, rect.height);

      // Jarak responsif agar formasi 3x5 dan 5x3 selalu lega di dalam denah arena
      const unitX = Math.min(58, Math.max(28, w * 0.115));
      const unitY = Math.min(50, Math.max(24, h * 0.115));
      const marchSpanX = Math.min(w * 0.22, unitX * 2.15);

      let marchOffsetX = 0;
      let marchBobY = 0;
      let bersafGuideOpacity = 0;
      let banjarGuideOpacity = 0;

      if (elapsedSec >= 3.6 && elapsedSec < 6.4) {
        bersafGuideOpacity =
          elapsedSec < 4.3
            ? clamp01((elapsedSec - 3.6) / 0.7)
            : elapsedSec > 5.8
              ? 1 - clamp01((elapsedSec - 5.8) / 0.6)
              : 1;
      }

      if (elapsedSec >= 7.3 && elapsedSec < 17.5) {
        banjarGuideOpacity =
          elapsedSec < 8.0
            ? clamp01((elapsedSec - 7.3) / 0.7)
            : elapsedSec > 17.0
              ? 1 - clamp01((elapsedSec - 17.0) / 0.5)
              : 0.85;
      }

      if (elapsedSec >= 9.8 && elapsedSec < 12.4) {
        const mt = easeInOutCubic((elapsedSec - 9.8) / 2.6);
        marchOffsetX = lerp(0, marchSpanX, mt);
        const envelope = Math.sin(clamp01((elapsedSec - 9.8) / 2.6) * Math.PI);
        marchBobY = -Math.abs(Math.sin((elapsedSec - 9.8) * Math.PI * 2.4)) * 4.2 * envelope;
      } else if (elapsedSec >= 12.4 && elapsedSec < 13.2) {
        marchOffsetX = marchSpanX;
      } else if (elapsedSec >= 13.2 && elapsedSec < 15.8) {
        const mt = easeInOutCubic((elapsedSec - 13.2) / 2.6);
        marchOffsetX = lerp(marchSpanX, -marchSpanX, mt);
        const envelope = Math.sin(clamp01((elapsedSec - 13.2) / 2.6) * Math.PI);
        marchBobY = -Math.abs(Math.sin((elapsedSec - 13.2) * Math.PI * 2.6)) * 4.2 * envelope;
      } else if (elapsedSec >= 15.8 && elapsedSec < 17.4) {
        const mt = easeInOutCubic((elapsedSec - 15.8) / 1.6);
        marchOffsetX = lerp(-marchSpanX, 0, mt);
        const envelope = Math.sin(clamp01((elapsedSec - 15.8) / 1.6) * Math.PI);
        marchBobY = -Math.abs(Math.sin((elapsedSec - 15.8) * Math.PI * 2.4)) * 3.8 * envelope;
      }

      for (let i = 0; i < DOTS.length; i++) {
        const el = dotElsRef.current[i];
        if (!el) continue;
        const d = DOTS[i];

        const floatAmt =
          elapsedSec < 2.5 || elapsedSec >= 19.2
            ? 1
            : elapsedSec < 3.6
              ? 1 - clamp01((elapsedSec - 2.5) / 1.1)
              : elapsedSec >= 17.4
                ? clamp01((elapsedSec - 17.4) / 1.8)
                : 0;

        const driftX = Math.sin(elapsedSec * 1.15 + d.phase) * 5 * floatAmt;
        const driftY = Math.cos(elapsedSec * 0.95 + d.phase * 1.2) * 5 * floatAmt;

        let gx = d.sx;
        let gy = d.sy;

        if (elapsedSec < 2.5) {
          gx = d.sx;
          gy = d.sy;
        } else if (elapsedSec < 4.1) {
          const mt = easeInOutCubic((elapsedSec - 2.5) / 1.6);
          gx = lerp(d.sx, d.bfx, mt);
          gy = lerp(d.sy, d.bfy, mt);
        } else if (elapsedSec < 6.2) {
          gx = d.bfx;
          gy = d.bfy;
        } else if (elapsedSec < 7.8) {
          const mt = easeInOutCubic((elapsedSec - 6.2) / 1.6);
          gx = lerp(d.bfx, d.bjx, mt);
          gy = lerp(d.bfy, d.bjy, mt);
        } else if (elapsedSec < 17.4) {
          gx = d.bjx;
          gy = d.bjy;
        } else if (elapsedSec < 19.2) {
          const mt = easeInOutCubic((elapsedSec - 17.4) / 1.8);
          gx = lerp(d.bjx, d.sx, mt);
          gy = lerp(d.bjy, d.sy, mt);
        } else {
          gx = d.sx;
          gy = d.sy;
        }

        const px = gx * unitX + marchOffsetX + driftX;
        const py = gy * unitY + marchBobY + driftY;

        el.style.transform = `translate3d(${px.toFixed(2)}px, ${py.toFixed(2)}px, 0) translate(-50%, -50%)`;
      }

      if (bersafGuideRef.current) {
        bersafGuideRef.current.style.opacity = String((bersafGuideOpacity * 0.9).toFixed(3));
        bersafGuideRef.current.style.width = `${(unitX * 4).toFixed(1)}px`;
        bersafGuideRef.current.style.height = `${(unitY * 2).toFixed(1)}px`;
        bersafGuideRef.current.style.transform = 'translate(-50%, -50%)';
      }

      if (banjarGuideRef.current) {
        banjarGuideRef.current.style.opacity = String((banjarGuideOpacity * 0.85).toFixed(3));
        banjarGuideRef.current.style.width = `${(unitX * 2).toFixed(1)}px`;
        banjarGuideRef.current.style.height = `${(unitY * 4).toFixed(1)}px`;
        banjarGuideRef.current.style.transform = `translate(calc(-50% + ${marchOffsetX.toFixed(2)}px), calc(-50% + ${marchBobY.toFixed(2)}px))`;
      }

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div className="login-stage-wrap" aria-hidden="true">
      {/* Latar atmosfer KOMPAS Deep Navy + silk ambient halus */}
      <div className="login-stage-bg" />
      <div className="login-stage-grid-bg" />

      {/* Top Minimal Architectural Header */}
      <div className="login-stage-topbar" style={{ justifyContent: 'flex-end' }}>
        <span className="login-stage-tag login-stage-tag-brand">
          KOMPAS<span style={{ color: '#E06D53' }}>.</span>
        </span>
      </div>

      {/* Denah Arena Lapangan Presisi (U / T / S / B + Sumbu Tengah + 15 Titik) */}
      <div ref={arenaRef} className="login-arena-frame">
        {/* Siku sudut lapangan */}
        <span className="arena-tick arena-tick-tl" />
        <span className="arena-tick arena-tick-tr" />
        <span className="arena-tick arena-tick-bl" />
        <span className="arena-tick arena-tick-br" />

        {/* Garis sumbu tengah lapangan & lingkaran poros halus */}
        <span className="arena-axis-h" />
        <span className="arena-axis-v" />
        <span className="arena-center-ring" />

        {/* Penanda Arah Mata Angin (U / T / S / B) khas KOMPAS */}
        <span className="arena-cardinal arena-cardinal-n">U</span>
        <span className="arena-cardinal arena-cardinal-e">T</span>
        <span className="arena-cardinal arena-cardinal-s">S</span>
        <span className="arena-cardinal arena-cardinal-w">B</span>

        {/* Garis bantu formasi Bersaf (3x5) */}
        <div ref={bersafGuideRef} className="login-formation-guide" style={{ opacity: 0 }}>
          <span className="lfg-h" style={{ top: '0%' }} />
          <span className="lfg-h" style={{ top: '50%' }} />
          <span className="lfg-h" style={{ top: '100%' }} />
          <span className="lfg-v" style={{ left: '0%' }} />
          <span className="lfg-v" style={{ left: '25%' }} />
          <span className="lfg-v" style={{ left: '50%' }} />
          <span className="lfg-v" style={{ left: '75%' }} />
          <span className="lfg-v" style={{ left: '100%' }} />
        </div>

        {/* Garis bantu formasi Berbanjar (5x3) */}
        <div ref={banjarGuideRef} className="login-formation-guide" style={{ opacity: 0 }}>
          <span className="lfg-h" style={{ top: '0%' }} />
          <span className="lfg-h" style={{ top: '25%' }} />
          <span className="lfg-h" style={{ top: '50%' }} />
          <span className="lfg-h" style={{ top: '75%' }} />
          <span className="lfg-h" style={{ top: '100%' }} />
          <span className="lfg-v" style={{ left: '0%' }} />
          <span className="lfg-v" style={{ left: '50%' }} />
          <span className="lfg-v" style={{ left: '100%' }} />
        </div>

        {/* 15 Titik Pasukan Paskibra */}
        {DOTS.map((dot, idx) => (
          <span
            key={dot.id}
            ref={(el) => {
              dotElsRef.current[idx] = el;
            }}
            className={`login-dot${dot.isLead ? ' is-lead' : ''}`}
          />
        ))}
      </div>

      {/* 1 Kalimat Editorial Statis di Bawah (Tenang & Proporsional) */}
      <div className="login-stage-quote-wrap">
        <p className="login-stage-quote">
          Tertib di setiap langkah, jelas di setiap penilaian.
        </p>
      </div>

      <style>{`
        .login-stage-wrap {
          position: relative;
          width: 100%;
          height: 100%;
          min-height: 100%;
          overflow: hidden;
          background-color: #0E1B2F;
          display: flex;
          flex-direction: column;
          align-items: stretch;
          justify-content: space-between;
          padding: clamp(1.35rem, 3vw, 2.25rem) clamp(1.4rem, 3.5vw, 2.75rem);
          gap: clamp(1rem, 2.5vh, 1.75rem);
          user-select: none;
          box-sizing: border-box;
        }

        .login-stage-bg {
          position: absolute;
          inset: 0;
          background:
            radial-gradient(62% 50% at 24% 26%, rgba(31, 138, 120, 0.14) 0%, transparent 72%),
            radial-gradient(54% 48% at 78% 72%, rgba(201, 75, 60, 0.14) 0%, transparent 74%),
            radial-gradient(ellipse at 50% 48%, #162945 0%, #0E1B2F 58%, #091220 100%);
        }

        .login-stage-grid-bg {
          position: absolute;
          inset: 0;
          background-image: radial-gradient(rgba(237, 231, 220, 0.08) 1px, transparent 1px);
          background-size: 32px 32px;
          mask-image: radial-gradient(circle at center, rgba(0, 0, 0, 0.85) 22%, transparent 82%);
          -webkit-mask-image: radial-gradient(circle at center, rgba(0, 0, 0, 0.85) 22%, transparent 82%);
        }

        .login-stage-topbar {
          position: relative;
          z-index: 2;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 1rem;
        }

        .login-stage-tag {
          font-family: var(--font-mono);
          font-size: 0.66rem;
          font-weight: 500;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: rgba(237, 231, 220, 0.48);
        }

        .login-stage-tag-brand {
          font-weight: 700;
          color: rgba(247, 245, 240, 0.68);
        }

        /* Denah Arena Lapangan */
        .login-arena-frame {
          position: relative;
          z-index: 2;
          flex: 1;
          min-height: 200px;
          border: 1px dashed rgba(237, 231, 220, 0.17);
          border-radius: 16px;
          background: radial-gradient(circle at center, rgba(255, 255, 255, 0.025) 0%, transparent 72%);
          overflow: hidden;
        }

        .arena-tick {
          position: absolute;
          width: 14px;
          height: 14px;
          border-color: rgba(237, 231, 220, 0.42);
          border-style: solid;
          pointer-events: none;
        }
        .arena-tick-tl { top: 10px; left: 10px; border-width: 1.5px 0 0 1.5px; }
        .arena-tick-tr { top: 10px; right: 10px; border-width: 1.5px 1.5px 0 0; }
        .arena-tick-bl { bottom: 10px; left: 10px; border-width: 0 0 1.5px 1.5px; }
        .arena-tick-br { bottom: 10px; right: 10px; border-width: 0 1.5px 1.5px 0; }

        .arena-axis-h {
          position: absolute;
          top: 50%;
          left: 28px;
          right: 28px;
          height: 1px;
          border-top: 1px dashed rgba(237, 231, 220, 0.09);
          pointer-events: none;
        }

        .arena-axis-v {
          position: absolute;
          left: 50%;
          top: 28px;
          bottom: 28px;
          width: 1px;
          border-left: 1px dashed rgba(237, 231, 220, 0.09);
          pointer-events: none;
        }

        .arena-center-ring {
          position: absolute;
          top: 50%;
          left: 50%;
          width: clamp(110px, 24%, 175px);
          aspect-ratio: 1 / 1;
          transform: translate(-50%, -50%);
          border-radius: 50%;
          border: 1px dashed rgba(237, 231, 220, 0.12);
          pointer-events: none;
        }

        .arena-cardinal {
          position: absolute;
          font-family: var(--font-mono);
          font-size: 0.64rem;
          font-weight: 600;
          letter-spacing: 0.1em;
          color: rgba(237, 231, 220, 0.38);
          pointer-events: none;
        }

        .arena-cardinal-n {
          top: 8px;
          left: 50%;
          transform: translateX(-50%);
          color: #F3A69B;
        }

        .arena-cardinal-s {
          bottom: 8px;
          left: 50%;
          transform: translateX(-50%);
        }

        .arena-cardinal-e {
          right: 11px;
          top: 50%;
          transform: translateY(-50%);
        }

        .arena-cardinal-w {
          left: 11px;
          top: 50%;
          transform: translateY(-50%);
        }

        .login-formation-guide {
          position: absolute;
          top: 50%;
          left: 50%;
          pointer-events: none;
          will-change: transform, opacity;
        }

        .lfg-h {
          position: absolute;
          left: 0;
          right: 0;
          height: 1px;
          background: linear-gradient(90deg, transparent 0%, rgba(237, 231, 220, 0.24) 15%, rgba(237, 231, 220, 0.24) 85%, transparent 100%);
        }

        .lfg-v {
          position: absolute;
          top: 0;
          bottom: 0;
          width: 1px;
          background: linear-gradient(180deg, transparent 0%, rgba(237, 231, 220, 0.24) 15%, rgba(237, 231, 220, 0.24) 85%, transparent 100%);
        }

        .login-dot {
          position: absolute;
          top: 50%;
          left: 50%;
          width: 9.5px;
          height: 9.5px;
          border-radius: 50%;
          background-color: #F7F5F0;
          box-shadow: 0 0 13px rgba(247, 245, 240, 0.58);
          will-change: transform;
        }

        .login-dot.is-lead {
          width: 10.5px;
          height: 10.5px;
          background-color: #E06D53;
          box-shadow: 0 0 18px rgba(224, 109, 83, 0.9), 0 0 34px rgba(201, 75, 60, 0.45);
        }

        /* Bottom Calm Editorial Quote */
        .login-stage-quote-wrap {
          position: relative;
          z-index: 2;
          text-align: center;
          padding: 0 0.5rem;
        }

        .login-stage-quote {
          font-family: 'Instrument Serif', Georgia, serif;
          font-size: clamp(1.25rem, 2.2vw, 1.72rem);
          font-weight: 400;
          line-height: 1.25;
          letter-spacing: -0.01em;
          color: rgba(247, 245, 240, 0.92);
          margin: 0;
        }

        @media (max-width: 899px) {
          .login-stage-wrap {
            padding: 1rem 1.15rem;
            gap: 0.75rem;
          }
          .login-arena-frame {
            min-height: 170px;
          }
          .login-stage-quote {
            font-size: 1.18rem;
          }
        }
      `}</style>
    </div>
  );
}
