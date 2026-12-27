import React from 'react';
import { BookOpen, Headphones, Home, Network } from 'lucide-react';
import { BottomTabId } from '../types/heritage';

interface BottomNavProps {
  activeTab: BottomTabId;
  onSelectTab: (tab: BottomTabId) => void;
}

const TABS: { id: BottomTabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'الرئيسية', icon: Home },
  { id: 'library', label: 'المكتبة', icon: BookOpen },
  { id: 'tree', label: 'الشجرة الذهبية', icon: Network },
  { id: 'audios', label: 'الصوتيات', icon: Headphones }
];

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onSelectTab }) => {
  return (
    <nav
      aria-label="التنقل الرئيسي"
      className="fixed bottom-0 left-0 right-0 z-40 bg-[#18030A]/95 backdrop-blur-xl border-t border-amber-500/20"
    >
      <div className="max-w-3xl mx-auto px-2 py-1.5 flex items-center justify-around gap-1">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`min-h-[48px] min-w-[68px] flex-1 max-w-[140px] flex flex-col items-center justify-center gap-0.5 rounded-2xl border px-2 py-1 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15] ${
                isActive
                  ? 'bg-amber-500/20 border-amber-500/40 text-amber-300 shadow-[0_0_16px_rgba(250,204,21,0.12)]'
                  : 'bg-transparent border-transparent text-[#B88F99] hover:text-[#FDF6E9] hover:bg-[#2B0712]/70'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] sm:text-xs font-bold leading-tight whitespace-nowrap">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
