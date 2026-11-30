import { ROLES } from '../constants/roles';
import { ApiError } from './apiClient';

const TOKEN_KEY = 'suposhit_token';
const USER_KEY = 'suposhit_user';

/**
 * ============================================================================
 * SUPOSHIT DEVELOPMENT MOCK AUTHENTICATION SERVICE (TEMPORARY)
 * ============================================================================
 * 
 * Notice: This service simulates backend authentication during frontend
 * development while backend/database APIs are developed by team members.
 * The interface mirrors the future production authService for seamless replacement.
 */

export const MOCK_USERS = [
  {
    id: 'usr_awc_001',
    identifier: 'anganwadi@suposhit.gov.in',
    mobile: '9876543210',
    password: 'Anganwadi@123',
    name: 'Sunita Devi',
    role: ROLES.ANGANWADI_WORKER,
    designation: 'Anganwadi Worker (AWW)',
    facility: 'Anganwadi Center 04',
    jurisdiction: 'Sector 02 &bull; Rampur Block',
    avatarInitials: 'SD',
  },
  {
    id: 'usr_sch_002',
    identifier: 'school@suposhit.gov.in',
    mobile: '9876543211',
    password: 'School@123',
    name: 'Rajesh Kumar',
    role: ROLES.SCHOOL_STAFF,
    designation: 'School Health Coordinator',
    facility: 'Govt Model Primary School',
    jurisdiction: 'Cluster 07 &bull; Rampur East',
    avatarInitials: 'RK',
  },
  {
    id: 'usr_doc_003',
    identifier: 'doctor@suposhit.gov.in',
    mobile: '9876543212',
    password: 'Doctor@123',
    name: 'Dr. Priya Nair',
    role: ROLES.HEALTHCARE_PROFESSIONAL,
    designation: 'Medical Officer (Pediatrics / NRC)',
    facility: 'Primary Health Centre (PHC) Rampur',
    jurisdiction: 'Block Referral Unit',
    avatarInitials: 'PN',
  },
  {
    id: 'usr_par_004',
    identifier: 'parent@suposhit.gov.in',
    mobile: '9876543213',
    password: 'Parent@123',
    name: 'Meena Verma',
    role: ROLES.PARENT,
    designation: 'Parent / Primary Guardian',
    facility: 'Child: Aarav Verma (3y 4m)',
    jurisdiction: 'Linked to AWC-04',
    avatarInitials: 'MV',
  },
  {
    id: 'usr_sup_005',
    identifier: 'supervisor@suposhit.gov.in',
    mobile: '9876543214',
    password: 'Supervisor@123',
    name: 'Anjali Deshmukh',
    role: ROLES.SUPERVISOR,
    designation: 'CDPO / District Supervisor',
    facility: 'Women & Child Development Office',
    jurisdiction: '48 Anganwadi Centers &bull; District Rural',
    avatarInitials: 'AD',
  },
];

export const mockAuthService = {
  /**
   * Simulate authentication call with realistic latency
   */
  async login({ identifier, password, rememberMe = false }) {
    // Artificial latency for realistic async state & spinner verification
    await new Promise((resolve) => setTimeout(resolve, 350));

    const cleanId = (identifier || '').trim().toLowerCase();

    // Trigger simulated network error on explicit test keyword
    if (cleanId === 'network.error' || cleanId === 'network.error@suposhit.gov.in') {
      throw new ApiError(
        'Simulated network failure. Server is unreachable. Please verify connection.',
        0,
        null
      );
    }

    // Match by email or 10-digit mobile number
    const matchedUser = MOCK_USERS.find(
      (u) =>
        u.identifier.toLowerCase() === cleanId ||
        u.mobile === cleanId
    );

    if (!matchedUser) {
      throw new ApiError(
        'User not found. Please check your registered email or 10-digit mobile number.',
        404,
        { code: 'USER_NOT_FOUND' }
      );
    }

    if (matchedUser.password !== password) {
      throw new ApiError(
        'Incorrect password. Please verify credentials or reset via your supervisor.',
        401,
        { code: 'INVALID_CREDENTIALS' }
      );
    }

    // Generate safe user profile (without password)
    const { password: _, ...userProfile } = matchedUser;
    const token = `mock-suposhit-jwt-${matchedUser.role}-${Date.now()}`;

    // Store session according to rememberMe preference
    const storage = rememberMe ? localStorage : sessionStorage;
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    sessionStorage.removeItem(USER_KEY);

    storage.setItem(TOKEN_KEY, token);
    storage.setItem(USER_KEY, JSON.stringify(userProfile));

    return {
      token,
      user: userProfile,
      message: 'Mock authentication successful (Development Mode)',
    };
  },

  /**
   * Log out and clear all session storage
   */
  async logout() {
    await new Promise((resolve) => setTimeout(resolve, 150));
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    sessionStorage.removeItem(USER_KEY);
    return { success: true };
  },

  /**
   * Restore stored session on page reload
   */
  getStoredUser() {
    const raw = localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },

  getStoredToken() {
    return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
  },

  isAuthenticated() {
    return Boolean(this.getStoredToken());
  },
};

export default mockAuthService;
