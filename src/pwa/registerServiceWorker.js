/**
 * SUPOSHIT – Service Worker Registration & Lifecycle Management
 */

let swRegistration = null;

export function getServiceWorkerRegistration() {
  return swRegistration;
}

export function registerServiceWorker(config = {}) {
  const { onUpdate, onSuccess, onError } = config;

  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return Promise.resolve(null);
  }

  // Register once page loads to not delay initial critical rendering
  return new Promise((resolve) => {
    const handleRegister = async () => {
      try {
        const registration = await navigator.serviceWorker.register('/sw.js', {
          scope: '/',
        });

        swRegistration = registration;

        // Check for updates on register
        registration.addEventListener('updatefound', () => {
          const installingWorker = registration.installing;
          if (!installingWorker) return;

          installingWorker.addEventListener('statechange', () => {
            if (installingWorker.state === 'installed') {
              if (navigator.serviceWorker.controller) {
                // New content is available; please refresh.
                console.log('[PWA] New application version is available.');
                if (onUpdate) onUpdate(registration);
              } else {
                // Content is cached for offline use.
                console.log('[PWA] Application shell cached for offline readiness.');
                if (onSuccess) onSuccess(registration);
              }
            }
          });
        });

        // Periodic check for updates every 60 minutes
        setInterval(() => {
          registration.update().catch((err) => {
            console.warn('[PWA] Background update check failed:', err);
          });
        }, 60 * 60 * 1000);

        resolve(registration);
      } catch (error) {
        console.error('[PWA] Service worker registration failed:', error);
        if (onError) onError(error);
        resolve(null);
      }
    };

    if (document.readyState === 'complete') {
      handleRegister();
    } else {
      window.addEventListener('load', handleRegister);
    }
  });
}

/**
 * Trigger immediate activation of a waiting service worker and reload client
 */
export function activateWaitingWorker() {
  if (swRegistration && swRegistration.waiting) {
    swRegistration.waiting.postMessage({ type: 'SKIP_WAITING' });
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      window.location.reload();
    }, { once: true });
  } else {
    window.location.reload();
  }
}

/**
 * Manually trigger service worker update check
 */
export async function checkForServiceWorkerUpdates() {
  if (swRegistration) {
    try {
      await swRegistration.update();
    } catch (e) {
      console.warn('[PWA] Manual update check error:', e);
    }
  }
}
