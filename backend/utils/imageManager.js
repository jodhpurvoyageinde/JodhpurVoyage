import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { isMySQLConnected, query } from '../config/mysql.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const ROOT_DIR = path.resolve(__dirname, '../..');
export const UPLOADS_ROOT = path.resolve(__dirname, '../uploads');

export const ALLOWED_CATEGORIES = [
  'website',
  'destinations',
  'hotels',
  'packages',
  'banners',
  'gallery',
  'blogs',
  'users',
  'categories',
  'general'
];

export const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg', '.avif']);
export const ALLOWED_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/svg+xml',
  'image/avif'
]);

export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export function ensureUploadDirs() {
  for (const cat of ALLOWED_CATEGORIES) {
    const dir = path.join(UPLOADS_ROOT, cat);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }
}

export function normalizeCategory(cat) {
  const clean = String(cat || 'general').trim().toLowerCase();
  return ALLOWED_CATEGORIES.includes(clean) ? clean : 'general';
}

export function sanitizeSlug(filename) {
  return (
    String(filename || 'image')
      .toLowerCase()
      .replace(/\.[^.]+$/, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'image'
  );
}

export function generateUniqueFilename(originalName, ext) {
  const slug = sanitizeSlug(originalName);
  const now = new Date();
  const dateTag =
    String(now.getFullYear()) +
    String(now.getMonth() + 1).padStart(2, '0') +
    String(now.getDate()).padStart(2, '0');
  const rand = crypto.randomBytes(3).toString('hex');
  return `${slug}_${dateTag}_${rand}${ext}`;
}

/**
 * Validate magic bytes of an image file on disk to prevent disguised executables.
 */
export function validateImageMagicBytes(filePath, ext) {
  const fd = fs.openSync(filePath, 'r');
  try {
    const buf = Buffer.alloc(64);
    const bytesRead = fs.readSync(fd, buf, 0, 64, 0);
    if (bytesRead < 8) return false;

    if (ext === '.svg') {
      const head = buf.slice(0, bytesRead).toString('utf8').toLowerCase();
      return (head.includes('<svg') || head.includes('<?xml')) && !head.includes('<script');
    }
    // JPEG
    if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return true;
    // PNG
    if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return true;
    // GIF
    if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46) return true;
    // WEBP
    if (buf.slice(0, 4).toString('ascii') === 'RIFF' && buf.slice(8, 12).toString('ascii') === 'WEBP') return true;
    // AVIF
    if (buf.slice(4, 8).toString('ascii') === 'ftyp') return true;

    return false;
  } finally {
    fs.closeSync(fd);
  }
}

/**
 * Lightweight zero-dependency image dimension reader for PNG, GIF, WEBP, JPEG.
 */
export function getImageDimensions(filePath) {
  try {
    const buf = fs.readFileSync(filePath);
    if (buf.length < 24) return { width: null, height: null };

    // PNG
    if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
      return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
    }
    // GIF
    if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46) {
      return { width: buf.readUInt16LE(6), height: buf.readUInt16LE(8) };
    }
    // WEBP
    if (buf.slice(0, 4).toString('ascii') === 'RIFF' && buf.slice(8, 12).toString('ascii') === 'WEBP') {
      const chunk = buf.slice(12, 16).toString('ascii');
      if (chunk === 'VP8 ' && buf.length >= 30) {
        return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
      }
      if (chunk === 'VP8L' && buf.length >= 25) {
        const b = buf.readUInt32LE(21);
        return { width: (b & 0x3fff) + 1, height: ((b >> 14) & 0x3fff) + 1 };
      }
      if (chunk === 'VP8X' && buf.length >= 30) {
        const w = 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16));
        const h = 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16));
        return { width: w, height: h };
      }
    }
    // JPEG
    if (buf[0] === 0xff && buf[1] === 0xd8) {
      let i = 2;
      while (i + 9 < buf.length) {
        if (buf[i] !== 0xff) break;
        const marker = buf[i + 1];
        if (marker >= 0xc0 && marker <= 0xc3) {
          return { width: buf.readUInt16BE(i + 7), height: buf.readUInt16BE(i + 5) };
        }
        const len = buf.readUInt16BE(i + 2);
        if (len < 2) break;
        i += 2 + len;
      }
    }
  } catch {
    // ignore parse errors
  }
  return { width: null, height: null };
}

/**
 * Resolve a relative upload path like "uploads/destinations/foo.jpg" or "/uploads/destinations/foo.jpg"
 * safely inside UPLOADS_ROOT, preventing path traversal.
 */
export function resolveSafeUploadPath(relativeOrUrl) {
  let clean = String(relativeOrUrl || '').split('?')[0].split('#')[0];
  const idx = clean.indexOf('/uploads/');
  if (idx !== -1) {
    clean = clean.slice(idx + '/uploads/'.length);
  } else if (clean.startsWith('uploads/')) {
    clean = clean.slice('uploads/'.length);
  }
  clean = decodeURIComponent(clean).replace(/^\/+/, '');
  const resolved = path.resolve(UPLOADS_ROOT, clean);
  if (!resolved.startsWith(path.resolve(UPLOADS_ROOT) + path.sep)) {
    return null;
  }
  return { resolved, relative: 'uploads/' + clean.replace(/\\/g, '/') };
}

/**
 * List all images across centralized uploads/ subdirectories.
 */
export function listCentralizedImages({ category = 'all', search = '' } = {}) {
  ensureUploadDirs();
  const cats = category && category !== 'all' ? [normalizeCategory(category)] : ALLOWED_CATEGORIES;
  const q = String(search || '').trim().toLowerCase();
  const items = [];

  for (const cat of cats) {
    const dir = path.join(UPLOADS_ROOT, cat);
    if (!fs.existsSync(dir)) continue;
    for (const file of fs.readdirSync(dir)) {
      const ext = path.extname(file).toLowerCase();
      if (!ALLOWED_EXTENSIONS.has(ext)) continue;
      const fullPath = path.join(dir, file);
      let stat;
      try {
        stat = fs.statSync(fullPath);
      } catch {
        continue;
      }
      if (!stat.isFile()) continue;
      const relPath = `uploads/${cat}/${file}`;
      if (q && !file.toLowerCase().includes(q) && !cat.toLowerCase().includes(q)) continue;
      const dims = getImageDimensions(fullPath);
      items.push({
        url: `/${relPath}`,
        relativePath: relPath,
        filename: file,
        category: cat,
        ext: ext.replace('.', ''),
        size: stat.size,
        width: dims.width,
        height: dims.height,
        provider: 'local',
        createdAt: stat.mtimeMs
      });
    }
  }

  items.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  return items;
}

/**
 * Find references/usages of a relative image path across live MySQL (if connected)
 * and the SQL dump / frontend source files.
 */
export async function findImageUsages(relativePath) {
  const needle = '/' + relativePath.replace(/^\/+/, '');
  const usages = [];

  if (isMySQLConnected()) {
    const checks = [
      { table: 'tours', cols: ['image', 'images', 'gallery', 'description', 'itinerary'] },
      { table: 'blogs', cols: ['image', 'content'] },
      { table: 'posts', cols: ['image', 'content'] },
      { table: 'destinationcategories', cols: ['image'] },
      { table: 'cities', cols: ['image'] },
      { table: 'herosliders', cols: ['image'] },
      { table: 'pagecontents', cols: ['content'] },
      { table: 'commentaires', cols: ['image', 'avatar'] },
      { table: 'megamenus', cols: ['content', 'image'] },
      { table: 'seos', cols: ['ogImage'] }
    ];
    for (const c of checks) {
      try {
        const where = c.cols.map((col) => `\`${col}\` LIKE ?`).join(' OR ');
        const params = c.cols.map(() => `%${needle}%`);
        const rows = await query(`SELECT id FROM \`${c.table}\` WHERE ${where} LIMIT 10`, params);
        if (rows.length > 0) {
          usages.push({ source: `mysql:${c.table}`, count: rows.length, ids: rows.map((r) => r.id) });
        }
      } catch {
        // table/column may not exist in current schema
      }
    }
  } else {
    // Fallback: check SQL dump file
    const sqlPath = path.join(ROOT_DIR, 'u911565364_jodhpurvoyage.sql');
    if (fs.existsSync(sqlPath)) {
      const sql = fs.readFileSync(sqlPath, 'utf8');
      const count = sql.split(needle).length - 1;
      if (count > 0) usages.push({ source: 'sql_dump', count });
    }
  }

  return usages;
}
