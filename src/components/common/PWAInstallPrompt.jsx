import React, { useState, useEffect } from 'react';
import { Download, X, Share, PlusSquare, Smartphone, Check, ShieldCheck } from 'lucide-react';
import { cn } from '../../utils/cn';

const DISMISSAL_KEY = 'suposhit_pwa_install_dismissed_until';
const DISMISSAL_DURATION_MS = 14 * 24 * 60 * 60 * 1000; // 14 days

export const PWAInstallPrompt = () => {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstallable, setIsInstallable] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isDismissed, setIsDismissed] = useState(true); // default true until checked
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [isIos, setIsIos] = useState(false);

  useEffect(() => {
    // 1. Check if already installed / standalone mode
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true ||
      document.referrer.includes('android-app://');

    if (isStandalone) {
      setIsInstalled(true);
      return;
    }

    // 2. Check dismissal cooldown
    const dismissedUntil = localStorage.getItem(DISMISSAL_KEY);
    if (dismissedUntil && Date.now() < parseInt(dismissedUntil, 10)) {
      setIsDismissed(true);
    } else {
      setIsDismissed(false);
    }

    // 3. Detect iOS Safari
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIosDevice = /iphone|ipad|ipod/.test(userAgent);
    const isSafari = /safari/.test(userAgent) && !/chrome|crios|fxios/.test(userAgent);
    if (isIosDevice && isSafari && !isStandalone) {
      setIsIos(true);
      setIsInstallable(true);
    }

    // 4. Capture standard beforeinstallprompt (Chromium, Android, Edge, Desktop Chrome)
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault(); // Prevent standard browser mini-infobar
      setDeferredPrompt(e);
      setIsInstallable(true);
    };

    const handleAppInstalled = () => {
      console.log('[PWA] Application successfully installed.');
      setIsInstalled(true);
      setIsInstallable(false);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (isIos) {
      setShowIosGuide(true);
      return;
    }

    if (!deferredPrompt) {
      return;
    }

    try {
      await deferredPrompt.prompt();
      const choiceResult = await deferredPrompt.userChoice;
      if (choiceResult.outcome === 'accepted') {
        console.log('[PWA] User accepted the installation prompt.');
        setIsInstalled(true);
        setIsInstallable(false);
      } else {
        console.log('[PWA] User dismissed the browser install prompt.');
        handleDismiss();
      }
      setDeferredPrompt(null);
    } catch (err) {
      console.warn('[PWA] Installation prompt failed:', err);
    }
  };

  const handleDismiss = () => {
    setIsDismissed(true);
    setShowIosGuide(false);
    localStorage.setItem(DISMISSAL_KEY, (Date.now() + DISMISSAL_DURATION_MS).toString());
  };

  if (isInstalled || isDismissed || !isInstallable) {
    return null;
  }

  return (
    <>
      {/* Floating Bottom Non-Intrusive Banner */}
      <div
        role="region"
        aria-label="Application Installation Offer"
        className={cn(
          'fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-50 max-w-md w-[calc(100%-2rem)] sm:w-auto',
          'bg-white rounded-2xl shadow-xl border border-[#E8EEE6] p-4 sm:p-5',
          'animate-in fade-in slide-in-from-bottom-4 duration-300'
        )}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            {/* Suposhit App Icon */}
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#167D52] to-[#0E5336] p-2 flex items-center justify-center shrink-0 shadow-sm text-white">
              <Smartphone className="w-6 h-6" aria-hidden="true" />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <h3 className="font-bold text-sm sm:text-base text-[#132A1E] tracking-tight">
                  Install SUPOSHIT
                </h3>
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#EAF6F0] text-[#167D52]">
                  <ShieldCheck className="w-2.5 h-2.5" /> PWA
                </span>
              </div>
              <p className="text-xs text-[#4A6354] mt-1 leading-relaxed">
                Add to your home screen or desktop for fast loading and offline access to the application shell.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDismiss}
            className="p-1.5 -mr-1 -mt-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#167D52]"
            aria-label="Dismiss install suggestion for two weeks"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Action Buttons */}
        <div className="mt-3.5 pt-3 border-t border-[#F0F4EE] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={handleDismiss}
            className="px-3 py-1.5 text-xs font-semibold text-[#4A6354] hover:text-[#132A1E] hover:bg-[#F5F7F2] rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#167D52]"
          >
            Not Now
          </button>

          <button
            type="button"
            onClick={handleInstallClick}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#167D52] hover:bg-[#126642] active:bg-[#0E5336] rounded-xl shadow-xs transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#167D52]"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Install App</span>
          </button>
        </div>
      </div>

      {/* iOS Safari Step-by-Step Instructions Modal */}
      {showIosGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-4 animate-in fade-in"
        >
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-[#E8EEE6] space-y-4">
            <div className="flex items-center justify-between">
              <h4 id="ios-install-title" className="font-bold text-base text-[#132A1E]">
                Install on iPhone or iPad
              </h4>
              <button
                type="button"
                onClick={() => setShowIosGuide(false)}
                className="p-1 rounded-full text-slate-400 hover:bg-slate-100"
                aria-label="Close instructions"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-[#4A6354]">
              Apple iOS requires adding Progressive Web Apps directly via Safari's Share menu:
            </p>

            <ol className="space-y-3 text-xs text-[#132A1E]">
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#EAF6F0] text-[#167D52] font-bold flex items-center justify-center shrink-0 text-[11px]">
                  1
                </span>
                <span>
                  Tap the <strong className="inline-flex items-center gap-1 text-[#167D52]"><Share className="w-3 h-3" /> Share</strong> button in Safari's bottom toolbar.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#EAF6F0] text-[#167D52] font-bold flex items-center justify-center shrink-0 text-[11px]">
                  2
                </span>
                <span>
                  Scroll down the menu and select <strong className="inline-flex items-center gap-1 text-[#167D52]"><PlusSquare className="w-3 h-3" /> Add to Home Screen</strong>.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#EAF6F0] text-[#167D52] font-bold flex items-center justify-center shrink-0 text-[11px]">
                  3
                </span>
                <span>
                  Tap <strong>Add</strong> in the top-right corner to place SUPOSHIT on your home screen.
                </span>
              </li>
            </ol>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowIosGuide(false);
                  handleDismiss();
                }}
                className="w-full py-2 bg-[#167D52] text-white rounded-xl text-xs font-semibold hover:bg-[#126642] transition-colors"
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default PWAInstallPrompt;
