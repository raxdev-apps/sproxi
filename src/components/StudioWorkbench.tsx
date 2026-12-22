import studioRefA from '../assets/studio/image_83e6cdd5.png';
import studioRefB from '../assets/studio/image_7bbfffcd.png';
import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Eye,
  Grid3x3,
  Layers,
  Palette,
  RefreshCw,
  RotateCcw,
  Sliders,
  Sparkles,
  Upload,
  Wand2,
} from 'lucide-react';
import { getT } from '../core/i18n';
import type { EmotionId, Language, StageId } from '../core/types';
import {
  CHARACTER_PRESETS,
  DEFAULT_DESIGN_CONFIG,
  type CameraPreset,
  type CharacterDesignConfig,
  type StudioBackdropMode,
} from '../three/studioTypes';

interface StudioWorkbenchProps {
  language: Language;
  config: CharacterDesignConfig;
  stage: StageId;
  emotion: EmotionId;
  forcedEmotion: EmotionId | null;
  studioBackdrop: StudioBackdropMode;
  turntable: boolean;
  onChangeConfig: (next: CharacterDesignConfig) => void;
  onSelectPreset: (cfg: CharacterDesignConfig, name: string) => void;
  onChangeBackdrop: (mode: StudioBackdropMode) => void;
  onToggleTurntable: () => void;
  onCameraPreset: (preset: CameraPreset) => void;
  onChangeStage: (stage: StageId) => void;
  onForceEmotion: (emotion: EmotionId | null) => void;
  hasCustomGlb: boolean;
  onImportGLB: (file: File) => Promise<void>;
  onClearCustomGLB: () => void;
  onExportGLB: () => Promise<void>;
  onCopyJson: () => void;
  onExit: () => void;
}

type StudioTab = 'presets' | 'sculpt' | 'colors' | 'export';
type RefOverlayMode = 'off' | 'card' | 'ghost';

const ALL_STAGES: StageId[] = ['egg', 'baby', 'child', 'teen', 'adult'];
const ALL_EMOTIONS: EmotionId[] = [
  'ecstatic',
  'happy',
  'proud',
  'curious',
  'cozy',
  'hungry',
  'sleepy',
  'sleeping',
  'sad',
  'crying',
  'grumpy',
  'sick',
];

function SliderRow({
  label,
  value,
  min,
  max,
  step,
  suffix = '',
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  suffix?: string;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block">
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="font-medium text-[#4A3B31]">{label}</span>
        <span className="font-mono-num text-[11px] font-semibold text-[#7A6758]">
          {value.toFixed(step < 0.05 ? 2 : 2)}
          {suffix}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="h-2 w-full cursor-pointer appearance-none rounded-full bg-[#E6DDD0] accent-[#5E8D38]"
      />
    </label>
  );
}

function ColorRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (hex: string) => void;
}) {
  return (
    <label className="flex items-center justify-between rounded-2xl border border-[#3A2D24]/10 bg-white px-3 py-2">
      <span className="text-xs font-medium text-[#3A2D24]">{label}</span>
      <div className="flex items-center gap-2">
        <span className="font-mono-num text-[11px] uppercase text-[#7A6758]">{value}</span>
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-7 w-9 cursor-pointer rounded-lg border border-[#3A2D24]/15 bg-transparent p-0.5"
        />
      </div>
    </label>
  );
}

export function StudioWorkbench({
  language,
  config,
  stage,
  emotion,
  forcedEmotion,
  studioBackdrop,
  turntable,
  onChangeConfig,
  onSelectPreset,
  onChangeBackdrop,
  onToggleTurntable,
  onCameraPreset,
  onChangeStage,
  onForceEmotion,
  hasCustomGlb,
  onImportGLB,
  onClearCustomGLB,
  onExportGLB,
  onCopyJson,
  onExit,
}: StudioWorkbenchProps) {
  const sl = language === 'sl';
  const t = getT(language);

  const [tab, setTab] = useState<StudioTab>('presets');
  const [panelCollapsed, setPanelCollapsed] = useState(false);
  const [refMode, setRefMode] = useState<RefOverlayMode>('card');
  const [refSheet, setRefSheet] = useState<'turnaround' | 'evolution'>('turnaround');
  const [exporting, setExporting] = useState(false);
  const [importingGlb, setImportingGlb] = useState(false);
  const [copied, setCopied] = useState(false);

  const updateField = <K extends keyof CharacterDesignConfig>(key: K, val: CharacterDesignConfig[K]) => {
    onChangeConfig({ ...config, [key]: val });
  };

  const cycleBackdrop = () => {
    const order: StudioBackdropMode[] = ['studio_cream', 'studio_grid', 'room'];
    const next = order[(order.indexOf(studioBackdrop) + 1) % order.length];
    onChangeBackdrop(next);
  };

  const cycleRefMode = () => {
    const order: RefOverlayMode[] = ['card', 'ghost', 'off'];
    const next = order[(order.indexOf(refMode) + 1) % order.length];
    setRefMode(next);
  };

  const handleGlbClick = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      await onExportGLB();
    } finally {
      setExporting(false);
    }
  };

  const handleCopy = () => {
    onCopyJson();
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const isPresetActive = (pCfg: CharacterDesignConfig) =>
    pCfg.skinMid.toLowerCase() === config.skinMid.toLowerCase() &&
    pCfg.leafColor.toLowerCase() === config.leafColor.toLowerCase() &&
    pCfg.shellColor.toLowerCase() === config.shellColor.toLowerCase() &&
    Math.abs(pCfg.eyeSize - config.eyeSize) < 0.01 &&
    pCfg.mouthStyle === config.mouthStyle;

  const backdropLabel =
    studioBackdrop === 'studio_cream'
      ? sl
        ? 'Studio'
        : 'Studio'
      : studioBackdrop === 'studio_grid'
        ? sl
          ? 'Mreža'
          : 'Grid'
        : sl
          ? 'Soba'
          : 'Room';

  const refLabel =
    refMode === 'card'
      ? sl
        ? 'Ref: Kartica'
        : 'Ref: Card'
      : refMode === 'ghost'
        ? sl
          ? 'Ref: Prosojno'
          : 'Ref: Ghost'
        : sl
          ? 'Ref: Skrito'
          : 'Ref: Off';

  const refImgSrc =
    refSheet === 'turnaround'
      ? studioRefA
      : studioRefB;

  return (
    <>
      {/* TOP STUDIO CONTROL BAR */}
      <header className="safe-top pointer-events-none fixed inset-x-0 top-0 z-30 flex flex-wrap items-center justify-between gap-2 px-3 pt-3 sm:px-5">
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onExit}
            className="flex min-h-[40px] items-center gap-1.5 rounded-2xl border border-[#3A2D24]/15 bg-[#FFFDF8] px-3.5 text-xs font-bold text-[#3A2D24] shadow-sm hover:bg-[#F4ECE0]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{sl ? 'Nazaj v igro' : 'Back'}</span>
          </button>

          <div className="hidden items-center gap-1.5 rounded-2xl border border-[#3A2D24]/12 bg-[#3A2D24] px-3.5 py-2 text-xs font-bold text-[#FFFDF8] shadow-sm sm:flex">
            <Wand2 className="h-3.5 w-3.5 text-[#FFD166]" />
            <span>{sl ? '3D Studio Delavnica' : '3D Character Studio'}</span>
          </div>
        </div>

        {/* Camera Angle Presets */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-1 rounded-2xl border border-[#3A2D24]/12 bg-[#FFFDF8] p-1 shadow-sm">
          {(
            [
              ['front', sl ? 'Spredaj' : 'Front'],
              ['threeQuarter', '3/4'],
              ['side', sl ? 'Stran' : 'Side'],
              ['back', sl ? 'Zadaj' : 'Back'],
              ['face', sl ? 'Obraz' : 'Face'],
            ] as const
          ).map(([preset, lbl]) => (
            <button
              key={preset}
              type="button"
              onClick={() => onCameraPreset(preset)}
              className="rounded-xl px-2.5 py-1.5 text-[11px] font-semibold text-[#3A2D24] transition-colors hover:bg-[#EFE6D8]"
            >
              {lbl}
            </button>
          ))}
        </div>

        {/* Utility Toggles + GLB Export */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleTurntable}
            className={`flex min-h-[38px] items-center gap-1.5 rounded-2xl border px-3 text-xs font-semibold shadow-sm transition-colors ${
              turntable
                ? 'border-[#5E8D38] bg-[#5E8D38] text-white'
                : 'border-[#3A2D24]/12 bg-[#FFFDF8] text-[#3A2D24] hover:bg-[#F4ECE0]'
            }`}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${turntable ? 'animate-spin' : ''}`} />
            <span className="hidden md:inline">360°</span>
          </button>

          <button
            type="button"
            onClick={cycleBackdrop}
            className="flex min-h-[38px] items-center gap-1.5 rounded-2xl border border-[#3A2D24]/12 bg-[#FFFDF8] px-3 text-xs font-semibold text-[#3A2D24] shadow-sm hover:bg-[#F4ECE0]"
          >
            <Grid3x3 className="h-3.5 w-3.5 text-[#5E8D38]" />
            <span>{backdropLabel}</span>
          </button>

          <button
            type="button"
            onClick={cycleRefMode}
            className={`flex min-h-[38px] items-center gap-1.5 rounded-2xl border px-3 text-xs font-semibold shadow-sm transition-colors ${
              refMode !== 'off'
                ? 'border-[#D18B3E]/40 bg-[#FFF4DF] text-[#7D4B14]'
                : 'border-[#3A2D24]/12 bg-[#FFFDF8] text-[#3A2D24] hover:bg-[#F4ECE0]'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{refLabel}</span>
          </button>

          <button
            type="button"
            onClick={handleGlbClick}
            disabled={exporting}
            className="flex min-h-[38px] items-center gap-1.5 rounded-2xl bg-[#3A2D24] px-3.5 text-xs font-bold text-[#FFFDF8] shadow-sm hover:bg-[#514034] disabled:opacity-60"
          >
            <Download className="h-3.5 w-3.5 text-[#FFD166]" />
            <span>{exporting ? (sl ? 'Izvažam...' : 'Exporting...') : '.GLB'}</span>
          </button>
        </div>
      </header>

      {/* FLOATING REFERENCE COMPARISON CARD (Left corner — zero occlusion of center 3D model!) */}
      {refMode === 'card' && (
        <aside className="pointer-events-auto fixed bottom-4 left-4 z-20 hidden w-[250px] overflow-hidden rounded-3xl border border-[#3A2D24]/15 bg-[#FFFDF8] shadow-lg lg:block">
          <div className="flex items-center justify-between border-b border-[#3A2D24]/10 px-3 py-2">
            <span className="text-[11px] font-bold text-[#3A2D24]">
              {sl ? 'Referenčna predloga' : 'Reference Sheet'}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setRefSheet(refSheet === 'turnaround' ? 'evolution' : 'turnaround')}
                className="rounded-lg bg-[#EFE6D8] px-2 py-0.5 text-[10px] font-semibold text-[#3A2D24] hover:bg-[#E4D7C4]"
              >
                {refSheet === 'turnaround' ? '360°' : sl ? 'Stopnje' : 'Stages'}
              </button>
              <button
                type="button"
                onClick={() => setRefMode('off')}
                className="rounded-lg px-1.5 py-0.5 text-[11px] font-bold text-[#7A6758] hover:bg-[#EFE6D8]"
                aria-label="Hide reference"
              >
                ×
              </button>
            </div>
          </div>
          <div className="bg-[#F4EEE4] p-2">
            <img
              src={refImgSrc}
              alt="Sproxi reference"
              className="max-h-[210px] w-full rounded-xl object-contain"
            />
          </div>
        </aside>
      )}

      {/* ONION-SKIN TRANSLUCENT REFERENCE OVERLAY (Pointer-events-none for exact silhouette matching) */}
      {refMode === 'ghost' && (
        <div className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center">
          <img
            src={studioRefA}
            alt="Silhouette guide"
            className="max-h-[68vh] max-w-[78vw] object-contain opacity-30"
          />
        </div>
      )}

      {/* RIGHT-SIDE 3D STUDIO WORKBENCH PANEL (Collapsible on mobile & desktop) */}
      <aside
        className={`pointer-events-auto fixed right-3 bottom-3 z-30 flex flex-col overflow-hidden rounded-3xl border border-[#3A2D24]/15 bg-[#FFFDF8] shadow-xl transition-all sm:right-5 sm:bottom-5 ${
          panelCollapsed ? 'w-[220px]' : 'w-[min(350px,calc(100vw-24px))] max-h-[calc(100dvh-96px)]'
        }`}
      >
        {/* Panel Header */}
        <div className="flex items-center justify-between border-b border-[#3A2D24]/10 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#5E8D38]" />
            <h2 className="font-display text-sm font-bold text-[#3A2D24]">
              {sl ? 'Oblikovalnik lika' : 'Character Sculptor'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setPanelCollapsed((v) => !v)}
            className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#F3ECE1] text-[#3A2D24] hover:bg-[#E7DCCB]"
            aria-label="Toggle studio panel"
          >
            {panelCollapsed ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        </div>

        {!panelCollapsed && (
          <>
            {/* 4 Clean Tabs */}
            <div className="grid grid-cols-4 gap-1 border-b border-[#3A2D24]/10 bg-[#F7F1E6] p-1.5">
              {(
                [
                  ['presets', sl ? 'Primeri' : 'Presets', Layers],
                  ['sculpt', sl ? 'Oblika' : 'Sculpt', Sliders],
                  ['colors', sl ? 'Barve' : 'Colors', Palette],
                  ['export', sl ? 'Izvoz' : 'Export', Download],
                ] as const
              ).map(([id, lbl, Icon]) => {
                const active = tab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTab(id)}
                    className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-semibold transition-colors ${
                      active
                        ? 'bg-[#3A2D24] text-[#FFFDF8] shadow-xs'
                        : 'text-[#5C4B3E] hover:bg-[#EAE0D0]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{lbl}</span>
                  </button>
                );
              })}
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 space-y-3 overflow-y-auto p-3.5">
              {/* TAB 1: 5 CHARACTER PRESETS + QUICK CONTRAST BOOST */}
              {tab === 'presets' && (
                <>
                  <div>
                    <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#7A6758]">
                      {sl ? '5 primerov karakterja (klikni za predogled)' : '5 Character Examples'}
                    </p>
                    <div className="space-y-2">
                      {CHARACTER_PRESETS.map((preset) => {
                        const active = isPresetActive(preset.config);
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() =>
                              onSelectPreset(
                                { ...preset.config },
                                sl ? preset.nameSl : preset.nameEn,
                              )
                            }
                            className={`w-full rounded-2xl border p-2.5 text-left transition-all ${
                              active
                                ? 'border-[#5E8D38] bg-[#F1F7E9] shadow-xs'
                                : 'border-[#3A2D24]/10 bg-white hover:border-[#3A2D24]/25 hover:bg-[#FAF6EF]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-[#3A2D24]">
                                {sl ? preset.nameSl : preset.nameEn}
                              </span>
                              <div className="flex items-center gap-1">
                                {preset.swatch.map((hex, i) => (
                                  <span
                                    key={i}
                                    className="h-4 w-4 rounded-full border border-black/15"
                                    style={{ backgroundColor: hex }}
                                  />
                                ))}
                                {active && <Check className="ml-1 h-3.5 w-3.5 text-[#4B7A27]" />}
                              </div>
                            </div>
                            <p className="mt-1 text-[11px] leading-snug text-[#736255]">
                              {sl ? preset.descSl : preset.descEn}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Quick Contrast & Vividness Panel right under presets! */}
                  <div className="space-y-2.5 rounded-2xl border border-[#3A2D24]/10 bg-[#FAF6EF] p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#7A6758]">
                        {sl ? 'Kontrast in živost barv' : 'Contrast & Vividness'}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeConfig({
                            ...config,
                            contrastExposure: 0.78,
                            envIntensity: 0.14,
                            cheekBlush: Math.min(1, config.cheekBlush + 0.08),
                          })
                        }
                        className="rounded-lg bg-[#3A2D24] px-2 py-0.5 text-[10px] font-semibold text-[#FFFDF8] hover:bg-[#524034]"
                      >
                        {sl ? 'Močnejši kontrast' : 'Deepen Contrast'}
                      </button>
                    </div>
                    <SliderRow
                      label={sl ? 'Svetlost / Ekspozicija (manj = bolj živo)' : 'Exposure (lower = richer)'}
                      value={config.contrastExposure}
                      min={0.62}
                      max={1.08}
                      step={0.01}
                      onChange={(v) => updateField('contrastExposure', v)}
                    />
                    <SliderRow
                      label={sl ? 'Bela difuzna svetloba (manj = globlje sence)' : 'Ambient Fill (lower = deeper)'}
                      value={config.envIntensity}
                      min={0.05}
                      max={0.5}
                      step={0.01}
                      onChange={(v) => updateField('envIntensity', v)}
                    />
                    <SliderRow
                      label={sl ? 'Svilnat / Mat vinil (hrapavost)' : 'Vinyl Matte / Satin'}
                      value={config.skinRoughness}
                      min={0.28}
                      max={0.9}
                      step={0.02}
                      onChange={(v) => updateField('skinRoughness', v)}
                    />
                  </div>
                </>
              )}

              {/* TAB 2: LIVE 3D SCULPT PROPORTIONS */}
              {tab === 'sculpt' && (
                <div className="space-y-3">
                  <div className="space-y-2.5 rounded-2xl border border-[#3A2D24]/10 bg-[#FAF6EF] p-3">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#7A6758]">
                      {sl ? 'Glava in obraz' : 'Head & Face'}
                    </p>
                    <SliderRow
                      label={sl ? 'Širina glave' : 'Head Width'}
                      value={config.headScaleX}
                      min={0.9}
                      max={1.25}
                      step={0.01}
                      onChange={(v) => updateField('headScaleX', v)}
                    />
                    <SliderRow
                      label={sl ? 'Višina glave' : 'Head Height'}
                      value={config.headScaleY}
                      min={0.84}
                      max={1.12}
                      step={0.01}
                      onChange={(v) => updateField('headScaleY', v)}
                    />
                    <SliderRow
                      label={sl ? 'Velikost oči' : 'Eye Size'}
                      value={config.eyeSize}
                      min={0.82}
                      max={1.28}
                      step={0.01}
                      onChange={(v) => updateField('eyeSize', v)}
                    />
                    <SliderRow
                      label={sl ? 'Razmik oči' : 'Eye Spacing'}
                      value={config.eyeSpacing}
                      min={0.18}
                      max={0.3}
                      step={0.005}
                      onChange={(v) => updateField('eyeSpacing', v)}
                    />
                    <SliderRow
                      label={sl ? 'Rdečica ličk' : 'Cheek Blush'}
                      value={config.cheekBlush}
                      min={0.15}
                      max={1.0}
                      step={0.02}
                      onChange={(v) => updateField('cheekBlush', v)}
                    />

                    {/* Smile style switcher */}
                    <div className="pt-1">
                      <span className="mb-1.5 block text-xs font-medium text-[#4A3B31]">
                        {sl ? 'Slog nasmeha' : 'Smile Style'}
                      </span>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateField('mouthStyle', 'open_smile')}
                          className={`rounded-xl py-1.5 text-xs font-semibold ${
                            config.mouthStyle === 'open_smile'
                              ? 'bg-[#5E8D38] text-white'
                              : 'border border-[#3A2D24]/12 bg-white text-[#3A2D24]'
                          }`}
                        >
                          {sl ? 'Vesel odprt' : 'Joyful Open'}
                        </button>
                        <button
                          type="button"
                          onClick={() => updateField('mouthStyle', 'gentle_smile')}
                          className={`rounded-xl py-1.5 text-xs font-semibold ${
                            config.mouthStyle === 'gentle_smile'
                              ? 'bg-[#5E8D38] text-white'
                              : 'border border-[#3A2D24]/12 bg-white text-[#3A2D24]'
                          }`}
                        >
                          {sl ? 'Nežen zaprt' : 'Gentle Closed'}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2.5 rounded-2xl border border-[#3A2D24]/10 bg-[#FAF6EF] p-3">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#7A6758]">
                      {sl ? 'Kalček, srce in telo' : 'Sprout, Heart & Body'}
                    </p>
                    <SliderRow
                      label={sl ? 'Velikost kalčka' : 'Sprout Size'}
                      value={config.sproutScale}
                      min={0.75}
                      max={1.4}
                      step={0.02}
                      onChange={(v) => updateField('sproutScale', v)}
                    />
                    <SliderRow
                      label={sl ? 'Razprtost listkov' : 'Leaf Spread'}
                      value={config.leafSpread}
                      min={0.72}
                      max={1.32}
                      step={0.02}
                      onChange={(v) => updateField('leafSpread', v)}
                    />
                    <SliderRow
                      label={sl ? 'Velikost srca' : 'Heart Size'}
                      value={config.heartScale}
                      min={0.75}
                      max={1.35}
                      step={0.02}
                      onChange={(v) => updateField('heartScale', v)}
                    />
                    <SliderRow
                      label={sl ? 'Sijaj srca' : 'Heart Glow'}
                      value={config.heartGlow}
                      min={0.05}
                      max={0.75}
                      step={0.02}
                      onChange={(v) => updateField('heartGlow', v)}
                    />
                    <SliderRow
                      label={sl ? 'Razmik rok (A-poza)' : 'Arm Spread (A-pose)'}
                      value={config.armSpread}
                      min={0.35}
                      max={1.15}
                      step={0.02}
                      onChange={(v) => updateField('armSpread', v)}
                    />
                    <SliderRow
                      label={sl ? 'Višina jajčne lupine' : 'Eggshell Height'}
                      value={config.shellHeight}
                      min={0.82}
                      max={1.18}
                      step={0.02}
                      onChange={(v) => updateField('shellHeight', v)}
                    />
                  </div>
                </div>
              )}

              {/* TAB 3: COLORS & MATERIAL PALETTE */}
              {tab === 'colors' && (
                <div className="space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#7A6758]">
                    {sl ? 'Barvna paleta (v živo na 3D modelu)' : 'Live 3D Color Palette'}
                  </p>
                  <ColorRow
                    label={sl ? 'Koža – svetli ton (vrh)' : 'Skin – Highlight'}
                    value={config.skinTop}
                    onChange={(v) => updateField('skinTop', v)}
                  />
                  <ColorRow
                    label={sl ? 'Koža – srednji breskov ton' : 'Skin – Mid Peach'}
                    value={config.skinMid}
                    onChange={(v) => updateField('skinMid', v)}
                  />
                  <ColorRow
                    label={sl ? 'Koža – topla senca' : 'Skin – Warm Shadow'}
                    value={config.skinShadow}
                    onChange={(v) => updateField('skinShadow', v)}
                  />
                  <ColorRow
                    label={sl ? 'Kalček (listka)' : 'Sprout Leaves'}
                    value={config.leafColor}
                    onChange={(v) => updateField('leafColor', v)}
                  />
                  <ColorRow
                    label={sl ? 'Jajčna lupina (meta)' : 'Eggshell Mint'}
                    value={config.shellColor}
                    onChange={(v) => updateField('shellColor', v)}
                  />
                  <ColorRow
                    label={sl ? 'Zlato srce' : 'Golden Heart'}
                    value={config.heartColor}
                    onChange={(v) => updateField('heartColor', v)}
                  />
                  <ColorRow
                    label={sl ? 'Barva oči' : 'Eye Color'}
                    value={config.eyeColor}
                    onChange={(v) => updateField('eyeColor', v)}
                  />
                </div>
              )}

              {/* TAB 4: TEST STAGES, 12 EMOTIONS & EXPORT .GLB */}
              {tab === 'export' && (
                <div className="space-y-3">
                  <div>
                    <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#7A6758]">
                      {sl ? 'Preizkusi stopnjo rasti' : 'Test Evolution Stage'}
                    </p>
                    <div className="grid grid-cols-5 gap-1">
                      {ALL_STAGES.map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => onChangeStage(st)}
                          className={`rounded-xl py-1.5 text-[11px] font-semibold transition-colors ${
                            stage === st
                              ? 'bg-[#5E8D38] text-white'
                              : 'border border-[#3A2D24]/12 bg-white text-[#3A2D24] hover:bg-[#F3ECE1]'
                          }`}
                        >
                          {t.stages[st]}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#7A6758]">
                        {sl ? 'Preizkusi 12 čustev' : 'Test 12 Emotions'}
                      </p>
                      {forcedEmotion && (
                        <button
                          type="button"
                          onClick={() => onForceEmotion(null)}
                          className="text-[11px] font-semibold text-[#5E8D38] underline"
                        >
                          {sl ? 'Samodejno' : 'Auto'}
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      {ALL_EMOTIONS.map((em) => {
                        const active = emotion === em;
                        return (
                          <button
                            key={em}
                            type="button"
                            onClick={() => onForceEmotion(forcedEmotion === em ? null : em)}
                            className={`truncate rounded-xl px-2 py-1.5 text-[11px] font-semibold transition-colors ${
                              active
                                ? 'bg-[#3A2D24] text-[#FFFDF8]'
                                : 'border border-[#3A2D24]/10 bg-white text-[#3A2D24] hover:bg-[#F3ECE1]'
                            }`}
                          >
                            {t.emotions[em]}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2 border-t border-[#3A2D24]/10 pt-3">
                    <label className="flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-[#5E8D38]/35 bg-[#F1F7E9] px-4 text-xs font-bold text-[#3C6120] shadow-xs transition-colors hover:bg-[#E4F1D4]">
                      <Upload className="h-4 w-4 text-[#5E8D38]" />
                      <span>
                        {importingGlb
                          ? sl
                            ? 'Nalagam .GLB model...'
                            : 'Loading .GLB...'
                          : sl
                            ? 'Naloži .GLB model (Tripo / Meshy)'
                            : 'Import .GLB Model (Tripo / Meshy)'}
                      </span>
                      <input
                        type="file"
                        accept=".glb,.gltf"
                        className="hidden"
                        disabled={importingGlb}
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (!file) return;
                          setImportingGlb(true);
                          try {
                            await onImportGLB(file);
                          } finally {
                            setImportingGlb(false);
                          }
                        }}
                      />
                    </label>

                    {hasCustomGlb && (
                      <button
                        type="button"
                        onClick={onClearCustomGLB}
                        className="flex min-h-[36px] w-full items-center justify-center gap-1.5 rounded-2xl border border-[#D15545]/30 bg-[#FFF3F1] px-3 text-xs font-semibold text-[#B53D2E] hover:bg-[#FDE4E0]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>{sl ? 'Nazaj na vgrajen 3D lik' : 'Restore Built-in 3D Character'}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleGlbClick}
                      disabled={exporting}
                      className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-2xl bg-[#3A2D24] px-4 text-xs font-bold text-[#FFFDF8] shadow-sm hover:bg-[#524034] disabled:opacity-60"
                    >
                      <Download className="h-4 w-4 text-[#FFD166]" />
                      <span>
                        {exporting
                          ? sl
                            ? 'Pripravljam .GLB model...'
                            : 'Exporting .GLB...'
                          : sl
                            ? 'Izvozi 3D model (.GLB za Blender / igro)'
                            : 'Export 3D Model (.GLB)'}
                      </span>
                    </button>

                    <a
                      href="/kalcek_v4.html"
                      download="kalcek_v4.html"
                      className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-2xl border border-[#5E8D38]/35 bg-[#F1F7E9] px-4 text-xs font-bold text-[#3C6120] shadow-xs transition-colors hover:bg-[#E4F1D4]"
                    >
                      <Download className="h-4 w-4 text-[#5E8D38]" />
                      <span>
                        {sl ? 'Prenesi samostojni Kalček 4.0 (.html)' : 'Download Standalone Kalček 4.0 (.html)'}
                      </span>
                    </a>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={handleCopy}
                        className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-2xl border border-[#3A2D24]/15 bg-white px-3 text-xs font-semibold text-[#3A2D24] hover:bg-[#F4ECE0]"
                      >
                        {copied ? <Check className="h-3.5 w-3.5 text-[#5E8D38]" /> : <Copy className="h-3.5 w-3.5" />}
                        <span>{copied ? (sl ? 'Kopirano!' : 'Copied!') : sl ? 'Kopiraj JSON' : 'Copy JSON'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onChangeConfig({ ...DEFAULT_DESIGN_CONFIG })}
                        className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-2xl border border-[#3A2D24]/15 bg-white px-3 text-xs font-semibold text-[#3A2D24] hover:bg-[#F4ECE0]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>{sl ? 'Ponastavi' : 'Reset'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </aside>
    </>
  );
}
