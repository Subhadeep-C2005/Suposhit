import React from 'react';
import { PublicNavbar } from './PublicNavbar';
import { PublicFooter } from './PublicFooter';
import { NetworkStatusBanner } from '../common/NetworkStatusBanner';
import { PWAInstallPrompt } from '../common/PWAInstallPrompt';

export const PublicLayout = ({ children }) => {
  return (
    <div className="min-h-screen bg-[#F5F7F2] text-[#132A1E] flex flex-col antialiased selection:bg-[#167D52] selection:text-white">
      {/* Network awareness status banner */}
      <NetworkStatusBanner />

      {/* Clean Public Marketing Navigation Bar */}
      <PublicNavbar />

      {/* Main Public Content */}
      <main className="flex-1">
        {children}
      </main>

      {/* Public Marketing Footer */}
      <PublicFooter />

      {/* Non-intrusive PWA Install Prompt */}
      <PWAInstallPrompt />
    </div>
  );
};

export default PublicLayout;
