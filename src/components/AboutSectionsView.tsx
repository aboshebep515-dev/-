import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Code2,
  Database,
  Download,
  HeartHandshake,
  Info,
  WifiOff
} from 'lucide-react';
import { ScholarEmblem } from './ScholarEmblem';

interface AboutSectionProps {
  onBackHome: () => void;
}

export const AboutAppView: React.FC<AboutSectionProps> = ({ onBackHome }) => {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#FACC15] text-[#160309] flex items-center justify-center shrink-0">
            <Info className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-amiri text-2xl sm:text-3xl font-bold text-[#FACC15]">
              عن التطبيق
            </h1>
            <p className="text-xs sm:text-sm text-[#D6B4BC] mt-1">
              رسالة موسوعة تراث بقية السلف العلامة صالح الفوزان وتصميمها للعمل بلا إنترنت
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

      {/* Main Message Card */}
      <div className="rounded-3xl bg-gradient-to-b from-[#2A0712] to-[#1D040C] border border-[#FACC15]/35 p-5 sm:p-7 space-y-5 shadow-xl">
        <div className="flex flex-col items-center text-center">
          <ScholarEmblem size="lg" />
          <h2 className="mt-3 font-amiri text-2xl sm:text-3xl font-bold text-[#FACC15]">
            تراث بقية السلف العلامة صالح الفوزان
          </h2>
        </div>

        <div className="rounded-2xl bg-[#160309]/90 border border-[#FACC15]/25 p-4 sm:p-5 space-y-3 text-sm sm:text-base text-[#FDF6E9]">
          <p>
            نظراً للحاجة الماسة للعلم الشرعي المؤصّل، تم إنشاء هذا التطبيق المبارك{' '}
            <strong className="text-[#FACC15]">
              حفاظاً على علم بقية السلف العلامة الشيخ صالح بن فوزان الفوزان حفظه الله
            </strong>
            ، وتسهيلاً لطلبة العلم وعوام المسلمين للاستفادة منه والرجوع إليه بيسرٍ وسهولة.
          </p>

          <p>
            وقد تم تصميم التطبيق ليعمل{' '}
            <strong className="text-[#FACC15]">بلا إنترنت</strong> حتى يكون متاحاً في أي وقت للاستخدام والمطالعة والاستماع بعد تحميل الكتب والصوتيات من قاعدة بيانات التطبيق.
          </p>
        </div>

        {/* Free app sharing and protection notice */}
        <section className="rounded-3xl bg-[#160309] border border-[#FACC15]/40 p-4 sm:p-6 space-y-3">
          <h3 className="font-amiri text-xl sm:text-2xl font-bold text-[#FACC15]">
            مجانية التطبيق وإذن المشاركة
          </h3>
          <div className="rounded-2xl bg-[#23060F] border border-[#FACC15]/25 p-4 space-y-3 text-sm leading-8 text-[#FDF6E9]">
            <p>
              هذا التطبيق مجاني، أُعدّ ابتغاء نشر العلم وتيسير الانتفاع به، ونرحّب بإرساله ومشاركته ونشره بين الناس بأي وسيلة كانت، دون مقابل، ما دام يُشارك كما هو دون تحريف أو استغلال تجاري.
            </p>
            <p className="font-bold text-[#FACC15]">حماية التطبيق ومحتوياته</p>
            <ul className="list-disc pr-5 space-y-1">
              <li>يُسمح بمشاركة التطبيق نفسه وتداوله مجانًا، ولا يُسمح ببيعه أو فرض مقابل مالي للحصول عليه.</li>
              <li>لا نسمح بنسخ مواد التطبيق أو استخراجها أو إعادة تجميعها أو نشرها منفردةً على أنها جزء من عمل آخر دون إذن صاحب الحق.</li>
              <li>لا نسمح بتفكيك التطبيق أو العبث بملفاته أو تعديل هويته وشعاره أو إعادة نشر نسخة معدّلة منه دون موافقة.</li>
              <li>لا يجوز نسبة التطبيق أو تصميمه أو برمجته إلى غير أصحابه، أو استخدامه للإضرار بالآخرين أو إدخال برمجيات ضارة فيه.</li>
            </ul>
            <p>
              هذا الإذن خاص بمشاركة التطبيق كما هو، ولا يُعدّ تنازلًا عن حقوق أصحاب المواد العلمية أو ترخيصًا مستقلًا بنسخها؛ فكل كتاب أو تسجيل أو مادة محفوظة الحقوق تُستخدم وفق الإذن وشروط إعادة النشر الخاصة بمصدرها وصاحب الحق فيها، مع المحافظة على نسبتها إلى مصدرها.
            </p>
            <p className="text-[#FACC15] font-semibold">
              غايتنا أن ينتشر التطبيق وينتفع به الناس، لا أن يُحتكر أو يُباع، مع حفظ الأمانة العلمية وحقوق أصحاب المحتوى.
            </p>
          </div>
        </section>

        {/* Highlights Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-2xl bg-[#23060F] border border-[#FACC15]/25 p-4 space-y-1.5">
            <WifiOff className="w-5 h-5 text-[#FACC15]" />
            <h3 className="font-bold text-sm text-[#FDF6E9]">متاح بلا إنترنت</h3>
            <p className="text-xs text-[#D6B4BC]">
              تصفح الفهارس والدرر والفتاوى ودفتر الملاحظات في أي وقت ومكان دون الحاجة لاتصال دائم.
            </p>
          </div>

          <div className="rounded-2xl bg-[#23060F] border border-[#FACC15]/25 p-4 space-y-1.5">
            <Database className="w-5 h-5 text-[#FACC15]" />
            <h3 className="font-bold text-sm text-[#FDF6E9]">تحميل كامل للمحتوى</h3>
            <p className="text-xs text-[#D6B4BC]">
              إمكانية تنزيل الكتب والدروس الصوتية كاملة من قاعدة بيانات التطبيق للاحتفاظ بها.
            </p>
          </div>

          <div className="rounded-2xl bg-[#23060F] border border-[#FACC15]/25 p-4 space-y-1.5">
            <BookOpen className="w-5 h-5 text-[#FACC15]" />
            <h3 className="font-bold text-sm text-[#FDF6E9]">تيسير لطلبة العلم</h3>
            <p className="text-xs text-[#D6B4BC]">
              مكتبة شاملة، شجرة ذهبية، بحث صوتي ونصي، وإعدادات قراءة مريحة مع دفتر للملاحظات.
            </p>
          </div>
        </div>

        {/* Content reuse permission and provenance */}
        <section id="content-documentation" className="rounded-3xl bg-[#160309] border border-[#FACC15]/40 p-4 sm:p-6 space-y-4">
          <div className="space-y-1">
            <h3 className="font-amiri text-xl sm:text-2xl font-bold text-[#FACC15]">توثيق المحتوى وحقوق إعادة النشر</h3>
            <p className="text-xs text-[#D6B4BC]">سياسة إعادة استخدام المواد المنشورة في IslamHouse.com</p>
          </div>
          <img
            src="/content-rights/islamhouse-republication-policy.svg"
            alt="صورة توثيقية لشروط إعادة نشر محتوى IslamHouse"
            className="w-full rounded-2xl border border-[#FACC15]/30 bg-white"
            loading="lazy"
          />
          <div className="rounded-2xl bg-[#23060F] border border-[#FACC15]/25 p-4 space-y-3 text-sm leading-8 text-[#FDF6E9]">
            <p className="font-bold text-[#FACC15]">نص سياسة الموقع المنشورة:</p>
            <p>نريد أن يصل العلم الشرعي الموثوق إلى أكبر عدد ممكن من الناس. لذلك نسمح بتنزيل المحتوى ونشره وطباعته وتضمينه في التطبيقات والمواقع والمشروعات التقنية، مع حفظ النص الأصلي وذكر المصدر.</p>
            <p className="font-bold text-[#FACC15]">ما الذي نسمح به؟</p>
            <ul className="list-disc pr-5 space-y-1">
              <li>تنزيل المحتوى وإعادة نشره.</li>
              <li>طباعته وتوزيعه.</li>
              <li>تخزينه للعمل دون اتصال.</li>
              <li>استخدامه في التطبيقات والمواقع.</li>
              <li>استخدامه في المشروعات التجارية وغير التجارية.</li>
              <li>استخدامه في البحث والفهرسة وRAG والمساعدات الذكية.</li>
              <li>تغيير التنسيق أو صيغة الملف ما دام النص نفسه لم يتغير.</li>
            </ul>
            <p>لا تحتاج إلى إذن مسبق إذا التزمت بالشروط التالية:</p>
            <p className="font-bold text-[#FACC15]">شروط إعادة النشر</p>
            <ol className="list-decimal pr-5 space-y-1">
              <li>لا تعدّل النص الأصلي: لا إضافة ولا حذف ولا تغيير في المحتوى الذي تنسبه إلى مواقعنا.</li>
              <li>اذكر المصدر بوضوح: IslamHouse.com أو QuranEnc.com أو HadeethEnc.com، مع اسم المؤلف أو المترجم أو الناشر إذا كان موجودًا.</li>
              <li>احفظ بيانات النسخة، وخاصة رقم إصدار الترجمة وبياناتها في QuranEnc.</li>
              <li>حدّث النسخة عند صدور نسخة أحدث من المصدر.</li>
              <li>أرسل الملاحظات العلمية أو اللغوية إلى الموقع حتى تُصحح النسخة الأصلية.</li>
            </ol>
            <p className="font-bold text-[#FACC15]">ISBN والحقوق الحصرية</p>
            <p>لا يجوز استخراج ISBN جديد لمحتوى الموقع، ولا تسجيله كطبعة أو إصدار جديد باسم ناشر آخر، ولا الادعاء بملكية أو حقوق حصرية عليه. ويجب عدم حذف بيانات المصدر أو المؤلف أو المترجم أو الناشر الأصلي.</p>
            <p className="font-bold text-[#FACC15]">التطبيقات والذكاء الاصطناعي</p>
            <p>يمكن استخدام المحتوى في التطبيقات والمواقع والبحث وRAG والمساعدات الذكية. وإذا عرض التطبيق النص الأصلي فيجب عرضه كما هو مع المصدر. أما التلخيص أو الشرح أو النص الذي يولده الذكاء الاصطناعي فلا يجوز تقديمه على أنه النص الأصلي الصادر من مواقعنا.</p>
            <p>وتنص السياسة على عدم وضع إعلانات أو مواد غير لائقة بجوار محتوى القرآن أو الحديث.</p>
          </div>
          <div className="flex flex-col gap-2 text-xs text-[#D6B4BC]">
            <p>المصدر الرسمي للنص: <a className="underline text-[#FACC15]" href="https://github.com/IslamHouse-API/multilingual-quran-hadith-islamic-content-database-api-hub/blob/main/README_AR.md" target="_blank" rel="noopener noreferrer">بوابة مطوري IslamHouse – سياسة الاستخدام العربية</a>.</p>
            <p>تاريخ ووقت توثيق السياسة داخل التطبيق: 27 ديسمبر 2026، الساعة 10:30 مساءً، بتوقيت مصر (UTC+02:00).</p>
            <p>الصورة أعلاه نسخة توثيقية مرئية من نص السياسة، وليست لقطة شاشة حرفية لصفحة الموقع.</p>
          </div>
        </section>

        <div className="rounded-2xl bg-[#160309] border border-[#FACC15]/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-right space-y-1">
            <h3 className="font-bold text-sm text-[#FACC15]">
              تصدير حزمة المشروع الكاملة (.ZIP)
            </h3>
            <p className="text-xs text-[#D6B4BC]">
              تشمل الشفرة المصدرية الكاملة للتطبيق وإعدادات PWA وجميع متون الكتب النصية الـ46 المستخرجة (25,564 صفحة عبر 56 مجلداً نصياً)، بينما تُجلب ملفات الـPDF المصوّرة الكاملة والـ912 درساً صوتياً مباشرة لقاعدة الجهاز من المصادر الموثقة.
            </p>
          </div>
          <a
            href="/api/export-project.zip"
            download="fawzan-heritage-encyclopedia-final.zip"
            className="px-4 py-2.5 rounded-xl bg-[#FACC15] hover:bg-[#FEF08A] text-[#160309] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>تنزيل المشروع كاملاً (.ZIP)</span>
          </a>
        </div>

        <div className="rounded-2xl bg-[#160309] border border-[#FACC15]/30 p-4 flex items-center justify-center gap-3 text-center">
          <HeartHandshake className="w-6 h-6 text-[#FACC15] shrink-0" />
          <p className="text-xs sm:text-sm font-bold text-[#FEF08A]">
            أسألكم الدعاء لوالدي بالرحمة والمغفرة فهذا التطبيق صدقة عليه، ونفع الله به الإسلام والمسلمين.
          </p>
        </div>
      </div>
    </div>
  );
};

export const AboutDeveloperView: React.FC<AboutSectionProps> = ({ onBackHome }) => {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#FACC15] text-[#160309] flex items-center justify-center shrink-0">
            <Code2 className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-amiri text-2xl sm:text-3xl font-bold text-[#FACC15]">
              عن المطور
            </h1>
            <p className="text-xs sm:text-sm text-[#D6B4BC] mt-1">
              التواصل المباشر مع مطور تطبيق تراث بقية السلف العلامة صالح الفوزان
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

      <div className="rounded-3xl bg-gradient-to-b from-[#2A0712] to-[#1D040C] border border-[#FACC15]/35 p-6 sm:p-8 text-center space-y-6 shadow-xl">
        <div className="space-y-2 max-w-lg mx-auto">
          <h2 className="font-amiri text-2xl font-bold text-[#FACC15]">
            نسعد بتواصلكم وملاحظاتكم
          </h2>
          <p className="text-xs sm:text-sm text-[#E2C7CD]">
            للاقتراحات العلمية أو التقنية أو الإبلاغ عن أي ملاحظة، تواصل مباشرة عبر الضغط على أحد الشعارين:
          </p>
        </div>

        {/* ONLY WhatsApp and Gmail logos linked to the phone & email */}
        <div className="flex items-center justify-center gap-6 sm:gap-10 py-4">
          {/* WhatsApp Logo Link */}
          <a
            href="https://wa.me/201227162528"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="التواصل عبر واتساب +201227162528"
            title="+201227162528"
            className="group w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-[#160309] hover:bg-[#2E0814] border-2 border-[#FACC15]/45 hover:border-[#25D366] flex items-center justify-center shadow-[0_0_24px_rgba(37,211,102,0.18)] hover:scale-105 transition-all"
          >
            <svg viewBox="0 0 48 48" className="w-14 h-14 sm:w-16 sm:h-16" aria-hidden="true">
              <path
                fill="#25D366"
                d="M24 4C12.95 4 4 12.95 4 24c0 3.53.92 6.98 2.67 10.02L4 44l10.22-2.68A19.9 19.9 0 0 0 24 44c11.05 0 20-8.95 20-20S35.05 4 24 4z"
              />
              <path
                fill="#FFFFFF"
                d="M34.6 29.36c-.57-.28-3.36-1.66-3.88-1.85-.52-.19-.9-.28-1.28.28-.38.57-1.47 1.85-1.8 2.23-.33.38-.66.43-1.23.14-.57-.28-2.4-.89-4.57-2.82-1.69-1.51-2.83-3.37-3.16-3.94-.33-.57-.03-.88.25-1.16.25-.25.57-.66.85-.99.28-.33.38-.57.57-.95.19-.38.09-.71-.05-.99-.14-.28-1.28-3.08-1.75-4.22-.46-1.11-.93-.96-1.28-.98h-1.09c-.38 0-.99.14-1.51.71-.52.57-1.99 1.94-1.99 4.74 0 2.79 2.04 5.49 2.32 5.87.28.38 4.01 6.12 9.72 8.58 1.36.59 2.42.94 3.24 1.2 1.36.43 2.6.37 3.58.23 1.09-.16 3.36-1.37 3.84-2.7.47-1.33.47-2.46.33-2.7-.14-.24-.52-.38-1.09-.66z"
              />
            </svg>
          </a>

          {/* Gmail Logo Link */}
          <a
            href="mailto:Elnajea55@gmail.com"
            aria-label="التواصل عبر جيميل Elnajea55@gmail.com"
            title="Elnajea55@gmail.com"
            className="group w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-[#160309] hover:bg-[#2E0814] border-2 border-[#FACC15]/45 hover:border-[#EA4335] flex items-center justify-center shadow-[0_0_24px_rgba(234,67,53,0.18)] hover:scale-105 transition-all"
          >
            <svg viewBox="0 0 48 48" className="w-14 h-14 sm:w-16 sm:h-16" aria-hidden="true">
              <path fill="#4285F4" d="M6 15.5V36a3 3 0 0 0 3 3h5V22.5L6 15.5z" />
              <path fill="#34A853" d="M34 39h5a3 3 0 0 0 3-3V15.5l-8 7V39z" />
              <path fill="#FBBC05" d="M34 11v11.5l8-7V12a4 4 0 0 0-6.4-3.2L34 11z" />
              <path fill="#EA4335" d="M14 22.5V11l10 7.5L34 11v11.5L24 30l-10-7.5z" />
              <path fill="#C5221F" d="M6 12v3.5l8 7V11l-1.6-1.2A4 4 0 0 0 6 12z" />
            </svg>
          </a>
        </div>

        <div className="rounded-2xl bg-[#160309] border border-[#FACC15]/25 p-4 flex items-center justify-center gap-2.5 max-w-md mx-auto">
          <HeartHandshake className="w-5 h-5 text-[#FACC15] shrink-0" />
          <p className="text-xs font-semibold text-[#FEF08A]">
            نسأل الله الإخلاص والقبول، ولا تنسوا الدعاء لوالد المطور بالرحمة والمغفرة.
          </p>
        </div>
      </div>
    </div>
  );
};
