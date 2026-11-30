import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { useAuthStore } from '../../store/useAuthStore';
import { ROLE_MOBILE_NAVIGATION } from '../../constants/navigation';
import { ROLES } from '../../constants/roles';
import { cn } from '../../utils/cn';

export const MobileNavigation = ({ onOpenMenu }) => {
  const location = useLocation();
  const { currentRole } = useAppStore();
  const { userRole } = useAuthStore();

  const activeRole = userRole || currentRole || ROLES.ANGANWADI_WORKER;
  const tabs = ROLE_MOBILE_NAVIGATION[activeRole] || ROLE_MOBILE_NAVIGATION[ROLES.ANGANWADI_WORKER];

  return (
    <nav
      className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E8EEE6] px-2 py-1 shadow-lg"
      aria-label="Mobile Bottom Navigation"
    >
      <div className="flex items-center justify-around h-15 max-w-md mx-auto">
        {tabs.map((tab, idx) => {
          const Icon = tab.icon;
          const isAction = tab.isAction;
          const isActive = location.pathname === tab.path;

          if (isAction) {
            return (
              <div key={tab.name} className="flex-1 flex justify-center -mt-4">
                <Link
                  to={tab.path}
                  className={cn(
                    'w-12 h-12 rounded-full flex items-center justify-center shadow-md transition-all active:scale-95',
                    isActive
                      ? 'bg-[#126642] ring-4 ring-[#167D52]/20 text-white'
                      : 'bg-[#167D52] hover:bg-[#126642] text-white shadow-[#167D52]/40'
                  )}
                  aria-label={tab.name}
                  title={tab.name}
                >
                  <Icon className="w-6 h-6" />
                </Link>
              </div>
            );
          }

          return (
            <Link
              key={tab.name}
              to={tab.path}
              className={cn(
                'flex flex-col items-center justify-center flex-1 h-full py-1 transition-colors',
                isActive
                  ? 'text-[#167D52]'
                  : 'text-[#64748B] hover:text-[#167D52]'
              )}
            >
              <Icon className="w-5 h-5" />
              <span className={cn('text-[10px] mt-1', isActive ? 'font-bold' : 'font-medium')}>
                {tab.name}
              </span>
            </Link>
          );
        })}

        {/* Drawer Menu Button */}
        <button
          type="button"
          onClick={onOpenMenu}
          className="flex flex-col items-center justify-center flex-1 h-full py-1 text-[#64748B] hover:text-[#167D52] transition-colors"
          aria-label="Open sidebar menu"
        >
          <Menu className="w-5 h-5" />
          <span className="text-[10px] font-medium mt-1">Menu</span>
        </button>
      </div>
    </nav>
  );
};

export default MobileNavigation;
