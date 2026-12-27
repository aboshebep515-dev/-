import { AudioSeries, BookItem } from '../types/heritage';

export type BookSourceStatus = 'archive_pdf_verified' | 'needs_external_source';

export interface BookSourceMetadata {
  bookId: string;
  sourceStatus: BookSourceStatus;
  verifiedArchiveId?: string;
  verifiedArchiveTitle?: string;
  recommendedOrigin: string;
  notes: string;
}

export interface AudioSeriesSourceMetadata {
  seriesId: string;
  requiredLessonsCount: number;
  verifiedArchiveId: string;
  verifiedArchiveTitle: string;
  verifiedArchiveFileCount: number;
  secondaryArchiveId?: string;
  extraArchiveIds?: string[];
  secondaryArchiveNote?: string;
  corsDirectImportSupported: boolean;
  recommendedOrigin: string;
}

/**
 * Exact Archive.org filename -> lesson ID mappings.
 * Keep empty until every mapping has been checked against the recording title/content.
 * Never infer a lesson match from list position: collections can contain extra editions,
 * duplicate recordings, and files from multiple series.
 */
export const AUDIO_LESSON_TRACK_FILE_MAP: Record<string, Record<string, string>> = {};

/**
 * كتب فهرسية أولية استُبعدت من قائمة الكتب المعتمدة لأنها تفتقر لملف PDF/متن رقمي مستقل موثق.
 */
export const EXCLUDED_BOOK_SOURCE_AUDIT: Record<string, BookSourceMetadata> = {
  'book-30': {
    bookId: 'book-30',
    sourceStatus: 'needs_external_source',
    recommendedOrigin: 'المكتبة الشاملة / المكتبة الوقفية',
    notes: 'لم يتوفر له ملف PDF مفرد ومطابق للصفحات.'
  },
  'book-31': {
    bookId: 'book-31',
    sourceStatus: 'needs_external_source',
    recommendedOrigin: 'المكتبة الوقفية / شبكة الآجري',
    notes: 'لم يتوفر له ملف طبعة مفردة موثّقة.'
  },
  'book-33': {
    bookId: 'book-33',
    sourceStatus: 'needs_external_source',
    recommendedOrigin: 'المكتبة الشاملة / أرشيف موقع الشيخ',
    notes: 'لم يتوفر له ملف طبعة مفردة موثّقة.'
  },
  'book-42': {
    bookId: 'book-42',
    sourceStatus: 'needs_external_source',
    recommendedOrigin: 'المكتبة الشاملة / رسائل العقيدة والمنهج',
    notes: 'لم يتوفر نص مفرد موثّق.'
  },
  'book-44': {
    bookId: 'book-44',
    sourceStatus: 'needs_external_source',
    recommendedOrigin: 'مطبوعات الرئاسة العامة / المكتبة الوقفية',
    notes: 'لم يتوفر له ملف PDF مفرد موثّق.'
  },
  'book-46': {
    bookId: 'book-46',
    sourceStatus: 'needs_external_source',
    recommendedOrigin: 'أرشيف موقع الشيخ / مكتبة الجامعة الإسلامية',
    notes: 'لم يتوفر له ملف PDF مفرد موثّق.'
  },
  'book-49': {
    bookId: 'book-49',
    sourceStatus: 'needs_external_source',
    recommendedOrigin: 'مطبوعات وزارة الشؤون الإسلامية / الوقفية',
    notes: 'لم يتوفر له ملف PDF مفرد موثّق.'
  },
  'book-51': {
    bookId: 'book-51',
    sourceStatus: 'needs_external_source',
    recommendedOrigin: 'المكتبة الوقفية / دار العاصمة',
    notes: 'لم يتوفر له ملف PDF مفرد موثّق.'
  },
  'book-52': {
    bookId: 'book-52',
    sourceStatus: 'needs_external_source',
    recommendedOrigin: 'المكتبة الوقفية / الشاملة',
    notes: 'لم يتوفر له ملف PDF مفرد موثّق.'
  },
  'book-55': {
    bookId: 'book-55',
    sourceStatus: 'needs_external_source',
    recommendedOrigin: 'المكتبة الوقفية / مكتبة الرشد',
    notes: 'لم يتوفر له ملف PDF مفرد موثّق.'
  },
  'book-57': {
    bookId: 'book-57',
    sourceStatus: 'needs_external_source',
    recommendedOrigin: 'المكتبة الوقفية / مكتبة التدمرية',
    notes: 'لم يتوفر له ملف PDF مفرد موثّق.'
  }
};

/**
 * Verified source audit for the 49 authentic books (68 volumes) of Sheikh Saleh Al-Fawzan.
 */
export const BOOK_SOURCE_AUDIT: Record<string, BookSourceMetadata> = {
  'book-01': {
    bookId: 'book-01',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: '20260314_20260314_1708',
    verifiedArchiveTitle: 'الملخص الفقهي — مجلدان (1,001 صفحة)',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org) / مكتبة الجامعة الإسلامية',
    notes: 'متوفر بمجلديه الكاملين PDF مع متن نصي مستخرج وفهرس أبواب.'
  },
  'book-02': {
    bookId: 'book-02',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: '0305Pdf_201804',
    verifiedArchiveTitle: 'الإرشاد إلى صحيح الاعتقاد والرد على أهل الشرك والإلحاد — ط الجامعة الإسلامية',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org) / مكتبة الجامعة الإسلامية',
    notes: 'مصدر أرشيفي موثق بالطبعة الكاملة (261 صفحة) وملف النص المقروء.'
  },
  'book-03': {
    bookId: 'book-03',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: '1_20260214_20260214_2025',
    verifiedArchiveTitle: 'إعانة المستفيد بشرح كتاب التوحيد (مجلدان — 963 صفحة)',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org) / المكتبة الوقفية',
    notes: 'مصدر أرشيفي متاح للمجلدين كاملين مع الفهرس والمتن المستخرج.'
  },
  'book-04': {
    bookId: 'book-04',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: '20260810_20260810_1715',
    verifiedArchiveTitle: 'عقيدة التوحيد وبيان ما يضادها من الشرك الأكبر والأصغر',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org) / مكتبة الجامعة الإسلامية',
    notes: 'مصدر أرشيفي متاح للمتن الكامل (216 صفحة).'
  },
  'book-05': {
    bookId: 'book-05',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: '20260804_20260804_1043',
    verifiedArchiveTitle: 'شرح العقيدة الواسطية — الشيخ صالح الفوزان',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org) / المكتبة الشاملة',
    notes: 'مصدر أرشيفي متاح لطبعة الكتاب الكاملة (342 صفحة).'
  },
  'book-06': {
    bookId: 'book-06',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: '20260804_20260804_1052',
    verifiedArchiveTitle: 'التعليقات المختصرة على متن العقيدة الطحاوية',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org) / المكتبة الوقفية',
    notes: 'مصدر أرشيفي متاح (355 صفحة).'
  },
  'book-07': {
    bookId: 'book-07',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: '20261110_20261110_0758',
    verifiedArchiveTitle: 'شرح ثلاثة الأصول ويليه شرح القواعد الأربع',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org) / الشاملة',
    notes: 'مصدر أرشيفي متاح (367 صفحة).'
  },
  'book-08': {
    bookId: 'book-08',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: '20260810_20260810_1723',
    verifiedArchiveTitle: 'شرح كتاب كشف الشبهات — صالح الفوزان',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org)',
    notes: 'مصدر أرشيفي متاح (160 صفحة).'
  },
  'book-09': {
    bookId: 'book-09',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: 'nwaqed_219',
    verifiedArchiveTitle: 'شرح نواقض الإسلام — صالح الفوزان',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org)',
    notes: 'مصدر أرشيفي متاح (207 صفحات).'
  },
  'book-10': {
    bookId: 'book-10',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: 'rfde3',
    verifiedArchiveTitle: 'شرح القواعد الأربع — تحقيق د. خالد الردادي',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org)',
    notes: 'مصدر أرشيفي متاح (34 صفحة).'
  },
  'book-11': {
    bookId: 'book-11',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: 'alfirdwsiy2018_gmail_1981',
    verifiedArchiveTitle: 'المنتقى من فتاوى فضيلة الشيخ صالح بن فوزان الفوزان',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org) / المكتبة الوقفية',
    notes: 'مصدر أرشيفي موثق للكتاب الجامع (1,494 صفحة).'
  },
  'book-12': {
    bookId: 'book-12',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: 'AlMaram-AlFawzan',
    verifiedArchiveTitle: 'تسهيل الإلمام بفقه الأحاديث من بلوغ المرام — الشيخ صالح الفوزان (7 مجلدات)',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org) — حزمة الأجزاء السبعة الكاملة',
    notes: 'تتوفر المجلدات السبعة (2,928 صفحة) بصيغة PDF مصوّر بدون طبقة نص مقروء.'
  },
  'book-13': {
    bookId: 'book-13',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: '20260806_20260806_1905',
    verifiedArchiveTitle: 'إتحاف القاري بالتعليقات على شرح السنة للإمام البربهاري',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org) / شبكة الآجري',
    notes: 'مصدر أرشيفي متاح (662 صفحة).'
  },
  'book-14': {
    bookId: 'book-14',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: 'rudi_423',
    verifiedArchiveTitle: 'الأجوبة المفيدة عن أسئلة المناهج الجديدة',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org)',
    notes: 'مصدر أرشيفي متاح (304 صفحات).'
  },
  'book-15': {
    bookId: 'book-15',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: 'alfirdwsiy2018_gmail_1978_201809',
    verifiedArchiveTitle: 'البيان لأخطاء بعض الكتاب',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org)',
    notes: 'مصدر أرشيفي متاح (1,034 صفحة).'
  },
  'book-16': {
    bookId: 'book-16',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: 'sfawzan_pdf_1',
    verifiedArchiveTitle: 'الخطب المنبرية في المناسبات العصرية (4 مجلدات)',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org) — المجلدات الأربعة الكاملة',
    notes: 'تتوفر المجلدات الأربعة الكاملة (1,606 صفحات) بصيغة PDF مصوّر بدون طبقة نص مقروء.'
  },
  'book-17': {
    bookId: 'book-17',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: '20260811_20260811_0658',
    verifiedArchiveTitle: 'شرح لمعة الاعتقاد الهادي إلى سبيل الرشاد',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org)',
    notes: 'مصدر أرشيفي متاح (407 صفحات).'
  },
  'book-18': {
    bookId: 'book-18',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: '19517',
    verifiedArchiveTitle: 'تنبيهات هامة على أحكام تختص بالمؤمنات — ط الوزارة 19',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org)',
    notes: 'مصدر أرشيفي متاح (128 صفحة) بصيغة PDF مصوّر بدون طبقة نص مقروء.'
  },
  'book-19': {
    bookId: 'book-19',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: 'FawzanMajalisRamadan',
    verifiedArchiveTitle: 'مجالس شهر رمضان المبارك',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org) / أرشيف موقع الشيخ',
    notes: 'مصدر أرشيفي موثق (246 صفحة) مع فهرس 33 مجلساً.'
  },
  'book-20': {
    bookId: 'book-20',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: '20240503_20240503_0817',
    verifiedArchiveTitle: 'إتحاف الطلاب بشرح منظومة الآداب — مفهرس',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org) / مكتبة الرشد',
    notes: 'مصدر أرشيفي موثق (929 صفحة).'
  },
  'book-21': {
    bookId: 'book-21',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: '20251003_20251003_0845',
    verifiedArchiveTitle: 'التحقيقات المرضية في المباحث الفرضية',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org) / مكتبة المعارف',
    notes: 'مصدر أرشيفي موثق (289 صفحة).'
  },
  'book-22': {
    bookId: 'book-22',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: 'Pdf0745',
    verifiedArchiveTitle: 'الأطعمة وأحكام الصيد والذبائح — رسالة دكتوراه ط المعارف',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org) / مكتبة الجامعة الإسلامية',
    notes: 'مصدر أرشيفي موثق (247 صفحة).'
  },
  'book-23': {
    bookId: 'book-23',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: '20260217_20260217_2101',
    verifiedArchiveTitle: 'شرح الفتوى الحموية الكبرى لصالح الفوزان',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org)',
    notes: 'مصدر أرشيفي متاح (1,122 صفحة).'
  },
  'book-24': {
    bookId: 'book-24',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: '20260226_20260226_1227',
    verifiedArchiveTitle: 'شرح كتاب الإيمان من صحيح البخاري لصالح الفوزان',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org)',
    notes: 'مصدر أرشيفي متاح (232 صفحة).'
  },
  'book-25': {
    bookId: 'book-25',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: '20230527_20230527_0440',
    verifiedArchiveTitle: 'شرح عمدة الفقه لابن قدامة — الشيخ صالح الفوزان (مجلدان)',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org) / مؤسسة التراث الذهبي',
    notes: 'مصدر أرشيفي موثق للمجلدين (1,415 صفحة).'
  },
  'book-26': {
    bookId: 'book-26',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: '1_20261110_20261110_0821',
    verifiedArchiveTitle: 'تعليقات على الكافية الشافية لصالح الفوزان (مجلدان)',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org)',
    notes: 'مصدر أرشيفي متاح للمجلدين (1,626 صفحة).'
  },
  'book-27': {
    bookId: 'book-27',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: '3_20260223_20260223_2001',
    verifiedArchiveTitle: 'الإمداد بتيسير شرح على زاد المستقنع لصالح الفوزان (3 مجلدات)',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org) / الشاملة',
    notes: 'مصدر أرشيفي كامل للمجلدات الثلاثة (1,866 صفحة).'
  },
  'book-28': {
    bookId: 'book-28',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: 'shar7-fat7-almageed-alfawzan',
    verifiedArchiveTitle: 'شرح فتح المجيد بشرح كتاب التوحيد — صالح الفوزان (4 مجلدات)',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org) / مكتبة الجامعة الإسلامية',
    notes: 'مصدر أرشيفي موثق للأجزاء الأربعة الكاملة (3,404 صفحات).'
  },
  'book-29': {
    bookId: 'book-29',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: '20260806_20260806_1859',
    verifiedArchiveTitle: 'الملخص في شرح كتاب التوحيد لصالح الفوزان',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org) / الشاملة 22904',
    notes: 'مصدر أرشيفي متاح للكتاب كاملاً (519 صفحة).'
  },
  'book-32': {
    bookId: 'book-32',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: '1014-pdf_202101',
    verifiedArchiveTitle: 'شرح المنظومة الحائية في عقيدة أهل السنة والجماعة',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org)',
    notes: 'مصدر أرشيفي متاح (120 صفحة).'
  },
  'book-34': {
    bookId: 'book-34',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: '20260805_20260805_1538',
    verifiedArchiveTitle: 'شرح رسالة العبودية لصالح الفوزان',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org)',
    notes: 'مصدر أرشيفي متاح (255 صفحة).'
  },
  'book-35': {
    bookId: 'book-35',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: '20260810_20260810_1146',
    verifiedArchiveTitle: 'شرح فضل الإسلام لصالح الفوزان',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org)',
    notes: 'مصدر أرشيفي موثق (152 صفحة).'
  },
  'book-36': {
    bookId: 'book-36',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: '20261110_20261110_0856',
    verifiedArchiveTitle: 'شرح مسائل الجاهلية للفوزان',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org)',
    notes: 'مصدر أرشيفي متاح (342 صفحة).'
  },
  'book-37': {
    bookId: 'book-37',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: '20260810_20260810_1646',
    verifiedArchiveTitle: 'شرح كتاب الكبائر لصالح الفوزان',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org)',
    notes: 'مصدر أرشيفي متاح (360 صفحة).'
  },
  'book-38': {
    bookId: 'book-38',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: '0_20260613_202606',
    verifiedArchiveTitle: 'شرح أصول الإيمان — الشيخ صالح الفوزان',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org)',
    notes: 'مصدر أرشيفي متاح (183 صفحة).'
  },
  'book-39': {
    bookId: 'book-39',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: 'walaa_wa_albaraa_salih_alfawzan',
    verifiedArchiveTitle: 'الولاء والبراء في الإسلام للشيخ صالح الفوزان',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org)',
    notes: 'مصدر أرشيفي متاح (44 صفحة).'
  },
  'book-40': {
    bookId: 'book-40',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: '20251218_20251218_1315',
    verifiedArchiveTitle: 'حقيقة التصوف وموقف الصوفية من أصول العبادة',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org)',
    notes: 'مصدر أرشيفي متاح (47 صفحة).'
  },
  'book-41': {
    bookId: 'book-41',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: 'Pdf0635_201807',
    verifiedArchiveTitle: 'كتاب البدعة للشيخ صالح الفوزان',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org)',
    notes: 'مصدر أرشيفي متاح (59 صفحة).'
  },
  'book-43': {
    bookId: 'book-43',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: '20260804_20260804_1153',
    verifiedArchiveTitle: 'سلسلة شرح الرسائل — صالح الفوزان',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org)',
    notes: 'مصدر أرشيفي متاح لمجموع الرسائل (678 صفحة).'
  },
  'book-45': {
    bookId: 'book-45',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: 'TawhidBook',
    verifiedArchiveTitle: 'كتاب التوحيد للشيخ صالح بن فوزان الفوزان',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org)',
    notes: 'مصدر أرشيفي موثق (108 صفحات).'
  },
  'book-47': {
    bookId: 'book-47',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: 'aqidah-13067',
    verifiedArchiveTitle: 'التكفير بين الإفراط والتفريط — الشيخ صالح بن فوزان الفوزان',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org)',
    notes: 'مصدر أرشيفي موثق للشيخ (31 صفحة).'
  },
  'book-48': {
    bookId: 'book-48',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: 'AAlexandrina-431113',
    verifiedArchiveTitle: 'الغلو في الدين: نشأته، موقف الإسلام منه، مسائله، آثاره — صالح بن فوزان الفوزان',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org) / مكتبة الإسكندرية',
    notes: 'مصدر أرشيفي موثق للشيخ (37 صفحة).'
  },
  'book-50': {
    bookId: 'book-50',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: 'nasai_yopmail_20180306_1545',
    verifiedArchiveTitle: 'مجموع فتاوى فضيلة الشيخ صالح بن فوزان الفوزان',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org) / دار ابن خزيمة',
    notes: 'مصدر أرشيفي موثق (736 صفحة).'
  },
  'book-53': {
    bookId: 'book-53',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: 'Pdf3746',
    verifiedArchiveTitle: 'شرح مناسك الحج والعمرة على ضوء الكتاب والسنة — الشيخ الفوزان',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org) / مكتبة الجامعة الإسلامية',
    notes: 'مصدر أرشيفي موثق (118 صفحة).'
  },
  'book-54': {
    bookId: 'book-54',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: 'alfirdwsiy2018_gmail_1994_201809',
    verifiedArchiveTitle: 'مختصر أحكام الجنائز — الشيخ صالح بن فوزان الفوزان',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org)',
    notes: 'مصدر أرشيفي موثق (86 صفحة).'
  },
  'book-56': {
    bookId: 'book-56',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: '20260216_20260216_1237',
    verifiedArchiveTitle: 'فتح الولي الحميد في شرح كتاب الدر النضيد في إخلاص كلمة التوحيد — صالح الفوزان',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org)',
    notes: 'مصدر أرشيفي موثق (288 صفحة).'
  },
  'book-58': {
    bookId: 'book-58',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: '1_20260213_20260213_1922',
    verifiedArchiveTitle: 'تعليقات على كتاب الفرقان لابن تيمية لصالح الفوزان',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org)',
    notes: 'مصدر أرشيفي متاح (295 صفحة).'
  },
  'book-59': {
    bookId: 'book-59',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: 'ftawa-alfwzan-sfarenia',
    verifiedArchiveTitle: 'مستخرجات وفتاوى شرح العقيدة السفارينية',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org) / الوقفية',
    notes: 'مصدر أرشيفي موثق (88 صفحة).'
  },
  'book-60': {
    bookId: 'book-60',
    sourceStatus: 'archive_pdf_verified',
    verifiedArchiveId: 'alfirdwsiy2018_gmail_1987_201809',
    verifiedArchiveTitle: 'دروس من القرآن الكريم — الشيخ صالح الفوزان',
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org)',
    notes: 'مصدر أرشيفي موثق (168 صفحة).'
  }
};

/**
 * Verified Archive.org audio series sources for all 12 audio series.
 */
export const AUDIO_SERIES_SOURCE_AUDIT: Record<string, AudioSeriesSourceMetadata> = {
  'audio-tawheed': {
    seriesId: 'audio-tawheed',
    requiredLessonsCount: 64,
    verifiedArchiveId: '2-91_20260619',
    verifiedArchiveTitle: 'شرح كتاب التوحيد - حلقات إذاعية - صالح الفوزان (91 ملفاً)',
    verifiedArchiveFileCount: 91,
    secondaryArchiveId: '058_20241110',
    secondaryArchiveNote: 'يتوفر أيضاً شرح المسجد المطول 43 درساً (058_20241110)',
    corsDirectImportSupported: true,
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org) / شبكة الآجري'
  },
  'audio-wasitiyyah': {
    seriesId: 'audio-wasitiyyah',
    requiredLessonsCount: 34,
    verifiedArchiveId: '01_20220704',
    verifiedArchiveTitle: 'شرح العقيدة الواسطية الكامل — الشيخ صالح الفوزان (36 درساً)',
    verifiedArchiveFileCount: 36,
    secondaryArchiveId: 'islami-689_202507',
    secondaryArchiveNote: 'تتوفر نسخة ثانية من 30 درساً (islami-689_202507)',
    corsDirectImportSupported: true,
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org) / شبكة الآجري'
  },
  'audio-zad': {
    seriesId: 'audio-zad',
    requiredLessonsCount: 142,
    verifiedArchiveId: '004.-4',
    verifiedArchiveTitle: 'برنامج شرح كتاب زاد المستقنع الكامل — معالي الشيخ صالح الفوزان (194 حلقة)',
    verifiedArchiveFileCount: 194,
    secondaryArchiveId: '109_20211014_202110',
    secondaryArchiveNote: 'تتوفر سلسلة الدروس 141 ملفاً (109_20211014_202110)',
    corsDirectImportSupported: true,
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org) / شبكة الآجري'
  },
  'audio-bulugh': {
    seriesId: 'audio-bulugh',
    requiredLessonsCount: 120,
    verifiedArchiveId: '103_20220706',
    verifiedArchiveTitle: 'شرح بلوغ المرام الكامل — الشيخ صالح الفوزان (175 درساً)',
    verifiedArchiveFileCount: 175,
    secondaryArchiveId: 'sharh-bulugh-maram-fawzan',
    secondaryArchiveNote: 'يتوفر أيضاً شرح مختار 91 درساً (sharh-bulugh-maram-fawzan)',
    corsDirectImportSupported: true,
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org) — مكتمل 100%'
  },
  'audio-barbahari': {
    seriesId: 'audio-barbahari',
    requiredLessonsCount: 48,
    verifiedArchiveId: 'Assuna-Fawzan',
    verifiedArchiveTitle: 'شرح السنة للإمام البربهاري (25 شريطاً + 23 درساً مؤرخاً)',
    verifiedArchiveFileCount: 48,
    secondaryArchiveId: 'sunna-albarbahari',
    secondaryArchiveNote: 'السلسلة الثانية المؤرخة 23 درساً في sunna-albarbahari (الإجمالي 48)',
    corsDirectImportSupported: true,
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org) / شبكة الآجري'
  },
  'audio-usool3': {
    seriesId: 'audio-usool3',
    requiredLessonsCount: 18,
    verifiedArchiveId: '003_20211017_20211017_1639',
    verifiedArchiveTitle: 'شرح ثلاثة الأصول (10) + القواعد الأربع (5) + نسخة ثانية (6)',
    verifiedArchiveFileCount: 21,
    secondaryArchiveId: '003_20210819_20210819_2211',
    extraArchiveIds: ['4-._20260814'],
    secondaryArchiveNote: 'شرح القواعد الأربع في 003_20210819_20210819_2211 و 4-._20260814 (الإجمالي 21 ملفاً)',
    corsDirectImportSupported: true,
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org)'
  },
  'audio-tahawiyyah': {
    seriesId: 'audio-tahawiyyah',
    requiredLessonsCount: 38,
    verifiedArchiveId: 'Ta3liq_Tahawiya',
    verifiedArchiveTitle: 'تعليقات على شرح العقيدة الطحاوية - الشيخ صالح الفوزان (38 درساً طويلاً كاملاً)',
    verifiedArchiveFileCount: 38,
    corsDirectImportSupported: true,
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org)'
  },
  'audio-noor': {
    seriesId: 'audio-noor',
    requiredLessonsCount: 320,
    verifiedArchiveId: '063_20220117',
    verifiedArchiveTitle: 'فتاوى نور على الدرب سماحة الشيخ العلامة صالح الفوزان (877 حلقة)',
    verifiedArchiveFileCount: 877,
    corsDirectImportSupported: true,
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org) / إذاعة القرآن الكريم'
  },
  'audio-nuniyyah': {
    seriesId: 'audio-nuniyyah',
    requiredLessonsCount: 64,
    verifiedArchiveId: '001_20200218_202002',
    verifiedArchiveTitle: 'شرح كتاب الكافية الشافية (القصيدة النونية) — 64 شريطاً كاملاً',
    verifiedArchiveFileCount: 64,
    secondaryArchiveId: 'shr7_noniyat_ibn_alqayim--Saleh_Al-Fawzan___uploaded_by_Abu-Ahmad-S-A',
    secondaryArchiveNote: 'النسخة المرقمة 001..064 في مجموعة أبو أحمد',
    corsDirectImportSupported: true,
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org)'
  },
  'audio-kashf': {
    seriesId: 'audio-kashf',
    requiredLessonsCount: 22,
    verifiedArchiveId: 'sharh-kashf-shubuhat-fawzan',
    verifiedArchiveTitle: 'شرح كشف الشبهات (14 درساً) + شرح نواقض الإسلام (13 درساً)',
    verifiedArchiveFileCount: 27,
    secondaryArchiveId: '005_20210823',
    secondaryArchiveNote: 'شرح نواقض الإسلام 13 درساً في مجموعة 005_20210823',
    corsDirectImportSupported: true,
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org)'
  },
  'audio-luma': {
    seriesId: 'audio-luma',
    requiredLessonsCount: 12,
    verifiedArchiveId: 'salahfowzan',
    verifiedArchiveTitle: 'شرح لمعة الاعتقاد — 12 شريطاً مطولاً كاملاً (وجهان: قرابة 18 ساعة)',
    verifiedArchiveFileCount: 12,
    secondaryArchiveId: 'fawzan-audio-cassette-lama-eateqad',
    secondaryArchiveNote: 'يتوفر أيضاً تسجيل 07_20200219 (12 درساً)',
    corsDirectImportSupported: true,
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org)'
  },
  'audio-manhaj': {
    seriesId: 'audio-manhaj',
    requiredLessonsCount: 30,
    verifiedArchiveId: '01_20220803_20220803',
    verifiedArchiveTitle: 'شرح أحاديث الفتن (18) + أصول عقيدة أهل السنة (14) + محاضرات (2)',
    verifiedArchiveFileCount: 34,
    secondaryArchiveId: 'osool_aqida_sunnah_jma3a',
    extraArchiveIds: ['elouikaia-min-fitan', '20220503_20220503_'],
    secondaryArchiveNote: 'يشمل 14 درساً في أصول السنة و elouikaia-min-fitan و 20220503_20220503_',
    corsDirectImportSupported: true,
    recommendedOrigin: 'أرشيف الإنترنت (Archive.org) / أرشيف موقع الشيخ'
  }
};

export interface ContentReadinessReport {
  generatedAt: string;
  books: {
    totalCataloged: number;
    totalVolumesCount: number;
    totalNominalPages: number;
    bundledTextBooksCount: number;
    bundledTextVolumesCount: number;
    scannedPdfOnlyBooksCount: number;
    importedInLocalDbCount: number;
    verifiedArchiveSourceCount: number;
    excludedUnverifiedCount: number;
  };
  audios: {
    totalSeriesCount: number;
    totalRequiredLessonsCount: number;
    catalogedLessonSlotsCount: number;
    verifiedArchiveAvailableCount: number;
    remainingExternalGapCount: number;
    importedInLocalDbCount: number;
  };
}

export function buildContentReadinessReport(
  books: BookItem[],
  seriesList: AudioSeries[],
  importedBookIds: Set<string>,
  importedAudioKeys: Set<string>
): ContentReadinessReport {
  let verifiedArchiveSourceCount = 0;
  let totalNominalPages = 0;
  let totalVolumesCount = 0;
  let bundledTextBooksCount = 0;
  let bundledTextVolumesCount = 0;
  let scannedPdfOnlyBooksCount = 0;

  for (const b of books) {
    totalNominalPages += b.pages;
    const vols = b.volumesList.length > 0 ? b.volumesList.length : 1;
    totalVolumesCount += vols;
    if (b.hasTextCorpus) {
      bundledTextBooksCount++;
      bundledTextVolumesCount += b.volumesList.filter((v) => v.hasTextCorpus).length || 1;
    } else {
      scannedPdfOnlyBooksCount++;
    }
    const audit = BOOK_SOURCE_AUDIT[b.id];
    if (audit?.sourceStatus === 'archive_pdf_verified') {
      verifiedArchiveSourceCount++;
    }
  }

  let totalRequiredLessonsCount = 0;
  let catalogedLessonSlotsCount = 0;
  let verifiedArchiveAvailableCount = 0;
  let remainingExternalGapCount = 0;

  for (const s of seriesList) {
    catalogedLessonSlotsCount += s.lessons.length;
    const audit = AUDIO_SERIES_SOURCE_AUDIT[s.id];
    const req = audit?.requiredLessonsCount ?? s.lessonsCount;
    const avail = audit?.verifiedArchiveFileCount ?? 0;
    totalRequiredLessonsCount += req;
    verifiedArchiveAvailableCount += avail;
    remainingExternalGapCount += Math.max(0, req - avail);
  }

  return {
    generatedAt: new Date().toISOString(),
    books: {
      totalCataloged: books.length,
      totalVolumesCount,
      totalNominalPages,
      bundledTextBooksCount,
      bundledTextVolumesCount,
      scannedPdfOnlyBooksCount,
      importedInLocalDbCount: importedBookIds.size,
      verifiedArchiveSourceCount,
      excludedUnverifiedCount: Object.keys(EXCLUDED_BOOK_SOURCE_AUDIT).length
    },
    audios: {
      totalSeriesCount: seriesList.length,
      totalRequiredLessonsCount,
      catalogedLessonSlotsCount,
      verifiedArchiveAvailableCount,
      remainingExternalGapCount,
      importedInLocalDbCount: importedAudioKeys.size
    }
  };
}
