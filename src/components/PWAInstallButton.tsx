import React, { useEffect, useState } from 'react';
import { Download, WifiOff } from 'lucide-react';
import { getT } from '../core/i18n';
import type { Language } from '../core/types';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return { isInstallable: !!deferredPrompt, isInstalled, isIOS, install };
}

export const PWAInstallButton: React.FC<{ language: Language }> = ({ language }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const t = getT(language);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#5C8D3E] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#4D7833] whitespace-nowrap shrink-0"
      >
        <Download className="h-3.5 w-3.5" />
        {t.pwa.installBtn}
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#1E2A23]/15 bg-white px-3 py-1.5 text-xs font-semibold text-[#1E2A23] hover:bg-[#EDF3EE] whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5" />
          {t.pwa.iosBtn}
        </button>
        {showGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#18241D]/50 p-4">
            <div className="w-full max-w-sm rounded-3xl bg-[#F7FAF8] p-6 shadow-xl">
              <h3 className="font-display text-base font-semibold text-[#1E2A23]">{t.pwa.iosTitle}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#4D6055]">{t.pwa.iosBody}</p>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="mt-5 min-h-[44px] w-full rounded-xl bg-[#1E2A23] py-2 text-sm font-semibold text-white"
              >
                {t.actions.close}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC<{ language: Language }> = ({ language }) => {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const t = getT(language);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div className="fixed top-16 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-xl border border-[#D99B26]/40 bg-[#FDF8EC] px-3.5 py-2 text-xs font-medium text-[#7A540E] shadow-md">
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>{t.pwa.offlineBanner}</span>
    </div>
  );
};
