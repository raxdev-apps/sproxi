import React, { useState } from 'react';
import { Check, Copy, Globe, Sprout, TreePine } from 'lucide-react';
import { CONTINENTS } from '../core/catalog';
import { getT } from '../core/i18n';
import type { ContinentId, SproxiState } from '../core/types';
import { DrawerShell } from './DrawerShell';

interface LineageDrawerProps {
  state: SproxiState;
  onCreateSeed: (continent: ContinentId) => string | null;
  onPlantSeed: (code: string) => void;
  onClose: () => void;
}

export const LineageDrawer: React.FC<LineageDrawerProps> = ({
  state,
  onCreateSeed,
  onPlantSeed,
  onClose,
}) => {
  const t = getT(state.language);
  const [selectedContinent, setSelectedContinent] = useState<ContinentId>('EU');
  const [lastCode, setLastCode] = useState<string | null>(
    state.seeds.given[state.seeds.given.length - 1]?.code ?? null,
  );
  const [copied, setCopied] = useState(false);
  const [inputCode, setInputCode] = useState('');

  const handleCreate = () => {
    const code = onCreateSeed(selectedContinent);
    if (code) setLastCode(code);
  };

  const handleCopy = () => {
    if (!lastCode) return;
    navigator.clipboard?.writeText(lastCode).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handlePlant = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputCode.trim()) return;
    onPlantSeed(inputCode);
    setInputCode('');
  };

  const reachedCount = state.seeds.continentsReached.length;
  const nextTreeGoal = (state.seeds.treesPlanted + 1) * 5;

  return (
    <DrawerShell title={t.lineage.title} subtitle={t.lineage.subtitle} onClose={onClose} wide>
      <div className="space-y-5">
        {/* Stylized World Lineage Map */}
        <div className="rounded-2xl border border-[#3A2D24]/10 bg-white p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-[#6B9B42]" />
              <h3 className="font-display text-sm font-bold text-[#3A2D24]">
                {t.lineage.mapTitle}
              </h3>
            </div>
            <span className="font-mono-num text-xs font-semibold text-[#5A8738]">
              {t.lineage.continentsCount(reachedCount)}
            </span>
          </div>

          <div className="relative mt-3 h-44 w-full overflow-hidden rounded-xl bg-[#F4EFE4]">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full">
              {/* Soft stylized continent silhouettes */}
              <path d="M11,22 Q20,16 32,26 Q31,42 22,45 Q13,40 11,22 Z" fill="#DDE6D2" />
              <path d="M25,52 Q36,52 38,68 Q33,84 26,80 Q22,68 25,52 Z" fill="#DDE6D2" />
              <path d="M44,20 Q56,16 61,28 Q58,39 46,38 Q42,30 44,20 Z" fill="#DDE6D2" />
              <path d="M44,44 Q56,42 60,58 Q55,76 47,74 Q41,60 44,44 Z" fill="#DDE6D2" />
              <path d="M62,22 Q82,18 88,36 Q82,50 66,48 Q60,36 62,22 Z" fill="#DDE6D2" />
              <path d="M76,64 Q87,62 91,74 Q85,82 76,78 Q73,70 76,64 Z" fill="#DDE6D2" />
            </svg>

            {CONTINENTS.map((c) => {
              const active = state.seeds.continentsReached.includes(c.id);
              return (
                <div
                  key={c.id}
                  style={{ left: `${c.x}%`, top: `${c.y}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 text-center"
                >
                  <div
                    className={`mx-auto h-3.5 w-3.5 rounded-full border-2 border-white shadow-xs ${
                      active ? 'bg-[#6B9B42]' : 'bg-[#B5A89B]'
                    }`}
                  />
                  <span className="mt-0.5 block text-[10px] font-semibold text-[#3A2D24]">
                    {c.id}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Giftable Seeds */}
        <div className="rounded-2xl border border-[#3A2D24]/10 bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 font-display text-sm font-bold text-[#3A2D24]">
              <Sprout className="h-4 w-4 text-[#6B9B42]" />
              {t.lineage.seedsAvailable}
            </span>
            <span className="font-mono-num text-base font-bold text-[#5A8738]">
              {state.seeds.available}
            </span>
          </div>

          {state.seeds.available === 0 && (
            <p className="mt-1.5 text-xs text-[#736255]">{t.lineage.firstSeedHint}</p>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <select
              value={selectedContinent}
              onChange={(e) => setSelectedContinent(e.target.value as ContinentId)}
              className="min-h-[42px] rounded-xl border border-[#3A2D24]/15 bg-[#FAF6EE] px-3 text-xs font-medium text-[#3A2D24]"
            >
              {CONTINENTS.map((c) => (
                <option key={c.id} value={c.id}>
                  {t.lineage.continents[c.id]}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={state.seeds.available <= 0}
              onClick={handleCreate}
              className="min-h-[42px] flex-1 rounded-xl bg-[#3A2D24] px-4 text-xs font-semibold text-[#FFFDF8] hover:bg-[#524034] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {t.lineage.createSeedBtn}
            </button>
          </div>

          {lastCode && (
            <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-[#6B9B42]/30 bg-[#F1F7E9] px-3 py-2">
              <span className="font-mono-num truncate text-xs font-semibold text-[#3C6120]">
                {lastCode}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#3A2D24] shadow-2xs"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-[#6B9B42]" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? t.actions.copied : t.actions.copy}
              </button>
            </div>
          )}
        </div>

        {/* Plant friend's seed */}
        <form onSubmit={handlePlant} className="rounded-2xl border border-[#3A2D24]/10 bg-white p-4">
          <h3 className="font-display text-sm font-bold text-[#3A2D24]">
            {t.lineage.plantSeedTitle}
          </h3>
          <div className="mt-2.5 flex gap-2">
            <input
              type="text"
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value)}
              placeholder={t.lineage.plantPlaceholder}
              className="font-mono-num min-h-[42px] flex-1 rounded-xl border border-[#3A2D24]/15 bg-[#FAF6EE] px-3 text-xs text-[#3A2D24] focus:border-[#6B9B42] focus:outline-none"
            />
            <button
              type="submit"
              className="min-h-[42px] rounded-xl bg-[#6B9B42] px-4 text-xs font-semibold text-white hover:bg-[#5B8636] whitespace-nowrap"
            >
              {t.lineage.plantBtn}
            </button>
          </div>
        </form>

        {/* Real Tree Milestone */}
        <div className="flex items-start gap-3 rounded-2xl border border-[#6B9B42]/25 bg-[#F1F7E9] p-4">
          <TreePine className="mt-0.5 h-5 w-5 shrink-0 text-[#5A8738]" />
          <div>
            <h3 className="font-display text-sm font-bold text-[#3A2D24]">
              {t.lineage.treesTitle}
            </h3>
            <p className="mt-0.5 text-xs text-[#544438]">
              {t.lineage.treesDesc(state.seeds.treesPlanted, nextTreeGoal)}
            </p>
          </div>
        </div>
      </div>
    </DrawerShell>
  );
};
