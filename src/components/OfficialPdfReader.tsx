import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  X,
  ZoomIn,
  ZoomOut
} from 'lucide-react';

interface OfficialPdfReaderProps {
  title: string;
  pdfUrl?: string;
  pdfBlob?: Blob | null;
  fileName?: string;
  onClose?: () => void;
  onNotify?: (msg: string) => void;
}

interface FawzanNativeDownloadBridge {
  downloadFile?: (url: string, fileName: string, mimeType: string) => boolean;
}

interface PdfTextItem {
  str: string;
  transform: number[];
  width: number;
  height: number;
}

interface PdfViewport {
  width: number;
  height: number;
  transform: number[];
  scale: number;
}

interface PdfPageProxy {
  getViewport: (opts: { scale: number }) => PdfViewport;
  render: (opts: {
    canvasContext: CanvasRenderingContext2D;
    viewport: PdfViewport;
    canvas: HTMLCanvasElement;
  }) => { promise: Promise<void> };
  getTextContent: () => Promise<{ items: PdfTextItem[] }>;
}

interface PdfDocumentProxy {
  numPages: number;
  getPage: (num: number) => Promise<PdfPageProxy>;
}

interface PdfLoadingTask {
  promise: Promise<PdfDocumentProxy>;
  destroy: () => Promise<void>;
}

interface PdfJsModule {
  GlobalWorkerOptions: { workerSrc: string };
  getDocument: (src: unknown) => PdfLoadingTask;
}

function getDownloadBridge(): FawzanNativeDownloadBridge | null {
  if (typeof window === 'undefined') return null;
  return (window as unknown as { FawzanNative?: FawzanNativeDownloadBridge }).FawzanNative || null;
}

export const OfficialPdfReader: React.FC<OfficialPdfReaderProps> = ({
  title,
  pdfUrl,
  pdfBlob,
  fileName = 'fawzan_book.pdf',
  onClose,
  onNotify
}) => {
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [scale, setScale] = useState(1.25);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const textLayerRef = useRef<HTMLDivElement | null>(null);
  const pdfDocRef = useRef<PdfDocumentProxy | null>(null);
  const loadingTaskRef = useRef<PdfLoadingTask | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setErrorMsg(null);
    setPageNumber(1);
    setNumPages(0);

    const loadPdf = async () => {
      try {
        // Load local offline PDF.js copied into public/pdfjs/
        const pdfjsUrl = '/pdfjs/pdf.min.mjs';
        const pdfjs = (await import(/* @vite-ignore */ pdfjsUrl)) as PdfJsModule;
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdfjs/pdf.worker.min.mjs';

        if (loadingTaskRef.current) {
          await loadingTaskRef.current.destroy().catch(() => {});
          loadingTaskRef.current = null;
        }

        let source: unknown;
        if (pdfBlob) {
          const buffer = await pdfBlob.arrayBuffer();
          source = { data: new Uint8Array(buffer) };
        } else if (pdfUrl) {
          const proxiedUrl = pdfUrl.startsWith('/')
            ? pdfUrl
            : `/api/pdf-proxy?url=${encodeURIComponent(pdfUrl)}`;
          source = { url: proxiedUrl };
        } else {
          throw new Error('لم يتم توفير ملف PDF للعرض');
        }

        const task = pdfjs.getDocument(source);
        loadingTaskRef.current = task;
        const doc = await task.promise;
        if (cancelled) {
          await task.destroy().catch(() => {});
          return;
        }
        pdfDocRef.current = doc;
        setNumPages(doc.numPages);
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(err instanceof Error ? err.message : 'تعذر فتح ملف PDF');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadPdf();

    return () => {
      cancelled = true;
      pdfDocRef.current = null;
      if (loadingTaskRef.current) {
        void loadingTaskRef.current.destroy().catch(() => {});
        loadingTaskRef.current = null;
      }
    };
  }, [pdfBlob, pdfUrl]);

  useEffect(() => {
    const doc = pdfDocRef.current;
    const canvas = canvasRef.current;
    if (!doc || !canvas || numPages === 0) return;

    let cancelled = false;

    const renderPage = async () => {
      try {
        const page = await doc.getPage(pageNumber);
        if (cancelled) return;
        const viewport = page.getViewport({ scale });
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);

        await page.render({ canvasContext: ctx, viewport, canvas }).promise;

        const textLayerEl = textLayerRef.current;
        if (textLayerEl) {
          textLayerEl.innerHTML = '';
          textLayerEl.style.width = `${canvas.width}px`;
          textLayerEl.style.height = `${canvas.height}px`;
          const textContent = await page.getTextContent().catch(() => ({ items: [] as PdfTextItem[] }));
          if (cancelled) return;

          for (const item of textContent.items) {
            if (!item.str) continue;
            const span = document.createElement('span');
            span.textContent = item.str;
            const tx = item.transform[4] * scale;
            const ty = viewport.height - item.transform[5] * scale;
            const fontSize = Math.max(8, Math.hypot(item.transform[0], item.transform[1]) * scale);
            span.style.left = `${tx}px`;
            span.style.top = `${ty - fontSize}px`;
            span.style.fontSize = `${fontSize}px`;
            textLayerEl.appendChild(span);
          }
        }
      } catch {
        // ignore transient page render cancellation
      }
    };

    void renderPage();
    return () => {
      cancelled = true;
    };
  }, [pageNumber, scale, numPages]);

  const handleDownload = () => {
    const native = getDownloadBridge();
    if (pdfUrl && native?.downloadFile) {
      const ok = native.downloadFile(pdfUrl, fileName, 'application/pdf');
      if (ok) {
        onNotify?.(`بدأ تنزيل ${fileName} عبر مدير التنزيلات`);
        return;
      }
    }

    if (pdfBlob) {
      const url = URL.createObjectURL(pdfBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      onNotify?.(`تم تصدير ${fileName}`);
      return;
    }

    if (pdfUrl) {
      const proxyHref = pdfUrl.startsWith('/')
        ? pdfUrl
        : `/api/pdf-proxy?url=${encodeURIComponent(pdfUrl)}`;
      const a = document.createElement('a');
      a.href = proxyHref;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      onNotify?.(`بدأ تنزيل ${fileName}`);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#160309] text-[#FDF6E9] rounded-2xl border border-amber-500/30 overflow-hidden">
      {/* Toolbar */}
      <div className="px-3 py-2.5 bg-[#22050E] border-b border-amber-500/25 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 flex items-center gap-2">
          {onClose && (
            <button
              onClick={onClose}
              aria-label="إغلاق عارض PDF"
              className="p-2 rounded-xl bg-[#270710] hover:bg-[#380B19] border border-amber-500/30 text-amber-300"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <span className="font-amiri text-base font-bold text-[#FDF6E9] truncate max-w-[200px] sm:max-w-sm">
            {title}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            disabled={pageNumber <= 1}
            onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
            aria-label="الصفحة السابقة"
            className="p-2 rounded-xl bg-[#270710] border border-amber-500/25 text-amber-300 disabled:opacity-40"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <span className="text-xs font-bold tabular-nums px-2 text-[#E2C7CD]">
            {pageNumber} / {numPages || '—'}
          </span>

          <button
            disabled={numPages === 0 || pageNumber >= numPages}
            onClick={() => setPageNumber((p) => Math.min(numPages, p + 1))}
            aria-label="الصفحة التالية"
            className="p-2 rounded-xl bg-[#270710] border border-amber-500/25 text-amber-300 disabled:opacity-40"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <button
            onClick={() => setScale((s) => Math.max(0.6, Number((s - 0.2).toFixed(2))))}
            aria-label="تصغير"
            className="p-2 rounded-xl bg-[#270710] border border-amber-500/25 text-amber-300"
          >
            <ZoomOut className="w-4 h-4" />
          </button>

          <button
            onClick={() => setScale((s) => Math.min(2.6, Number((s + 0.2).toFixed(2))))}
            aria-label="تكبير"
            className="p-2 rounded-xl bg-[#270710] border border-amber-500/25 text-amber-300"
          >
            <ZoomIn className="w-4 h-4" />
          </button>

          <button
            onClick={handleDownload}
            className="px-3 py-2 rounded-xl bg-[#FACC15] hover:bg-[#FEF08A] text-[#160309] text-xs font-bold inline-flex items-center gap-1"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">تنزيل</span>
          </button>
        </div>
      </div>

      {/* Viewer Canvas Area */}
      <div className="flex-1 overflow-auto p-4 flex justify-center items-start bg-[#120207]">
        {loading && (
          <div className="py-16 flex flex-col items-center gap-2 text-amber-300 text-sm font-bold">
            <Loader2 className="w-6 h-6 animate-spin" />
            <span>جاري تشغيل عارض PDF المحلي...</span>
          </div>
        )}

        {errorMsg && !loading && (
          <div className="max-w-md my-12 rounded-2xl emerald-card p-6 text-center space-y-3">
            <p className="text-sm font-bold text-amber-200">{errorMsg}</p>
            {(pdfUrl || pdfBlob) && (
              <button
                onClick={handleDownload}
                className="px-4 py-2 rounded-xl bg-[#FACC15] text-[#160309] text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Download className="w-4 h-4" />
                <span>تنزيل ملف PDF مباشرة</span>
              </button>
            )}
          </div>
        )}

        {!loading && !errorMsg && numPages > 0 && (
          <div className="relative shadow-2xl border border-amber-500/25 bg-white">
            <canvas ref={canvasRef} className="block max-w-full h-auto" />
            <div ref={textLayerRef} className="pdf-text-layer" />
          </div>
        )}
      </div>
    </div>
  );
};
