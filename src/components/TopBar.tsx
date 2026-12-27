import React from 'react';
import { ArrowRight, Copy, Settings, Volume2, VolumeX } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';
import { ScholarEmblem } from './ScholarEmblem';

interface TopBarProps {
  canGoBack: boolean;
  soundEnabled: boolean;
  onGoBack: () => void;
  onToggleSound: () => void;
  onGoHome: () => void;
  onOpenSettings: () => void;
  onCopyAppLink: () => void;
  onOpenInstallInfo: () => void;
  onNotify?: (msg: string) => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  canGoBack,
  soundEnabled,
  onGoBack,
  onToggleSound,
  onGoHome,
  onOpenSettings,
  onCopyAppLink,
  onOpenInstallInfo,
  onNotify
}) => {
  return (
    <header className="sticky top-0 z-40 w-full bg-[#18030A]/95 backdrop-blur-xl border-b border-amber-500/20">
      <div className="max-w-5xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2 sm:gap-3">
        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
          {canGoBack && (
            <button
              onClick={onGoBack}
              aria-label="رجوع خطوة واحدة"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[40px] rounded-xl bg-[#270710] hover:bg-[#360A18] border border-amber-500/35 text-amber-300 text-xs font-bold transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowRight className="w-4 h-4" />
              <span>رجوع</span>
            </button>
          )}

          <button
            onClick={onGoHome}
            className="flex items-center gap-2 text-right min-h-[44px] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15] rounded-lg px-1"
          >
            <ScholarEmblem size="sm" />
            <span className="font-amiri text-lg sm:text-2xl font-bold gold-gradient-text tracking-tight">
              تراث الفوزان
            </span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            onClick={onOpenSettings}
            aria-label="إعدادات التطبيق"
            title="إعدادات التطبيق"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[40px] rounded-xl bg-[#270710] hover:bg-[#360A18] border border-amber-500/25 text-amber-300 text-xs font-bold transition-colors whitespace-nowrap shrink-0"
          >
            <Settings className="w-3.5 h-3.5" />
            <span className="hidden md:inline">الإعدادات</span>
          </button>

          <button
            onClick={onToggleSound}
            aria-pressed={soundEnabled}
            title={soundEnabled ? 'إيقاف صوت القرص' : 'تشغيل صوت القرص'}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[40px] rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              soundEnabled
                ? 'bg-amber-500/20 border-amber-500/45 text-amber-300'
                : 'bg-[#270710] border-amber-500/20 text-[#B88F99] hover:text-[#FDF6E9]'
            }`}
          >
            {soundEnabled ? (
              <Volume2 className="w-3.5 h-3.5 text-amber-300" />
            ) : (
              <VolumeX className="w-3.5 h-3.5" />
            )}
            <span className="hidden lg:inline">{soundEnabled ? 'الصوت مفعّل' : 'بدون صوت'}</span>
          </button>

          <button
            onClick={onCopyAppLink}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 min-h-[40px] rounded-xl bg-[#270710] hover:bg-[#360A18] border border-amber-500/25 text-[#FDF6E9] text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0"
            title="نسخ رابط الموسوعة"
          >
            <Copy className="w-3.5 h-3.5 text-[#FACC15]" />
            <span className="hidden sm:inline">نسخ</span>
          </button>

          <PWAInstallButton onOpenInstallGuide={onOpenInstallInfo} onNotify={onNotify} />
        </div>
      </div>
    </header>
  );
};
