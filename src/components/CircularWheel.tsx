import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  FileText,
  GitFork,
  Headphones,
  MessageSquareQuote,
  Scale,
  ScrollText,
  Search,
  UserCheck,
  Volume2,
  VolumeX
} from 'lucide-react';
import { SectionId, WheelSection } from '../types/heritage';
import { playRotaryTelephoneTick } from '../utils/sound';

interface CircularWheelProps {
  sections: WheelSection[];
  selectedId: SectionId;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onSelect: (id: SectionId) => void;
  onOpenSection: (id: SectionId) => void;
  onCenterSearchClick: () => void;
}

export const getSectionIcon = (id: SectionId, className = 'w-5 h-5') => {
  switch (id) {
    case 'tree':
      return <GitFork className={className} />;
    case 'biography':
      return <UserCheck className={className} />;
    case 'articles':
      return <FileText className={className} />;
    case 'fatwas':
      return <MessageSquareQuote className={className} />;
    case 'audios':
      return <Headphones className={className} />;
    case 'rulings':
      return <Scale className={className} />;
    case 'mutun':
      return <ScrollText className={className} />;
    case 'library':
      return <BookOpen className={className} />;
  }
};

export const CircularWheel: React.FC<CircularWheelProps> = ({
  sections,
  selectedId,
  soundEnabled,
  onToggleSound,
  onSelect,
  onOpenSection,
  onCenterSearchClick
}) => {
  const [spinningId, setSpinningId] = useState<SectionId | null>(null);
  const spinTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (spinTimerRef.current) {
        clearTimeout(spinTimerRef.current);
      }
    };
  }, []);

  const handleNodeClick = (id: SectionId) => {
    if (spinTimerRef.current) {
      clearTimeout(spinTimerRef.current);
    }

    onSelect(id);
    setSpinningId(null);
    window.requestAnimationFrame(() => {
      setSpinningId(id);
    });

    if (soundEnabled) {
      playRotaryTelephoneTick();
    }

    spinTimerRef.current = window.setTimeout(() => {
      setSpinningId(null);
      onOpenSection(id);
    }, 500);
  };

  return (
    <div className="flex flex-col items-center">
      {/* Enlarged Circular Wheel with Clean Uninterrupted Glowing Outer Ring */}
      <div className="relative w-[364px] h-[364px] sm:w-[460px] sm:h-[460px] lg:w-[490px] lg:h-[490px] mx-auto select-none my-2">
        {/* Clean Outer Glowing Luminous Circular Line */}
        <div
          className="absolute inset-0 rounded-full border-2 border-[#FACC15]/85 shadow-[0_0_28px_rgba(250,204,21,0.55),inset_0_0_22px_rgba(250,204,21,0.16)] bg-[#19040A]/35 pointer-events-none"
          aria-hidden="true"
        />

        {/* Subtle Dashed Orbit Track passing behind the icons */}
        <div
          className="absolute inset-[72px] sm:inset-[90px] rounded-full border border-dashed border-[#FACC15]/25 pointer-events-none"
          aria-hidden="true"
        />

        {/* Center Search Button */}
        <button
          onClick={onCenterSearchClick}
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[114px] h-[114px] sm:w-[144px] sm:h-[144px] rounded-full bg-gradient-to-b from-[#3A0A19] to-[#1B040B] border-2 border-[#FACC15]/70 hover:border-[#FACC15] shadow-[0_0_32px_rgba(250,204,21,0.22)] flex flex-col items-center justify-center text-center p-2.5 transition-transform duration-200 hover:scale-[1.03] active:scale-[0.98] z-20"
        >
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#FACC15]/15 border border-[#FACC15]/50 flex items-center justify-center mb-1">
            <Search className="w-4 h-4 text-[#FACC15]" />
          </div>
          <span className="font-amiri text-base sm:text-lg font-bold text-[#FACC15] leading-tight">
            ابحث في التراث
          </span>
          <span className="text-[9px] sm:text-[11px] text-[#E2C7CD] leading-tight mt-0.5">
            بحث فوري في كل الأقسام
          </span>
        </button>

        {/* 8 Radial Navigation Nodes tucked cleanly INSIDE the glowing circular ring */}
        {sections.map((section) => {
          const isActive = section.id === selectedId;
          const isSpinning = spinningId === section.id;
          const rad = (section.angleDeg * Math.PI) / 180;
          // Kept well inside the 50% perimeter so icons and labels never touch the outer glowing line
          const radiusPct = section.angleDeg === 90 ? 29.0 : 30.2;
          const leftPct = 50 + radiusPct * Math.cos(rad);
          const topPct = 50 + radiusPct * Math.sin(rad);

          return (
            <div
              key={section.id}
              style={{ left: `${leftPct}%`, top: `${topPct}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center z-30"
            >
              <button
                onClick={() => handleNodeClick(section.id)}
                aria-label={section.title}
                aria-pressed={isActive}
                className={`relative w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15] ${
                  isSpinning ? 'animate-spin-360' : ''
                } ${
                  isActive
                    ? 'bg-[#FACC15] text-[#160309] shadow-[0_0_24px_rgba(250,204,21,0.65)] scale-110 border-2 border-[#FEF08A]'
                    : 'bg-[#270710] text-[#FACC15] border border-[#FACC15]/50 hover:border-[#FACC15] hover:bg-[#380A19]'
                }`}
              >
                {getSectionIcon(section.id, 'w-5 h-5')}
              </button>

              <button
                onClick={() => handleNodeClick(section.id)}
                className={`mt-1 px-1.5 py-0.5 rounded-md text-[9.5px] sm:text-[11px] font-bold whitespace-nowrap transition-colors shadow-sm ${
                  isActive
                    ? 'bg-[#3B0C1A] text-[#FACC15] border border-[#FACC15]/80'
                    : 'bg-[#160309]/95 text-[#FDF6E9] border border-[#FACC15]/30 hover:border-[#FACC15]/60'
                }`}
              >
                {section.shortLabel}
              </button>
            </div>
          );
        })}
      </div>

      {/* Optional Rotary Dial Sound Switch */}
      <button
        type="button"
        onClick={onToggleSound}
        aria-pressed={soundEnabled}
        className={`mt-2 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl border text-xs font-bold transition-colors ${
          soundEnabled
            ? 'bg-[#2B0712] border-[#FACC15]/60 text-[#FACC15]'
            : 'bg-[#160309] border-[#FACC15]/25 text-[#D6B4BC] hover:text-[#FDF6E9]'
        }`}
      >
        {soundEnabled ? (
          <Volume2 className="w-4 h-4 text-[#FACC15]" />
        ) : (
          <VolumeX className="w-4 h-4" />
        )}
        <span>
          {soundEnabled
            ? 'صوت تكة القرص: مفعّل (اضغط للكتم)'
            : 'صوت تكة القرص: متوقف (اضغط للتشغيل)'}
        </span>
      </button>
    </div>
  );
};
