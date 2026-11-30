import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Shield,
  HeartPulse,
  X,
  LogOut,
  LogIn,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { useAuthStore } from '../../store/useAuthStore';
import { cn } from '../../utils/cn';
import { APP_CONFIG, ROLE_LABELS, ROLES } from '../../constants';
import { ROLE_NAVIGATION } from '../../constants/navigation';

export const Sidebar = ({ isMobileOpen = false, onCloseMobile }) => {
  const location = useLocation();
  const { isSidebarOpen, toggleSidebar, currentRole } = useAppStore();
  const { user, userRole, isAuthenticated, logout } = useAuthStore();

  // Role resolution: strictly authenticated role, falling back to currentRole in unauthenticated preview
  const activeRole = userRole || currentRole || ROLES.ANGANWADI_WORKER;
  const navItems = ROLE_NAVIGATION[activeRole] || ROLE_NAVIGATION[ROLES.ANGANWADI_WORKER];

  const roleLabel = ROLE_LABELS[activeRole] || 'Frontline Staff';
  const facility = user?.facility || 'Anganwadi Center 04';
  const jurisdiction = user?.jurisdiction || 'District Rural Unit';

  return (
    <>
      {/* Mobile Drawer Backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-xs lg:hidden transition-opacity"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={cn(
          'fixed top-0 bottom-0 left-0 z-40 flex flex-col bg-white border-r border-[#E8EEE6] transition-all duration-300 ease-in-out',
          // Mobile state
          isMobileOpen ? 'translate-x-0 w-72' : '-translate-x-full lg:translate-x-0',
          // Desktop state
          isSidebarOpen ? 'lg:w-64' : 'lg:w-20'
        )}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between h-16 px-4 border-b border-[#E8EEE6]">
          <Link
            to={isAuthenticated ? '/overview' : '/'}
            className="flex items-center gap-3 overflow-hidden focus:outline-none"
            onClick={() => {
              if (isMobileOpen && onCloseMobile) onCloseMobile();
            }}
          >
            <img
              src="/logo.png"
              alt="SUPOSHIT Logo"
              className="w-9 h-9 rounded-xl object-contain bg-white border border-[#E8EEE6] p-0.5 shrink-0 shadow-sm shadow-[#167D52]/20"
            />
            {(isSidebarOpen || isMobileOpen) && (
              <div className="flex flex-col min-w-0">
                <span className="font-bold text-lg text-[#132A1E] truncate tracking-tight">
                  {APP_CONFIG.NAME}
                </span>
                <span className="text-[10px] text-[#64748B] font-medium uppercase tracking-wider">
                  Child Nutrition
                </span>
              </div>
            )}
          </Link>

          {/* Mobile close button */}
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Center / Sector Role Pill (Expanded state) */}
        {(isSidebarOpen || isMobileOpen) && (
          <div className="p-3 mx-3 my-3 rounded-xl bg-[#EAF6F0] border border-[#9DD2BC]/40">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#167D52] shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-[#167D52] truncate">
                  {roleLabel}
                </p>
                <p className="text-[10px] text-[#334A3E]/80 truncate font-medium">
                  {facility}
                </p>
                <p className="text-[9px] text-[#64748B] truncate">
                  {jurisdiction}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Role-Based Navigation Items */}
        <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isItemActive =
              item.exact
                ? location.pathname === item.path
                : location.pathname === item.path ||
                  (item.path !== '/' && item.path !== '/overview' && location.pathname.startsWith(item.path));

            return (
              <Link
                key={item.name}
                to={item.path}
                onClick={() => {
                  if (isMobileOpen && onCloseMobile) onCloseMobile();
                }}
                className={cn(
                  'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors text-left group',
                  isItemActive
                    ? 'bg-[#167D52] text-white shadow-xs'
                    : 'text-[#334A3E] hover:bg-[#F5F7F2] hover:text-[#167D52]'
                )}
                title={!isSidebarOpen && !isMobileOpen ? item.name : undefined}
              >
                <Icon
                  className={cn(
                    'w-5 h-5 shrink-0 transition-transform group-hover:scale-105',
                    isItemActive ? 'text-white' : 'text-[#64748B] group-hover:text-[#167D52]'
                  )}
                />
                {(isSidebarOpen || isMobileOpen) && (
                  <span className="flex-1 truncate">{item.name}</span>
                )}
                {(isSidebarOpen || isMobileOpen) && item.badge && (
                  <span
                    className={cn(
                      'text-[10px] font-semibold px-2 py-0.5 rounded-full',
                      item.badge === 'Alert' || item.badge === 'SAM' || item.badge === 'Critical'
                        ? 'bg-[#FEE2E2] text-[#991B1B]'
                        : isItemActive
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-100 text-slate-600'
                    )}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* User Session Footer Section in Sidebar */}
        {(isSidebarOpen || isMobileOpen) && (
          <div className="p-3 border-t border-[#E8EEE6] bg-[#F9FAF7]">
            {isAuthenticated ? (
              <div className="flex items-center justify-between gap-2 p-1.5 rounded-xl bg-white border border-[#E8EEE6]">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-[#EAF6F0] text-[#167D52] border border-[#9DD2BC]/60 flex items-center justify-center font-bold text-xs shrink-0">
                    {user?.avatarInitials || user?.name?.slice(0, 2).toUpperCase() || 'US'}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#132A1E] truncate">
                      {user?.name || 'Logged User'}
                    </p>
                    <p className="text-[10px] text-[#64748B] truncate">
                      {user?.designation || roleLabel}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={logout}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-[#DC2626] hover:bg-rose-50 transition-colors shrink-0"
                  title="Sign Out"
                  aria-label="Sign out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="flex items-center justify-center gap-2 w-full py-2 px-3 text-xs font-semibold text-white bg-[#167D52] hover:bg-[#126642] rounded-xl shadow-xs transition-colors"
                onClick={() => {
                  if (isMobileOpen && onCloseMobile) onCloseMobile();
                }}
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Portal Login</span>
              </Link>
            )}
          </div>
        )}

        {/* Desktop Collapse / Expand toggle */}
        <div className="hidden lg:flex items-center justify-between p-3 border-t border-[#E8EEE6] bg-[#F9FAF7]">
          {isSidebarOpen && (
            <span className="text-[11px] text-[#64748B] font-medium px-2">
              v{APP_CONFIG.VERSION}
            </span>
          )}
          <button
            type="button"
            onClick={toggleSidebar}
            className={cn(
              'p-2 rounded-xl text-slate-500 hover:bg-white hover:text-[#167D52] transition-colors border border-transparent hover:border-slate-200',
              !isSidebarOpen && 'mx-auto'
            )}
            aria-label={isSidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
          >
            {isSidebarOpen ? (
              <ChevronLeft className="w-4 h-4" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )}
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
