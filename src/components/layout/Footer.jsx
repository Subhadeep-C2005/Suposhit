import React from 'react';
import { HeartPulse, ShieldCheck } from 'lucide-react';
import { APP_CONFIG } from '../../constants';

export const Footer = () => {
  return (
    <footer className="mt-auto border-t border-[#E8EEE6] bg-white py-5 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#64748B]">
        <div className="flex items-center gap-2">
          <HeartPulse className="w-4 h-4 text-[#167D52]" />
          <span>
            &copy; {new Date().getFullYear()} <strong>{APP_CONFIG.NAME}</strong> &bull; Ministry & State Nutrition Initiative Ready
          </span>
        </div>

        <div className="flex items-center gap-4 text-[11px]">
          <span className="inline-flex items-center gap-1 text-[#167D52] font-medium">
            <ShieldCheck className="w-3.5 h-3.5" />
            Healthcare Data Confidentiality Standard
          </span>
          <span className="font-mono text-slate-400">
            {APP_CONFIG.VERSION}
          </span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
