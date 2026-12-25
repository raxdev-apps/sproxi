import { Zn, ZnSlika } from './Zn';
import React, { useState } from 'react';
import { ArrowRight, Clock, ExternalLink, Gem, RefreshCw, ShieldCheck, Sparkles, X } from 'lucide-react';
import {
  FORGE_BUNDLES,
  MRX_PER_RX,
  RAXDEV_CONTACT_URL,
  type RaxdevUnlockId,
  type UseRaxdevWalletResult,
} from '../core/raxdevBridge';
import { soundEngine } from '../core/soundEngine';
import type { Language } from '../core/types';

export interface PendingDiamondSpend {
  title: string;
  description: string;
  diamonds: number;
  /** cena v RX, če je namesto diamantov */
  rx?: number;
  waitLabel: string;
  /** trajna nadgradnja: kupi se na strežniku in ostane v Google računu */
  unlockId?: RaxdevUnlockId;
  /** enkratna poraba: ime izdelka v rx_shop_items (spend = true) */
  useItem?: string;
  onConfirm: () => void;
}

interface RaxdevExchangeModalProps {
  language: Language;
  wallet: UseRaxdevWalletResult;
  initialMode: 'exchange' | 'insufficient' | 'confirm';
  pendingSpend?: PendingDiamondSpend | null;
  onShowToast: (msg: string) => void;
  onClose: () => void;
}

export const RaxdevExchangeModal: React.FC<RaxdevExchangeModalProps> = ({
  language,
  wallet,
  initialMode,
  pendingSpend,
  onShowToast,
  onClose,
}) => {
  const sl = language === 'sl';
  const price = pendingSpend ? (pendingSpend.rx ? `${pendingSpend.rx} RX` : `${pendingSpend.diamonds} 💎`) : '';
  const have = pendingSpend?.rx ? `${wallet.rxCoins} RX` : `${wallet.raxDiamonds} 💎`;
  const [view, setView] = useState<'exchange' | 'insufficient' | 'confirm'>(initialMode);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  const maxRxByMrx = Math.floor(wallet.mrx / MRX_PER_RX);
  const maxRxAllowed =
    wallet.rxLeftToday === null ? maxRxByMrx : Math.min(maxRxByMrx, wallet.rxLeftToday);

  const handleConvert = async (count: number) => {
    const res = await wallet.convertMrxToRx(count, language);
    if (res.message) {
      setFeedback(res.message);
      onShowToast(res.message);
    }
    soundEngine.play(res.ok ? 'coin' : 'miss');
  };

  const handleForge = async (rxCost: number, diamonds: number) => {
    const res = await wallet.forgeRxToDiamonds(rxCost, diamonds, language);
    if (res.message) {
      setFeedback(res.message);
      onShowToast(res.message);
    }
    soundEngine.play(res.ok ? 'star' : 'miss');
  };

  const handleConfirmSpend = async () => {
    if (!pendingSpend || confirming || wallet.busy) return;
    setConfirming(true);
    const res: { ok: boolean; insufficient?: boolean; signIn?: boolean; message: string } = pendingSpend.unlockId
      ? await wallet.buyUnlock(pendingSpend.unlockId, language)
      : await wallet.spendDiamonds(pendingSpend.useItem ?? '', pendingSpend.onConfirm, language);
    setConfirming(false);
    if (res.insufficient) {
      soundEngine.play('miss');
      setView('insufficient');
      return;
    }
    if (res.signIn) {
      const cloud = (window as unknown as { RXCloud?: { signIn?: () => void } }).RXCloud;
      onShowToast(res.message);
      cloud?.signIn?.();
      return;
    }
    if (res.message) onShowToast(res.message);
    soundEngine.play(res.ok ? 'levelUp' : 'miss');
    if (res.ok) onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A2018]/50 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-pop-in max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl border border-[#3A2D24]/14 bg-[#FFFDF8] p-5 text-[#3A2D24] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold tracking-tight">
              <Zn t={view === 'insufficient'
                ? sl
                  ? 'Premalo diamantov'
                  : 'Not Enough Diamonds'
                : view === 'confirm'
                  ? sl
                    ? 'Potrdi uporabo 💎'
                    : 'Confirm 💎 Use'
                  : sl
                    ? 'RAXDEV Menjalnica'
                    : 'RAXDEV Exchange'} />
            </h2>
            {/* Uniform currency display: mRX · RX · 💎 + shared economy button */}
            <div className="mt-1 flex items-center gap-1.5">
              <div className="font-mono-num inline-flex flex-wrap items-center gap-1.5 rounded-xl bg-[#F4EFE4] px-2.5 py-1 text-xs font-bold text-[#3A2D24]">
                <span><Zn t={`${wallet.mrx.toLocaleString(sl ? 'sl-SI' : 'en-US')} mRX`} /></span>
                <span className="text-[#99897C]">·</span>
                <span><Zn t={`${wallet.bridgeReady ? wallet.rxCoins : '—'} RX`} /></span>
                <span className="text-[#99897C]">·</span>
                <span className="text-[#3A7BBF]"><Zn t={`${wallet.bridgeReady ? wallet.raxDiamonds : '—'} 💎`} /></span>
              </div>
              <button
                type="button"
                data-rx-economy
                aria-label="Kako deluje ekonomija"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#3A2D24]/15 bg-[#FAF6EE] text-xs font-bold text-[#3A2D24] transition-colors hover:border-[#6B9B42] hover:bg-[#F1F7E9]"
              >
                ?
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={sl ? 'Zapri' : 'Close'}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#3A2D24]/12 bg-white text-[#736255] hover:bg-[#F4EFE4]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Bridge waiting notice */}
        {!wallet.bridgeReady && (
          <div className="mt-3 rounded-2xl border border-[#D99B26]/35 bg-[#FFF8E6] px-3.5 py-2.5 text-xs font-medium text-[#7A540E]">
            <Zn t={sl
              ? 'Povezovanje z RAXDEV denarnico (RAXDEV_BRIDGE)... Gumba za RX in 💎 sta začasno onemogočena, mRX in vse funkcije aplikacije pa delujejo normalno.'
              : 'Connecting to RAXDEV wallet (RAXDEV_BRIDGE)... RX and 💎 buttons are temporarily disabled while mRX and all app features keep working.'} />
          </div>
        )}

        {/* VIEW 1: CONFIRM SPEND */}
        {view === 'confirm' && pendingSpend && (
          <div className="mt-4 space-y-4">
            <div className="rounded-2xl border border-[#3A2D24]/10 bg-white p-4">
              <div className="flex items-center gap-2 text-sm font-bold text-[#3A2D24]">
                <Sparkles className="h-4 w-4 text-[#E6A92E]" />
                <span>{pendingSpend.title}</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#736255]">
                {pendingSpend.description}
              </p>
              <div className="mt-3 flex items-center justify-between rounded-xl bg-[#FAF6EE] px-3 py-2 text-xs">
                <span className="text-[#736255]">{sl ? 'Cena pospeška / dodatka:' : 'Cost:'}</span>
                <span className="font-mono-num font-bold text-[#3A7BBF]">
                  <Zn t={price} />
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                disabled={!wallet.bridgeReady || confirming || wallet.busy}
                onClick={handleConfirmSpend}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-[#3A2D24] px-4 text-sm font-semibold text-[#FFFDF8] hover:bg-[#524034] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <ShieldCheck className="h-4 w-4 text-[#7DD3FC]" />
                <Zn t={confirming
                  ? sl
                    ? 'Shranjujem...'
                    : 'Saving...'
                  : sl
                    ? `Potrdi porabo ${price}`
                    : `Confirm spending ${price}`} />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-2xl border border-[#3A2D24]/14 bg-white px-4 text-xs font-semibold text-[#736255] hover:bg-[#F5EFE4]"
              >
                <Clock className="h-3.5 w-3.5" />
                {pendingSpend.waitLabel}
              </button>
            </div>
          </div>
        )}

        {/* VIEW 2: PREMALO DIAMANTOV (Exact 3 required choices) */}
        {view === 'insufficient' && (
          <div className="mt-4 space-y-3.5">
            <div className="rounded-2xl border border-[#3A7BBF]/25 bg-[#F2F8FD] p-4 text-center">
              <ZnSlika k="dia" px={56} />
              <p className="mt-2 text-xs leading-relaxed text-[#3A2D24]">
                <Zn t={pendingSpend
                  ? sl
                    ? `Za »${pendingSpend.title}« potrebuješ ${price} (trenutno imaš ${have}).`
                    : `You need ${price} for "${pendingSpend.title}" (current balance: ${have}).`
                  : sl
                    ? 'Nimaš dovolj 💎 diamantov za to nadgradnjo. Izberi eno izmed treh možnosti:'
                    : 'You do not have enough 💎 diamonds. Choose one of the three options:'} />
              </p>
            </div>

            {/* Option 1: Menjalnica */}
            <button
              type="button"
              onClick={() => {
                soundEngine.play('tap');
                setView('exchange');
              }}
              className="flex min-h-[48px] w-full items-center justify-between rounded-2xl bg-[#6B9B42] px-4 text-left text-sm font-semibold text-white hover:bg-[#5B8636]"
            >
              <span className="flex items-center gap-2">
                <RefreshCw className="h-4 w-4" />
                <span>{sl ? 'Menjalnica' : 'Exchange'}</span>
              </span>
              <span className="font-mono-num text-xs opacity-90"><Zn t="mRX → RX → 💎" /></span>
            </button>

            {/* Option 2: Kupi diamante (external link in new tab, zero euro prices, zero payment forms) */}
            <div>
              <a
                href={RAXDEV_CONTACT_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[48px] w-full items-center justify-between rounded-2xl bg-[#3A2D24] px-4 text-sm font-semibold text-[#FFFDF8] hover:bg-[#524034]"
              >
                <span className="flex items-center gap-2">
                  <ZnSlika k="dia" px={24} />
                  <span>{sl ? 'Kupi diamante' : 'Buy Diamonds'}</span>
                </span>
                <ExternalLink className="h-4 w-4 opacity-80" />
              </a>
              <p className="mt-1.5 text-center text-[11px] font-medium text-[#736255]">
                {sl
                  ? 'Nakup po naročilu, odgovorimo v 24 urah'
                  : 'Order on request, we reply within 24 hours'}
              </p>
            </div>

            {/* Option 3: Počakaj */}
            <button
              type="button"
              onClick={() => {
                soundEngine.play('tap');
                onClose();
              }}
              className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-2xl border border-[#3A2D24]/15 bg-white px-4 text-xs font-semibold text-[#3A2D24] hover:bg-[#F5EFE4]"
            >
              <Clock className="h-3.5 w-3.5" />
              <span>{pendingSpend ? pendingSpend.waitLabel : sl ? 'Počakaj' : 'Wait'}</span>
            </button>
          </div>
        )}

        {/* VIEW 3: MENJALNICA (mRX -> RX -> 💎) */}
        {view === 'exchange' && (
          <div className="mt-4 space-y-4">
            {feedback && (
              <div className="rounded-xl border border-[#6B9B42]/30 bg-[#F1F7E9] px-3 py-2 text-xs font-semibold text-[#3C6120]">
                {feedback}
              </div>
            )}

            {/* Step A: mRX -> RX */}
            <div className="rounded-2xl border border-[#3A2D24]/10 bg-white p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-[#3A2D24]">
                  <ZnSlika k="mrx" px={24} /> mRX <ArrowRight className="inline h-3.5 w-3.5" /> <ZnSlika k="rx" px={24} /> RX
                </h3>
                {wallet.rxLeftToday !== null && (
                  <span className="font-mono-num text-[11px] font-semibold text-[#736255]">
                    <Zn t={sl ? `Danes še: ${wallet.rxLeftToday} RX` : `Left today: ${wallet.rxLeftToday} RX`} />
                  </span>
                )}
              </div>

              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  disabled={!wallet.bridgeReady || wallet.busy || maxRxAllowed < 1}
                  onClick={() => handleConvert(1)}
                  className="min-h-[42px] flex-1 rounded-xl bg-[#6B9B42] px-3 text-xs font-semibold text-white hover:bg-[#5B8636] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
                >
                  <Zn t={sl ? 'Pretvori → +1 RX' : 'Convert → +1 RX'} />
                </button>
                {maxRxAllowed >= 2 && (
                  <button
                    type="button"
                    disabled={!wallet.bridgeReady || wallet.busy}
                    onClick={() => handleConvert(maxRxAllowed)}
                    className="min-h-[42px] rounded-xl border border-[#6B9B42]/40 bg-[#F1F7E9] px-3 text-xs font-semibold text-[#3C6120] hover:bg-[#E4F0D7] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
                  >
                    <Zn t={`+${maxRxAllowed} RX`} />
                  </button>
                )}
              </div>
            </div>

            {/* Step B: RX -> 💎 (One-way Forge only) */}
            <div className="rounded-2xl border border-[#3A2D24]/10 bg-white p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-[#3A2D24]">
                  <ZnSlika k="rx" px={24} /> RX <ArrowRight className="inline h-3.5 w-3.5" /> <ZnSlika k="dia" px={26} />
                </h3>
                <span className="text-[11px] font-semibold text-[#736255]">
                  {sl ? 'Samo v to smer' : 'One-way only'}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2">
                {FORGE_BUNDLES.map((b) => {
                  const canAfford = wallet.bridgeReady && !wallet.busy && wallet.rxCoins >= b.rx;
                  return (
                    <button
                      key={b.diamonds}
                      type="button"
                      disabled={!canAfford}
                      onClick={() => handleForge(b.rx, b.diamonds)}
                      className="flex min-h-[70px] flex-col items-center justify-center rounded-xl border border-[#3A2D24]/12 bg-[#FAF6EE] px-2 py-2 text-center transition-colors hover:border-[#3A7BBF] hover:bg-[#F2F8FD] disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <span className="font-mono-num text-sm font-bold text-[#3A7BBF]">
                        <Zn t={`+${b.diamonds} 💎`} />
                      </span>
                      <span className="font-mono-num mt-0.5 text-[11px] font-semibold text-[#3A2D24]">
                        <Zn t={`${b.rx} RX`} />
                      </span>
                      {b.badgeSl && (
                        <span className="mt-0.5 text-[10px] font-bold text-[#5A8738]">
                          {sl ? b.badgeSl : b.badgeEn}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* External Buy Diamonds Link */}
            <div className="rounded-2xl border border-[#3A2D24]/10 bg-[#FAF6EE] p-3.5 text-center">
              <a
                href={RAXDEV_CONTACT_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[#3A2D24] px-4 text-xs font-semibold text-[#FFFDF8] hover:bg-[#524034]"
              >
                <ZnSlika k="dia" px={22} />
                <span>{sl ? 'Kupi diamante' : 'Buy Diamonds'}</span>
                <ExternalLink className="h-3.5 w-3.5 opacity-80" />
              </a>
              <p className="mt-1.5 text-[11px] font-medium text-[#736255]">
                {sl
                  ? 'Nakup po naročilu, odgovorimo v 24 urah'
                  : 'Order on request, we reply within 24 hours'}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
