import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface DrawerShellProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
}

export const DrawerShell: React.FC<DrawerShellProps> = ({
  title,
  subtitle,
  onClose,
  children,
  wide = false,
}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-[#2A2018]/38 lg:items-center lg:justify-end lg:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`animate-pop-in flex max-h-[82dvh] w-full flex-col rounded-t-3xl border border-[#3A2D24]/12 bg-[#FFFDF8] text-[#3A2D24] shadow-xl lg:max-h-[calc(100dvh-3rem)] lg:rounded-3xl ${
          wide ? 'lg:w-[540px]' : 'lg:w-[440px]'
        }`}
      >
        {/* Mobile grab handle */}
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-[#3A2D24]/16 lg:hidden" />

        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#3A2D24]/10 px-5 py-4">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-semibold tracking-tight text-[#3A2D24]">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-xs leading-relaxed text-[#736255]">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#736255] transition-colors hover:bg-[#3A2D24]/8 hover:text-[#3A2D24] focus-visible:outline-2 focus-visible:outline-[#6B9B42]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="sproxi-scroll flex-1 overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </div>
  );
};
