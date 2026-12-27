import React from 'react';
import { Download, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  onOpenInstallGuide: () => void;
  onNotify?: (msg: string) => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  onOpenInstallGuide,
  onNotify
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  // Hide when already running as an installed standalone PWA
  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) {
        onNotify?.('تم تثبيت تطبيق تراث الفوزان على جهازك');
      }
      return;
    }
    onOpenInstallGuide();
  };

  return (
    <button
      onClick={handleClick}
      aria-label={isInstallable ? 'تثبيت التطبيق الآن' : isIOS ? 'طريقة التثبيت على آيفون' : 'تثبيت التطبيق'}
      title={isInstallable ? 'تثبيت التطبيق على جهازك للعمل دون إنترنت' : 'تثبيت التطبيق على جهازك'}
      className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 min-h-[40px] rounded-xl bg-[#FACC15] hover:bg-[#FEF08A] text-[#160309] text-xs sm:text-sm font-bold transition-colors shadow-sm whitespace-nowrap shrink-0"
    >
      {isInstallable ? <Download className="w-3.5 h-3.5" /> : <Smartphone className="w-3.5 h-3.5" />}
      <span>{isInstallable ? 'تثبيت التطبيق' : 'تثبيت'}</span>
    </button>
  );
};
