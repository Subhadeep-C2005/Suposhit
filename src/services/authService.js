import { apiClient } from './apiClient.js';
import { mockAuthService } from './mockAuthService.js';

const TOKEN_KEY = 'suposhit_token';
const USER_KEY = 'suposhit_user';

// Set to true during Phase 3B standalone frontend development
// Toggle to false when backend API /auth/login is deployed for team merge
export const IS_MOCK_AUTH_ENABLED =
  typeof import.meta.env !== 'undefined' &&
  import.meta.env.VITE_USE_MOCK_AUTH === 'false'
    ? false
    : true;

/**
 * Authentication Service Facade for SUPOSHIT
 * 
 * Provides a unified contract for UI components. During Phase 3B, it connects
 * to mockAuthService. For production/integration, it queries the backend API.
 */
export const authService = {
  isMockEnabled: IS_MOCK_AUTH_ENABLED,

  async register(registrationData) {
    if (this.isMockEnabled) {
      return await mockAuthService.register(registrationData);
    }
    return await apiClient.post('/auth/register', registrationData);
  },

  async login({ identifier, password, rememberMe = false }) {
    if (this.isMockEnabled) {
      return await mockAuthService.login({ identifier, password, rememberMe });
    }

    // Production real backend path
    const cleanIdentifier = identifier.trim();
    const response = await apiClient.post('/auth/login', {
      identifier: cleanIdentifier,
      password,
    });

    if (response?.token) {
      const storage = rememberMe ? localStorage : sessionStorage;
      localStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      sessionStorage.removeItem(USER_KEY);

      storage.setItem(TOKEN_KEY, response.token);
      if (response.user) {
        storage.setItem(USER_KEY, JSON.stringify(response.user));
      }
    }

    return response;
  },

  async logout() {
    if (this.isMockEnabled) {
      return await mockAuthService.logout();
    }

    try {
      await apiClient.post('/auth/logout', {}).catch(() => {});
    } finally {
      localStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      sessionStorage.removeItem(USER_KEY);
    }
  },

  getStoredToken() {
    return (
      localStorage.getItem(TOKEN_KEY) ||
      sessionStorage.getItem(TOKEN_KEY) ||
      null
    );
  },

  getStoredUser() {
    const raw =
      localStorage.getItem(USER_KEY) ||
      sessionStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },

  isAuthenticated() {
    return Boolean(this.getStoredToken());
  },

  async getCurrentUser() {
    if (this.isMockEnabled) {
      return this.getStoredUser();
    }
    return await apiClient.get('/auth/me');
  },
};

export default authService;
