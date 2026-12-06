import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, ExternalLink, Code2 } from 'lucide-react';
import { APP_CONFIG } from '../../constants';

export const PublicFooter = () => {
  const currentYear = new Date().getFullYear();

  const handleScrollTo = (e, href) => {
    e.preventDefault();
    const element = document.querySelector(href);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <footer id="contact" className="bg-[#0C1E15] text-[#94A3B8] pt-12 pb-8 border-t border-[#167D52]/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* 4 Balanced Columns */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10 pb-10 border-b border-white/10">
          {/* Column 1: Brand */}
          <div className="space-y-3.5">
            <div className="flex items-center gap-2.5">
              <img
                src="/logo.png"
                alt="SUPOSHIT Logo"
                className="w-9 h-9 rounded-xl object-contain bg-white p-0.5 border border-white/10 shadow-xs"
              />
              <div>
                <span className="font-bold text-lg text-white tracking-tight leading-none block">
                  {APP_CONFIG.NAME}
                </span>
                <span className="text-[11px] text-[#9DD2BC] font-medium tracking-wide">
                  {APP_CONFIG.TAGLINE}
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Smart child nutrition and growth intelligence platform supporting longitudinal
              anthropometric monitoring, WHO z-score assessments, and early-warning faltering detection.
            </p>

            <div>
              <span className="inline-block text-[11px] font-medium text-emerald-400 bg-white/5 border border-white/10 px-2.5 py-1 rounded-md">
                Child Health &amp; Growth Monitoring Framework
              </span>
            </div>
          </div>

          {/* Column 2: Navigation */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-white uppercase tracking-wider">
              Navigation
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <a
                  href="#hero"
                  onClick={(e) => handleScrollTo(e, '#hero')}
                  className="hover:text-white transition-colors"
                >
                  Home
                </a>
              </li>
              <li>
                <a
                  href="#about"
                  onClick={(e) => handleScrollTo(e, '#about')}
                  className="hover:text-white transition-colors"
                >
                  About
                </a>
              </li>
              <li>
                <a
                  href="#features"
                  onClick={(e) => handleScrollTo(e, '#features')}
                  className="hover:text-white transition-colors"
                >
                  Core Features
                </a>
              </li>
              <li>
                <a
                  href="#preview"
                  onClick={(e) => handleScrollTo(e, '#preview')}
                  className="hover:text-white transition-colors"
                >
                  Platform Preview
                </a>
              </li>
              <li>
                <a
                  href="#how-it-works"
                  onClick={(e) => handleScrollTo(e, '#how-it-works')}
                  className="hover:text-white transition-colors"
                >
                  How It Works
                </a>
              </li>
            </ul>
          </div>

          {/* Column 3: Platform Access */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-white uppercase tracking-wider">
              Platform Access
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link to="/login" className="hover:text-white transition-colors">
                  Anganwadi Worker
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-white transition-colors">
                  District Supervisor
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-white transition-colors">
                  Medical Officer
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-white transition-colors">
                  School Health Coordinator
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-white transition-colors">
                  Parent / Guardian
                </Link>
              </li>
            </ul>
            <div className="pt-1">
              <Link
                to="/register"
                className="text-xs font-medium text-emerald-400 hover:text-emerald-300 transition-colors inline-flex items-center gap-1"
              >
                <span>Create an Account</span>
                <span aria-hidden="true">&rarr;</span>
              </Link>
            </div>
          </div>

          {/* Column 4: Project Information */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-white uppercase tracking-wider">
              Project Information
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed">
              Open-source child healthcare architecture developed for clinical evaluation and field research.
            </p>
            <div>
              <a
                href="https://github.com/Subhadeep-C2005/Suposhit"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white text-xs font-medium transition-colors border border-white/10"
              >
                <Code2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>GitHub Repository</span>
                <ExternalLink className="w-3 h-3 text-slate-400 ml-1" />
              </a>
            </div>
            <div className="pt-1 space-y-1">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                Technology Stack
              </span>
              <p className="text-xs text-slate-300 leading-relaxed">
                React 19 &bull; Vite &bull; Tailwind CSS &bull; TanStack Query &bull; IndexedDB &bull; Python ML
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Copyright & Clinical Disclaimer */}
        <div className="pt-6 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p className="text-center md:text-left">
            &copy; {currentYear} {APP_CONFIG.NAME}. {APP_CONFIG.TAGLINE}
          </p>
          <p className="text-center md:text-right text-[11px] max-w-xl text-slate-400 leading-relaxed">
            <strong>Clinical Disclaimer:</strong> SUPOSHIT is a growth-monitoring and decision-support tool based on published WHO child growth standards. It is not a substitute for professional clinical medical diagnosis. All demo records utilize synthetic fixtures.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default PublicFooter;
