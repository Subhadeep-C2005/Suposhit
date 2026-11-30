import { apiClient } from './apiClient';
import { MOCK_ANGANWADI_DASHBOARD_DATA } from '../data/mockAnganwadiData';
import { IS_MOCK_AUTH_ENABLED } from './authService';

/**
 * Dashboard Service Layer for SUPOSHIT
 * 
 * Separates API/Mock data handling from UI presentation components.
 * When real backend endpoints are ready, toggling mock mode queries apiClient.
 */
export const dashboardService = {
  isMock: IS_MOCK_AUTH_ENABLED,

  /**
   * Fetch comprehensive Anganwadi Worker Dashboard data
   * 
   * @param {string} [centreId]
   * @returns {Promise<typeof MOCK_ANGANWADI_DASHBOARD_DATA>}
   */
  async getAnganwadiDashboardData(centreId) {
    if (this.isMock) {
      // Simulate realistic network query delay
      await new Promise((resolve) => setTimeout(resolve, 220));
      return JSON.parse(JSON.stringify(MOCK_ANGANWADI_DASHBOARD_DATA));
    }

    const endpoint = centreId
      ? `/dashboard/anganwadi?centreId=${encodeURIComponent(centreId)}`
      : '/dashboard/anganwadi';

    return await apiClient.get(endpoint);
  },

  /**
   * Fetch priority follow-ups
   */
  async getPriorityFollowUps(centreId) {
    const data = await this.getAnganwadiDashboardData(centreId);
    return data.priorityFollowUps;
  },

  /**
   * Fetch upcoming measurement schedule
   */
  async getUpcomingSchedule(centreId) {
    const data = await this.getAnganwadiDashboardData(centreId);
    return data.upcomingSchedule;
  },
};

export default dashboardService;
