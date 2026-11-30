/**
 * SUPOSHIT – Network Status & Server Reachability Service
 * 
 * Tracks online/offline states and verifies genuine server connectivity
 * rather than relying solely on naive navigator.onLine events.
 */

class NetworkStatusService {
  constructor() {
    this.isOnline = typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean' ? navigator.onLine : true;
    this.isServerReachable = null; // Verified reachability
    this.wasOffline = false;
    this.connectionRestored = false;
    this.isChecking = false;
    this.lastCheckedAt = null;
    this.subscribers = new Set();
    this.restoredTimeout = null;

    if (typeof window !== 'undefined') {
      this.initListeners();
    }
  }

  initListeners() {
    window.addEventListener('online', () => this.handleBrowserOnline());
    window.addEventListener('offline', () => this.handleBrowserOffline());

    // Initial reachability check if navigator says online
    if (this.isOnline) {
      this.verifyServerConnectivity();
    }
  }

  handleBrowserOnline() {
    const previousOnline = this.isOnline;
    this.isOnline = true;

    // Browser says online; now verify real server reachability
    this.verifyServerConnectivity().then((reachable) => {
      if (this.wasOffline && reachable) {
        this.triggerConnectionRestored();
      }
      this.notify();
    });
  }

  handleBrowserOffline() {
    this.isOnline = false;
    this.isServerReachable = false;
    this.wasOffline = true;
    this.connectionRestored = false;
    if (this.restoredTimeout) {
      clearTimeout(this.restoredTimeout);
      this.restoredTimeout = null;
    }
    this.notify();
  }

  triggerConnectionRestored() {
    this.connectionRestored = true;
    if (this.restoredTimeout) clearTimeout(this.restoredTimeout);
    
    // Auto-clear restored notification after 4.5 seconds
    this.restoredTimeout = setTimeout(() => {
      this.connectionRestored = false;
      this.wasOffline = false;
      this.notify();
    }, 4500);
  }

  /**
   * Probe server reachability via a lightweight non-cached asset with timeout
   */
  async verifyServerConnectivity() {
    if (typeof window === 'undefined' || !this.isOnline) {
      this.isServerReachable = false;
      return false;
    }

    this.isChecking = true;
    this.notify();

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3500);

      const response = await fetch(`/manifest.webmanifest?ping=${Date.now()}`, {
        method: 'HEAD',
        cache: 'no-store',
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      this.isServerReachable = response.ok || response.status === 304;
      this.lastCheckedAt = new Date();
      this.isChecking = false;

      if (!this.isServerReachable) {
        this.wasOffline = true;
      }

      this.notify();
      return this.isServerReachable;
    } catch {
      // Fetch aborted or network down
      this.isServerReachable = false;
      this.wasOffline = true;
      this.isChecking = false;
      this.lastCheckedAt = new Date();
      this.notify();
      return false;
    }
  }

  subscribe(callback) {
    this.subscribers.add(callback);
    // Emit initial state
    callback(this.getState());

    return () => {
      this.subscribers.delete(callback);
    };
  }

  notify() {
    const state = this.getState();
    this.subscribers.forEach((cb) => {
      try {
        cb(state);
      } catch (err) {
        console.error('[NetworkStatusService] Subscriber notification error:', err);
      }
    });
  }

  getState() {
    // Effective connectivity considers both browser signal and actual reachability
    const isEffectiveOnline = this.isOnline && (this.isServerReachable !== false);

    return {
      isOnline: this.isOnline,
      isServerReachable: this.isServerReachable,
      isEffectiveOnline,
      isOffline: !isEffectiveOnline,
      wasOffline: this.wasOffline,
      connectionRestored: this.connectionRestored,
      isChecking: this.isChecking,
      lastCheckedAt: this.lastCheckedAt,
    };
  }
}

export const networkStatusService = new NetworkStatusService();
