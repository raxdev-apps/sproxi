import { Zn } from './Zn';
import React, { useRef, useState } from 'react';
import { Box, Download, RotateCcw, Upload, Volume2, VolumeX, Wrench } from 'lucide-react';
import { getT } from '../core/i18n';
import type { EmotionId, GameMode, SproxiState } from '../core/types';
import { DrawerShell } from './DrawerShell';
import { PWAInstallButton } from './PWAInstallButton';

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

interface SettingsDevDrawerProps {
  state: SproxiState;
  devMode: boolean;
  onEnableDevMode: () => void;
  onDisableDevMode: () => void;
  onOpenLoginDrawer?: () => void;
  hasCustomGlb: boolean;
  onImportGLB: (file: File) => void;
  onClearCustomGLB: () => void;
  onRename: (name: string) => void;
  onChangeMode: (mode: GameMode) => void;
  onToggleMuted: () => void;
  onToggleLite: () => void;
  onExportSave: () => void;
  onImportSave: (json: string) => void;
  onResetSave: () => void;
  onDevAddLevel: () => void;
  onDevNextStage: () => void;
  onDevForceEmotion: (emotion: EmotionId | null) => void;
  onDevTriggerCold: () => void;
  onDevAddCoins: () => void;
  onDevAddMrx?: () => void;
  onDevSimHours: (hours: number) => void;
  onClose: () => void;
}

export const SettingsDevDrawer: React.FC<SettingsDevDrawerProps> = ({
  state,
  devMode,
  onEnableDevMode,
  onDisableDevMode,
  onOpenLoginDrawer,
  hasCustomGlb,
  onImportGLB,
  onClearCustomGLB,
  onRename,
  onChangeMode,
  onToggleMuted,
  onToggleLite,
  onExportSave,
  onImportSave,
  onResetSave,
  onDevAddLevel,
  onDevNextStage,
  onDevForceEmotion,
  onDevTriggerCold,
  onDevAddCoins,
  onDevAddMrx,
  onDevSimHours,
  onClose,
}) => {
  const t = getT(state.language);
  const sl = state.language === 'sl';
  const [nameInput, setNameInput] = useState(state.name);
  const [confirmReset, setConfirmReset] = useState(false);
  const secretTapRef = useRef<{ count: number; last: number }>({ count: 0, last: 0 });
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const glbInputRef = useRef<HTMLInputElement | null>(null);

  const handleSecretFooterTap = () => {
    const now = Date.now();
    if (now - secretTapRef.current.last > 1800) {
      secretTapRef.current.count = 1;
    } else {
      secretTapRef.current.count += 1;
    }
    secretTapRef.current.last = now;
    if (secretTapRef.current.count >= 5) {
      secretTapRef.current.count = 0;
      onEnableDevMode();
    }
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportSave(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleGlbFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    onImportGLB(file);
    e.target.value = '';
  };

  return (
    <DrawerShell title={t.settings.title} onClose={onClose} wide>
      <div className="space-y-5">
        {/* Companion Name */}
        <div className="rounded-2xl border border-[#3A2D24]/10 bg-white p-4">
          <label className="block font-display text-xs font-bold text-[#736255]">
            {t.settings.petName}
          </label>
          <div className="mt-2 flex gap-2">
            <input
              type="text"
              value={nameInput}
              maxLength={24}
              onChange={(e) => setNameInput(e.target.value)}
              className="min-h-[42px] flex-1 rounded-xl border border-[#3A2D24]/15 bg-[#FAF6EE] px-3 text-sm font-medium text-[#3A2D24] focus:border-[#6B9B42] focus:bg-white focus:outline-none"
            />
            <button
              type="button"
              onClick={() => onRename(nameInput)}
              className="min-h-[42px] rounded-xl bg-[#3A2D24] px-4 text-xs font-semibold text-[#FFFDF8] hover:bg-[#524034]"
            >
              {t.actions.save}
            </button>
          </div>
        </div>

        {/* 1-Tap Future 3D Character Swap (.GLB) — visible in Developer Mode */}
        {devMode && (
        <div className="rounded-2xl border border-[#6B9B42]/28 bg-[#F4F9EE] p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <Box className="h-4 w-4 text-[#6B9B42]" />
              <h3 className="font-display text-sm font-bold text-[#3A2D24]">
                {sl ? '3D Karakter (.GLB zamenjava)' : '3D Character Swap (.GLB)'}
              </h3>
            </div>
            <span className="rounded-lg bg-white px-2 py-0.5 text-[11px] font-semibold text-[#5A8738]">
              {hasCustomGlb
                ? sl
                  ? 'Lasten 3D aktiven'
                  : 'Custom 3D active'
                : sl
                  ? 'Pripravljeno'
                  : 'Ready'}
            </span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-[#544438]">
            {sl
              ? 'Ko bo končni 3D model Kalčka pripravljen, ga tukaj z enim klikom naložiš (.glb) — vsi prostori, navade, igre, dnevnik in napredek ostanejo nedotaknjeni.'
              : 'Whenever your final 3D character model is ready, drop the .glb file in here — all rooms, habits, games, journal, and progress stay completely intact.'}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => glbInputRef.current?.click()}
              className="flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#6B9B42] px-3.5 text-xs font-semibold text-white hover:bg-[#5B8636]"
            >
              <Upload className="h-3.5 w-3.5" />
              {sl ? 'Naloži 3D model (.GLB)' : 'Load 3D Model (.GLB)'}
            </button>
            <input
              ref={glbInputRef}
              type="file"
              accept=".glb,.gltf"
              className="hidden"
              onChange={handleGlbFile}
            />
            {hasCustomGlb && (
              <button
                type="button"
                onClick={onClearCustomGLB}
                className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#3A2D24]/15 bg-white px-3.5 text-xs font-semibold text-[#3A2D24] hover:bg-[#F4EEE4]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {sl ? 'Obnovi vgrajenega' : 'Restore Built-in'}
              </button>
            )}
          </div>
        </div>
        )}

        {/* Mode, Sound, Lite Mode, PWA Install */}
        <div className="space-y-3 rounded-2xl border border-[#3A2D24]/10 bg-white p-4">
          <div>
            <span className="block font-display text-xs font-bold text-[#736255]">
              {t.settings.mode}
            </span>
            <div className="mt-2 grid grid-cols-3 gap-1.5 rounded-xl bg-[#EFE7DA] p-1">
              {(['balanced', 'cozy', 'challenge'] as GameMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onChangeMode(m)}
                  className={`min-h-[38px] rounded-lg px-2 text-xs font-semibold transition-colors ${
                    state.mode === m ? 'bg-white text-[#3A2D24] shadow-2xs' : 'text-[#736255]'
                  }`}
                >
                  {t.onboarding.modes[m].title}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-[#3A2D24]/8 pt-3">
            <span className="text-sm font-medium text-[#3A2D24]">{t.settings.sound}</span>
            <button
              type="button"
              onClick={onToggleMuted}
              className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#3A2D24]/15 px-3 text-xs font-semibold text-[#3A2D24]"
            >
              {state.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4 text-[#6B9B42]" />}
              {state.muted ? 'Off' : 'On'}
            </button>
          </div>

          <div className="flex items-center justify-between border-t border-[#3A2D24]/8 pt-3">
            <div>
              <div className="text-sm font-medium text-[#3A2D24]">{t.settings.liteMode}</div>
              <div className="text-xs text-[#736255]">{t.settings.liteModeDesc}</div>
            </div>
            <button
              type="button"
              onClick={onToggleLite}
              className={`min-h-[36px] rounded-xl px-3.5 text-xs font-semibold ${
                state.liteMode
                  ? 'bg-[#6B9B42] text-white'
                  : 'border border-[#3A2D24]/15 bg-white text-[#3A2D24]'
              }`}
            >
              {state.liteMode ? 'On' : 'Off'}
            </button>
          </div>

          <div className="flex items-center justify-between border-t border-[#3A2D24]/8 pt-3">
            <span className="text-sm font-medium text-[#3A2D24]">PWA</span>
            <PWAInstallButton language={state.language} />
          </div>
        </div>

        {/* Save Export / Import / Reset */}
        <div className="rounded-2xl border border-[#3A2D24]/10 bg-white p-4">
          <h3 className="font-display text-sm font-bold text-[#3A2D24]">
            {t.settings.dataTitle}
          </h3>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onExportSave}
              className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#3A2D24]/15 bg-[#FAF6EE] px-3.5 text-xs font-semibold text-[#3A2D24] hover:bg-[#F2EAE0]"
            >
              <Download className="h-3.5 w-3.5" />
              {t.actions.exportSave}
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#3A2D24]/15 bg-[#FAF6EE] px-3.5 text-xs font-semibold text-[#3A2D24] hover:bg-[#F2EAE0]"
            >
              <Upload className="h-3.5 w-3.5" />
              {t.actions.importSave}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={handleImportFile}
            />
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="min-h-[40px] rounded-xl border border-[#C95140]/30 px-3.5 text-xs font-semibold text-[#B44030] hover:bg-[#FDF1F0]"
              >
                {t.actions.resetSave}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onResetSave();
                  setConfirmReset(false);
                }}
                className="min-h-[40px] rounded-xl bg-[#B44030] px-3.5 text-xs font-semibold text-white"
              >
                {sl ? 'Potrdi ponastavitev' : 'Confirm Reset'}
              </button>
            )}
          </div>
        </div>

        {/* Hidden Developer Mode Section */}
        {devMode ? (
        <div className="rounded-2xl border border-[#3A2D24]/12 bg-[#F4EFE4] p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Wrench className="h-4 w-4 text-[#736255]" />
              <h3 className="font-display text-sm font-bold text-[#3A2D24]">
                {t.settings.devTitle}
              </h3>
            </div>
            <button
              type="button"
              onClick={onDisableDevMode}
              className="rounded-lg border border-[#3A2D24]/15 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#736255] hover:bg-[#FAF6EE]"
            >
              {sl ? 'Izklopi Dev Mode' : 'Exit Dev Mode'}
            </button>
          </div>
          <p className="mt-1 text-xs text-[#736255]">{t.settings.devNote}</p>

          <div className="mt-3 flex flex-wrap gap-2">
            {onOpenLoginDrawer && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenLoginDrawer();
                }}
                className="min-h-[38px] rounded-xl bg-[#3A2D24] px-3 text-xs font-semibold text-[#FFFDF8] shadow-2xs hover:bg-[#524034]"
              >
                {sl ? 'Odpri Google / RAXDEV prijavo' : 'Open Google / RAXDEV Login'}
              </button>
            )}
            <button
              type="button"
              onClick={onDevAddLevel}
              className="min-h-[38px] rounded-xl bg-white px-3 text-xs font-semibold text-[#3A2D24] shadow-2xs hover:bg-[#FAF6EE]"
            >
              {t.settings.devButtons.addLevel}
            </button>
            <button
              type="button"
              onClick={onDevNextStage}
              className="min-h-[38px] rounded-xl bg-white px-3 text-xs font-semibold text-[#3A2D24] shadow-2xs hover:bg-[#FAF6EE]"
            >
              {t.settings.devButtons.nextStage}
            </button>
            <button
              type="button"
              onClick={onDevAddCoins}
              className="min-h-[38px] rounded-xl bg-white px-3 text-xs font-semibold text-[#3A2D24] shadow-2xs hover:bg-[#FAF6EE]"
            >
              {t.settings.devButtons.addCoins}
            </button>
            {onDevAddMrx && (
              <button
                type="button"
                onClick={onDevAddMrx}
                className="min-h-[38px] rounded-xl bg-white px-3 text-xs font-semibold text-[#3C6120] shadow-2xs hover:bg-[#FAF6EE]"
              >
                <Zn t="+500 mRX" />
              </button>
            )}
            <button
              type="button"
              onClick={onDevTriggerCold}
              className="min-h-[38px] rounded-xl bg-white px-3 text-xs font-semibold text-[#B44030] shadow-2xs hover:bg-[#FAF6EE]"
            >
              {t.settings.devButtons.triggerCold}
            </button>
            <button
              type="button"
              onClick={() => onDevSimHours(2)}
              className="min-h-[38px] rounded-xl bg-white px-3 text-xs font-semibold text-[#3A2D24] shadow-2xs hover:bg-[#FAF6EE]"
            >
              {t.settings.devButtons.sim2h}
            </button>
            <button
              type="button"
              onClick={() => onDevSimHours(24)}
              className="min-h-[38px] rounded-xl bg-white px-3 text-xs font-semibold text-[#3A2D24] shadow-2xs hover:bg-[#FAF6EE]"
            >
              {t.settings.devButtons.sim24h}
            </button>
          </div>

          {/* 12 Emotion test grid */}
          <div className="mt-3 border-t border-[#3A2D24]/10 pt-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-[#736255]">
                {sl ? '12 čustev' : '12 Emotions'}
              </span>
              {state.forcedEmotion && (
                <button
                  type="button"
                  onClick={() => onDevForceEmotion(null)}
                  className="text-xs font-semibold text-[#5A8738] underline"
                >
                  {t.settings.devButtons.clearEmotion}
                </button>
              )}
            </div>
            <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
              {ALL_EMOTIONS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => onDevForceEmotion(state.forcedEmotion === em ? null : em)}
                  className={`min-h-[34px] rounded-lg px-2 text-[11px] font-semibold transition-colors ${
                    state.forcedEmotion === em
                      ? 'bg-[#6B9B42] text-white'
                      : 'bg-white text-[#3A2D24] hover:bg-[#FAF6EE]'
                  }`}
                >
                  {t.emotions[em]}
                </button>
              ))}
            </div>
          </div>
        </div>
        ) : (
          <div className="pt-1 text-center">
            <button
              type="button"
              onClick={handleSecretFooterTap}
              className="text-[11px] font-medium text-[#99897C]/70 select-none"
            >
              Sproxi · RAXDEV v1.0
            </button>
          </div>
        )}
      </div>
    </DrawerShell>
  );
};
