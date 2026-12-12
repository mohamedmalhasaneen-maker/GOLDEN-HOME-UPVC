import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary';
import { warmOfflineRuntimeCache } from './pwa/offlineCache';
import './index.css';

// Register Service Worker safely with graceful fallback
try {
  if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
    registerSW({
      immediate: true,
      onRegisteredSW(_swUrl, registration) {
        void warmOfflineRuntimeCache();
        if (registration) {
          const checkUpdate = () => {
            if (navigator.onLine) {
              registration.update().catch(() => {});
            }
          };
          setInterval(checkUpdate, 60 * 60 * 1000);
          window.addEventListener('online', checkUpdate);
          document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') {
              checkUpdate();
            }
          });
        }
      },
      onRegisterError(error) {
        console.warn('[PWA] Service Worker registration warning:', error);
      },
    });
  }
} catch (err) {
  console.warn('[PWA] Service Worker setup skipped:', err);
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary context="AppRoot" fallbackTitle="نظام GOLDEN HOME - عطل مفاجئ في الواجهة">
      <App />
    </ErrorBoundary>
  </StrictMode>
);
