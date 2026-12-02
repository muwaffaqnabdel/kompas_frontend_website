import React, { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import PublicNavbar from './PublicNavbar';
import PublicFooter from './PublicFooter';

export default function PublicLayout() {
  const { pathname } = useLocation();
  const [entering, setEntering] = useState(false);
  const [barKey, setBarKey] = useState(0);

  // Scroll ke atas & jalankan animasi transisi lembut tiap berpindah halaman
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    setEntering(true);
    setBarKey((k) => k + 1);

    // Pastikan class animasi dilepas setelah selesai agar position: sticky
    // di halaman Cara Kerja / FAQ tidak pernah terganggu containing block
    const timer = window.setTimeout(() => {
      setEntering(false);
    }, 540);

    return () => window.clearTimeout(timer);
  }, [pathname]);

  const isEventRoute = pathname === '/event' || pathname.startsWith('/event/');

  return (
    <div className="pub-body" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Hairline soft transition shimmer di tepi paling atas */}
      {barKey > 0 && <div key={barKey} className="pub-route-progress-bar" aria-hidden="true" />}

      <PublicNavbar />

      <main
        key={pathname}
        className={entering ? (isEventRoute ? 'pub-route-entering pub-route-event-enter' : 'pub-route-entering') : ''}
        onAnimationEnd={() => setEntering(false)}
        style={{ flex: 1 }}
      >
        <Outlet />
      </main>

      <PublicFooter />

      <style>{`
        .pub-route-progress-bar {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          height: 2.5px;
          z-index: 9999;
          pointer-events: none;
          transform-origin: left center;
          background: linear-gradient(90deg, rgba(201, 75, 60, 0.25) 0%, #C94B3C 60%, #E88B7E 100%);
          animation: pubRouteBarGlide 0.62s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }

        @keyframes pubRouteBarGlide {
          0% {
            transform: scaleX(0);
            opacity: 0.95;
          }
          65% {
            transform: scaleX(0.92);
            opacity: 0.9;
          }
          100% {
            transform: scaleX(1);
            opacity: 0;
          }
        }

        .pub-route-entering {
          animation: pubSoftPageEnter 0.44s cubic-bezier(0.22, 1, 0.36, 1) both;
          will-change: opacity, transform;
        }

        .pub-route-event-enter {
          animation: pubEventPageEnter 0.52s cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        @keyframes pubSoftPageEnter {
          0% {
            opacity: 0;
            transform: translateY(10px);
          }
          100% {
            opacity: 1;
            transform: none;
          }
        }

        @keyframes pubEventPageEnter {
          0% {
            opacity: 0;
            transform: translateY(14px) scale(0.992);
            filter: blur(2.5px);
          }
          100% {
            opacity: 1;
            transform: none;
            filter: none;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .pub-route-progress-bar,
          .pub-route-entering,
          .pub-route-event-enter {
            animation: none !important;
            filter: none !important;
            transform: none !important;
          }
        }
      `}</style>
    </div>
  );
}
