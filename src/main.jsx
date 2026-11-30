import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/index.css';
import App from './App.jsx';
import { registerServiceWorker } from './pwa/registerServiceWorker';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Register PWA Service Worker for offline application shell readiness
if (typeof window !== 'undefined') {
  registerServiceWorker({
    onSuccess: () => {
      console.log('[PWA] SUPOSHIT application shell cached and ready for offline use.');
    },
    onUpdate: (registration) => {
      console.log('[PWA] New version of SUPOSHIT available.', registration);
    },
  });
}
