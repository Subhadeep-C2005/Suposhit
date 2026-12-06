import { create } from 'zustand';
import { authService } from '../services/authService';
import { useAppStore } from './useAppStore';

const initialUser = authService.getStoredUser();
const initialToken = authService.getStoredToken();

/**
 * Authentication Store for SUPOSHIT
 * 
 * Manages user session, authentication status, and error states.
 * User role is derived solely from the authenticated response.
 */
export const useAuthStore = create((set, get) => ({
  user: initialUser,
  token: initialToken,
  isAuthenticated: Boolean(initialToken && initialUser),
  userRole: initialUser?.role || null,
  isLoading: false,
  isRestoringSession: false,
  error: null,

  /**
   * Execute registration against the auth service (mock or real)
   */
  register: async (registrationData) => {
    set({ isLoading: true, error: null });
    try {
      const response = await authService.register(registrationData);
      set({ isLoading: false, error: null });
      return response;
    } catch (err) {
      const rawMessage = err?.data?.message || err?.message;
      const errorMessage =
        rawMessage === 'Failed to fetch'
          ? 'Unable to connect to registration server. Please verify network or try again later.'
          : rawMessage ||
            'Registration submission failed. Please check your information and try again.';
      set({
        isLoading: false,
        error: errorMessage,
      });
      throw err;
    }
  },

  /**
   * Execute login against the auth service (mock or real)
   */
  login: async ({ identifier, password, rememberMe }) => {
    set({ isLoading: true, error: null });
    try {
      const response = await authService.login({ identifier, password, rememberMe });
      
      const user = response?.user || null;
      const token = response?.token || null;
      const userRole = user?.role || null;

      set({
        user,
        token,
        isAuthenticated: true,
        userRole,
        isLoading: false,
        error: null,
      });

      // Synchronize role with application store
      if (userRole) {
        useAppStore.getState().setCurrentRole(userRole);
      }

      return response;
    } catch (err) {
      const rawMessage = err?.data?.message || err?.message;
      const errorMessage =
        rawMessage === 'Failed to fetch'
          ? 'Unable to connect to authentication server. Please verify backend or try again later.'
          : rawMessage ||
            'Authentication failed. Please verify your credentials and try again.';
      set({
        isLoading: false,
        error: errorMessage,
      });
      throw err;
    }
  },

  /**
   * Log out and reset session state
   */
  logout: async () => {
    set({ isLoading: true });
    try {
      await authService.logout();
    } finally {
      set({
        user: null,
        token: null,
        isAuthenticated: false,
        userRole: null,
        isLoading: false,
        error: null,
      });
    }
  },

  /**
   * Restore and re-verify existing session on application boot
   */
  restoreSession: async () => {
    set({ isRestoringSession: true });
    try {
      const storedToken = authService.getStoredToken();
      const storedUser = authService.getStoredUser();

      if (storedToken && storedUser) {
        set({
          user: storedUser,
          token: storedToken,
          isAuthenticated: true,
          userRole: storedUser.role || null,
          isRestoringSession: false,
        });

        if (storedUser.role) {
          useAppStore.getState().setCurrentRole(storedUser.role);
        }
      } else {
        set({
          user: null,
          token: null,
          isAuthenticated: false,
          userRole: null,
          isRestoringSession: false,
        });
      }
    } catch {
      set({
        user: null,
        token: null,
        isAuthenticated: false,
        userRole: null,
        isRestoringSession: false,
      });
    }
  },

  /**
   * Clear any active error message
   */
  clearError: () => set({ error: null }),
}));

export default useAuthStore;
