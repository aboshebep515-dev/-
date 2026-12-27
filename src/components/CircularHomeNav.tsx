import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Bookmark,
  BookOpen,
  Code2,
  Compass,
  Database,
  FileText,
  Headphones,
  HeartHandshake,
  History,
  Image as ImageIcon,
  Info,
  Library,
  Network,
  NotebookPen,
  Scale,
  ScrollText,
  Search,
  Settings,
  Sparkles,
  UserCheck,
  Volume2
} from 'lucide-react';
import { AppView, SectionId, WheelSection } from '../types/heritage';
import { ScholarEmblem } from './ScholarEmblem';

interface CircularHomeNavProps {
  sections: WheelSection[];
  selectedId: SectionId;
  booksCount: number;
  notesCount: number;
  favoritesCount: number;
  soundEnabled: boolean;
  onSelect: (id: SectionId) => void;
  onOpenSection: (id: SectionId) => void;
  onNavigateView: (view: AppView) => void;
  onOpenFavorites: () => void;
  onOpenLastRead: () => void;
  onCenterSearchClick: () => void;
  onScrollToPearls: () => void;
}

export function getSectionIcon(id: SectionId, className = 'w-5 h-5') {
  switch (id) {
    case 'tree':
      return <Network className={className} />;
    case 'biography':
      return <UserCheck className={className} />;
    case 'articles':
      return <FileText className={className} />;
    case 'fatwas':
      return <Scale className={className} />;
    case 'audios':
      return <Headphones className={className} />;
    case 'rulings':
      return <BookOpen className={className} />;
    case 'mutun':
      return <ScrollText className={className} />;
    case 'library':
      return <Library className={className} />;
  }
}

function playSoftTick() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(280, ctx.currentTime + 0.045);
    gain.gain.setValueAtTime(0.035, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.055);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.06);
  } catch {
    // ignore Web Audio blocks
  }
}

export const CircularHomeNav: React.FC<CircularHomeNavProps> = ({
  sections,
  selectedId,
  booksCount,
  notesCount,
  favoritesCount,
  soundEnabled,
  onSelect,
  onOpenSection,
  onNavigateView,
  onOpenFavorites,
  onOpenLastRead,
  onCenterSearchClick,
  onScrollToPearls
}) => {
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : true
  );
  const [rotationAngle, setRotationAngle] = useState<number>(0);
  const [spinningId, setSpinningId] = useState<SectionId | null>(null);
  const openTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      if (openTimerRef.current) window.clearTimeout(openTimerRef.current);
    };
  }, []);

  const responsiveRadius = isMobile ? 132 : 178;
  const labelRadius = isMobile ? 84 : 118;

  const handleNodeClick = (section: WheelSection, index: number) => {
    if (soundEnabled) playSoftTick();
    onSelect(section.id);
    const nodeAngleDeg = (index * 360) / 8 - 90;
    const desiredRotation = -90 - nodeAngleDeg;
    setRotationAngle(desiredRotation);
    setSpinningId(section.id);

    if (openTimerRef.current) window.clearTimeout(openTimerRef.current);
    openTimerRef.current = window.setTimeout(() => {
      setSpinningId(null);
      onOpenSection(section.id);
    }, 260);
  };

  return (
    <section className="flex flex-col items-center text-center pt-1 pb-2 overflow-x-clip w-full">
      {/* Top Square Emblem */}
      <ScholarEmblem size="lg" />

      {/* Circular Navigation Badge */}
      <div className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#270710] border border-amber-500/35 text-xs font-bold text-amber-300 shadow-sm">
        <Compass className="w-3.5 h-3.5 text-[#FACC15]" />
        <span>التنقل الدائري</span>
      </div>

      {/* Main Title */}
      <h1 className="mt-3 font-amiri text-3xl sm:text-5xl font-bold gold-gradient-text leading-tight text-balance px-2">
        تراث بقية السلف العلامة صالح الفوزان
      </h1>

      {/* Short Description */}
      <p className="mt-2.5 text-sm sm:text-base font-tajawal text-[#E2C7CD] max-w-xl leading-relaxed px-2">
        موسوعة علمية منظمة في كتب العلامة حفظه الله وشروحه وصوتياته وفتاواه ودرره المنتقاة
      </p>

      {/* Charity Prayer Strip (Amiri) */}
      <div className="mt-4 w-full max-w-lg emerald-card rounded-2xl px-4 py-3 flex items-center justify-center gap-3 shadow-lg">
        <HeartHandshake className="w-5 h-5 text-[#FACC15] shrink-0" />
        <p className="font-amiri text-sm sm:text-base font-bold text-[#FDF6E9] leading-relaxed">
          أسألكم الدعاء لوالدي بالرحمة والمغفرة فهذا التطبيق صدقة عليه
        </p>
      </div>

      {/* Circular Wheel Stage */}
      <div className="relative mt-6 w-[348px] h-[348px] max-w-full sm:w-[456px] sm:h-[456px] flex items-center justify-center select-none mx-auto">
        {/* Soft Burgundy/Gold Ambient Glow */}
        <div
          aria-hidden="true"
          className="absolute inset-8 rounded-full bg-[radial-gradient(circle,rgba(250,204,21,0.12)_0%,rgba(120,18,46,0.3)_45%,transparent_72%)] pointer-events-none"
        />

        {/* Ring 1: Outer Dashed Slowly Rotating Ring */}
        <div
          aria-hidden="true"
          className="absolute w-[338px] h-[338px] sm:w-[444px] sm:h-[444px] rounded-full border border-dashed border-amber-500/30 animate-slow-spin pointer-events-none"
        />

        {/* Ring 2: Solid Gold Ring */}
        <div
          aria-hidden="true"
          className="absolute w-[326px] h-[326px] sm:w-[428px] sm:h-[428px] rounded-full border border-amber-400/25 pointer-events-none"
        />

        {/* Ring 3: Inner Emerald Ring */}
        <div
          aria-hidden="true"
          className="absolute w-[184px] h-[184px] sm:w-[244px] sm:h-[244px] rounded-full border border-[#FACC15]/20 bg-[#1D040C]/30 pointer-events-none"
        />

        {/* Rotating 8-Node Orbit Container */}
        <motion.div
          animate={{ rotate: rotationAngle }}
          transition={{ type: 'spring', stiffness: 90, damping: 18 }}
          className="absolute inset-0 flex items-center justify-center"
        >
          {sections.slice(0, 8).map((section, index) => {
            const angleDeg = (index * 360) / 8 - 90;
            const rad = (angleDeg * Math.PI) / 180;
            const x = Math.cos(rad) * responsiveRadius;
            const y = Math.sin(rad) * responsiveRadius;
            const lx = Math.cos(rad) * labelRadius;
            const ly = Math.sin(rad) * labelRadius;
            const isSelected = section.id === selectedId || section.id === spinningId;
            const shortTitle = section.shortTitle || section.shortLabel.split(' ')[0];

            return (
              <React.Fragment key={section.id}>
                {/* Icon Node at responsiveRadius */}
                <motion.button
                  type="button"
                  onClick={() => handleNodeClick(section, index)}
                  animate={{ rotate: -rotationAngle }}
                  transition={{ type: 'spring', stiffness: 90, damping: 18 }}
                  aria-label={section.title}
                  title={section.title}
                  style={{
                    left: `calc(50% + ${x}px)`,
                    top: `calc(50% + ${y}px)`
                  }}
                  className={`absolute z-20 -ml-[22px] -mt-[22px] sm:-ml-[26px] sm:-mt-[26px] w-11 h-11 sm:w-[52px] sm:h-[52px] rounded-full flex items-center justify-center border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15] ${
                    isSelected
                      ? 'bg-[#FACC15] border-[#FEF08A] text-[#160309] shadow-[0_0_24px_rgba(250,204,21,0.55)]'
                      : 'bg-[#270710] border-amber-400/40 text-amber-300 hover:bg-[#380B19] hover:border-amber-300 shadow-[0_6px_18px_rgba(0,0,0,0.5)]'
                  }`}
                >
                  {getSectionIcon(section.id, 'w-5 h-5 sm:w-5.5 sm:h-5.5')}
                </motion.button>

                {/* Single-word Short Label pulled inward at labelRadius */}
                <motion.button
                  type="button"
                  onClick={() => handleNodeClick(section, index)}
                  animate={{ rotate: -rotationAngle }}
                  transition={{ type: 'spring', stiffness: 90, damping: 18 }}
                  style={{
                    left: `calc(50% + ${lx}px)`,
                    top: `calc(50% + ${ly}px)`,
                    marginLeft: '-32px',
                    marginTop: '-12px',
                    width: '64px',
                    height: '24px'
                  }}
                  className={`absolute z-10 flex items-center justify-center rounded-md px-1 text-[10px] sm:text-[11px] font-bold whitespace-nowrap pointer-events-auto transition-colors cursor-pointer ${
                    isSelected
                      ? 'text-[#FEF08A] drop-shadow-[0_0_8px_rgba(250,204,21,0.5)]'
                      : 'text-[#E2C7CD] hover:text-amber-300'
                  }`}
                >
                  {shortTitle}
                </motion.button>
              </React.Fragment>
            );
          })}
        </motion.div>

        {/* Center Search Button */}
        <button
          type="button"
          onClick={() => {
            if (soundEnabled) playSoftTick();
            onCenterSearchClick();
          }}
          className="relative z-30 w-[104px] h-[104px] sm:w-[136px] sm:h-[136px] rounded-full bg-[#1D040C]/95 hover:bg-[#280711] border-2 border-amber-400/60 shadow-[0_0_32px_rgba(250,204,21,0.18),inset_0_0_24px_rgba(250,204,21,0.08)] flex flex-col items-center justify-center gap-1.5 text-center transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FEF08A] cursor-pointer"
        >
          <Search className="w-6 h-6 sm:w-7 sm:h-7 text-[#FACC15]" />
          <span className="text-[11px] sm:text-xs font-extrabold text-[#FDF6E9] leading-tight px-2">
            ابحث في التراث
          </span>
        </button>
      </div>

      {/* Quick Shortcuts Row */}
      <div className="mt-5 w-full max-w-3xl flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 px-1">
        <button
          type="button"
          onClick={() => onNavigateView('library')}
          className="min-h-[42px] px-3.5 py-2 rounded-xl emerald-card hover:border-amber-400/50 text-xs sm:text-sm font-bold text-[#FDF6E9] inline-flex items-center gap-1.5 transition-all"
        >
          <BookOpen className="w-4 h-4 text-[#FACC15]" />
          <span>الكتب ({booksCount})</span>
        </button>

        {/* Prominent Gold TTS Reader CTA */}
        <button
          type="button"
          onClick={() => onNavigateView('tts-reader')}
          className="min-h-[42px] px-4 py-2 rounded-xl bg-gradient-to-l from-[#FACC15] via-[#FDE047] to-[#EAB308] hover:brightness-110 text-[#160309] text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 shadow-[0_6px_22px_rgba(250,204,21,0.3)] transition-all"
        >
          <Volume2 className="w-4 h-4" />
          <span>القارئ الصوتي للكتب</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigateView('audios')}
          className="min-h-[42px] px-3.5 py-2 rounded-xl emerald-card hover:border-amber-400/50 text-xs sm:text-sm font-bold text-[#FDF6E9] inline-flex items-center gap-1.5 transition-all"
        >
          <Headphones className="w-4 h-4 text-[#FACC15]" />
          <span>المكتبة الصوتية</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigateView('gallery')}
          className="min-h-[42px] px-3.5 py-2 rounded-xl emerald-card hover:border-amber-400/50 text-xs sm:text-sm font-bold text-[#FDF6E9] inline-flex items-center gap-1.5 transition-all"
        >
          <ImageIcon className="w-4 h-4 text-[#FACC15]" />
          <span>مكتبة الصور</span>
        </button>

        <button
          type="button"
          onClick={onScrollToPearls}
          className="min-h-[42px] px-3.5 py-2 rounded-xl emerald-card hover:border-amber-400/50 text-xs sm:text-sm font-bold text-[#FDF6E9] inline-flex items-center gap-1.5 transition-all"
        >
          <Sparkles className="w-4 h-4 text-[#FACC15]" />
          <span>درر وفوائد</span>
        </button>

        <button
          type="button"
          onClick={onOpenFavorites}
          className="min-h-[42px] px-3.5 py-2 rounded-xl emerald-card hover:border-amber-400/50 text-xs sm:text-sm font-bold text-[#FDF6E9] inline-flex items-center gap-1.5 transition-all"
        >
          <Bookmark className="w-4 h-4 text-[#FACC15]" />
          <span>المفضلة{favoritesCount > 0 ? ` (${favoritesCount})` : ''}</span>
        </button>

        <button
          type="button"
          onClick={onOpenLastRead}
          className="min-h-[42px] px-3.5 py-2 rounded-xl emerald-card hover:border-amber-400/50 text-xs sm:text-sm font-bold text-[#FDF6E9] inline-flex items-center gap-1.5 transition-all"
        >
          <History className="w-4 h-4 text-[#FACC15]" />
          <span>آخر قراءة</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigateView('notebook')}
          className="min-h-[42px] px-3.5 py-2 rounded-xl emerald-card hover:border-amber-400/50 text-xs sm:text-sm font-bold text-[#FDF6E9] inline-flex items-center gap-1.5 transition-all"
        >
          <NotebookPen className="w-4 h-4 text-[#FACC15]" />
          <span>دفتر الملاحظات{notesCount > 0 ? ` (${notesCount})` : ''}</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigateView('database')}
          className="min-h-[42px] px-3.5 py-2 rounded-xl emerald-card border-amber-400/35 hover:border-amber-400/60 text-xs sm:text-sm font-bold text-amber-300 inline-flex items-center gap-1.5 transition-all"
        >
          <Database className="w-4 h-4 text-[#FACC15]" />
          <span>قاعدة البيانات</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigateView('settings')}
          className="min-h-[42px] px-3.5 py-2 rounded-xl emerald-card hover:border-amber-400/50 text-xs sm:text-sm font-bold text-[#FDF6E9] inline-flex items-center gap-1.5 transition-all"
        >
          <Settings className="w-4 h-4 text-[#FACC15]" />
          <span>الإعدادات</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigateView('about-app')}
          className="min-h-[42px] px-3.5 py-2 rounded-xl emerald-card hover:border-amber-400/50 text-xs sm:text-sm font-bold text-[#FDF6E9] inline-flex items-center gap-1.5 transition-all"
        >
          <Info className="w-4 h-4 text-[#FACC15]" />
          <span>عن التطبيق</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigateView('about-dev')}
          className="min-h-[42px] px-3.5 py-2 rounded-xl emerald-card hover:border-amber-400/50 text-xs sm:text-sm font-bold text-[#FDF6E9] inline-flex items-center gap-1.5 transition-all"
        >
          <Code2 className="w-4 h-4 text-[#FACC15]" />
          <span>عن المطور</span>
        </button>
      </div>
    </section>
  );
};
