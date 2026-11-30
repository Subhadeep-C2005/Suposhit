import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, Bell, Wifi, WifiOff, HeartPulse, LogIn, LogOut, Shield, Layers } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { useAuthStore } from '../../store/useAuthStore';
import { useNetworkStatus } from '../../hooks/useNetworkStatus';
import { ROLE_LABELS, APP_CONFIG, ROLES } from '../../constants';
import { cn } from '../../utils/cn';
import { measurementDraftService } from '../../services/measurementDraftService';
import { followUpDraftService } from '../../services/followUpDraftService';

export const TopNavbar = ({ onOpenMobileMenu }) => {
  const navigate = useNavigate();
  const { isSidebarOpen, toggleSidebar, currentRole } = useAppStore();
  const { isAuthenticated, user, userRole, logout } = useAuthStore();
  const { isOffline, isEffectiveOnline } = useNetworkStatus();

  const activeRole = userRole || currentRole || ROLES.ANGANWADI_WORKER;
  const roleName = ROLE_LABELS[activeRole] || 'Frontline Worker';
  const facilityName = user?.facility || 'Anganwadi Center 04';
  const [pendingDraftsCount, setPendingDraftsCount] = useState(0);

  useEffect(() => {
    if (!isAuthenticated) return;
    const userScope = { userId: user?.id || 'usr_aww_001', role: activeRole };
    let isMounted = true;
    async function fetchCounts() {
      try {
        const [mCount, fCount] = await Promise.all([
          measurementDraftService.countPendingDrafts(userScope).catch(() => 0),
          followUpDraftService.countPendingDrafts(userScope).catch(() => 0),
        ]);
        if (isMounted) setPendingDraftsCount(mCount + fCount);
      } catch {
        // safe fallback
      }
    }
    fetchCounts();
  }, [isAuthenticated, user?.id]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E8EEE6] transition-all">
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Left: Sidebar toggle & Brand Logo */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleSidebar}
              className="hidden lg:inline-flex items-center justify-center w-10 h-10 rounded-xl text-[#334A3E] hover:bg-[#EAF6F0] hover:text-[#167D52] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#167D52]"
              aria-label={isSidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
            >
              <Menu className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={onOpenMobileMenu}
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl text-[#334A3E] hover:bg-[#EAF6F0] hover:text-[#167D52] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#167D52]"
              aria-label="Open mobile menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Platform Branding for Mobile/Header */}
            <Link to={isAuthenticated ? '/overview' : '/'} className="flex items-center gap-2.5 group">
              <img
                src="/logo.png"
                alt="SUPOSHIT Logo"
                className="w-9 h-9 rounded-xl object-contain bg-white border border-[#E8EEE6] p-0.5 shadow-sm shadow-[#167D52]/20 transition-transform group-hover:scale-105"
              />
              <div className="flex flex-col">
                <span className="font-bold text-base sm:text-lg tracking-tight text-[#132A1E]">
                  {APP_CONFIG.NAME}
                </span>
                <span className="hidden md:inline-block text-[10px] text-[#64748B] font-medium tracking-wide">
                  Healthy Children. Brighter Tomorrow.
                </span>
              </div>
            </Link>
          </div>

          {/* Right: Operational Badges, Sync Status, Role, Profile */}
          <div className="flex items-center gap-2.5 sm:gap-4">
            {/* Unified Offline Drafts Button for Frontline Staff */}
            {isAuthenticated && (activeRole === ROLES.ANGANWADI_WORKER || activeRole === ROLES.SUPERVISOR) && (
              <Link
                to="/offline-drafts"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-semibold bg-[#F5F7F2] hover:bg-[#EAF6F0] text-[#167D52] border border-[#CBD5E1]/60 transition-colors shadow-2xs"
                title="View Unified Offline Drafts (IndexedDB)"
              >
                <Layers className="w-3.5 h-3.5 text-[#167D52]" />
                <span className="hidden sm:inline">Offline Drafts</span>
                {pendingDraftsCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-amber-500 text-white font-bold animate-pulse">
                    {pendingDraftsCount}
                  </span>
                )}
              </Link>
            )}

            {/* Dynamic Network / Offline PWA indicator */}
            <div
              className={cn(
                'hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition-colors',
                isOffline
                  ? 'bg-[#FEF3C7] text-[#92400E] border-[#FCD34D]'
                  : 'bg-[#DCFCE7] text-[#15803D] border-[#86EFAC]'
              )}
              title={
                isOffline
                  ? 'Offline: Static application shell active. Cloud sync paused.'
                  : 'Online: Verified connection. PWA ready.'
              }
            >
              <span
                className={cn(
                  'w-2 h-2 rounded-full',
                  isOffline ? 'bg-[#D97706]' : 'bg-[#16A34A] animate-pulse'
                )}
              />
              <span className="text-[11px] font-medium">
                {isOffline ? 'Offline Shell' : 'Online'}
              </span>
            </div>

            {/* Active Persona Badge */}
            <div className="hidden md:flex flex-col text-right">
              <span className="text-xs font-semibold text-[#132A1E] flex items-center justify-end gap-1">
                <Shield className="w-3 h-3 text-[#167D52]" />
                {roleName}
              </span>
              <span className="text-[10px] text-[#64748B] truncate max-w-[160px]">
                {facilityName}
              </span>
            </div>

            {/* Notification Bell */}
            <button
              type="button"
              className="relative p-2 rounded-xl text-[#334A3E] hover:bg-[#EAF6F0] hover:text-[#167D52] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#167D52]"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#DC2626] rounded-full ring-2 ring-white" />
            </button>

            {/* User Session / Sign In Link */}
            <div className="flex items-center gap-2 pl-1 border-l border-[#E8EEE6]">
              {isAuthenticated ? (
                <div className="flex items-center gap-2">
                  <div
                    className="w-9 h-9 rounded-xl bg-[#EAF6F0] text-[#167D52] border border-[#9DD2BC]/60 flex items-center justify-center font-bold text-xs shadow-xs"
                    title={`${user?.name || 'Staff'} (${roleName})`}
                  >
                    {user?.avatarInitials || (user?.name ? user.name.slice(0, 2).toUpperCase() : 'US')}
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-[#DC2626] hover:bg-rose-50 transition-colors"
                    title="Sign Out"
                    aria-label="Sign out"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#167D52] hover:bg-[#126642] rounded-xl shadow-xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#167D52]"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Sign In</span>
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default TopNavbar;
