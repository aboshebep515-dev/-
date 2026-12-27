import React, { useMemo, useState } from 'react';
import { ArrowRight, Copy, Download, Image as ImageIcon, Share2 } from 'lucide-react';
import { BenefitCategory, BenefitItem } from '../types/heritage';

interface ImageGalleryViewProps {
  benefits: BenefitItem[];
  onCopyText: (text: string) => void;
  onShareItem: (title: string, text: string) => void;
  onNotify: (msg: string) => void;
  onBackHome: () => void;
}

interface FawzanNativeGalleryBridge {
  saveImageToGallery?: (base64Png: string, fileName: string) => boolean;
  showNotification?: (title: string, body: string) => void;
}

const NOTIFY_TITLE = 'مكتبة الصور';

/** Must be called directly from the tap so the browser shows the permission prompt. */
function requestNotifyPermission(): Promise<boolean> {
  if (typeof Notification === 'undefined') return Promise.resolve(false);
  if (Notification.permission !== 'default') {
    return Promise.resolve(Notification.permission === 'granted');
  }
  return Promise.resolve(Notification.requestPermission())
    .then((p) => p === 'granted')
    .catch(() => false);
}

async function showWebNotification(body: string): Promise<void> {
  const options = { body, icon: '/pwa-192x192.png', dir: 'rtl' as const, lang: 'ar' };
  try {
    // Android browsers only allow notifications through the service worker
    const registration = await navigator.serviceWorker?.getRegistration();
    if (registration) await registration.showNotification(NOTIFY_TITLE, options);
    else new Notification(NOTIFY_TITLE, options);
  } catch {
    // the in-app toast already confirmed the save
  }
}

function getNativeBridge(): FawzanNativeGalleryBridge | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { FawzanNative?: FawzanNativeGalleryBridge };
  return w.FawzanNative || null;
}

function wrapArabicLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

async function renderBenefitCardToPng(benefit: BenefitItem): Promise<string> {
  const width = 1080;
  const height = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  // Canvas silently uses a fallback font if the web font is not loaded yet
  try {
    await Promise.all(
      ['bold 54px "Amiri"', 'bold 34px "Cairo"', '32px "Tajawal"'].map((font) =>
        document.fonts.load(font, benefit.quote)
      )
    );
  } catch {
    // offline: system fonts are used
  }

  // Deep emerald radial background
  const bg = ctx.createRadialGradient(width / 2, height * 0.35, 80, width / 2, height / 2, height * 0.72);
  bg.addColorStop(0, '#450C1D');
  bg.addColorStop(0.55, '#20050E');
  bg.addColorStop(1, '#120207');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle dotted gold pattern
  ctx.fillStyle = 'rgba(250,204,21, 0.08)';
  for (let x = 40; x < width; x += 48) {
    for (let y = 40; y < height; y += 48) {
      ctx.beginPath();
      ctx.arc(x, y, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Ornamental double gold frame
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 4;
  ctx.strokeRect(52, 52, width - 104, height - 104);
  ctx.strokeStyle = 'rgba(250,204,21, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(72, 72, width - 144, height - 144);

  // Top Header
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FEF08A';
  ctx.font = 'bold 34px "Cairo", sans-serif';
  ctx.fillText('من درر وفوائد العلامة صالح الفوزان', width / 2, 170);

  ctx.fillStyle = '#FACC15';
  ctx.font = 'bold 26px "Cairo", sans-serif';
  ctx.fillText(benefit.category, width / 2, 232);

  // Divider line
  ctx.strokeStyle = 'rgba(250,204,21, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 140, 274);
  ctx.lineTo(width / 2 + 140, 274);
  ctx.stroke();

  // Main quote in Amiri
  ctx.fillStyle = '#FDF6E9';
  ctx.font = 'bold 54px "Amiri", serif';
  const quoteLines = wrapArabicLines(ctx, `« ${benefit.quote} »`, width - 220);
  const startY = Math.max(430, height / 2 - quoteLines.length * 46);
  quoteLines.forEach((line, idx) => {
    ctx.fillText(line, width / 2, startY + idx * 86);
  });

  // Source & Explanation
  const afterQuoteY = Math.min(startY + quoteLines.length * 86 + 60, height - 340);
  ctx.fillStyle = '#D6B4BC';
  ctx.font = '32px "Tajawal", sans-serif';
  const expLines = wrapArabicLines(ctx, benefit.explanation, width - 240).slice(0, 3);
  expLines.forEach((line, idx) => {
    ctx.fillText(line, width / 2, afterQuoteY + idx * 52);
  });

  ctx.fillStyle = '#FACC15';
  ctx.font = 'bold 28px "Cairo", sans-serif';
  ctx.fillText(`المصدر: ${benefit.source}`, width / 2, height - 200);

  ctx.fillStyle = '#B88F99';
  ctx.font = '24px "Cairo", sans-serif';
  ctx.fillText('تطبيق تراث بقية السلف العلامة صالح الفوزان', width / 2, height - 130);

  return canvas.toDataURL('image/png');
}

const CATEGORIES: BenefitCategory[] = [
  'الكل',
  'العقيدة والتوحيد',
  'المنهج والسنة',
  'الفقه والعبادات',
  'الآداب والأخلاق'
];

export const ImageGalleryView: React.FC<ImageGalleryViewProps> = ({
  benefits,
  onCopyText,
  onShareItem,
  onNotify,
  onBackHome
}) => {
  const [selectedCategory, setSelectedCategory] = useState<BenefitCategory>('الكل');
  const [downloadingId, setDownloadingId] = useState<number | null>(null);

  const filtered = useMemo(
    () =>
      selectedCategory === 'الكل'
        ? benefits
        : benefits.filter((b) => b.category === selectedCategory),
    [benefits, selectedCategory]
  );

  const handleSaveCard = async (benefit: BenefitItem) => {
    setDownloadingId(benefit.id);
    const native = getNativeBridge();
    const permission = native?.showNotification ? null : requestNotifyPermission();
    const notifySaved = (body: string) => {
      if (native?.showNotification) native.showNotification(NOTIFY_TITLE, body);
      else void permission?.then((ok) => (ok ? showWebNotification(body) : undefined));
    };
    try {
      const dataUrl = await renderBenefitCardToPng(benefit);
      const fileName = `fawzan_benefit_${benefit.id}.png`;

      if (native?.saveImageToGallery) {
        const ok = native.saveImageToGallery(dataUrl, fileName);
        if (ok) {
          onNotify('تم حفظ البطاقة في معرض الصور');
          notifySaved('تم حفظ البطاقة في معرض الصور');
          return;
        }
        // In the Android app, a failed native gallery write must not be reported
        // as a successful browser download; the native bridge owns this save path.
        throw new Error('تعذر حفظ البطاقة في معرض الصور؛ تحقق من أذونات التخزين والمساحة المتاحة');
      }

      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      onNotify(`تم تنزيل البطاقة: ${fileName}`);
      notifySaved(`تم تنزيل البطاقة: ${fileName}`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'تعذر إنشاء الصورة؛ حاول مرة أخرى');
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-amiri text-2xl sm:text-3xl font-bold gold-gradient-text flex items-center gap-2">
            <ImageIcon className="w-6 h-6 text-[#FACC15]" />
            <span>مكتبة الصور والبطاقات الدعوية</span>
          </h1>
          <p className="text-xs sm:text-sm text-[#D6B4BC] mt-1">
            {benefits.length} بطاقة مصممة من درر وفوائد العلامة صالح الفوزان، جاهزة للحفظ والنشر بصيغة PNG
          </p>
        </div>

        <button
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl emerald-card hover:border-amber-400/50 text-xs font-bold text-amber-300"
        >
          <ArrowRight className="w-4 h-4" />
          <span>رجوع</span>
        </button>
      </div>

      {/* Category Filter */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-bold whitespace-nowrap shrink-0 border transition-colors ${
              selectedCategory === cat
                ? 'bg-[#FACC15] text-[#160309] border-[#FEF08A]'
                : 'emerald-card text-[#E2C7CD] hover:border-amber-400/50'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Visual Benefit Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((benefit) => (
          <article
            key={benefit.id}
            className="rounded-3xl overflow-hidden border border-amber-500/30 shadow-[0_14px_34px_rgba(0,0,0,0.45)] flex flex-col justify-between bg-gradient-to-b from-[#450C1D] via-[#20050E] to-[#120207]"
          >
            <div className="p-5 sm:p-6 flex-1 flex flex-col items-center text-center justify-between border border-amber-400/20 m-2.5 rounded-2xl">
              <div className="w-full">
                <span className="inline-block text-[11px] font-bold text-amber-300 px-2.5 py-1 rounded-full bg-[#160309]/70 border border-amber-500/35">
                  {benefit.category}
                </span>

                <blockquote className="mt-4 font-amiri text-xl sm:text-2xl font-bold text-[#FDF6E9] leading-relaxed">
                  « {benefit.quote} »
                </blockquote>

                <p className="mt-3 text-xs text-[#E2C7CD] leading-relaxed">
                  {benefit.explanation}
                </p>
              </div>

              <div className="mt-5 pt-3 border-t border-amber-500/20 w-full text-[11px] font-bold text-[#FACC15]">
                {benefit.source}
              </div>
            </div>

            <div className="px-4 py-3 bg-[#160309]/80 border-t border-amber-500/20 flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={downloadingId === benefit.id}
                onClick={() => handleSaveCard(benefit)}
                className="flex-1 min-h-[38px] px-3 py-1.5 rounded-xl bg-[#FACC15] hover:bg-[#FEF08A] text-[#160309] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{downloadingId === benefit.id ? 'جاري التجهيز...' : 'حفظ PNG'}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onCopyText(`«${benefit.quote}»\n\n${benefit.explanation}\n— ${benefit.source}`)
                }
                aria-label="نسخ الفائدة"
                className="w-9 h-9 rounded-xl bg-[#270710] hover:bg-[#380B19] border border-amber-500/25 text-amber-300 flex items-center justify-center"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => onShareItem(`فائدة من تراث الفوزان — ${benefit.category}`, `${benefit.quote}\n\n${benefit.source}`)}
                aria-label="مشاركة الفائدة"
                className="w-9 h-9 rounded-xl bg-[#270710] hover:bg-[#380B19] border border-amber-500/25 text-amber-300 flex items-center justify-center"
              >
                <Share2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
