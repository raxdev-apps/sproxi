import React, { useCallback, useEffect, useState } from 'react';
import { Camera, Download, Image as ImageIcon, Sparkles, Trash2 } from 'lucide-react';
import { getT } from '../core/i18n';
import { soundEngine } from '../core/soundEngine';
import type { EmotionId, SproxiState } from '../core/types';
import { DrawerShell } from './DrawerShell';

interface PhotoBoothDrawerProps {
  state: SproxiState;
  emotion: EmotionId;
  maxAlbumSize?: number;
  onCaptureCanvas: () => string | null;
  onClose: () => void;
}

type FrameStyleId = 'classic' | 'botanical' | 'golden' | 'night';
type StickerId = 'none' | 'sprout' | 'heart' | 'stars';

interface SavedPolaroid {
  id: string;
  dataUrl: string;
  caption: string;
  createdAt: number;
}

const ALBUM_STORAGE_KEY = 'sproxi_polaroid_album_v1';

const FRAME_STYLES: Record<
  FrameStyleId,
  {
    labelSl: string;
    labelEn: string;
    paper: string;
    border: string;
    title: string;
    sub: string;
    accent: string;
    swatch: string;
  }
> = {
  classic: {
    labelSl: 'Klasika',
    labelEn: 'Classic',
    paper: '#FFFDF8',
    border: 'rgba(58, 45, 36, 0.14)',
    title: '#3A2D24',
    sub: '#736255',
    accent: '#6B9B42',
    swatch: '#FFFDF8',
  },
  botanical: {
    labelSl: 'Botanični',
    labelEn: 'Botanical',
    paper: '#EEF5E8',
    border: 'rgba(107, 155, 66, 0.28)',
    title: '#2E471E',
    sub: '#54733D',
    accent: '#4F7E2E',
    swatch: '#DCECD0',
  },
  golden: {
    labelSl: 'Zlata ura',
    labelEn: 'Golden Hour',
    paper: '#FFF4DC',
    border: 'rgba(217, 155, 38, 0.34)',
    title: '#5E3E12',
    sub: '#8E6728',
    accent: '#C98515',
    swatch: '#FFE6B0',
  },
  night: {
    labelSl: 'Zvezdna noč',
    labelEn: 'Starry Night',
    paper: '#242B42',
    border: 'rgba(255, 209, 102, 0.28)',
    title: '#FFF8EB',
    sub: '#C2CBE4',
    accent: '#FFD166',
    swatch: '#242B42',
  },
};

const STICKERS: { id: StickerId; icon: string; labelSl: string; labelEn: string }[] = [
  { id: 'none', icon: '○', labelSl: 'Brez', labelEn: 'None' },
  { id: 'sprout', icon: '🌱', labelSl: 'Kalček', labelEn: 'Sprout' },
  { id: 'heart', icon: '💛', labelSl: 'Srček', labelEn: 'Heart' },
  { id: 'stars', icon: '✨', labelSl: 'Iskrice', labelEn: 'Sparkles' },
];

function loadAlbum(maxSize: number): SavedPolaroid[] {
  try {
    const raw = window.localStorage.getItem(ALBUM_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedPolaroid[];
    return Array.isArray(parsed) ? parsed.slice(0, maxSize) : [];
  } catch {
    return [];
  }
}

function saveAlbum(items: SavedPolaroid[], maxSize: number) {
  try {
    window.localStorage.setItem(ALBUM_STORAGE_KEY, JSON.stringify(items.slice(0, maxSize)));
  } catch {
    // Ignore localStorage quota overflow gracefully
  }
}

export const PhotoBoothDrawer: React.FC<PhotoBoothDrawerProps> = ({
  state,
  emotion,
  maxAlbumSize = 6,
  onCaptureCanvas,
  onClose,
}) => {
  const t = getT(state.language);
  const sl = state.language === 'sl';

  const [rawSnapshot, setRawSnapshot] = useState<string | null>(null);
  const [polaroidUrl, setPolaroidUrl] = useState<string | null>(null);
  const [frameStyle, setFrameStyle] = useState<FrameStyleId>('classic');
  const [sticker, setSticker] = useState<StickerId>('sprout');
  const [caption, setCaption] = useState('');
  const [album, setAlbum] = useState<SavedPolaroid[]>(() => loadAlbum(maxAlbumSize));
  const [savedNotice, setSavedNotice] = useState(false);

  const renderPolaroid = useCallback(
    (sourceUrl: string, styleId: FrameStyleId, stickerId: StickerId, capText: string) => {
      const style = FRAME_STYLES[styleId];
      const img = new Image();
      img.onload = () => {
        const cardW = 720;
        const cardH = 910;
        const pad = 44;
        const photoSize = cardW - pad * 2;

        const canvas = document.createElement('canvas');
        canvas.width = cardW;
        canvas.height = cardH;
        const ctx = canvas.getContext('2d')!;

        // Polaroid paper card
        ctx.fillStyle = style.paper;
        ctx.fillRect(0, 0, cardW, cardH);

        // Subtle decorative corner accents by frame theme
        if (styleId === 'botanical') {
          ctx.fillStyle = 'rgba(107, 155, 66, 0.16)';
          ctx.beginPath();
          ctx.ellipse(38, 36, 26, 12, -0.6, 0, Math.PI * 2);
          ctx.ellipse(cardW - 38, cardH - 36, 26, 12, -0.6, 0, Math.PI * 2);
          ctx.fill();
        } else if (styleId === 'night' || styleId === 'golden') {
          ctx.fillStyle = styleId === 'night' ? 'rgba(255, 209, 102, 0.4)' : 'rgba(217, 155, 38, 0.25)';
          const stars: [number, number, number][] = [
            [28, 28, 5],
            [cardW - 30, 32, 6],
            [32, cardH - 32, 4],
            [cardW - 32, cardH - 28, 5],
          ];
          for (const [sx, sy, sr] of stars) {
            ctx.beginPath();
            ctx.arc(sx, sy, sr, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Center-crop square photo
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        ctx.drawImage(img, sx, sy, side, side, pad, pad, photoSize, photoSize);

        // Inner frame border
        ctx.strokeStyle = style.border;
        ctx.lineWidth = 3;
        ctx.strokeRect(pad, pad, photoSize, photoSize);

        // Cute corner sticker badge on photo
        if (stickerId !== 'none') {
          const glyph = STICKERS.find((s) => s.id === stickerId)?.icon ?? '';
          const bx = pad + photoSize - 50;
          const by = pad + photoSize - 50;
          ctx.fillStyle = styleId === 'night' ? 'rgba(36, 43, 66, 0.85)' : 'rgba(255, 253, 248, 0.92)';
          ctx.beginPath();
          ctx.arc(bx, by, 32, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = style.border;
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.font = '32px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(glyph, bx, by + 2);
          ctx.textBaseline = 'alphabetic';
          ctx.textAlign = 'left';
        }

        // Title + optional custom caption
        ctx.fillStyle = style.title;
        ctx.font = '700 34px "Bricolage Grotesque", sans-serif';
        ctx.fillText(state.name, pad, pad + photoSize + 62);

        const roomLabel = t.rooms[state.roomId];
        ctx.fillStyle = style.sub;
        ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
        const trimmedCaption = capText.trim();
        const line1 = trimmedCaption
          ? `“${trimmedCaption}”`
          : `${t.stages[state.stage]} · ${t.levelShort} ${state.level} · ${t.emotions[emotion]}`;
        ctx.fillText(line1, pad, pad + photoSize + 100);

        ctx.fillStyle = style.sub;
        ctx.font = '500 18px "Plus Jakarta Sans", sans-serif';
        const line2 = trimmedCaption
          ? `${t.stages[state.stage]} · ${t.levelShort} ${state.level} · ${roomLabel}`
          : roomLabel;
        ctx.fillText(line2, pad, pad + photoSize + 136);

        const dateStr = new Date().toLocaleDateString(sl ? 'sl-SI' : 'en-US');
        ctx.textAlign = 'right';
        ctx.fillStyle = style.accent;
        ctx.font = '600 19px "JetBrains Mono", monospace';
        ctx.fillText(`SPROXI · ${dateStr}`, cardW - pad, pad + photoSize + 136);

        setPolaroidUrl(canvas.toDataURL('image/png'));
      };
      img.src = sourceUrl;
    },
    [emotion, sl, state.level, state.name, state.roomId, state.stage, t.emotions, t.levelShort, t.rooms, t.stages],
  );

  // Live re-render Polaroid whenever frame, sticker, or caption changes after capture
  useEffect(() => {
    if (!rawSnapshot) return;
    renderPolaroid(rawSnapshot, frameStyle, sticker, caption);
  }, [rawSnapshot, frameStyle, sticker, caption, renderPolaroid]);

  const takePolaroid = () => {
    const raw = onCaptureCanvas();
    if (!raw) return;
    soundEngine.play('cameraShutter');
    setSavedNotice(false);
    setRawSnapshot(raw);
    renderPolaroid(raw, frameStyle, sticker, caption);
  };

  const saveToAlbum = () => {
    if (!polaroidUrl) return;
    soundEngine.play('happy');
    // Save compact JPEG thumbnail for fast localStorage album
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = 360;
      c.height = 455;
      const ctx = c.getContext('2d')!;
      ctx.drawImage(img, 0, 0, c.width, c.height);
      const compactUrl = c.toDataURL('image/jpeg', 0.84);
      const entry: SavedPolaroid = {
        id: `pol_${Date.now()}`,
        dataUrl: compactUrl,
        caption: caption.trim() || `${state.name} · ${t.rooms[state.roomId]}`,
        createdAt: Date.now(),
      };
      const next = [entry, ...album].slice(0, maxAlbumSize);
      setAlbum(next);
      saveAlbum(next, maxAlbumSize);
      setSavedNotice(true);
    };
    img.src = polaroidUrl;
  };

  const deleteFromAlbum = (id: string) => {
    soundEngine.play('tap');
    const next = album.filter((item) => item.id !== id);
    setAlbum(next);
    saveAlbum(next, maxAlbumSize);
  };

  const downloadPolaroid = (url = polaroidUrl) => {
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = `sproxi-${state.name.toLowerCase()}-lvl${state.level}.png`;
    a.click();
  };

  const focusHours = (state.weeklyStats.focusMinutes / 60).toFixed(1);

  return (
    <DrawerShell title={t.photo.title} subtitle={t.photo.subtitle} onClose={onClose} wide>
      <div className="space-y-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {/* Left: Live Polaroid Preview + Capture CTA */}
          <div className="flex flex-col items-center">
            {polaroidUrl ? (
              <img
                src={polaroidUrl}
                alt={`${state.name} Polaroid`}
                className="w-full max-w-[270px] rounded-2xl border border-[#3A2D24]/12 shadow-md"
              />
            ) : (
              <div className="flex h-64 w-full max-w-[270px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#3A2D24]/20 bg-white p-6 text-center">
                <Camera className="h-9 w-9 text-[#6B9B42]" />
                <p className="mt-2.5 text-xs leading-relaxed text-[#736255]">
                  {sl
                    ? 'Tapni »Posnemi Polaroid«, da ujameš trenutni prizor s Kalčkom v sobici!'
                    : 'Tap "Capture Polaroid" to snap Kalček right in their current room!'}
                </p>
              </div>
            )}

            <div className="mt-3.5 flex w-full max-w-[270px] gap-2">
              <button
                type="button"
                onClick={takePolaroid}
                className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#3A2D24] px-3.5 text-xs font-semibold text-[#FFFDF8] hover:bg-[#524034] whitespace-nowrap"
              >
                <Camera className="h-4 w-4" />
                {t.photo.snapBtn}
              </button>
              {polaroidUrl && (
                <button
                  type="button"
                  onClick={() => downloadPolaroid(polaroidUrl)}
                  aria-label={t.photo.downloadBtn}
                  className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl bg-[#6B9B42] px-3.5 text-xs font-semibold text-white hover:bg-[#5B8636] whitespace-nowrap"
                >
                  <Download className="h-4 w-4" />
                  PNG
                </button>
              )}
            </div>

            {polaroidUrl && (
              <button
                type="button"
                onClick={saveToAlbum}
                className="mt-2 flex min-h-[38px] w-full max-w-[270px] items-center justify-center gap-1.5 rounded-xl border border-[#6B9B42]/35 bg-[#F1F7E9] px-3 text-xs font-semibold text-[#476F29] hover:bg-[#E4F0D7]"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {savedNotice
                  ? sl
                    ? 'Shranjeno v album!'
                    : 'Saved to album!'
                  : sl
                    ? 'Shrani v foto album'
                    : 'Save to photo album'}
              </button>
            )}
          </div>

          {/* Right: Frame Style, Sticker & Custom Caption Studio Controls */}
          <div className="space-y-4 rounded-2xl border border-[#3A2D24]/10 bg-white p-4">
            {/* Frame theme */}
            <div>
              <span className="block font-display text-xs font-bold text-[#3A2D24]">
                {sl ? 'Okvir Polaroida' : 'Polaroid Frame'}
              </span>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                {(Object.keys(FRAME_STYLES) as FrameStyleId[]).map((id) => {
                  const f = FRAME_STYLES[id];
                  const active = frameStyle === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        soundEngine.play('tap');
                        setFrameStyle(id);
                      }}
                      className={`flex min-h-[40px] items-center gap-2 rounded-xl border px-2.5 text-xs font-semibold transition-colors ${
                        active
                          ? 'border-[#6B9B42] bg-[#F1F7E9] text-[#3C6120]'
                          : 'border-[#3A2D24]/12 bg-[#FAF6EE] text-[#3A2D24] hover:bg-[#F3ECE0]'
                      }`}
                    >
                      <span
                        className="h-4 w-4 shrink-0 rounded-full border border-[#3A2D24]/20"
                        style={{ backgroundColor: f.swatch }}
                      />
                      <span className="truncate whitespace-nowrap">
                        {sl ? f.labelSl : f.labelEn}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sticker picker */}
            <div>
              <span className="block font-display text-xs font-bold text-[#3A2D24]">
                {sl ? 'Nalepka v kotu' : 'Corner Sticker'}
              </span>
              <div className="mt-2 grid grid-cols-4 gap-1.5">
                {STICKERS.map((s) => {
                  const active = sticker === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        soundEngine.play('tap');
                        setSticker(s.id);
                      }}
                      className={`flex min-h-[46px] flex-col items-center justify-center rounded-xl border p-1.5 text-center transition-colors ${
                        active
                          ? 'border-[#6B9B42] bg-[#F1F7E9] text-[#3C6120]'
                          : 'border-[#3A2D24]/10 bg-[#FAF6EE] text-[#736255] hover:bg-[#F3ECE0]'
                      }`}
                    >
                      <span className="text-base leading-none">{s.icon}</span>
                      <span className="mt-1 text-[10px] font-semibold whitespace-nowrap">
                        {sl ? s.labelSl : s.labelEn}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom caption */}
            <div>
              <label className="block font-display text-xs font-bold text-[#3A2D24]">
                {sl ? 'Podpis na fotografiji' : 'Polaroid Caption'}
              </label>
              <input
                type="text"
                value={caption}
                maxLength={38}
                onChange={(e) => setCaption(e.target.value)}
                placeholder={sl ? 'Npr. Sončen dan v kuhinji!' : 'e.g. Sunny day in the kitchen!'}
                className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#3A2D24]/14 bg-[#FAF6EE] px-3 text-xs font-medium text-[#3A2D24] placeholder:text-[#99897C] focus:border-[#6B9B42] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Saved Local Polaroid Album */}
        {album.length > 0 && (
          <div className="rounded-2xl border border-[#3A2D24]/10 bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 font-display text-sm font-bold text-[#3A2D24]">
                <ImageIcon className="h-4 w-4 text-[#6B9B42]" />
                {sl
                  ? `Foto album (${album.length}/${maxAlbumSize})`
                  : `Photo Album (${album.length}/${maxAlbumSize})`}
              </h3>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-6">
              {album.map((item) => (
                <div
                  key={item.id}
                  className="group relative overflow-hidden rounded-xl border border-[#3A2D24]/12 bg-[#FAF6EE]"
                >
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.play('tap');
                      setRawSnapshot(null);
                      setPolaroidUrl(item.dataUrl);
                    }}
                    className="block w-full"
                  >
                    <img
                      src={item.dataUrl}
                      alt={item.caption}
                      className="aspect-[4/5] w-full object-cover transition-transform group-hover:scale-105"
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteFromAlbum(item.id)}
                    aria-label={sl ? 'Izbriši fotografijo' : 'Delete photo'}
                    className="absolute top-1 right-1 flex h-6 w-6 items-center justify-center rounded-full bg-[#3A2D24]/75 text-white opacity-90 hover:bg-[#B44030]"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Weekly Summary Card */}
        <div className="rounded-2xl border border-[#3A2D24]/10 bg-white p-4">
          <h3 className="font-display text-sm font-bold text-[#3A2D24]">
            {t.photo.weeklyTitle}
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-[#736255]">
            {t.photo.weeklySummary(
              focusHours,
              state.weeklyStats.habitsCompleted,
              state.streakDays,
            )}
          </p>
          <div className="mt-4 grid grid-cols-3 gap-2 border-t border-[#3A2D24]/10 pt-3 text-center">
            <div>
              <div className="font-mono-num text-lg font-bold text-[#3A2D24]">{focusHours}h</div>
              <div className="text-[11px] text-[#736255]">{t.dock.focus}</div>
            </div>
            <div>
              <div className="font-mono-num text-lg font-bold text-[#3A2D24]">
                {state.weeklyStats.habitsCompleted}
              </div>
              <div className="text-[11px] text-[#736255]">{t.dock.habits}</div>
            </div>
            <div>
              <div className="font-mono-num text-lg font-bold text-[#3A2D24]">
                {state.weeklyStats.miniGamesPlayed}
              </div>
              <div className="text-[11px] text-[#736255]">{t.dock.play}</div>
            </div>
          </div>
        </div>
      </div>
    </DrawerShell>
  );
};
