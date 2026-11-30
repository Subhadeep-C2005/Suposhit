import React from 'react';
import { Wifi, WifiOff, RefreshCw, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useNetworkStatus } from '../../hooks/useNetworkStatus';
import { cn } from '../../utils/cn';

export const NetworkStatusBanner = ({ className = '' }) => {
  const {
    isOffline,
    connectionRestored,
    isChecking,
    checkConnectivity,
  } = useNetworkStatus();

  if (!isOffline && !connectionRestored) {
    return (
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        Application is online.
      </div>
    );
  }

  return (
    <aside
      aria-label="Network Connectivity Notification"
      className={cn(
        'w-full transition-all duration-300 ease-in-out border-b z-40',
        isOffline
          ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
          : 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]',
        className
      )}
    >
      {/* Screen Reader Announcement */}
      <div className="sr-only" role="status" aria-live="assertive" aria-atomic="true">
        {isOffline
          ? 'Notice: Application is currently offline. Static application shell cached. Sensitive data synchronization paused.'
          : 'Notice: Network connection restored. Back online.'}
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm font-medium">
        <div className="flex items-center gap-2.5 min-w-0">
          {isOffline ? (
            <div className="w-6 h-6 rounded-full bg-[#FEF3C7] flex items-center justify-center shrink-0 text-[#D97706]">
              <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
            </div>
          ) : (
            <div className="w-6 h-6 rounded-full bg-[#D1FAE5] flex items-center justify-center shrink-0 text-[#059669]">
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center sm:gap-2 truncate">
            <span className="font-semibold tracking-tight">
              {isOffline ? 'Offline Mode Active' : 'Connection Restored'}
            </span>
            <span className="text-[11px] sm:text-xs opacity-90 truncate">
              {isOffline
                ? 'Application shell cached. Sensitive child records and cloud sync require network connectivity.'
                : 'Back online. Frontline healthcare monitoring and services are connected.'}
            </span>
          </div>
        </div>

        {isOffline && (
          <div className="shrink-0 flex items-center gap-2">
            <button
              type="button"
              onClick={() => checkConnectivity()}
              disabled={isChecking}
              className={cn(
                'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold',
                'bg-white/80 hover:bg-white text-[#92400E] border border-[#FDE68A] shadow-2xs',
                'focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706] transition-all',
                isChecking && 'opacity-60 cursor-not-allowed'
              )}
              title="Test connection to server"
            >
              <RefreshCw
                className={cn('w-3 h-3', isChecking && 'animate-spin')}
                aria-hidden="true"
              />
              <span className="hidden xs:inline">
                {isChecking ? 'Checking...' : 'Check Connection'}
              </span>
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};

export default NetworkStatusBanner;
