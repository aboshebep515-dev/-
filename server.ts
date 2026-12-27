import express from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { Readable } from 'node:stream';
import type { ReadableStream as NodeWebReadableStream } from 'node:stream/web';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import { registerOwnerRoutes } from './server/ownerAuth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;

const ALLOWED_HOST_SUFFIXES = [
  'archive.org',
  'alfawzan.live',
  'ajurry.com',
  'waqfeya.net',
  'shamela.ws'
];

function isAllowedScholarHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  return ALLOWED_HOST_SUFFIXES.some(
    (suffix) => lower === suffix || lower.endsWith(`.${suffix}`)
  );
}

/** Follow only HTTPS redirects that remain inside the scholarly host allowlist. */
async function fetchAllowedScholarUrl(url: URL, init: RequestInit): Promise<Response> {
  let current = new URL(url.toString());
  for (let hop = 0; hop <= 5; hop++) {
    if (
      current.protocol !== 'https:' ||
      !isAllowedScholarHost(current.hostname) ||
      (current.port !== '' && current.port !== '443') ||
      current.username !== '' ||
      current.password !== ''
    ) {
      throw new Error('Redirect target outside allowlisted scholarly hosts');
    }
    const response = await fetch(current, { ...init, redirect: 'manual' });
    if (![301, 302, 303, 307, 308].includes(response.status)) return response;
    const location = response.headers.get('location');
    if (!location) return response;
    if (hop === 5) {
      await response.body?.cancel();
      throw new Error('Too many scholarly source redirects');
    }
    const next = new URL(location, current);
    if (
      next.protocol !== 'https:' ||
      !isAllowedScholarHost(next.hostname) ||
      (next.port !== '' && next.port !== '443') ||
      next.username !== '' ||
      next.password !== ''
    ) {
      await response.body?.cancel();
      throw new Error('Redirect target outside allowlisted scholarly hosts');
    }
    await response.body?.cancel();
    current = next;
  }
  throw new Error('Unable to resolve scholarly source URL');
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.set('trust proxy', 1);
  const corpusDir = path.resolve(__dirname, 'data', 'books-corpus');

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  registerOwnerRoutes(app, __dirname);

  app.get('/api/books-corpus/manifest.json', (_req, res) => {
    const manifestPath = path.join(corpusDir, 'manifest.json');
    if (!fs.existsSync(manifestPath)) {
      res.status(404).json({ error: 'Corpus manifest not found' });
      return;
    }
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.sendFile(manifestPath);
  });

  app.get('/api/books-corpus/:file', (req, res) => {
    const rawParam = String(req.params.file || '').replace(/\.json$/i, '');
    if (!/^book-\d{2}(?:-v\d+)?$/.test(rawParam)) {
      res.status(400).json({ error: 'Invalid bookId' });
      return;
    }
    const gzPath = path.join(corpusDir, `${rawParam}.json.gz`);
    if (!fs.existsSync(gzPath)) {
      res.status(404).json({ error: 'Book corpus not found' });
      return;
    }
    try {
      const gzBuffer = fs.readFileSync(gzPath);
      const jsonBuffer = zlib.gunzipSync(gzBuffer);
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.status(200).send(jsonBuffer);
    } catch {
      res.status(500).json({ error: 'Failed to read compressed book corpus' });
    }
  });

  // Complete clean project archive ZIP (source code + PWA assets + verified multi-volume book corpus; excludes node_modules/dist/.env)
  app.get('/api/export-project.zip', (_req, res) => {
    try {
      const allowRootFiles = new Set([
        'index.html',
        'package.json',
        'bun.lock',
        'server.ts',
        'tsconfig.json',
        'vite.config.ts',
        'metadata.json',
        '.env.example',
        '.gitignore'
      ]);
      const allowDirs = ['src', 'public', 'server', 'android-native', 'android', '.github', path.join('data', 'books-corpus')];
      const entries: { name: string; data: Buffer; storeOnly: boolean }[] = [];

      for (const fileName of allowRootFiles) {
        const full = path.join(__dirname, fileName);
        if (fs.existsSync(full) && fs.statSync(full).isFile()) {
          entries.push({ name: fileName, data: fs.readFileSync(full), storeOnly: false });
        }
      }

      const walkDir = (relDir: string) => {
        const absDir = path.join(__dirname, relDir);
        if (!fs.existsSync(absDir)) return;
        for (const item of fs.readdirSync(absDir, { withFileTypes: true })) {
          if (item.name.startsWith('.env')) continue;
          const relPath = path.join(relDir, item.name);
          if (item.isDirectory()) {
            walkDir(relPath);
          } else if (item.isFile()) {
            const zipName = relPath.split(path.sep).join('/');
            const storeOnly = /\.(gz|png|jpg|jpeg|webp|woff2)$/i.test(item.name);
            entries.push({ name: zipName, data: fs.readFileSync(path.join(__dirname, relPath)), storeOnly });
          }
        }
      };

      for (const dir of allowDirs) {
        walkDir(dir);
      }

      const localChunks: Buffer[] = [];
      const centralChunks: Buffer[] = [];
      let offset = 0;

      for (const entry of entries) {
        const nameBuf = Buffer.from(entry.name, 'utf8');
        const crc = zlib.crc32(entry.data) >>> 0;
        const compressed = entry.storeOnly
          ? entry.data
          : zlib.deflateRawSync(entry.data, { level: 6 });
        const method = entry.storeOnly ? 0 : 8;

        const localHeader = Buffer.alloc(30);
        localHeader.writeUInt32LE(0x04034b50, 0);
        localHeader.writeUInt16LE(20, 4); // version needed
        localHeader.writeUInt16LE(0x0800, 6); // UTF-8 filename flag
        localHeader.writeUInt16LE(method, 8);
        localHeader.writeUInt16LE(0, 10);
        localHeader.writeUInt16LE(0, 12);
        localHeader.writeUInt32LE(crc, 14);
        localHeader.writeUInt32LE(compressed.length, 18);
        localHeader.writeUInt32LE(entry.data.length, 22);
        localHeader.writeUInt16LE(nameBuf.length, 26);
        localHeader.writeUInt16LE(0, 28);

        localChunks.push(localHeader, nameBuf, compressed);

        const centralHeader = Buffer.alloc(46);
        centralHeader.writeUInt32LE(0x02014b50, 0);
        centralHeader.writeUInt16LE(20, 4);
        centralHeader.writeUInt16LE(20, 6);
        centralHeader.writeUInt16LE(0x0800, 8);
        centralHeader.writeUInt16LE(method, 10);
        centralHeader.writeUInt16LE(0, 12);
        centralHeader.writeUInt16LE(0, 14);
        centralHeader.writeUInt32LE(crc, 16);
        centralHeader.writeUInt32LE(compressed.length, 20);
        centralHeader.writeUInt32LE(entry.data.length, 24);
        centralHeader.writeUInt16LE(nameBuf.length, 28);
        centralHeader.writeUInt16LE(0, 30);
        centralHeader.writeUInt16LE(0, 32);
        centralHeader.writeUInt16LE(0, 34);
        centralHeader.writeUInt16LE(0, 36);
        centralHeader.writeUInt32LE(0, 38);
        centralHeader.writeUInt32LE(offset, 42);

        centralChunks.push(centralHeader, nameBuf);
        offset += localHeader.length + nameBuf.length + compressed.length;
      }

      const centralDirSize = centralChunks.reduce((s, b) => s + b.length, 0);
      const endRecord = Buffer.alloc(22);
      endRecord.writeUInt32LE(0x06054b50, 0);
      endRecord.writeUInt16LE(0, 4);
      endRecord.writeUInt16LE(0, 6);
      endRecord.writeUInt16LE(entries.length, 8);
      endRecord.writeUInt16LE(entries.length, 10);
      endRecord.writeUInt32LE(centralDirSize, 12);
      endRecord.writeUInt32LE(offset, 16);
      endRecord.writeUInt16LE(0, 20);

      const zipBuffer = Buffer.concat([...localChunks, ...centralChunks, endRecord]);
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="fawzan-heritage-encyclopedia-final.zip"'
      );
      res.setHeader('Content-Length', String(zipBuffer.length));
      res.setHeader('Cache-Control', 'no-store');
      res.status(200).send(zipBuffer);
    } catch {
      res.status(500).json({ error: 'Failed to assemble project ZIP archive' });
    }
  });

  // Streaming proxy for verified scholarly media & PDFs (avoids CORS failures on Archive.org nodes without buffering files in RAM)
  app.get('/api/archive-proxy', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
    if (!rawUrl) {
      res.status(400).json({ error: 'Missing url parameter' });
      return;
    }

    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      res.status(400).json({ error: 'Invalid URL' });
      return;
    }

    if (parsed.protocol !== 'https:' || !isAllowedScholarHost(parsed.hostname)) {
      res.status(403).json({ error: 'Domain is not on the scholarly allowlist' });
      return;
    }

    const abortController = new AbortController();
    res.on('close', () => {
      if (!res.writableEnded) {
        abortController.abort();
      }
    });

    try {
      const upstream = await fetchAllowedScholarUrl(parsed, {
        signal: abortController.signal,
        headers: {
          'User-Agent': 'FawzanHeritageArchive/1.0 (+https://archive.org)',
          ...(typeof req.headers.range === 'string' ? { Range: req.headers.range } : {})
        }
      });

      if (!upstream.ok || !upstream.body) {
        res.status(upstream.status || 502).json({
          error: `Upstream error (${upstream.status})`
        });
        return;
      }

      const contentType = upstream.headers.get('content-type');
      const contentLength = upstream.headers.get('content-length');
      if (contentType) res.setHeader('Content-Type', contentType);
      if (contentLength) res.setHeader('Content-Length', contentLength);
      const contentRange = upstream.headers.get('content-range');
      if (contentRange) res.setHeader('Content-Range', contentRange);
      res.setHeader('Cache-Control', 'no-store');
      res.status(upstream.status === 206 ? 206 : 200);

      const nodeStream = Readable.fromWeb(
        upstream.body as unknown as NodeWebReadableStream<Uint8Array>
      );
      nodeStream.on('error', () => {
        if (!res.headersSent) {
          res.status(502).end();
        } else {
          res.destroy();
        }
      });
      nodeStream.pipe(res);
    } catch (err) {
      if (abortController.signal.aborted) return;
      const msg = err instanceof Error ? err.message : 'Proxy fetch failed';
      if (!res.headersSent) {
        res.status(502).json({ error: msg });
      }
    }
  });

  // Shared CORS-free streaming proxy handler for audio (with Range seeking) and PDF files
  const streamScholarResource = async (
    req: express.Request,
    res: express.Response,
    options: { forwardRange: boolean; defaultContentType?: string }
  ) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
    if (!rawUrl) {
      res.status(400).json({ error: 'Missing url parameter' });
      return;
    }

    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      res.status(400).json({ error: 'Invalid URL' });
      return;
    }

    if (parsed.protocol !== 'https:' || !isAllowedScholarHost(parsed.hostname)) {
      res.status(403).json({ error: 'Domain is not on the scholarly allowlist' });
      return;
    }

    const abortController = new AbortController();
    res.on('close', () => {
      if (!res.writableEnded) {
        abortController.abort();
      }
    });

    const reqHeaders: Record<string, string> = {
      'User-Agent': 'FawzanHeritageArchive/1.0 (+https://archive.org)'
    };
    if (options.forwardRange && typeof req.headers.range === 'string') {
      reqHeaders['Range'] = req.headers.range;
    }

    try {
      const upstream = await fetchAllowedScholarUrl(parsed, {
        signal: abortController.signal,
        headers: reqHeaders
      });

      if (!upstream.ok || !upstream.body) {
        res.status(upstream.status || 502).json({
          error: `Upstream error (${upstream.status})`
        });
        return;
      }

      const contentType = upstream.headers.get('content-type') || options.defaultContentType;
      const contentLength = upstream.headers.get('content-length');
      const contentRange = upstream.headers.get('content-range');
      const acceptRanges = upstream.headers.get('accept-ranges');

      if (contentType) res.setHeader('Content-Type', contentType);
      if (contentLength) res.setHeader('Content-Length', contentLength);
      if (contentRange) res.setHeader('Content-Range', contentRange);
      if (acceptRanges) res.setHeader('Accept-Ranges', acceptRanges);
      else if (options.forwardRange) res.setHeader('Accept-Ranges', 'bytes');

      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.status(upstream.status === 206 ? 206 : 200);

      const nodeStream = Readable.fromWeb(
        upstream.body as unknown as NodeWebReadableStream<Uint8Array>
      );
      nodeStream.on('error', () => {
        if (!res.headersSent) {
          res.status(502).end();
        } else {
          res.destroy();
        }
      });
      nodeStream.pipe(res);
    } catch (err) {
      if (abortController.signal.aborted) return;
      const msg = err instanceof Error ? err.message : 'Proxy fetch failed';
      if (!res.headersSent) {
        res.status(502).json({ error: msg });
      }
    }
  };

  app.get('/api/audio-stream', (req, res) => {
    void streamScholarResource(req, res, {
      forwardRange: true,
      defaultContentType: 'audio/mpeg'
    });
  });

  app.get('/api/pdf-proxy', (req, res) => {
    void streamScholarResource(req, res, {
      forwardRange: true,
      defaultContentType: 'application/pdf'
    });
  });

  const distDir = path.resolve(__dirname, 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(distDir);

  if (isProd) {
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrDisabled ? false : { server: httpServer },
        ws: hmrDisabled ? false : { server: httpServer }
      },
      appType: 'spa'
    });

    if (hmrDisabled) {
      const noWsViteClient = `
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  const noop = () => {};
  return {
    data: {},
    accept: noop,
    acceptExports: noop,
    dispose: noop,
    prune: noop,
    decline: noop,
    invalidate: noop,
    on: noop,
    off: noop,
    send: noop
  };
}
export function injectQuery(url, queryToInject) {
  if (!url || (url[0] !== '.' && url[0] !== '/')) return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (search ? '&' + search.slice(1) : '') + (hash || '');
}
export class ErrorOverlay {}
`;
      app.get('/@vite/client', (_req, res) => {
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.status(200).send(noWsViteClient);
      });
    }

    app.use(vite.middlewares);
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Fawzan Heritage Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
