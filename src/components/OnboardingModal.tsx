import React, { useState } from 'react';
import { Sprout } from 'lucide-react';
import { getT } from '../core/i18n';
import type { GameMode, Language } from '../core/types';
import babyMasterImg from '../assets/images/sproxi_baby_master_1797778509146.jpg';

interface OnboardingModalProps {
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  onComplete: (name: string, mode: GameMode, startAsEgg: boolean) => void;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  language,
  onChangeLanguage,
  onComplete,
}) => {
  const t = getT(language);
  const [name, setName] = useState(t.defaultPetName);
  const [mode, setMode] = useState<GameMode>('balanced');

  const handleLangSwitch = (nextLang: Language) => {
    const prevDefault = getT(language).defaultPetName;
    onChangeLanguage(nextLang);
    if (name === prevDefault || !name.trim()) {
      setName(getT(nextLang).defaultPetName);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A2018]/48 p-4">
      <div className="animate-pop-in max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-3xl border border-[#3A2D24]/12 bg-[#FFFDF8] p-6 text-[#3A2D24] shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sprout className="h-5 w-5 text-[#6B9B42]" />
            <span className="font-display text-base font-bold tracking-tight">Sproxi</span>
          </div>
          <div className="flex rounded-xl bg-[#EDE4D6] p-0.5">
            {(['sl', 'en'] as Language[]).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => handleLangSwitch(l)}
                className={`min-h-[32px] rounded-lg px-2.5 text-xs font-semibold uppercase transition-colors ${
                  language === l ? 'bg-[#FFFDF8] text-[#3A2D24] shadow-2xs' : 'text-[#736255]'
                }`}
              >
                {l}
              </button>
            ))}
          </div>
        </div>

        {/* Canonical Sproxi master portrait medallion */}
        <div className="mt-4 flex items-center gap-4">
          <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-[#3A2D24]/10 bg-[#F4F1EA] shadow-xs">
            <img
              src={babyMasterImg}
              alt="Sproxi"
              className="h-full w-full object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-xl font-bold leading-snug tracking-tight text-[#3A2D24] [text-wrap:balance]">
              {t.onboarding.title}
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-[#736255]">{t.onboarding.subtitle}</p>
          </div>
        </div>

        <div className="mt-5">
          <label className="block text-xs font-semibold text-[#736255]">
            {t.onboarding.nameLabel}
          </label>
          <input
            type="text"
            value={name}
            maxLength={24}
            onChange={(e) => setName(e.target.value)}
            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#3A2D24]/15 bg-white px-3.5 text-sm font-medium text-[#3A2D24] focus:border-[#6B9B42] focus:outline-none"
          />
        </div>

        <div className="mt-4">
          <span className="block text-xs font-semibold text-[#736255]">
            {t.onboarding.modeLabel}
          </span>
          <div className="mt-2 space-y-2">
            {(['balanced', 'cozy', 'challenge'] as GameMode[]).map((m) => {
              const info = t.onboarding.modes[m];
              const active = mode === m;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={`flex w-full flex-col items-start rounded-2xl border px-3.5 py-2.5 text-left transition-colors ${
                    active
                      ? 'border-[#6B9B42] bg-[#F1F7E9]'
                      : 'border-[#3A2D24]/10 bg-white hover:bg-[#FAF6EE]'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="font-display text-sm font-semibold text-[#3A2D24]">
                      {info.title}
                    </span>
                    {'tag' in info && (
                      <span className="text-[11px] font-semibold text-[#558430]">{info.tag}</span>
                    )}
                  </div>
                  <span className="mt-0.5 text-xs text-[#736255]">{info.desc}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => onComplete(name, mode, false)}
            className="min-h-[48px] w-full rounded-2xl bg-[#3A2D24] px-5 py-3 text-sm font-semibold text-[#FFFDF8] transition-transform hover:bg-[#4D3C30] active:scale-[0.98]"
          >
            {language === 'sl' ? 'Začni z dojenčkom Kalčkom' : 'Start with Baby Sproxi'}
          </button>
          <button
            type="button"
            onClick={() => onComplete(name, mode, true)}
            className="min-h-[42px] w-full rounded-2xl border border-[#3A2D24]/14 bg-white px-4 py-2 text-xs font-semibold text-[#736255] hover:bg-[#F5EFE6] hover:text-[#3A2D24]"
          >
            {t.onboarding.startBtn}
          </button>
        </div>
      </div>
    </div>
  );
};
