export type SectionId =
  | 'tree'
  | 'biography'
  | 'articles'
  | 'fatwas'
  | 'audios'
  | 'rulings'
  | 'mutun'
  | 'library';

export type BottomTabId = 'home' | 'library' | 'tree' | 'audios';

export type AppView =
  | 'home'
  | SectionId
  | 'gallery'
  | 'tts-reader'
  | 'notebook'
  | 'settings'
  | 'about-app'
  | 'about-dev'
  | 'database'
  | 'owner-portal';

export interface ParsedBookPage {
  page: number;
  title?: string;
  text: string;
}

export interface BookTocItem {
  title: string;
  page: number;
}

export interface BookVolumeMeta {
  volumeNumber: number;
  title: string;
  corpusFileName?: string;
  archiveItemId: string;
  pdfUrl: string;
  pdfName: string;
  pdfSizeBytes: number;
  hasTextCorpus: boolean;
  hasTextLayer: boolean;
  textExtractionMethod?: 'pdf_text' | 'djvu_xml_ocr' | 'djvu_txt_ocr';
  pagesCount: number;
  tocCount: number;
  compressedBytes: number;
  sha256?: string;
}

export interface LocalBookRecord {
  bookId: string; // Primary volume key: book-XX for vol 1, book-XX-vN for vol N >= 2
  parentBookId?: string;
  volumeNumber?: number;
  bookTitle: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  blob: Blob;
  sourceType: 'seeded' | 'imported';
  sourceLabel: string;
  parsedPages?: ParsedBookPage[];
  toc?: BookTocItem[];
  sha256?: string;
  archiveItemId?: string;
  textExtractionMethod?: 'pdf_text' | 'djvu_xml_ocr' | 'djvu_txt_ocr' | 'json' | 'txt';
  importedAt: string;
}

export interface BookBookmarkItem {
  id: string;
  bookId: string;
  volumeNumber: number;
  pageNumber: number;
  pageIdx: number;
  label: string;
  excerpt: string;
  createdAt: string;
}

export interface ReaderProgressItem {
  bookId: string;
  volumeNumber: number;
  pageNumber: number;
  pageIdx: number;
  updatedAt: string;
}

export interface DownloadProgressState {
  targetKey: string;
  status: 'downloading' | 'paused' | 'error' | 'done';
  loadedBytes: number;
  totalBytes: number;
  percent: number;
  errorMessage?: string;
}

export interface LocalAudioRecord {
  lessonKey: string; // `${seriesId}::${lessonId}`
  seriesId: string;
  lessonId: string;
  seriesTitle: string;
  lessonTitle: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  blob: Blob;
  sourceType: 'seeded' | 'imported';
  sourceLabel: string;
  sha256?: string;
  verifiedAudioDurationSec?: number;
  archiveItemId?: string;
  importedAt: string;
}

export type FontFamilyOption = 'cairo' | 'amiri' | 'tajawal' | 'noto';
export type ThemeMode = 'dark' | 'light';
export type LineSpacingOption = 'compact' | 'normal' | 'relaxed' | 'loose';

export interface AppSettings {
  fontFamily: FontFamilyOption;
  themeMode: ThemeMode;
  lineSpacing: LineSpacingOption;
}

export type NoteCategory =
  | 'الكل'
  | 'فائدة علمية'
  | 'تلخيص درس'
  | 'مسألة فقهية'
  | 'ملاحظة عامة';

export interface NoteItem {
  id: string;
  title: string;
  category: Exclude<NoteCategory, 'الكل'>;
  content: string;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export type BenefitCategory =
  | 'الكل'
  | 'المنهج والسنة'
  | 'العقيدة والتوحيد'
  | 'الفقه والعبادات'
  | 'الآداب والأخلاق';

export type BookCategory =
  | 'الكل'
  | 'العقيدة والتوحيد'
  | 'الفقه وأحكامه'
  | 'شروح المتون'
  | 'المنهج والردود'
  | 'الفتاوى والرسائل'
  | 'الخطب والمواعظ'
  | 'التفسير وعلوم القرآن';

export interface WheelSection {
  id: SectionId;
  title: string;
  shortLabel: string;
  shortTitle?: string;
  description: string;
  angleDeg: number;
  countLabel: string;
}

export interface BookItem {
  id: string;
  title: string;
  author: string;
  category: Exclude<BookCategory, 'الكل'>;
  volumes: string;
  pages: number;
  archiveItemId: string;
  hasTextCorpus: boolean;
  hasTextLayer: boolean;
  volumesList: BookVolumeMeta[];
  description: string;
  keyTopics: string[];
  excerpt: string;
}

export interface AudioLesson {
  id: string;
  number: number;
  title: string;
  duration: string;
  durationSec: number;
  summary: string;
  transcriptExcerpt: string;
}

export interface AudioSeries {
  id: string;
  title: string;
  category: string;
  lessonsCount: number;
  totalDuration: string;
  description: string;
  lessons: AudioLesson[];
}

export interface BenefitItem {
  id: number;
  category: Exclude<BenefitCategory, 'الكل'>;
  quote: string;
  explanation: string;
  source: string;
  searchTopic: string;
}

export interface FatwaItem {
  id: string;
  category: string;
  question: string;
  answer: string;
  source: string;
}

export interface MutunItem {
  id: string;
  matnTitle: string;
  originalAuthor: string;
  sharhTitle: string;
  category: string;
  chaptersCount: number;
  description: string;
  sampleNote: string;
}

export interface RulingItem {
  id: string;
  topic: string;
  category: string;
  ruling: string;
  evidence: string;
  source: string;
}

export interface ArticleItem {
  id: string;
  title: string;
  category: string;
  summary: string;
  content: string;
  source: string;
}

export interface TreeBranch {
  id: string;
  title: string;
  subtitle: string;
  count: number;
  items: {
    name: string;
    detail: string;
    targetBookId?: string;
  }[];
}

export interface FavoriteItem {
  id: string;
  type: 'benefit' | 'book' | 'fatwa' | 'audio';
  title: string;
  subtitle: string;
  savedAt: string;
}
