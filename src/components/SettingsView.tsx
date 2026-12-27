import React from 'react';
import {
  AlignJustify,
  ArrowRight,
  Moon,
  RotateCcw,
  Settings,
  Sun,
  Type,
  Volume2,
  VolumeX
} from 'lucide-react';
import {
  AppSettings,
  FontFamilyOption,
  LineSpacingOption,
  ThemeMode
} from '../types/heritage';

interface SettingsViewProps {
  settings: AppSettings;
  soundEnabled: boolean;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onResetSettings: () => void;
  onToggleSound: () => void;
  onBackHome: () => void;
}

const FONT_OPTIONS: {
  id: FontFamilyOption;
  label: string;
  sampleClass: string;
  desc: string;
}[] = [
  {
    id: 'cairo',
    label: 'خط القاهرة (Cairo)',
    sampleClass: "font-['Cairo']",
    desc: 'واضح وحديث للقراءة السريعة'
  },
  {
    id: 'amiri',
    label: 'الخط الأميري التراثي (Amiri)',
    sampleClass: "font-['Amiri']",
    desc: 'خط نسخي أصيل يلائم الكتب والمتون'
  },
  {
    id: 'tajawal',
    label: 'خط تجوّل (Tajawal)',
    sampleClass: "font-['Tajawal']",
    desc: 'متوازن ومريح للعين في القراءة الطويلة'
  },
  {
    id: 'noto',
    label: 'نسخ نوتو العربي (Noto Naskh)',
    sampleClass: "font-['Noto_Naskh_Arabic']",
    desc: 'خط مطبعي فصيح للفتاوى والبحوث'
  }
];

const LINE_SPACING_OPTIONS: {
  id: LineSpacingOption;
  label: string;
  ratio: string;
}[] = [
  { id: 'compact', label: 'متقارب', ratio: '1.45' },
  { id: 'normal', label: 'قياسي', ratio: '1.75' },
  { id: 'relaxed', label: 'مريح', ratio: '2.05' },
  { id: 'loose', label: 'واسع', ratio: '2.40' }
];

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  soundEnabled,
  onUpdateSettings,
  onResetSettings,
  onToggleSound,
  onBackHome
}) => {
  const handleTheme = (themeMode: ThemeMode) => {
    onUpdateSettings({ themeMode });
  };

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#FACC15] text-[#160309] flex items-center justify-center shrink-0">
            <Settings className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-amiri text-2xl sm:text-3xl font-bold text-[#FACC15]">
              إعدادات التطبيق والقراءة
            </h1>
            <p className="text-xs sm:text-sm text-[#D6B4BC] mt-1">
              خصص نوع الخط، الوضع الليلي أو النهاري، وتباعد الأسطر بما يريح عينيك
            </p>
          </div>
        </div>

        <button
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#270710] border border-[#FACC15]/40 text-xs font-bold text-[#FACC15] hover:bg-[#380B19] shrink-0"
        >
          <ArrowRight className="w-4 h-4" />
          <span>رجوع</span>
        </button>
      </div>

      {/* Live Preview Box */}
      <div className="rounded-3xl bg-gradient-to-b from-[#2A0712] to-[#1D040C] border border-[#FACC15]/40 p-5 shadow-lg">
        <span className="text-xs font-bold text-[#FACC15]">معاينة فورية للنص والمظهر:</span>
        <p className="mt-2.5 text-base sm:text-lg text-[#FDF6E9]">
          «إن العلم الشرعي هو نور البصيرة، وسبيل النجاة في الدنيا والآخرة، وطالب العلم يلازم الأدب والإخلاص والعمل بما يتعلمه من كتاب الله وسنة رسوله ﷺ على فهم سلف الأمة».
        </p>
      </div>

      {/* Theme Mode (الوضع الليلي والنهاري) */}
      <section className="rounded-3xl bg-[#23060F] border border-[#FACC15]/25 p-5 space-y-4">
        <div className="flex items-center gap-2 text-[#FACC15]">
          {settings.themeMode === 'dark' ? (
            <Moon className="w-5 h-5" />
          ) : (
            <Sun className="w-5 h-5" />
          )}
          <h2 className="font-amiri text-xl font-bold">مظهر التطبيق (الوضع الليلي والنهاري)</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            onClick={() => handleTheme('dark')}
            className={`p-4 rounded-2xl border text-right flex items-center gap-3 transition-colors ${
              settings.themeMode === 'dark'
                ? 'bg-[#3D0B1A] border-[#FACC15] text-[#FACC15]'
                : 'bg-[#160309] border-[#FACC15]/25 text-[#FDF6E9] hover:border-[#FACC15]/60'
            }`}
          >
            <div className="w-10 h-10 rounded-xl bg-[#160309] border border-[#FACC15]/40 flex items-center justify-center shrink-0">
              <Moon className="w-5 h-5 text-[#FACC15]" />
            </div>
            <div>
              <div className="font-bold text-sm">الوضع الليلي (النبيتي والذهبي)</div>
              <div className="text-xs opacity-80 mt-0.5">مريح للقراءة الليلية وهادئ للعين</div>
            </div>
          </button>

          <button
            onClick={() => handleTheme('light')}
            className={`p-4 rounded-2xl border text-right flex items-center gap-3 transition-colors ${
              settings.themeMode === 'light'
                ? 'bg-[#3D0B1A] border-[#FACC15] text-[#FACC15]'
                : 'bg-[#160309] border-[#FACC15]/25 text-[#FDF6E9] hover:border-[#FACC15]/60'
            }`}
          >
            <div className="w-10 h-10 rounded-xl bg-[#FAF4EA] border border-[#9A6300]/50 flex items-center justify-center shrink-0">
              <Sun className="w-5 h-5 text-[#7E1934]" />
            </div>
            <div>
              <div className="font-bold text-sm">الوضع النهاري (ورقي فاتح)</div>
              <div className="text-xs opacity-80 mt-0.5">خلفية ورقية فاتحة ساطعة للنهار</div>
            </div>
          </button>
        </div>
      </section>

      {/* Font Family Selection (تغيير الخط) */}
      <section className="rounded-3xl bg-[#23060F] border border-[#FACC15]/25 p-5 space-y-4">
        <div className="flex items-center gap-2 text-[#FACC15]">
          <Type className="w-5 h-5" />
          <h2 className="font-amiri text-xl font-bold">تغيير الخط</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {FONT_OPTIONS.map((font) => {
            const active = settings.fontFamily === font.id;
            return (
              <button
                key={font.id}
                onClick={() => onUpdateSettings({ fontFamily: font.id })}
                className={`p-4 rounded-2xl border text-right transition-colors ${
                  active
                    ? 'bg-[#3D0B1A] border-[#FACC15] text-[#FACC15]'
                    : 'bg-[#160309] border-[#FACC15]/25 text-[#FDF6E9] hover:border-[#FACC15]/60'
                }`}
              >
                <div className={`text-base font-bold ${font.sampleClass}`}>{font.label}</div>
                <div className={`text-xs opacity-85 mt-1 ${font.sampleClass}`}>{font.desc}</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Line Spacing Selection (تباعد الأسطر) */}
      <section className="rounded-3xl bg-[#23060F] border border-[#FACC15]/25 p-5 space-y-4">
        <div className="flex items-center gap-2 text-[#FACC15]">
          <AlignJustify className="w-5 h-5" />
          <h2 className="font-amiri text-xl font-bold">تباعد الأسطر</h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {LINE_SPACING_OPTIONS.map((opt) => {
            const active = settings.lineSpacing === opt.id;
            return (
              <button
                key={opt.id}
                onClick={() => onUpdateSettings({ lineSpacing: opt.id })}
                className={`p-3.5 rounded-2xl border text-center transition-colors ${
                  active
                    ? 'bg-[#FACC15] text-[#160309] border-[#FACC15] font-bold'
                    : 'bg-[#160309] text-[#FDF6E9] border-[#FACC15]/25 hover:border-[#FACC15]/60'
                }`}
              >
                <div className="text-sm font-bold">{opt.label}</div>
                <div className="text-xs opacity-80 tabular-nums mt-0.5">{opt.ratio}</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Sound & Reset Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-[#23060F] border border-[#FACC15]/25 p-4">
        <button
          onClick={onToggleSound}
          className={`px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-bold inline-flex items-center gap-2 ${
            soundEnabled
              ? 'bg-[#3D0B1A] border-[#FACC15] text-[#FACC15]'
              : 'bg-[#160309] border-[#FACC15]/30 text-[#D6B4BC]'
          }`}
        >
          {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          <span>{soundEnabled ? 'صوت تكة القرص مفعّل' : 'صوت تكة القرص متوقف'}</span>
        </button>

        <button
          onClick={onResetSettings}
          className="px-4 py-2.5 rounded-xl bg-[#160309] hover:bg-[#380B19] border border-[#FACC15]/35 text-xs sm:text-sm font-bold text-[#FACC15] inline-flex items-center gap-2"
        >
          <RotateCcw className="w-4 h-4" />
          <span>استعادة الإعدادات الافتراضية</span>
        </button>
      </div>
    </div>
  );
};
