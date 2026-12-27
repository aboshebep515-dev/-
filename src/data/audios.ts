import { AudioSeries } from '../types/heritage';

function padNum(n: number): string {
  return String(n).padStart(2, '0');
}

function expandSeries(
  series: AudioSeries,
  prefix: string,
  targetCount: number,
  lessonWord: string
): AudioSeries {
  const existingMap = new Map(series.lessons.map((l) => [l.number, l]));
  const expanded: AudioSeries['lessons'] = [];
  for (let i = 1; i <= targetCount; i++) {
    const existing = existingMap.get(i);
    if (existing) {
      expanded.push(existing);
    } else {
      expanded.push({
        id: `${prefix}-${padNum(i)}`,
        number: i,
        title: `${lessonWord} ${i}: ${series.title}`,
        duration: series.id === 'audio-noor' ? '20:00' : '45:00',
        durationSec: series.id === 'audio-noor' ? 1200 : 2700,
        summary: `الدرس رقم ${i} من سلسلة ${series.title} (جاهز لاستيراد التسجيل الأصلي من الأرشيف الموثق).`,
        transcriptExcerpt: `خانة الدرس رقم ${i} (${prefix}-${padNum(i)}) في سلسلة ${series.title} — استورد ملف MP3 الأصلي من الأرشيف للاستماع دون إنترنت.`
      });
    }
  }
  return {
    ...series,
    lessonsCount: targetCount,
    lessons: expanded
  };
}

const RAW_SERIES: AudioSeries[] = [
  {
    id: 'audio-tawheed',
    title: 'شرح كتاب التوحيد (الدروس الأسبوعية)',
    category: 'العقيدة والتوحيد',
    lessonsCount: 64,
    totalDuration: '42 ساعة',
    description: 'السلسلة الصوتية المباركة لشرح كتاب التوحيد الذي هو حق الله على العبيد للإمام محمد بن عبد الوهاب رحمه الله.',
    lessons: [
      {
        id: 'taw-01',
        number: 1,
        title: 'الدرس 1: مقدمة في فضل التوحيد وبيان الحكمة من الخلق',
        duration: '38:20',
        durationSec: 2300,
        summary: 'تقرير أن التوحيد هو الغاية التي خلق الله الجن والإنس من أجلها وأرسل الرسل وأنزل الكتب.',
        transcriptExcerpt: 'الحمد لله رب العالمين، وصلى الله وسلم على نبينا محمد وعلى آله وصحبه أجمعين. أما بعد: فإن أعظم ما أمر الله به هو التوحيد، وهو إفراد الله بالعبادة، وأعظم ما نهى عنه الشرك، وهو دعوة غيره معه.'
      },
      {
        id: 'taw-02',
        number: 2,
        title: 'الدرس 2: باب فضل التوحيد وما يكفر من الذنوب',
        duration: '41:10',
        durationSec: 2470,
        summary: 'شرح حديث عبادة بن الصامت وحديث عتبان بن مالك في أثر التوحيد في تكفير الخطايا والأمن التام.',
        transcriptExcerpt: 'من حقق التوحيد وحفظه من شوائب الشرك والبدع والمعاصي دخل الجنة بغير حساب ولا عذاب، ونال الأمن التام يوم القيامة والهداية الكاملة في الدنيا.'
      },
      {
        id: 'taw-03',
        number: 3,
        title: 'الدرس 3: باب الخوف من الشرك والدعاء إلى شهادة أن لا إله إلا الله',
        duration: '44:05',
        durationSec: 2645,
        summary: 'بيان خطورة الشرك وخوف الأنبياء منه مع شرح معنى شهادة التوحيد وشروطها.',
        transcriptExcerpt: 'إذا كان خليل الرحمن إبراهيم عليه السلام يخاف على نفسه وبنيه من عبادة الأصنام، فكيف يأمن غيره على نفسه؟ بل يجب على المسلم أن يطلب العلم الشرعي ليحذر الشرك دقّه وجلّه.'
      }
    ]
  },
  {
    id: 'audio-wasitiyyah',
    title: 'شرح العقيدة الواسطية لشيخ الإسلام ابن تيمية',
    category: 'العقيدة والتوحيد',
    lessonsCount: 34,
    totalDuration: '24 ساعة',
    description: 'شرح صوتي مؤصل لمعتقد أهل السنة والجماعة في الأسماء والصفات والإيمان باليوم الآخر والقدر.',
    lessons: [
      {
        id: 'was-01',
        number: 1,
        title: 'الدرس 1: وصف الفرقة الناجية ومنهج أهل السنة في الصفات',
        duration: '42:15',
        durationSec: 2535,
        summary: 'بيان القاعدة الذهبية: إثبات بلا تمثيل وتنزيه بلا تعطيل مع الرد على المعطلة والمشبهة.',
        transcriptExcerpt: 'أهل السنة والجماعة وسط في باب أسماء الله وصفاته بين أهل التعطيل الجهمية وأهل التمثيل المشبهة، يثبتون ما أثبته الله لنفسه إثباتاً لائقاً بجلاله وعظمته.'
      },
      {
        id: 'was-02',
        number: 2,
        title: 'الدرس 2: دلالات آيات الاستواء والعلو والمعية',
        duration: '39:50',
        durationSec: 2390,
        summary: 'توضيح الجمع بين علو الله فوق عرشه ومعيته لخلقه بعلمه وإحاطته ونصره لأوليائه.',
        transcriptExcerpt: 'العلو ثابت لله بالكتاب والسنة وإجماع السلف والعقل والفطرة، ولا ينافي هذا معيته سبحانه لخلقه؛ فهو فوق عرشه يعلم أحوالهم ويسمع كلامهم ويرى مكانهم.'
      }
    ]
  },
  {
    id: 'audio-zad',
    title: 'شرح زاد المستقنع في اختصار المقنع',
    category: 'الفقه وأحكامه',
    lessonsCount: 142,
    totalDuration: '98 ساعة',
    description: 'الدروس الفقهية المطولة في المسجد لشرح متن زاد المستقنع من كتاب الطهارة حتى كتاب الإقرار.',
    lessons: [
      {
        id: 'zad-01',
        number: 1,
        title: 'الدرس 1: كتاب الطهارة — أحكام المياه والآنية',
        duration: '45:00',
        durationSec: 2700,
        summary: 'تفصيل أقسام المياه الطهور والطاهر والنجس وما يرفع الحدث ويزيل الخبث.',
        transcriptExcerpt: 'بدأ الفقهاء بكتاب الطهارة لأنها مفتاح الصلاة وشرط لصحتها، وأصل الطهارة الماء المطلق الباقي على أصل خلقته.'
      },
      {
        id: 'zad-02',
        number: 2,
        title: 'الدرس 2: باب صفة الصلاة وأركانها وواجباتها',
        duration: '48:30',
        durationSec: 2910,
        summary: 'الفرق بين الركن والواجب والسنة في الصلاة وأحكام سجود السهو.',
        transcriptExcerpt: 'الركن لا يسقط عمداً ولا سهواً بل لا بد من الإتيان به، والواجب يسقط سهواً ويجبر بسجود السهو، أما السنن ففعلها يزيد الأجر ولا تبطل الصلاة بتركها.'
      }
    ]
  },
  {
    id: 'audio-bulugh',
    title: 'شرح بلوغ المرام من أدلة الأحكام',
    category: 'الحديث والفقه',
    lessonsCount: 120,
    totalDuration: '84 ساعة',
    description: 'دروس علمية تجمع بين دراسة أسانيد أحاديث الأحكام وفقهها واستنباط المسائل العملية.',
    lessons: [
      {
        id: 'bul-01',
        number: 1,
        title: 'الدرس 1: حديث البحر هو الطهور ماؤه الحل ميتته',
        duration: '40:12',
        durationSec: 2412,
        summary: 'فوائد حديث أبي هريرة رضي الله عنه في طهارة ماء البحر وحل ميتته وكيف أجاب النبي ﷺ بأكثر مما سُئل عنه.',
        transcriptExcerpt: 'هذا الحديث أصل عظيم من أصول الطهارة والأطعمة، وفيه حسن تعليم المفتي للسائل إذا علم أنه يحتاج إلى بيان حكم آخر متصل بسؤاله.'
      },
      {
        id: 'bul-02',
        number: 2,
        title: 'الدرس 2: أحاديث المواقيت وفضل الصلاة في أول وقتها',
        duration: '43:40',
        durationSec: 2620,
        summary: 'تحديد أوقات الصلوات الخمس من حديث عبد الله بن عمرو وأثر المحافظة على الوقت.',
        transcriptExcerpt: 'الصلاة كتاب موقوت على المؤمنين، لا تصح قبل دخول وقتها ولا يجوز تأخيرها عن وقتها إلا لعذر شرعي معتبر.'
      }
    ]
  },
  {
    id: 'audio-barbahari',
    title: 'شرح كتاب السنة للإمام البربهاري',
    category: 'المنهج والسنة',
    lessonsCount: 48,
    totalDuration: '33 ساعة',
    description: 'دروس منهجية في التمسك بالسنة والجماعة والتحذير من الفرق والأهواء المحدثة.',
    lessons: [
      {
        id: 'bar-01',
        number: 1,
        title: 'الدرس 1: الإسلام هو السنة والسنة هي الإسلام',
        duration: '39:15',
        durationSec: 2355,
        summary: 'بيان التلازم بين حقيقة الإسلام واتباع السنة والالتزام بجماعة المسلمين.',
        transcriptExcerpt: 'اعلم رحمك الله أن من أراد الله به خيراً هداه إلى لزوم السنة والجماعة، وجنّبه التفرق والخصومات في الدين.'
      }
    ]
  },
  {
    id: 'audio-usool3',
    title: 'شرح الأصول الثلاثة والقواعد الأربع',
    category: 'العقيدة والتوحيد',
    lessonsCount: 18,
    totalDuration: '12 ساعة',
    description: 'سلسلة تأسيسية لطلبة العلم وعامة المسلمين في معرفة الرب والدين والنبي ﷺ.',
    lessons: [
      {
        id: 'us3-01',
        number: 1,
        title: 'الدرس 1: المسائل الأربع — العلم والعمل والدعوة والصبر',
        duration: '36:40',
        durationSec: 2200,
        summary: 'شرح سورة العصر وما تضمنته من أركان النجاة الأربع لكل مسلم.',
        transcriptExcerpt: 'العلم النافع يسبق القول والعمل، ثم العمل بما علمه، ثم الدعوة إليه على بصيرة، ثم الصبر على الأذى في سبيل ذلك.'
      }
    ]
  },
  {
    id: 'audio-tahawiyyah',
    title: 'شرح العقيدة الطحاوية',
    category: 'العقيدة والتوحيد',
    lessonsCount: 38,
    totalDuration: '45 ساعة',
    description: 'تعليقات صوتية مفصلة على متن العقيدة الطحاوية وتنبيهات على مواضع الإجمال.',
    lessons: [
      {
        id: 'tah-01',
        number: 1,
        title: 'الدرس 1: ذكر بيان عقيدة أهل السنة والجماعة وتوحيد الله',
        duration: '41:00',
        durationSec: 2460,
        summary: 'مقدمة الإمام الطحاوي وإقراره بأن الله واحد لا شريك له ولا شيء مثله.',
        transcriptExcerpt: 'التوحيد هو الأساس الأول في كل عقائد السلف، وما اختلف فيه المسلمون في الأصول فإنما مرده إلى الكتاب والسنة بفهم سلف الأمة.'
      }
    ]
  },
  {
    id: 'audio-noor',
    title: 'فتاوى برنامج نور على الدرب',
    category: 'الفتاوى',
    lessonsCount: 320,
    totalDuration: '160 ساعة',
    description: 'حلقات مختارة من إجابات فضيلة الشيخ في برنامج نور على الدرب الإذاعي حول العقيدة والعبادات والأسرة.',
    lessons: [
      {
        id: 'nor-01',
        number: 1,
        title: 'الحلقة 1: مسائل في الإخلاص والخشوع في الصلاة',
        duration: '22:15',
        durationSec: 1335,
        summary: 'إجابات مسددة عن حضور القلب في الصلاة، حكم الوسوسة، وتدبر القراءة.',
        transcriptExcerpt: 'من أعظم ما يعين المصلي على الخشوع استحضار أنه واقف بين يدي الله يناجيه، مع التمهل والطمأنينة في كل ركن.'
      }
    ]
  },
  {
    id: 'audio-nuniyyah',
    title: 'شرح الكافية الشافية (نونية ابن القيم)',
    category: 'العقيدة والتوحيد',
    lessonsCount: 64,
    totalDuration: '62 ساعة',
    description: 'شرح مطول لأبيات النونية للإمام ابن القيم مع بيان وجوه الاحتجاج العقدي.',
    lessons: [
      {
        id: 'nun-01',
        number: 1,
        title: 'الدرس 1: مطلع النونية وحكم المتكلمين',
        duration: '46:20',
        durationSec: 2780,
        summary: 'سبب نظم ابن القيم للنونية ومناظرته لأرباب الكلام والفلسفة.',
        transcriptExcerpt: 'لما رأى ابن القيم رحمه الله إقبال كثير من الناس على علم الكلام وتركهم لنصوص الوحي نظم هذه القصيدة المباركة في الذب عن عقيدة السلف.'
      }
    ]
  },
  {
    id: 'audio-kashf',
    title: 'شرح كشف الشبهات ونواقض الإسلام',
    category: 'العقيدة والتوحيد',
    lessonsCount: 22,
    totalDuration: '15 ساعة',
    description: 'دروس مركزة في تفنيد شبهات التعلق بغير الله وبيان نواقض الإسلام العشرة.',
    lessons: [
      {
        id: 'ksh-01',
        number: 1,
        title: 'الدرس 1: أصل توحيد العبادة وبطلان دعاء غير الله',
        duration: '37:45',
        durationSec: 2265,
        summary: 'تفصيل معنى العبادة في القرآن الكريم وتهافت شبهة طلب الشفاعة من الأموات.',
        transcriptExcerpt: 'الشفاعة كلها لله عز وجل، فلا تطلب من غيره، ومن طلبها من الموتى أو الغائبين فقد وقع فيما وقع فيه المشركون الأولون.'
      }
    ]
  },
  {
    id: 'audio-luma',
    title: 'شرح لمعة الاعتقاد لابن قدامة المقدسي',
    category: 'العقيدة والتوحيد',
    lessonsCount: 12,
    totalDuration: '18 ساعة',
    description: 'شرح صوتي واضح لرسالة لمعة الاعتقاد في إثبات صفات الله وأصول الإيمان.',
    lessons: [
      {
        id: 'lum-01',
        number: 1,
        title: 'الدرس 1: قاعدة الإمام أحمد في نصوص الصفات',
        duration: '35:10',
        durationSec: 2110,
        summary: 'شرح مقولة الإمام أحمد: لا يوصف الله إلا بما وصف به نفسه أو وصفه به رسوله ﷺ.',
        transcriptExcerpt: 'الصفات توقيفية لا مجال فيها للرأي أو القياس؛ نثبت اللفظ ونفهم المعنى الظاهر اللائق بالله ونفوض الكيفية إلى الله.'
      }
    ]
  },
  {
    id: 'audio-manhaj',
    title: 'محاضرات في المنهج السلفي والتحذير من الفتن',
    category: 'المنهج والسنة',
    lessonsCount: 30,
    totalDuration: '21 ساعة',
    description: 'مجموعة محاضرات عامة في لزوم الجماعة، طاعة ولاة الأمور، والتحذير من الغلو والفرقة.',
    lessons: [
      {
        id: 'man-01',
        number: 1,
        title: 'المحاضرة 1: أسباب النجاة عند ظهور الفتن',
        duration: '49:30',
        durationSec: 2970,
        summary: 'التمسك بالعلم الشرعي، الرجوع إلى العلماء الراسخين، ولزوم الجماعة في أوقات الفتن.',
        transcriptExcerpt: 'الفتن إذا أقبلت شبهت وإذا أدبرت تبينت، والنجاة فيها بالاعتصام بكتاب الله وسنة رسوله ﷺ والرجوع إلى أهل العلم الراسخين.'
      }
    ]
  }
];

const SERIES_EXPAND_CONFIG: Record<string, { prefix: string; count: number; word: string }> = {
  'audio-tawheed': { prefix: 'taw', count: 64, word: 'الدرس' },
  'audio-wasitiyyah': { prefix: 'was', count: 34, word: 'الدرس' },
  'audio-zad': { prefix: 'zad', count: 142, word: 'الدرس' },
  'audio-bulugh': { prefix: 'bul', count: 120, word: 'الدرس' },
  'audio-barbahari': { prefix: 'bar', count: 48, word: 'الدرس' },
  'audio-usool3': { prefix: 'us3', count: 18, word: 'الدرس' },
  'audio-tahawiyyah': { prefix: 'tah', count: 38, word: 'الدرس' },
  'audio-noor': { prefix: 'nor', count: 320, word: 'الحلقة' },
  'audio-nuniyyah': { prefix: 'nun', count: 64, word: 'الشريط' },
  'audio-kashf': { prefix: 'ksh', count: 22, word: 'الدرس' },
  'audio-luma': { prefix: 'lum', count: 12, word: 'الشريط' },
  'audio-manhaj': { prefix: 'man', count: 30, word: 'المحاضرة' }
};

export const FAWZAN_AUDIO_SERIES: AudioSeries[] = RAW_SERIES.map((series) => {
  const cfg = SERIES_EXPAND_CONFIG[series.id];
  return cfg ? expandSeries(series, cfg.prefix, cfg.count, cfg.word) : series;
});
