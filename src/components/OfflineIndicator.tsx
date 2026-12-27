import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 left-3 right-3 sm:left-4 sm:right-auto z-50 flex items-center gap-2 rounded-xl bg-[#270710]/95 border border-[#FACC15]/70 px-3.5 py-2 text-xs font-bold text-[#FACC15] shadow-xl backdrop-blur-md"
    >
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>وضع العمل دون إنترنت — تُعرض البيانات من الذاكرة المحلية</span>
    </div>
  );
};
