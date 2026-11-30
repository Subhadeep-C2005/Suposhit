import { create } from 'zustand';
import { ROLES } from '../constants/roles';

/**
 * Global application store using Zustand
 */
export const useAppStore = create((set) => ({
  // App UI state
  isSidebarOpen: true,
  toggleSidebar: () => set((state) => ({ isSidebarOpen: !state.isSidebarOpen })),
  setSidebarOpen: (isOpen) => set({ isSidebarOpen: isOpen }),

  // User session placeholder for Phase 1
  currentRole: ROLES.ANGANWADI_WORKER,
  setCurrentRole: (role) => set({ currentRole: role }),

  // System notification toast state
  notification: null,
  setNotification: (notification) => set({ notification }),
  clearNotification: () => set({ notification: null }),
}));

export default useAppStore;
