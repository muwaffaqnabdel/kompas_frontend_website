import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';

// Registrasi global Service Worker PWA (mendukung offline fallback, caching asset, & Web Push)
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((registration) => {
        // Cek pembaruan service worker secara berkala saat kembali fokus
        registration.update().catch(() => {});
      })
      .catch((err) => {
        console.warn('[KOMPAS PWA] Service Worker registration skipped:', err);
      });
  });
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
