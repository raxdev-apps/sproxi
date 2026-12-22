import React, { useState } from 'react';
import { Check, Download, Maximize2, Sparkles, X } from 'lucide-react';
import { HD_GALLERY_ITEMS, type HdAssetItem } from '../core/hdAssets';
import type { EmotionId, Language, RoomId, StageId } from '../core/types';

interface HdGalleryDrawerProps {
  language: Language;
  currentStage: StageId;
  currentEmotion?: EmotionId;
  currentRoom?: RoomId;
  onSelectStage: (stage: StageId, emotion?: EmotionId | null) => void;
  onSelectRoom?: (roomId: RoomId) => void;
  onClose: () => void;
}

export function HdGalleryDrawer({
  language,
  currentStage,
  currentEmotion,
  currentRoom,
  onSelectStage,
  onSelectRoom,
  onClose,
}: HdGalleryDrawerProps) {
  const sl = language === 'sl';
  const [zoomItem, setZoomItem] = useState<HdAssetItem | null>(null);

  const handleDownload = (item: HdAssetItem) => {
    const a = document.createElement('a');
    a.href = item.src;
    a.download = item.filename;
    a.click();
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-[#2A2018]/45 p-0 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl border border-[#3A2D24]/15 bg-[#FFFDF8] shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#3A2D24]/10 px-5 py-4">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#6B9B42]" />
              <h2 className="font-display text-lg font-bold text-[#3A2D24]">
                {sl ? 'HD Pixar Slike (soba, čustva & 5 stopenj)' : 'HD Pixar Renders (Room, Emotions & 5 Stages)'}
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-[#736255]">
              {sl
                ? 'Vse HD ilustracije Kalčka, njegovih čustev in sobice v polni ločljivosti.'
                : 'All high-resolution Kalček emotion renders, evolution stages, and cottage sanctuary.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#F2EAE0] text-[#3A2D24] hover:bg-[#E7DAC8]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Gallery Grid */}
        <div className="grid flex-1 grid-cols-1 gap-3.5 overflow-y-auto p-5 sm:grid-cols-2">
          {HD_GALLERY_ITEMS.map((item) => {
            const isCurrent = item.roomId
              ? item.roomId === currentRoom
              : item.stage === currentStage &&
                item.aspect === 'square' &&
                (!item.emotion || item.emotion === currentEmotion);
            return (
              <div
                key={item.id}
                className={`flex flex-col overflow-hidden rounded-3xl border transition-all ${
                  item.aspect === 'wide' ? 'sm:col-span-2' : ''
                } ${
                  isCurrent
                    ? 'border-[#6B9B42] bg-[#F5F9EE]'
                    : 'border-[#3A2D24]/12 bg-white'
                }`}
              >
                <div className="group relative flex items-center justify-center bg-[#F3ECE0] p-3">
                  <img
                    src={item.src}
                    alt={sl ? item.titleSl : item.titleEn}
                    referrerPolicy="no-referrer"
                    className={`rounded-2xl object-contain ${
                      item.aspect === 'wide' ? 'max-h-[250px] w-full' : 'h-[220px] w-[220px]'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setZoomItem(item)}
                    aria-label="Zoom"
                    className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-xl bg-[#3A2D24]/80 text-[#FFFDF8] opacity-90 transition-opacity hover:bg-[#3A2D24]"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex flex-1 flex-col justify-between gap-3 p-3.5">
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#3A2D24]">
                      {sl ? item.titleSl : item.titleEn}
                    </h3>
                    <p className="mt-0.5 text-xs text-[#736255]">
                      {sl ? item.subtitleSl : item.subtitleEn}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {item.roomId && onSelectRoom && (
                      <button
                        type="button"
                        onClick={() => {
                          onSelectRoom(item.roomId!);
                          onClose();
                        }}
                        className={`flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-colors ${
                          isCurrent
                            ? 'bg-[#6B9B42] text-white'
                            : 'bg-[#F2EAE0] text-[#3A2D24] hover:bg-[#E6DAC9]'
                        }`}
                      >
                        {isCurrent && <Check className="h-3.5 w-3.5" />}
                        <span>
                          {isCurrent
                            ? sl
                              ? 'Trenutni prostor'
                              : 'Current space'
                            : sl
                              ? 'Pojdi v prostor'
                              : 'Visit space'}
                        </span>
                      </button>
                    )}

                    {item.stage && (
                      <button
                        type="button"
                        onClick={() => {
                          onSelectStage(item.stage!, item.emotion ?? null);
                          onClose();
                        }}
                        className={`flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-colors ${
                          isCurrent
                            ? 'bg-[#6B9B42] text-white'
                            : 'bg-[#F2EAE0] text-[#3A2D24] hover:bg-[#E6DAC9]'
                        }`}
                      >
                        {isCurrent && <Check className="h-3.5 w-3.5" />}
                        <span>
                          {isCurrent
                            ? sl
                              ? 'Aktivno na odru'
                              : 'Active on stage'
                            : sl
                              ? 'Prikaži na odru'
                              : 'Show on stage'}
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleDownload(item)}
                      className="flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl bg-[#3A2D24] px-3.5 text-xs font-semibold text-[#FFFDF8] hover:bg-[#524034]"
                    >
                      <Download className="h-3.5 w-3.5 text-[#FFD166]" />
                      <span>{sl ? 'Prenesi HD' : 'Download HD'}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Fullscreen Lightbox Preview */}
      {zoomItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={(e) => {
            e.stopPropagation();
            setZoomItem(null);
          }}
        >
          <div
            className="relative max-h-[92dvh] max-w-[92vw] overflow-hidden rounded-3xl bg-[#F3ECE0] p-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={zoomItem.src}
              alt={sl ? zoomItem.titleSl : zoomItem.titleEn}
              referrerPolicy="no-referrer"
              className="max-h-[80dvh] max-w-[86vw] rounded-2xl object-contain"
            />
            <div className="mt-2.5 flex items-center justify-between px-2">
              <span className="font-display text-sm font-bold text-[#3A2D24]">
                {sl ? zoomItem.titleSl : zoomItem.titleEn}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDownload(zoomItem)}
                  className="flex items-center gap-1.5 rounded-xl bg-[#3A2D24] px-3 py-1.5 text-xs font-semibold text-[#FFFDF8]"
                >
                  <Download className="h-3.5 w-3.5 text-[#FFD166]" />
                  <span>{sl ? 'Prenesi HD' : 'Download'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setZoomItem(null)}
                  className="rounded-xl bg-[#E4D8C7] px-3 py-1.5 text-xs font-bold text-[#3A2D24]"
                >
                  {sl ? 'Zapri' : 'Close'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
