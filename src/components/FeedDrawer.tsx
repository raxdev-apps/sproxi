import React from 'react';
import { Coins } from 'lucide-react';
import { FOOD_CATALOG } from '../core/catalog';
import { getT } from '../core/i18n';
import type { FoodId, SproxiState } from '../core/types';
import { DrawerShell } from './DrawerShell';

interface FeedDrawerProps {
  state: SproxiState;
  onFeed: (foodId: FoodId) => void;
  onClose: () => void;
}

export const FeedDrawer: React.FC<FeedDrawerProps> = ({ state, onFeed, onClose }) => {
  const t = getT(state.language);

  return (
    <DrawerShell
      title={t.dock.feed}
      subtitle={`${t.coinsLabel}: ${state.coins} · ${t.stats.hunger}: ${Math.round(state.hunger)}%`}
      onClose={onClose}
    >
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {FOOD_CATALOG.map((item) => {
          const copy = t.foods[item.id];
          const canAfford = state.coins >= item.cost;
          const isHighlight = item.isRemedy && state.sick;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onFeed(item.id)}
              disabled={!canAfford}
              className={`group flex min-h-[84px] flex-col justify-between rounded-2xl border p-3.5 text-left transition-all active:scale-[0.98] ${
                isHighlight
                  ? 'border-[#6B9B42] bg-[#F1F7E9]'
                  : 'border-[#3A2D24]/10 bg-white hover:border-[#6B9B42]/45'
              } ${!canAfford ? 'cursor-not-allowed opacity-50' : ''}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span
                    className="h-3.5 w-3.5 shrink-0 rounded-full"
                    style={{ backgroundColor: item.accentColor }}
                    aria-hidden="true"
                  />
                  <span className="font-display text-sm font-semibold text-[#3A2D24]">
                    {copy.name}
                  </span>
                </div>
                <span className="font-mono-num flex shrink-0 items-center gap-1 text-xs font-semibold text-[#8A6110]">
                  {item.cost === 0 ? (
                    <span className="text-[#558430]">{state.language === 'sl' ? 'Brezplačno' : 'Free'}</span>
                  ) : (
                    <>
                      <Coins className="h-3.5 w-3.5 text-[#D99B26]" />
                      {item.cost}
                    </>
                  )}
                </span>
              </div>
              <p className="mt-2 text-xs leading-snug text-[#736255]">{copy.desc}</p>
            </button>
          );
        })}
      </div>
    </DrawerShell>
  );
};
