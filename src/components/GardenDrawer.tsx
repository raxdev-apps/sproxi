import React, { useEffect, useState } from 'react';
import {
  Check,
  Clock,
  CloudRain,
  Droplets,
  Flower2,
  Gem,
  Leaf,
  Lock,
  Snowflake,
  Sparkles,
  Sprout,
  Sun,
  Trophy,
} from 'lucide-react';
import {
  CROP_CATALOG,
  formatRemainingTime,
  getCropMeta,
  type CropId,
  type GardenState,
} from '../core/garden';
import { getT } from '../core/i18n';
import {
  computePersonality,
  DIAMOND_ITEMS,
  isFeatureUnlocked,
  type RaxdevUnlockId,
  type UseRaxdevWalletResult,
} from '../core/raxdevBridge';
import type { FoodId, SproxiState } from '../core/types';
import { DrawerShell } from './DrawerShell';
import type { PendingDiamondSpend } from './RaxdevExchangeModal';

export type WeatherMode = 'clear' | 'rain' | 'blossom' | 'leaves' | 'snow';

interface GardenDrawerProps {
  state: SproxiState;
  garden: GardenState;
  wallet: UseRaxdevWalletResult;
  weather: WeatherMode;
  auroraActive: boolean;
  onSelectWeather: (w: WeatherMode) => void;
  onToggleAurora: () => void;
  onPlantCrop: (plotIndex: number, cropId: CropId) => void;
  onWaterPlot: (plotIndex: number) => void;
  onHarvestPlot: (plotIndex: number, instant?: boolean) => void;
  onFeedFromPantry: (foodId: FoodId) => void;
  onRequestDiamondSpend: (spend: PendingDiamondSpend) => void;
  onClaimGrandDiamond: () => void;
  onOpenExchange: () => void;
  onClose: () => void;
}

const WEATHER_OPTIONS: {
  id: WeatherMode;
  labelSl: string;
  labelEn: string;
  freeAlways?: boolean;
}[] = [
  { id: 'clear', labelSl: 'Jasno', labelEn: 'Clear', freeAlways: true },
  { id: 'rain', labelSl: 'Nežen dež', labelEn: 'Soft Rain', freeAlways: true },
  { id: 'blossom', labelSl: 'Pomladni cvetovi', labelEn: 'Spring Petals' },
  { id: 'leaves', labelSl: 'Jesensko listje', labelEn: 'Autumn Leaves' },
  { id: 'snow', labelSl: 'Snežinke', labelEn: 'Snowfall' },
];

export const GardenDrawer: React.FC<GardenDrawerProps> = ({
  state,
  garden,
  wallet,
  weather,
  auroraActive,
  onSelectWeather,
  onToggleAurora,
  onPlantCrop,
  onWaterPlot,
  onHarvestPlot,
  onFeedFromPantry,
  onRequestDiamondSpend,
  onClaimGrandDiamond,
  onOpenExchange,
  onClose,
}) => {
  const t = getT(state.language);
  const sl = state.language === 'sl';
  const [tab, setTab] = useState<'garden' | 'magic'>('garden');
  const [selectedCrop, setSelectedCrop] = useState<CropId>('wild_berry');
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const hasPlot4 = isFeatureUnlocked('extraPlot4', wallet.unlocks, state);
  const hasPlot5 = isFeatureUnlocked('extraPlot5', wallet.unlocks, state);
  const hasGoldenCan = isFeatureUnlocked('goldenWateringCan', wallet.unlocks, state);
  const hasWeatherStudio = isFeatureUnlocked('weatherStudio', wallet.unlocks, state);
  const hasRoyalAurora = isFeatureUnlocked('royalAuroraPack', wallet.unlocks, state);

  const personality = computePersonality(state, garden.totalHarvests);
  const pantryEntries = (Object.entries(garden.pantry) as [FoodId, number][]).filter(
    ([, qty]) => qty > 0,
  );

  // Grand 1-time achievement (+10 💎 max ever): Adult stage (Lvl 31) OR all 8 milestone badges claimed
  const grandEligible = state.level >= 31 || state.claimedBadges.length >= 8;

  const requestUnlock = (id: RaxdevUnlockId) => {
    const meta = DIAMOND_ITEMS[id];
    onRequestDiamondSpend({
      title: sl ? meta.titleSl : meta.titleEn,
      description: sl ? meta.descSl : meta.descEn,
      diamonds: meta.diamonds,
      waitLabel: sl ? meta.waitLabelSl : meta.waitLabelEn,
      unlockId: id,
      onConfirm: () => undefined,
    });
  };

  const requestInstantHarvest = (plotIndex: number, remText: string) => {
    const meta = DIAMOND_ITEMS.instantHarvest;
    onRequestDiamondSpend({
      title: sl ? meta.titleSl : meta.titleEn,
      description: sl ? meta.descSl : meta.descEn,
      diamonds: meta.diamonds,
      rx: meta.rx,
      waitLabel: sl ? `Počakaj (${remText})` : `Wait (${remText})`,
      useItem: 'instant_harvest',
      onConfirm: () => onHarvestPlot(plotIndex, true),
    });
  };

  const renderWeatherIcon = (id: WeatherMode) => {
    if (id === 'clear') return <Sun className="h-4 w-4 text-[#E6A92E]" />;
    if (id === 'rain') return <CloudRain className="h-4 w-4 text-[#4EA4C2]" />;
    if (id === 'blossom') return <Flower2 className="h-4 w-4 text-[#E06D94]" />;
    if (id === 'leaves') return <Leaf className="h-4 w-4 text-[#D97A3E]" />;
    return <Snowflake className="h-4 w-4 text-[#5D9FD6]" />;
  };

  return (
    <DrawerShell
      title={sl ? 'Vrtiček, Vreme & RAXDEV' : 'Herb Garden, Weather & RAXDEV'}
      subtitle={
        sl
          ? 'Pridelaj brezplačno hrano, zasluži mRX in prilagodi letne čase na vrtu.'
          : 'Grow free snacks, earn mRX, and customize live garden weather.'
      }
      onClose={onClose}
      wide
    >
      {/* Compact uniform RAXDEV bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#3A2D24]/10 bg-[#FAF6EE] px-3.5 py-2.5">
        <div className="font-mono-num flex items-center gap-1.5 text-xs font-bold text-[#3A2D24]">
          <span>{wallet.mrx.toLocaleString(sl ? 'sl-SI' : 'en-US')} mRX</span>
          <span className="text-[#99897C]">·</span>
          <span>{wallet.bridgeReady ? wallet.rxCoins : '—'} RX</span>
          <span className="text-[#99897C]">·</span>
          <span className="text-[#3A7BBF]">{wallet.bridgeReady ? wallet.raxDiamonds : '—'} 💎</span>
        </div>
        <button
          type="button"
          onClick={onOpenExchange}
          className="min-h-[34px] rounded-xl bg-[#3A2D24] px-3 text-xs font-semibold text-[#FFFDF8] hover:bg-[#524034] whitespace-nowrap"
        >
          {sl ? 'Menjalnica' : 'Exchange'}
        </button>
      </div>

      {/* Tabs */}
      <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-[#EFE7DA] p-1">
        <button
          type="button"
          onClick={() => setTab('garden')}
          className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
            tab === 'garden' ? 'bg-white text-[#3A2D24] shadow-xs' : 'text-[#736255]'
          }`}
        >
          <Sprout className="h-4 w-4 text-[#6B9B42]" />
          {sl ? 'Zeliščni vrtiček' : 'Herb Garden'}
        </button>
        <button
          type="button"
          onClick={() => setTab('magic')}
          className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
            tab === 'magic' ? 'bg-white text-[#3A2D24] shadow-xs' : 'text-[#736255]'
          }`}
        >
          <Sparkles className="h-4 w-4 text-[#E6A92E]" />
          {sl ? 'Vreme in značaj' : 'Weather & Traits'}
        </button>
      </div>

      {tab === 'garden' ? (
        <div className="space-y-4">
          {/* Free Harvested Pantry */}
          {pantryEntries.length > 0 && (
            <div className="rounded-2xl border border-[#6B9B42]/30 bg-[#F1F7E9] p-3.5">
              <p className="text-xs font-bold text-[#3C6120]">
                {sl
                  ? 'Sveža shramba (brezplačni obroki z vrta — tapni, da nahraniš Kalčka):'
                  : 'Fresh Harvest Pantry (free homegrown meals — tap to feed Kalček):'}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {pantryEntries.map(([foodId, qty]) => (
                  <button
                    key={foodId}
                    type="button"
                    onClick={() => onFeedFromPantry(foodId)}
                    className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#6B9B42]/30 bg-white px-3 text-xs font-semibold text-[#3A2D24] shadow-2xs hover:bg-[#FAF6EE] active:scale-95"
                  >
                    <span>{t.foods[foodId].name}</span>
                    <span className="font-mono-num rounded-md bg-[#EEF6E8] px-1.5 py-0.5 text-[11px] font-bold text-[#3C6120]">
                      ×{qty}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Seed Selector */}
          <div>
            <span className="block text-xs font-bold text-[#736255]">
              {sl ? '1. Izberi seme za sajenje:' : '1. Pick a seed to plant:'}
            </span>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {CROP_CATALOG.map((crop) => {
                const active = selectedCrop === crop.id;
                const mins = hasGoldenCan ? Math.max(1, Math.round(crop.growMinutes / 2)) : crop.growMinutes;
                return (
                  <button
                    key={crop.id}
                    type="button"
                    onClick={() => setSelectedCrop(crop.id)}
                    className={`flex min-h-[70px] flex-col items-center justify-center rounded-2xl border p-2.5 text-center transition-all ${
                      active
                        ? 'border-[#6B9B42] bg-[#F1F7E9] shadow-xs'
                        : 'border-[#3A2D24]/10 bg-white hover:bg-[#FAF6EE]'
                    }`}
                  >
                    <span className="text-xl leading-none">{crop.emoji}</span>
                    <span className="mt-1 text-xs font-bold text-[#3A2D24]">
                      {sl ? crop.nameSl : crop.nameEn}
                    </span>
                    <span className="font-mono-num text-[10px] font-medium text-[#736255]">
                      {mins} min · +{crop.mrxReward} mRX
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5 Garden Planter Plots */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {garden.plots.map((plot) => {
              const lockedPlot4 = plot.index === 3 && !hasPlot4;
              const lockedPlot5 = plot.index === 4 && !hasPlot5;

              if (lockedPlot4 || lockedPlot5) {
                const unlockId: RaxdevUnlockId = lockedPlot4 ? 'extraPlot4' : 'extraPlot5';
                const meta = DIAMOND_ITEMS[unlockId];
                return (
                  <div
                    key={plot.index}
                    className="flex flex-col justify-between rounded-2xl border border-dashed border-[#3A2D24]/20 bg-[#FAF6EE] p-3.5"
                  >
                    <div className="flex items-start gap-2">
                      <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#8C7B6E]" />
                      <div>
                        <h4 className="font-display text-xs font-bold text-[#3A2D24]">
                          {sl ? meta.titleSl : meta.titleEn}
                        </h4>
                        <p className="mt-0.5 text-[11px] text-[#736255]">
                          {sl ? meta.descSl : meta.descEn}
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <span className="flex min-h-[34px] items-center gap-1 rounded-xl bg-white px-2.5 text-[11px] font-semibold text-[#736255]">
                        <Clock className="h-3.5 w-3.5" />
                        {sl ? meta.waitLabelSl : meta.waitLabelEn}
                      </span>
                      <button
                        type="button"
                        disabled={!wallet.bridgeReady || wallet.busy}
                        onClick={() => requestUnlock(unlockId)}
                        className="flex min-h-[34px] items-center gap-1 rounded-xl bg-[#3A2D24] px-3 text-[11px] font-semibold text-[#FFFDF8] hover:bg-[#524034] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
                      >
                        <Gem className="h-3.5 w-3.5 text-[#7DD3FC]" />
                        {sl ? `Uporabi ${meta.diamonds} 💎` : `Use ${meta.diamonds} 💎`}
                      </button>
                    </div>
                  </div>
                );
              }

              // Empty unlocked plot
              if (!plot.cropId || !plot.readyAt) {
                const crop = getCropMeta(selectedCrop);
                return (
                  <button
                    key={plot.index}
                    type="button"
                    onClick={() => onPlantCrop(plot.index, selectedCrop)}
                    className="flex min-h-[112px] flex-col items-center justify-center rounded-2xl border border-[#3A2D24]/12 bg-white p-3.5 text-center transition-colors hover:border-[#6B9B42] hover:bg-[#F7FAF2] active:scale-[0.98]"
                  >
                    <Sprout className="h-5 w-5 text-[#6B9B42]" />
                    <span className="mt-1.5 text-xs font-bold text-[#3A2D24]">
                      {sl
                        ? `Posadi ${crop.emoji} ${crop.nameSl}`
                        : `Plant ${crop.emoji} ${crop.nameEn}`}
                    </span>
                    <span className="mt-0.5 text-[11px] text-[#736255]">
                      {sl ? `Gredica #${plot.index + 1}` : `Planter #${plot.index + 1}`}
                    </span>
                  </button>
                );
              }

              const crop = getCropMeta(plot.cropId);
              const remainingMs = Math.max(0, plot.readyAt - now);
              const totalMs = Math.max(1, plot.readyAt - (plot.plantedAt ?? plot.readyAt));
              const pct = Math.min(100, Math.round(((totalMs - remainingMs) / totalMs) * 100));
              const ready = remainingMs <= 0;
              const remStr = formatRemainingTime(remainingMs);

              return (
                <div
                  key={plot.index}
                  className={`flex flex-col justify-between rounded-2xl border p-3.5 ${
                    ready
                      ? 'border-[#6B9B42] bg-[#F1F7E9]'
                      : 'border-[#3A2D24]/12 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xl leading-none">{crop.emoji}</span>
                      <div>
                        <div className="text-xs font-bold text-[#3A2D24]">
                          {sl ? crop.nameSl : crop.nameEn}
                        </div>
                        <div className="font-mono-num text-[11px] text-[#736255]">
                          {ready
                            ? sl
                              ? 'Pripravljeno za žetev!'
                              : 'Ready to harvest!'
                            : `${sl ? 'Še' : 'Left'} ${remStr}`}
                        </div>
                      </div>
                    </div>
                    <span className="font-mono-num text-xs font-bold text-[#5A8738]">
                      +{crop.mrxReward} mRX
                    </span>
                  </div>

                  {/* Growth progress bar */}
                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#3A2D24]/10">
                    <div
                      className="h-full rounded-full bg-[#6B9B42] transition-all duration-500"
                      style={{ width: `${ready ? 100 : pct}%` }}
                    />
                  </div>

                  {/* Action row: Harvest OR Two-Path (Water/Wait vs RX) */}
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    {ready ? (
                      <button
                        type="button"
                        onClick={() => onHarvestPlot(plot.index, false)}
                        className="min-h-[38px] w-full rounded-xl bg-[#6B9B42] px-3 text-xs font-bold text-white hover:bg-[#5B8636]"
                      >
                        {sl ? 'Poberi pridelek' : 'Harvest Crop'}
                      </button>
                    ) : (
                      <>
                        {!plot.watered && (
                          <button
                            type="button"
                            onClick={() => onWaterPlot(plot.index)}
                            className="flex min-h-[34px] items-center gap-1 rounded-xl border border-[#4EA4C2]/35 bg-[#EEF8FC] px-2.5 text-[11px] font-semibold text-[#2A6F89] hover:bg-[#DFF2FA]"
                          >
                            <Droplets className="h-3.5 w-3.5" />
                            {sl ? 'Zalij (-20 %)' : 'Water (-20%)'}
                          </button>
                        )}
                        <span className="font-mono-num flex min-h-[34px] items-center gap-1 rounded-xl bg-[#FAF6EE] px-2.5 text-[11px] font-semibold text-[#736255]">
                          <Clock className="h-3.5 w-3.5" />
                          {sl ? `Počakaj (${remStr})` : `Wait (${remStr})`}
                        </span>
                        <button
                          type="button"
                          disabled={!wallet.bridgeReady || wallet.busy}
                          onClick={() => requestInstantHarvest(plot.index, remStr)}
                          className="ml-auto flex min-h-[34px] items-center gap-1 rounded-xl bg-[#3A2D24] px-2.5 text-[11px] font-semibold text-[#FFFDF8] hover:bg-[#524034] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
                        >
                          <Gem className="h-3 w-3 text-[#7DD3FC]" />
                          {sl ? `Uporabi ${DIAMOND_ITEMS.instantHarvest.rx} RX` : `Use ${DIAMOND_ITEMS.instantHarvest.rx} RX`}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Permanent Upgrade: Golden Watering Can (2x Growth) */}
          <div className="rounded-2xl border border-[#D99B26]/30 bg-[#FFFBF0] p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h4 className="font-display text-sm font-bold text-[#3A2D24]">
                  {sl ? DIAMOND_ITEMS.goldenWateringCan.titleSl : DIAMOND_ITEMS.goldenWateringCan.titleEn}
                </h4>
                <p className="mt-0.5 text-xs text-[#736255]">
                  {sl ? DIAMOND_ITEMS.goldenWateringCan.descSl : DIAMOND_ITEMS.goldenWateringCan.descEn}
                </p>
              </div>
              {hasGoldenCan && (
                <span className="inline-flex items-center gap-1 rounded-xl bg-[#F1F7E9] px-2.5 py-1 text-xs font-bold text-[#3C6120]">
                  <Check className="h-3.5 w-3.5" />
                  {sl ? 'Aktivno' : 'Active'}
                </span>
              )}
            </div>
            {!hasGoldenCan && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="flex min-h-[38px] items-center gap-1.5 rounded-xl bg-white px-3 text-xs font-semibold text-[#736255]">
                  <Clock className="h-3.5 w-3.5" />
                  {sl
                    ? DIAMOND_ITEMS.goldenWateringCan.waitLabelSl
                    : DIAMOND_ITEMS.goldenWateringCan.waitLabelEn}
                </span>
                <button
                  type="button"
                  disabled={!wallet.bridgeReady || wallet.busy}
                  onClick={() => requestUnlock('goldenWateringCan')}
                  className="flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#3A2D24] px-3.5 text-xs font-semibold text-[#FFFDF8] hover:bg-[#524034] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
                >
                  <Gem className="h-3.5 w-3.5 text-[#7DD3FC]" />
                  {sl
                    ? `Uporabi ${DIAMOND_ITEMS.goldenWateringCan.diamonds} 💎`
                    : `Use ${DIAMOND_ITEMS.goldenWateringCan.diamonds} 💎`}
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Dynamic Personality Card */}
          <div className="rounded-2xl border border-[#6B9B42]/28 bg-[#F4F9EE] p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#5A8738]">
                {sl ? 'Kalčkov značaj' : "Kalček's Personality"}
              </span>
              <span className="rounded-xl bg-white px-2.5 py-1 text-xs font-bold text-[#3A2D24]">
                {sl ? personality.titleSl : personality.titleEn}
              </span>
            </div>
            <p className="mt-2 text-xs italic text-[#544438]">
              “{sl ? personality.quoteSl : personality.quoteEn}”
            </p>
            <p className="mt-1.5 text-xs font-semibold text-[#3C6120]">
              {sl ? personality.bonusSl : personality.bonusEn}
            </p>
          </div>

          {/* Live Weather & Seasons Studio */}
          <div className="rounded-2xl border border-[#3A2D24]/10 bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-[#3A2D24]">
                {sl ? DIAMOND_ITEMS.weatherStudio.titleSl : DIAMOND_ITEMS.weatherStudio.titleEn}
              </h3>
              {hasWeatherStudio && (
                <span className="text-xs font-bold text-[#5A8738]">
                  {sl ? 'Odklenjeno' : 'Unlocked'}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-[#736255]">
              {sl ? DIAMOND_ITEMS.weatherStudio.descSl : DIAMOND_ITEMS.weatherStudio.descEn}
            </p>

            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
              {WEATHER_OPTIONS.map((w) => {
                const locked = !w.freeAlways && !hasWeatherStudio;
                const active = weather === w.id;
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => {
                      if (locked) {
                        requestUnlock('weatherStudio');
                      } else {
                        onSelectWeather(w.id);
                      }
                    }}
                    className={`flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2 text-center text-[11px] font-semibold transition-colors ${
                      active
                        ? 'border-[#6B9B42] bg-[#F1F7E9] text-[#3C6120]'
                        : locked
                          ? 'border-dashed border-[#3A2D24]/18 bg-[#FAF6EE] text-[#8C7B6E]'
                          : 'border-[#3A2D24]/12 bg-white text-[#3A2D24] hover:bg-[#FAF6EE]'
                    }`}
                  >
                    <span className="flex items-center gap-1">
                      {renderWeatherIcon(w.id)}
                      {locked && <Lock className="h-3 w-3" />}
                    </span>
                    <span className="truncate whitespace-nowrap">
                      {sl ? w.labelSl : w.labelEn}
                    </span>
                  </button>
                );
              })}
            </div>

            {!hasWeatherStudio && (
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#3A2D24]/8 pt-3">
                <span className="flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#FAF6EE] px-3 text-xs font-semibold text-[#736255]">
                  <Clock className="h-3.5 w-3.5" />
                  {sl ? DIAMOND_ITEMS.weatherStudio.waitLabelSl : DIAMOND_ITEMS.weatherStudio.waitLabelEn}
                </span>
                <button
                  type="button"
                  disabled={!wallet.bridgeReady || wallet.busy}
                  onClick={() => requestUnlock('weatherStudio')}
                  className="flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#3A2D24] px-3.5 text-xs font-semibold text-[#FFFDF8] hover:bg-[#524034] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
                >
                  <Gem className="h-3.5 w-3.5 text-[#7DD3FC]" />
                  {sl
                    ? `Uporabi ${DIAMOND_ITEMS.weatherStudio.diamonds} 💎`
                    : `Use ${DIAMOND_ITEMS.weatherStudio.diamonds} 💎`}
                </button>
              </div>
            )}
          </div>

          {/* Royal Aurora Aura & 18-Photo Polaroid Pack */}
          <div className="rounded-2xl border border-[#3A2D24]/10 bg-white p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-display text-sm font-bold text-[#3A2D24]">
                  {sl ? DIAMOND_ITEMS.royalAuroraPack.titleSl : DIAMOND_ITEMS.royalAuroraPack.titleEn}
                </h3>
                <p className="mt-0.5 text-xs text-[#736255]">
                  {sl ? DIAMOND_ITEMS.royalAuroraPack.descSl : DIAMOND_ITEMS.royalAuroraPack.descEn}
                </p>
              </div>
            </div>

            {hasRoyalAurora ? (
              <button
                type="button"
                onClick={onToggleAurora}
                className={`mt-3 min-h-[42px] w-full rounded-xl px-4 text-xs font-semibold transition-colors ${
                  auroraActive
                    ? 'bg-[#6B9B42] text-white'
                    : 'border border-[#3A2D24]/15 bg-[#FAF6EE] text-[#3A2D24] hover:bg-[#F2EAE0]'
                }`}
              >
                {auroraActive
                  ? sl
                    ? 'Severni sij avra je aktivna (izklopi)'
                    : 'Aurora Heart Aura Active (Turn Off)'
                  : sl
                    ? 'Vklopi Severni sij avro na Kalčku'
                    : 'Activate Aurora Heart Aura'}
              </button>
            ) : (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#FAF6EE] px-3 text-xs font-semibold text-[#736255]">
                  <Clock className="h-3.5 w-3.5" />
                  {sl
                    ? DIAMOND_ITEMS.royalAuroraPack.waitLabelSl
                    : DIAMOND_ITEMS.royalAuroraPack.waitLabelEn}
                </span>
                <button
                  type="button"
                  disabled={!wallet.bridgeReady || wallet.busy}
                  onClick={() => requestUnlock('royalAuroraPack')}
                  className="flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#3A2D24] px-3.5 text-xs font-semibold text-[#FFFDF8] hover:bg-[#524034] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
                >
                  <Gem className="h-3.5 w-3.5 text-[#7DD3FC]" />
                  {sl
                    ? `Uporabi ${DIAMOND_ITEMS.royalAuroraPack.diamonds} 💎`
                    : `Use ${DIAMOND_ITEMS.royalAuroraPack.diamonds} 💎`}
                </button>
              </div>
            )}
          </div>

          {/* One-time Grand Milestone (+10 💎 max ever) */}
          <div className="rounded-2xl border border-[#3A7BBF]/25 bg-[#F2F8FD] p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <Trophy className="h-4 w-4 text-[#3A7BBF]" />
                <h3 className="font-display text-sm font-bold text-[#3A2D24]">
                  {sl ? 'Veliki enkratni mejnik (+10 💎)' : 'Grand One-Time Milestone (+10 💎)'}
                </h3>
              </div>
            </div>
            <p className="mt-1 text-xs text-[#544438]">
              {sl
                ? 'Vzgoji Kalčka do odrasle stopnje (St. 31) ali odkleni vseh 8 dosežkov v dnevniku za enkratno nagrado +10 💎.'
                : 'Raise Kalček to Adult stage (Lvl 31) or unlock all 8 Journal badges for a single one-time +10 💎 reward.'}
            </p>
            <div className="mt-2.5 flex items-center justify-between gap-2">
              <span className="font-mono-num text-xs font-semibold text-[#3A7BBF]">
                {sl
                  ? `St. ${state.level}/31 · Dosežki ${state.claimedBadges.length}/8`
                  : `Lvl ${state.level}/31 · Badges ${state.claimedBadges.length}/8`}
              </span>
              {wallet.unlocks.grandDiamondClaimed ? (
                <span className="text-xs font-bold text-[#5A8738]">
                  {sl ? 'Prevzeto ✓' : 'Claimed ✓'}
                </span>
              ) : (
                <button
                  type="button"
                  disabled={!grandEligible || !wallet.bridgeReady || wallet.busy}
                  onClick={onClaimGrandDiamond}
                  className="min-h-[36px] rounded-xl bg-[#3A7BBF] px-3.5 text-xs font-semibold text-white hover:bg-[#2E66A1] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
                >
                  {sl ? 'Prevzemi +10 💎' : 'Claim +10 💎'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </DrawerShell>
  );
};
