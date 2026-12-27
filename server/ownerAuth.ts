import express from 'express';
import type { Express } from 'express';
import fs from 'node:fs';
import path from 'node:path';

const DEFAULT_LEGAL_OWNER_NAME = 'أبو شبيب مصباح الجلالي';

function inspectServerCatalog(rootDir: string) {
  const corpusDir = path.resolve(rootDir, 'data', 'books-corpus');
  const manifestPath = path.join(corpusDir, 'manifest.json');

  let corpusBooksCount = 0;
  let corpusVolumesCount = 0;
  let totalVolumes = 68;
  let corpusTotalPages = 0;
  let corpusCompressedBytes = 0;
  let corpusFilesPresentCount = 0;

  if (fs.existsSync(manifestPath)) {
    try {
      const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as {
        verifiedBooksCount?: number;
        totalVolumesCount?: number;
        fullTextCorpusCount?: number;
        totalExtractedPages?: number;
        totalCompressedBytes?: number;
        books?: Array<{
          bookId: string;
          hasTextCorpus?: boolean;
          pagesCount: number;
          volumes?: Array<{
            volumeNumber: number;
            corpusFileName?: string;
            hasTextCorpus?: boolean;
          }>;
        }>;
      };
      corpusBooksCount =
        manifest.fullTextCorpusCount ||
        manifest.books?.filter((b) => b.hasTextCorpus).length ||
        0;
      totalVolumes = manifest.totalVolumesCount || 68;
      corpusTotalPages = manifest.totalExtractedPages || 0;
      corpusCompressedBytes = manifest.totalCompressedBytes || 0;
      if (Array.isArray(manifest.books)) {
        for (const item of manifest.books) {
          if (Array.isArray(item.volumes)) {
            for (const vol of item.volumes) {
              if (!vol.hasTextCorpus || !vol.corpusFileName) continue;
              if (!/^book-\d{2}(?:-v\d+)?$/.test(vol.corpusFileName)) continue;
              corpusVolumesCount++;
              const fileName = `${vol.corpusFileName}.json.gz`;
              const p = path.resolve(corpusDir, fileName);
              if (p.startsWith(corpusDir + path.sep) && fs.existsSync(p)) {
                corpusFilesPresentCount++;
              }
            }
          }
        }
      }
    } catch {
      // ignore corrupted manifest read error cleanly
    }
  }

  let totalBooks = 49;
  let verifiedPdfSources = 49;
  let excludedUnverifiedCount = 11;
  let totalAudioSeries = 12;
  let totalAudioLessons = 912;

  try {
    const booksSrc = fs.readFileSync(path.resolve(rootDir, 'src', 'data', 'books.ts'), 'utf8');
    const verifiedSection = booksSrc.split('const RAW_VERIFIED_BOOKS')[1] || '';
    const bookIdMatches = verifiedSection.match(/id:\s*'book-\d{2}'/g);
    if (bookIdMatches && bookIdMatches.length > 0) {
      totalBooks = bookIdMatches.length;
    }

    const auditSrc = fs.readFileSync(path.resolve(rootDir, 'src', 'data', 'authenticSources.ts'), 'utf8');
    const verifiedAuditSection =
      auditSrc.split('export const BOOK_SOURCE_AUDIT')[1]?.split('export const AUDIO_SERIES_SOURCE_AUDIT')[0] || '';
    const excludedAuditSection =
      auditSrc.split('export const EXCLUDED_BOOK_SOURCE_AUDIT')[1]?.split('export const BOOK_SOURCE_AUDIT')[0] || '';
    const verifiedMatches = verifiedAuditSection.match(/sourceStatus:\s*'archive_pdf_verified'/g);
    const excludedMatches = excludedAuditSection.match(/sourceStatus:\s*'needs_external_source'/g);
    if (verifiedMatches) verifiedPdfSources = verifiedMatches.length;
    if (excludedMatches) excludedUnverifiedCount = excludedMatches.length;

    const audioSrc = fs.readFileSync(path.resolve(rootDir, 'src', 'data', 'audios.ts'), 'utf8');
    const expandMatches = [...audioSrc.matchAll(/expandSeries\([^,]+,\s*'[^']+',\s*(\d+),/g)];
    if (expandMatches.length > 0) {
      totalAudioSeries = expandMatches.length;
      totalAudioLessons = expandMatches.reduce((sum, m) => sum + Number(m[1] || 0), 0);
    }
  } catch {
    // fallback to verified catalog baseline
  }

  return {
    books: {
      totalBooks,
      totalVolumes,
      verifiedPdfSources,
      textCorpusBooks: corpusBooksCount,
      textCorpusVolumesCount: corpusVolumesCount,
      textCorpusFilesVerified: corpusFilesPresentCount,
      textCorpusTotalPages: corpusTotalPages,
      textCorpusCompressedBytes: corpusCompressedBytes,
      imageOnlyPdfBooks: Math.max(0, verifiedPdfSources - corpusBooksCount),
      needsExternalSource: excludedUnverifiedCount
    },
    audios: {
      totalSeries: totalAudioSeries,
      totalLessons: totalAudioLessons
    }
  };
}

/**
 * Registers open Owner & Catalog overview routes (all PIN/password protection removed per user request).
 */
export function registerOwnerRoutes(app: Express, rootDir: string) {
  const router = express.Router();
  router.use(express.json({ limit: '64kb' }));

  router.get('/status', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      configured: true,
      passwordProtected: false,
      envManaged: false
    });
  });

  router.get('/dashboard', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const catalog = inspectServerCatalog(rootDir);

    res.json({
      legalOwnerName: DEFAULT_LEGAL_OWNER_NAME,
      passwordProtected: false,
      serverHealth: {
        status:
          catalog.books.textCorpusVolumesCount > 0 &&
          catalog.books.textCorpusVolumesCount === catalog.books.textCorpusFilesVerified &&
          catalog.books.verifiedPdfSources === catalog.books.totalBooks &&
          catalog.books.totalBooks > 0 &&
          catalog.audios.totalLessons === 912
            ? 'healthy'
            : 'degraded',
        uptimeSec: Math.floor(process.uptime()),
        nodeVersion: process.version,
        exportZipEndpointReady: fs.existsSync(path.resolve(rootDir, 'server.ts')),
        corpusDirectoryVerified:
          catalog.books.textCorpusFilesVerified === catalog.books.textCorpusVolumesCount
      },
      catalogOverview: catalog
    });
  });

  app.use('/api/owner', router);
}
