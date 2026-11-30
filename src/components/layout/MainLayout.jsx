import React, { useState } from 'react';
import { Sidebar } from './Sidebar';
import { TopNavbar } from './TopNavbar';
import { MobileNavigation } from './MobileNavigation';
import { Footer } from './Footer';
import { NetworkStatusBanner } from '../common/NetworkStatusBanner';
import { PWAInstallPrompt } from '../common/PWAInstallPrompt';
import { useAppStore } from '../../store/useAppStore';
import { cn } from '../../utils/cn';

export const MainLayout = ({ children }) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { isSidebarOpen } = useAppStore();

  return (
    <div className="min-h-screen bg-[#F5F7F2] text-[#132A1E] flex flex-col antialiased">
      {/* Network and Offline Awareness Status Banner */}
      <NetworkStatusBanner />

      {/* Sidebar Navigation */}
      <Sidebar
        isMobileOpen={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
      />

      {/* Main Content Area */}
      <div
        className={cn(
          'flex-1 flex flex-col transition-all duration-300 ease-in-out',
          isSidebarOpen ? 'lg:pl-64' : 'lg:pl-20'
        )}
      >
        {/* Top App Header */}
        <TopNavbar onOpenMobileMenu={() => setIsMobileMenuOpen(true)} />

        {/* Page Content Viewport */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-7xl w-full mx-auto pb-24 lg:pb-8">
          {children}
        </main>

        {/* Footer */}
        <Footer />
      </div>

      {/* Mobile Smartphone Bottom Navigation Bar */}
      <MobileNavigation onOpenMenu={() => setIsMobileMenuOpen(true)} />

      {/* Non-intrusive PWA Install Offer */}
      <PWAInstallPrompt />
    </div>
  );
};

export default MainLayout;
