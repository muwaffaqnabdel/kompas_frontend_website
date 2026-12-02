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
  const stageRef = useRef(null);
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
      const stage = stageRef.current;
      if (!stage) {
        rafId = window.requestAnimationFrame(renderFrame);
        return;
      }

      const elapsedSec = reducedMotion ? 4.8 : ((now - startTs) / 1000) % CYCLE_SEC;

      const rect = stage.getBoundingClientRect();
      const w = Math.max(260, rect.width);
      const h = Math.max(220, rect.height);

      // Jarak responsif agar formasi 3x5 dan 5x3 selalu lega & tidak keluar frame
      const unitX = Math.min(54, Math.max(30, w * 0.088));
      const unitY = Math.min(48, Math.max(26, h * 0.082));
      const marchSpanX = Math.min(w * 0.2, unitX * 2.25);

      // Hitung bobot morph tiap fase & gerak kanan-kiri
      // t ∈ [0.0, 2.5): Berpencar
      // t ∈ [2.5, 4.1): Morph scatter -> bersaf (3x5)
      // t ∈ [4.1, 6.2): Hold bersaf
      // t ∈ [6.2, 7.8): Morph bersaf (3x5) -> banjar (5x3)
      // t ∈ [7.8, 9.8): Hold banjar
      // t ∈ [9.8, 12.4): Jalan kanan (0 -> +marchSpanX)
      // t ∈ [12.4, 13.2): Henti kanan
      // t ∈ [13.2, 15.8): Balik arah & jalan kiri (+marchSpanX -> -marchSpanX)
      // t ∈ [15.8, 17.4): Kembali ke tengah (-marchSpanX -> 0)
      // t ∈ [17.4, 19.2): Bubar jalan (banjar -> scatter)
      // t ∈ [19.2, 20.0): Hold scatter (seamless ke 0.0)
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
        marchBobY = -Math.abs(Math.sin((elapsedSec - 9.8) * Math.PI * 2.4)) * 4.5 * envelope;
      } else if (elapsedSec >= 12.4 && elapsedSec < 13.2) {
        marchOffsetX = marchSpanX;
      } else if (elapsedSec >= 13.2 && elapsedSec < 15.8) {
        const mt = easeInOutCubic((elapsedSec - 13.2) / 2.6);
        marchOffsetX = lerp(marchSpanX, -marchSpanX, mt);
        const envelope = Math.sin(clamp01((elapsedSec - 13.2) / 2.6) * Math.PI);
        marchBobY = -Math.abs(Math.sin((elapsedSec - 13.2) * Math.PI * 2.6)) * 4.5 * envelope;
      } else if (elapsedSec >= 15.8 && elapsedSec < 17.4) {
        const mt = easeInOutCubic((elapsedSec - 15.8) / 1.6);
        marchOffsetX = lerp(-marchSpanX, 0, mt);
        const envelope = Math.sin(clamp01((elapsedSec - 15.8) / 1.6) * Math.PI);
        marchBobY = -Math.abs(Math.sin((elapsedSec - 15.8) * Math.PI * 2.4)) * 4 * envelope;
      }

      // Update posisi 15 titik langsung ke DOM (60fps tanpa React re-render overhead!)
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

        const driftX = Math.sin(elapsedSec * 1.15 + d.phase) * 5.5 * floatAmt;
        const driftY = Math.cos(elapsedSec * 0.95 + d.phase * 1.2) * 5.5 * floatAmt;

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
        bersafGuideRef.current.style.transform = `translate(-50%, -50%)`;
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
    <div ref={stageRef} className="login-stage-wrap" aria-hidden="true">
      {/* Latar atmosfer KOMPAS Deep Navy + silk ambient halus */}
      <div className="login-stage-bg" />
      <div className="login-stage-grid-bg" />

      {/* Sudut pandu lapangan Paskibra yang sangat halus */}
      <span className="login-corner login-corner-tl" />
      <span className="login-corner login-corner-tr" />
      <span className="login-corner login-corner-bl" />
      <span className="login-corner login-corner-br" />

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

      <style>{`
        .login-stage-wrap {
          position: relative;
          width: 100%;
          height: 100%;
          min-height: 100%;
          overflow: hidden;
          background-color: #0E1B2F;
          display: flex;
          align-items: center;
          justify-content: center;
          user-select: none;
        }

        .login-stage-bg {
          position: absolute;
          inset: 0;
          background:
            radial-gradient(62% 50% at 24% 26%, rgba(31, 138, 120, 0.14) 0%, transparent 72%),
            radial-gradient(54% 48% at 78% 72%, rgba(201, 75, 60, 0.14) 0%, transparent 74%),
            radial-gradient(ellipse at 50% 45%, #162945 0%, #0E1B2F 58%, #091220 100%);
        }

        .login-stage-grid-bg {
          position: absolute;
          inset: 0;
          background-image: radial-gradient(rgba(237, 231, 220, 0.085) 1px, transparent 1px);
          background-size: 32px 32px;
          mask-image: radial-gradient(circle at center, rgba(0,0,0,0.85) 20%, transparent 82%);
          -webkit-mask-image: radial-gradient(circle at center, rgba(0,0,0,0.85) 20%, transparent 82%);
        }

        .login-corner {
          position: absolute;
          width: 18px;
          height: 18px;
          border-color: rgba(237, 231, 220, 0.22);
          border-style: solid;
          pointer-events: none;
        }
        .login-corner-tl { top: 24px; left: 24px; border-width: 1px 0 0 1px; }
        .login-corner-tr { top: 24px; right: 24px; border-width: 1px 1px 0 0; }
        .login-corner-bl { bottom: 24px; left: 24px; border-width: 0 0 1px 1px; }
        .login-corner-br { bottom: 24px; right: 24px; border-width: 0 1px 1px 0; }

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
          background: linear-gradient(90deg, transparent 0%, rgba(237, 231, 220, 0.22) 15%, rgba(237, 231, 220, 0.22) 85%, transparent 100%);
        }

        .lfg-v {
          position: absolute;
          top: 0;
          bottom: 0;
          width: 1px;
          background: linear-gradient(180deg, transparent 0%, rgba(237, 231, 220, 0.22) 15%, rgba(237, 231, 220, 0.22) 85%, transparent 100%);
        }

        .login-dot {
          position: absolute;
          top: 50%;
          left: 50%;
          width: 9px;
          height: 9px;
          border-radius: 50%;
          background-color: #F7F5F0;
          box-shadow: 0 0 12px rgba(247, 245, 240, 0.55);
          will-change: transform;
        }

        .login-dot.is-lead {
          width: 10px;
          height: 10px;
          background-color: #E06D53;
          box-shadow: 0 0 16px rgba(224, 109, 83, 0.85), 0 0 32px rgba(201, 75, 60, 0.4);
        }

        .login-stage-footer {
          position: absolute;
          left: 28px;
          right: 28px;
          bottom: 24px;
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 1rem;
          flex-wrap: wrap;
        }

        .login-stage-code {
          font-family: var(--font-mono);
          font-size: 0.7rem;
          font-weight: 600;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: #F3A69B;
          margin-bottom: 0.2rem;
        }

        .login-stage-sub {
          font-family: var(--font-sans);
          font-size: 0.82rem;
          color: rgba(247, 245, 240, 0.74);
          line-height: 1.4;
        }

        .login-stage-pips {
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
          padding-bottom: 0.2rem;
        }

        .login-stage-pip {
          width: 6px;
          height: 6px;
          border-radius: 999px;
          background-color: rgba(247, 245, 240, 0.22);
          transition: width 0.32s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.32s ease;
        }

        .login-stage-pip.is-active {
          width: 20px;
          background-color: #C94B3C;
        }
      `}</style>
    </div>
  );
}

