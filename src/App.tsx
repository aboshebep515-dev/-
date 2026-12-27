import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { HeartHandshake } from 'lucide-react';
import { AboutAppView, AboutDeveloperView } from './components/AboutSectionsView';
import { AudioSeriesView } from './components/AudioSeriesView';
import { BooksView } from './components/BooksView';
import { BottomNav } from './components/BottomNav';
import { CircularHomeNav } from './components/CircularHomeNav';
import { GlobalSearch } from './components/GlobalSearch';
import { GoldenTreeView } from './components/GoldenTreeView';
import { ImageGalleryView } from './components/ImageGalleryView';
import { LocalDatabaseView } from './components/LocalDatabaseView';
import { NotebookView } from './components/NotebookView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PearlsCard } from './components/PearlsCard';
import { SectionDetailsView } from './components/SectionDetailsView';
import { SettingsView } from './components/SettingsView';
import { TopBar } from './components/TopBar';
import { TtsBookReaderView } from './components/TtsBookReaderView';
import { BookReaderModal, UtilityModal } from './components/UtilityModals';
import {
  ensureArchiveSeeded,
  getAllAudiosFromDb,
  getAllBooksFromDb,
  parseBookVolumeKey
} from './utils/localArchiveDb';
import {
  hydrateBooksCorpusToDb,
  isImportedPdfRecord
} from './utils/remoteArchiveImport';
import { FAWZAN_AUDIO_SERIES } from './data/audios';
import { FAWZAN_BENEFITS } from './data/benefits';
import { FAWZAN_BOOKS } from './data/books';
import {
  FAWZAN_ARTICLES,
  FAWZAN_FATWAS,
  FAWZAN_MUTUN,
  FAWZAN_RULINGS,
  WHEEL_SECTIONS
} from './data/sections';
import {
  AppSettings,
  AppView,
  AudioSeries,
  BenefitItem,
  BookItem,
  BottomTabId,
  FatwaItem,
  FavoriteItem,
  NoteItem,
  SectionId
} from './types/heritage';

const FAVORITES_STORAGE_KEY = 'fawzan_heritage_favorites_v1';
const LAST_BOOK_STORAGE_KEY = 'fawzan_heritage_last_book_v1';
const SOUND_ENABLED_STORAGE_KEY = 'fawzan_heritage_sound_v1';
const SETTINGS_STORAGE_KEY = 'fawzan_heritage_settings_v1';
const NOTES_STORAGE_KEY = 'fawzan_heritage_notes_v1';

const DEFAULT_SETTINGS: AppSettings = {
  fontFamily: 'cairo',
  themeMode: 'dark',
  lineSpacing: 'normal'
};

const OwnerPortalView = lazy(() =>
  import('./components/OwnerPortalView').then((m) => ({ default: m.OwnerPortalView }))
);

function isOwnerPortalUrl(): boolean {
  if (typeof window === 'undefined') return false;
  const p = window.location.pathname.replace(/\/+$/, '');
  const h = window.location.hash.replace(/\/+$/, '');
  return p === '/owner-portal' || h === '#/owner-portal';
}

export default function App() {
  const [selectedWheelSection, setSelectedWheelSection] = useState<SectionId>('tree');
  const [viewHistory, setViewHistory] = useState<AppView[]>(() => [
    isOwnerPortalUrl() ? 'owner-portal' : 'home'
  ]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [readingBook, setReadingBook] = useState<BookItem | null>(null);
  const [readingVolume, setReadingVolume] = useState<number>(1);
  const [selectedAudioSeries, setSelectedAudioSeries] = useState<AudioSeries | null>(null);
  const [utilityModal, setUtilityModal] = useState<'favorites' | 'install' | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [importedBookIds, setImportedBookIds] = useState<Set<string>>(new Set());
  const [importedPdfBookIds, setImportedPdfBookIds] = useState<Set<string>>(new Set());
  const [importedBookPagesMap, setImportedBookPagesMap] = useState<Record<string, number>>({});
  const [importedVolumeKeys, setImportedVolumeKeys] = useState<Set<string>>(new Set());
  const [importedPdfVolumeKeys, setImportedPdfVolumeKeys] = useState<Set<string>>(new Set());
  const [importedVolumePagesMap, setImportedVolumePagesMap] = useState<Record<string, number>>({});
  const [importedAudioKeys, setImportedAudioKeys] = useState<Set<string>>(new Set());
  const hydrationStartedRef = useRef(false);

  const activeView: AppView = viewHistory[viewHistory.length - 1] || 'home';

  const refreshArchiveIndexes = async () => {
    try {
      await ensureArchiveSeeded(FAWZAN_BOOKS, FAWZAN_AUDIO_SERIES);
      const [booksInDb, audiosInDb] = await Promise.all([
        getAllBooksFromDb(),
        getAllAudiosFromDb()
      ]);
      const pagesMap: Record<string, number> = {};
      const volumePagesMap: Record<string, number> = {};
      const bookIdsSet = new Set<string>();
      const pdfBookIdsSet = new Set<string>();
      const volKeysSet = new Set<string>();
      const pdfVolKeysSet = new Set<string>();

      for (const b of booksInDb) {
        if (b.sourceType !== 'imported') continue;
        const parentId = b.parentBookId || parseBookVolumeKey(b.bookId).bookId;
        const pageLen = b.parsedPages?.length || 0;
        volKeysSet.add(b.bookId);
        volumePagesMap[b.bookId] = pageLen;
        bookIdsSet.add(parentId);
        pagesMap[parentId] = (pagesMap[parentId] || 0) + pageLen;
        if (isImportedPdfRecord(b)) {
          pdfVolKeysSet.add(b.bookId);
          pdfBookIdsSet.add(parentId);
        }
      }

      setImportedBookIds(bookIdsSet);
      setImportedPdfBookIds(pdfBookIdsSet);
      setImportedBookPagesMap(pagesMap);
      setImportedVolumeKeys(volKeysSet);
      setImportedPdfVolumeKeys(pdfVolKeysSet);
      setImportedVolumePagesMap(volumePagesMap);
      setImportedAudioKeys(
        new Set(audiosInDb.filter((a) => a.sourceType === 'imported').map((a) => a.lessonKey))
      );
    } catch {
      // IndexedDB unavailable in restricted mode; fallbacks remain active
    }
  };

  useEffect(() => {
    refreshArchiveIndexes().then(() => {
      if (hydrationStartedRef.current) return;
      hydrationStartedRef.current = true;
      hydrateBooksCorpusToDb(FAWZAN_BOOKS, (hydratedCount) => {
        if (hydratedCount % 5 === 0) {
          void refreshArchiveIndexes();
        }
      })
        .then((res) => {
          if (res.hydratedCount > 0) {
            void refreshArchiveIndexes();
          }
        })
        .catch(() => {
          // ignore background hydration failures silently
        });
    });
  }, []);

  useEffect(() => {
    const syncPortalRoute = () => {
      if (isOwnerPortalUrl()) {
        setViewHistory((prev) =>
          prev[prev.length - 1] === 'owner-portal' ? prev : [...prev, 'owner-portal']
        );
      }
    };
    const handleKeyShortcut = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.altKey) && e.shiftKey && e.key.toLowerCase() === 'o') {
        e.preventDefault();
        window.history.pushState(null, '', '/owner-portal');
        setViewHistory((prev) =>
          prev[prev.length - 1] === 'owner-portal' ? prev : [...prev, 'owner-portal']
        );
      }
    };

    window.addEventListener('popstate', syncPortalRoute);
    window.addEventListener('hashchange', syncPortalRoute);
    window.addEventListener('keydown', handleKeyShortcut);
    return () => {
      window.removeEventListener('popstate', syncPortalRoute);
      window.removeEventListener('hashchange', syncPortalRoute);
      window.removeEventListener('keydown', handleKeyShortcut);
    };
  }, []);

  const [settings, setSettings] = useState<AppSettings>(() => {
    try {
      const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
      return raw ? { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<AppSettings>) } : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });

  const [notes, setNotes] = useState<NoteItem[]>(() => {
    try {
      const raw = localStorage.getItem(NOTES_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as NoteItem[]) : [];
    } catch {
      return [];
    }
  });

  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(SOUND_ENABLED_STORAGE_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const [favorites, setFavorites] = useState<FavoriteItem[]>(() => {
    try {
      const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as FavoriteItem[]) : [];
    } catch {
      return [];
    }
  });

  const [lastReadBookId, setLastReadBookId] = useState<string>(() => {
    try {
      return localStorage.getItem(LAST_BOOK_STORAGE_KEY) || FAWZAN_BOOKS[0].id;
    } catch {
      return FAWZAN_BOOKS[0].id;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = settings.themeMode;
    root.dataset.font = settings.fontFamily;
    root.dataset.lineSpacing = settings.lineSpacing;
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      showToast('تعذر حفظ الإعدادات على الجهاز؛ قد تكون مساحة التخزين ممتلئة.');
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(notes));
    } catch {
      showToast('تعذر حفظ الملاحظات على الجهاز؛ صدّر نسخة احتياطية وراجع مساحة التخزين.');
    }
  }, [notes]);

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites));
    } catch {
      showToast('تعذر حفظ المفضلة على الجهاز؛ قد تكون مساحة التخزين ممتلئة.');
    }
  }, [favorites]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 2600);
  };

  const handleUpdateSettings = (patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const handleResetSettings = () => {
    setSettings(DEFAULT_SETTINGS);
    showToast('تمت استعادة الإعدادات الافتراضية');
  };

  const handleAddNote = (noteInput: Omit<NoteItem, 'id' | 'createdAt' | 'updatedAt'>) => {
    const now = new Date().toISOString();
    const newNote: NoteItem = {
      ...noteInput,
      id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: now,
      updatedAt: now
    };
    setNotes((prev) => [newNote, ...prev]);
  };

  const handleUpdateNote = (id: string, patch: Partial<Omit<NoteItem, 'id' | 'createdAt'>>) => {
    setNotes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: new Date().toISOString() } : n))
    );
  };

  const handleDeleteNote = (id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
  };

  const handleAddBookExcerptToNotebook = (book: BookItem, customContent?: string) => {
    handleAddNote({
      title: `فائدة من: ${book.title}`,
      category: 'فائدة علمية',
      content:
        customContent ||
        `${book.excerpt}\n\n— التصنيف: ${book.category}`,
      pinned: false
    });
    showToast('تمت إضافة الفائدة إلى دفتر الملاحظات');
  };

  const handleToggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SOUND_ENABLED_STORAGE_KEY, String(next));
      } catch {
        // ignore
      }
      showToast(next ? 'تم تفعيل صوت تكة القرص' : 'تم كتم صوت القرص');
      return next;
    });
  };

  const handleCopyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast('تم النسخ بنجاح');
    } catch {
      showToast('تعذر النسخ التلقائي');
    }
  };

  const handleShareItem = async (title: string, text: string) => {
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url: window.location.href });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    await handleCopyText(`${title}\n\n${text}\n${window.location.href}`);
  };

  const toggleFavorite = (item: FavoriteItem) => {
    setFavorites((prev) => {
      const exists = prev.some((f) => f.id === item.id);
      if (exists) {
        showToast('تمت الإزالة من المفضلة');
        return prev.filter((f) => f.id !== item.id);
      }
      showToast('تم الحفظ في المفضلة');
      return [item, ...prev];
    });
  };

  const handleToggleSaveBenefit = (benefit: BenefitItem) => {
    toggleFavorite({
      id: `benefit-${benefit.id}`,
      type: 'benefit',
      title: benefit.quote,
      subtitle: `${benefit.category} · ${benefit.source}`,
      savedAt: new Date().toISOString()
    });
  };

  const handleToggleSaveBook = (book: BookItem) => {
    toggleFavorite({
      id: `book-${book.id}`,
      type: 'book',
      title: book.title,
      subtitle: `${book.category} · ${book.volumes}`,
      savedAt: new Date().toISOString()
    });
  };

  const handleToggleSaveFatwa = (fatwa: FatwaItem) => {
    toggleFavorite({
      id: `fatwa-${fatwa.id}`,
      type: 'fatwa',
      title: fatwa.question,
      subtitle: fatwa.source,
      savedAt: new Date().toISOString()
    });
  };

  const handleToggleSaveAudio = (series: AudioSeries) => {
    toggleFavorite({
      id: `audio-${series.id}`,
      type: 'audio',
      title: series.title,
      subtitle: `${series.lessonsCount} درساً · ${series.totalDuration}`,
      savedAt: new Date().toISOString()
    });
  };

  const handleOpenBook = (book: BookItem, volumeNumber?: number) => {
    let targetVol = volumeNumber && volumeNumber >= 1 ? volumeNumber : 1;
    if (!volumeNumber) {
      try {
        const rawProgress = localStorage.getItem('fawzan_reader_progress_v1');
        if (rawProgress) {
          const parsed = JSON.parse(rawProgress) as Record<string, { volumeNumber?: number }>;
          const savedVol = parsed[book.id]?.volumeNumber;
          if (savedVol && savedVol >= 1) {
            targetVol = savedVol;
          }
        }
      } catch {
        // fallback vol 1
      }
    }
    setReadingVolume(targetVol);
    setReadingBook(book);
    setLastReadBookId(book.id);
    try {
      localStorage.setItem(LAST_BOOK_STORAGE_KEY, book.id);
    } catch {
      // ignore
    }
  };

  const handleOpenLastRead = () => {
    const found = FAWZAN_BOOKS.find((b) => b.id === lastReadBookId) || FAWZAN_BOOKS[0];
    handleOpenBook(found);
  };

  const isWheelSection = (view: AppView): view is SectionId =>
    WHEEL_SECTIONS.some((s) => s.id === view);

  const navigateTo = (nextView: AppView) => {
    setViewHistory((prev) => {
      const current = prev[prev.length - 1];
      if (current === nextView) return prev;
      return [...prev, nextView];
    });
    if (isWheelSection(nextView)) {
      setSelectedWheelSection(nextView);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGoBackOneStep = () => {
    if (readingBook) {
      setReadingBook(null);
      return;
    }
    if (utilityModal) {
      setUtilityModal(null);
      return;
    }
    if (viewHistory.length > 1) {
      setViewHistory((prev) => {
        const current = prev[prev.length - 1];
        if (current === 'owner-portal' && typeof window !== 'undefined' && isOwnerPortalUrl()) {
          window.history.pushState(null, '', '/');
        }
        const nextStack = prev.slice(0, -1);
        const prevView = nextStack[nextStack.length - 1] || 'home';
        if (isWheelSection(prevView)) {
          setSelectedWheelSection(prevView);
        }
        return nextStack;
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (activeView === 'owner-portal') {
      if (typeof window !== 'undefined' && isOwnerPortalUrl()) {
        window.history.pushState(null, '', '/');
      }
      setViewHistory(['home']);
      return;
    }
    if (searchQuery.trim()) {
      setSearchQuery('');
    }
  };

  const handleBottomTabSelect = (tab: BottomTabId) => {
    if (tab === 'home') {
      setViewHistory(['home']);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    navigateTo(tab);
  };

  const scrollToGlobalSearch = (prefill?: string) => {
    if (prefill) setSearchQuery(prefill);
    setViewHistory(['home']);
    window.setTimeout(() => {
      document.getElementById('global-search-section')?.scrollIntoView({ behavior: 'smooth' });
    }, 80);
  };

  const openSectionView = (sectionId: SectionId) => {
    navigateTo(sectionId);
  };

  const activeBottomTab: BottomTabId =
    activeView === 'library'
      ? 'library'
      : activeView === 'tree'
        ? 'tree'
        : activeView === 'audios'
          ? 'audios'
          : 'home';

  const savedIds = favorites.map((f) => f.id);
  const canGoBack = Boolean(
    readingBook || utilityModal || viewHistory.length > 1 || searchQuery.trim().length > 0
  );

  return (
    <div className="min-h-screen flex flex-col pb-20">
      <TopBar
        canGoBack={canGoBack}
        soundEnabled={soundEnabled}
        onGoBack={handleGoBackOneStep}
        onToggleSound={handleToggleSound}
        onGoHome={() => {
          if (typeof window !== 'undefined' && isOwnerPortalUrl()) {
            window.history.pushState(null, '', '/');
          }
          setViewHistory(['home']);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenSettings={() => navigateTo('settings')}
        onCopyAppLink={() => handleCopyText(window.location.href)}
        onOpenInstallInfo={() => setUtilityModal('install')}
        onNotify={showToast}
      />

      <main className="flex-1 w-full max-w-5xl mx-auto px-3.5 sm:px-6 pt-5 pb-10">
        {activeView === 'home' && (
          <div className="space-y-8">
            <CircularHomeNav
              sections={WHEEL_SECTIONS}
              selectedId={selectedWheelSection}
              booksCount={FAWZAN_BOOKS.length}
              notesCount={notes.length}
              favoritesCount={favorites.length}
              soundEnabled={soundEnabled}
              onSelect={(id) => setSelectedWheelSection(id)}
              onOpenSection={openSectionView}
              onNavigateView={navigateTo}
              onOpenFavorites={() => setUtilityModal('favorites')}
              onOpenLastRead={handleOpenLastRead}
              onCenterSearchClick={() => scrollToGlobalSearch()}
              onScrollToPearls={() => {
                document.getElementById('pearls-section')?.scrollIntoView({ behavior: 'smooth' });
              }}
            />

            {/* 36 Pearls & Benefits Card */}
            <div id="pearls-section">
              <PearlsCard
                benefits={FAWZAN_BENEFITS}
                savedIds={savedIds}
                onToggleSave={handleToggleSaveBenefit}
                onCopyText={handleCopyText}
                onShareItem={handleShareItem}
                onSearchTopic={(topic) => scrollToGlobalSearch(topic)}
              />
            </div>

            {/* Global Search Section */}
            <GlobalSearch
              query={searchQuery}
              onQueryChange={setSearchQuery}
              books={FAWZAN_BOOKS}
              audios={FAWZAN_AUDIO_SERIES}
              benefits={FAWZAN_BENEFITS}
              fatwas={FAWZAN_FATWAS}
              mutun={FAWZAN_MUTUN}
              rulings={FAWZAN_RULINGS}
              articles={FAWZAN_ARTICLES}
              onOpenSection={openSectionView}
              onOpenBook={handleOpenBook}
              onOpenAudio={(series) => {
                setSelectedAudioSeries(series);
                navigateTo('audios');
              }}
            />

            {/* Bottom Charity Footer */}
            <footer className="pt-2 pb-4">
              <div className="emerald-card rounded-2xl px-4 py-3.5 flex items-center justify-center gap-3 text-center">
                <HeartHandshake className="w-5 h-5 text-[#FACC15] shrink-0" />
                <p className="font-amiri text-sm sm:text-base font-bold text-[#FDF6E9]">
                  أسألكم الدعاء لوالدي بالرحمة والمغفرة فهذا التطبيق صدقة عليه
                </p>
              </div>
            </footer>
          </div>
        )}

        {activeView === 'library' && (
          <BooksView
            books={FAWZAN_BOOKS}
            savedIds={savedIds}
            importedBookIds={importedBookIds}
            importedPdfBookIds={importedPdfBookIds}
            importedBookPagesMap={importedBookPagesMap}
            importedVolumeKeys={importedVolumeKeys}
            importedPdfVolumeKeys={importedPdfVolumeKeys}
            importedVolumePagesMap={importedVolumePagesMap}
            onOpenBook={handleOpenBook}
            onToggleSaveBook={handleToggleSaveBook}
            onOpenDatabase={() => navigateTo('database')}
            onOpenTtsReader={() => navigateTo('tts-reader')}
            onDatabaseChanged={refreshArchiveIndexes}
            onNotify={showToast}
            onBackHome={handleGoBackOneStep}
          />
        )}

        {activeView === 'tree' && (
          <GoldenTreeView
            books={FAWZAN_BOOKS}
            soundEnabled={soundEnabled}
            onOpenBook={handleOpenBook}
            onNotify={showToast}
            onBackHome={handleGoBackOneStep}
          />
        )}

        {activeView === 'audios' && (
          <AudioSeriesView
            seriesList={FAWZAN_AUDIO_SERIES}
            initialSeries={selectedAudioSeries}
            savedIds={savedIds}
            importedAudioKeys={importedAudioKeys}
            onToggleSaveSeries={handleToggleSaveAudio}
            onOpenDatabase={() => navigateTo('database')}
            onDatabaseChanged={refreshArchiveIndexes}
            onNotify={showToast}
            onBackHome={handleGoBackOneStep}
          />
        )}

        {activeView === 'gallery' && (
          <ImageGalleryView
            benefits={FAWZAN_BENEFITS}
            onCopyText={handleCopyText}
            onShareItem={handleShareItem}
            onNotify={showToast}
            onBackHome={handleGoBackOneStep}
          />
        )}

        {activeView === 'tts-reader' && (
          <TtsBookReaderView
            books={FAWZAN_BOOKS}
            onNotify={showToast}
            onBackHome={handleGoBackOneStep}
          />
        )}

        {activeView === 'database' && (
          <LocalDatabaseView
            books={FAWZAN_BOOKS}
            seriesList={FAWZAN_AUDIO_SERIES}
            onDatabaseChanged={refreshArchiveIndexes}
            onNotify={showToast}
            onBackHome={handleGoBackOneStep}
          />
        )}

        {activeView === 'notebook' && (
          <NotebookView
            notes={notes}
            onAddNote={handleAddNote}
            onUpdateNote={handleUpdateNote}
            onDeleteNote={handleDeleteNote}
            onCopyText={handleCopyText}
            onNotify={showToast}
            onBackHome={handleGoBackOneStep}
          />
        )}

        {activeView === 'settings' && (
          <SettingsView
            settings={settings}
            soundEnabled={soundEnabled}
            onUpdateSettings={handleUpdateSettings}
            onResetSettings={handleResetSettings}
            onToggleSound={handleToggleSound}
            onBackHome={handleGoBackOneStep}
          />
        )}

        {activeView === 'about-app' && <AboutAppView onBackHome={handleGoBackOneStep} />}

        {activeView === 'about-dev' && <AboutDeveloperView onBackHome={handleGoBackOneStep} />}

        {activeView === 'owner-portal' && (
          <Suspense
            fallback={
              <div className="py-16 text-center text-sm text-[#D6B4BC]">
                جاري تحميل البوابة...
              </div>
            }
          >
            <OwnerPortalView
              books={FAWZAN_BOOKS}
              seriesList={FAWZAN_AUDIO_SERIES}
              onNotify={showToast}
              onExitPortal={() => {
                if (typeof window !== 'undefined' && isOwnerPortalUrl()) {
                  window.history.pushState(null, '', '/');
                }
                setViewHistory(['home']);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          </Suspense>
        )}

        {(activeView === 'biography' ||
          activeView === 'fatwas' ||
          activeView === 'mutun' ||
          activeView === 'rulings' ||
          activeView === 'articles') && (
          <SectionDetailsView
            sectionId={activeView}
            savedIds={savedIds}
            onToggleSaveFatwa={handleToggleSaveFatwa}
            onCopyText={handleCopyText}
            onBackHome={handleGoBackOneStep}
          />
        )}
      </main>

      {activeView !== 'owner-portal' && (
        <BottomNav activeTab={activeBottomTab} onSelectTab={handleBottomTabSelect} />
      )}

      <BookReaderModal
        book={readingBook}
        initialVolume={readingVolume}
        isSaved={readingBook ? savedIds.includes(`book-${readingBook.id}`) : false}
        onClose={() => setReadingBook(null)}
        onToggleSave={handleToggleSaveBook}
        onAddExcerptToNotebook={handleAddBookExcerptToNotebook}
        onOpenDatabase={() => navigateTo('database')}
        onDatabaseChanged={refreshArchiveIndexes}
        onCopy={handleCopyText}
        onNotify={showToast}
      />

      <UtilityModal
        activeModal={utilityModal}
        favorites={favorites}
        onClose={() => setUtilityModal(null)}
        onRemoveFavorite={(id) =>
          setFavorites((prev) => prev.filter((item) => item.id !== id))
        }
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-[#FACC15] text-[#160309] text-xs sm:text-sm font-extrabold shadow-xl border border-[#FEF08A]"
        >
          {toastMessage}
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}
