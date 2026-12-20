import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import {
  ALLOWED_CATEGORIES,
  ALLOWED_EXTENSIONS,
  ALLOWED_MIMES,
  MAX_FILE_SIZE_BYTES,
  UPLOADS_ROOT,
  ensureUploadDirs,
  normalizeCategory,
  generateUniqueFilename,
  validateImageMagicBytes,
  getImageDimensions,
  resolveSafeUploadPath,
  listCentralizedImages,
  findImageUsages
} from '../utils/imageManager.js';

const router = express.Router();

ensureUploadDirs();

// Multer disk storage targeting centralized uploads/<category>/
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const cat = normalizeCategory(req.query.category || req.body?.category);
    const destDir = path.join(UPLOADS_ROOT, cat);
    if (!fs.existsSync(destDir)) {
      fs.mkdirSync(destDir, { recursive: true });
    }
    cb(null, destDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    cb(null, generateUniqueFilename(file.originalname, ext));
  }
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_FILE_SIZE_BYTES },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const mime = (file.mimetype || '').toLowerCase();
    if (ALLOWED_EXTENSIONS.has(ext) && ALLOWED_MIMES.has(mime)) {
      return cb(null, true);
    }
    cb(new Error('Format de fichier non supporté. Utilisez JPG, JPEG, PNG, WEBP, GIF, SVG ou AVIF.'));
  }
});

const multerWrapper = (middleware) => (req, res, next) => {
  middleware(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({ success: false, message: 'Fichier trop volumineux. Maximum 10 Mo.' });
        }
        return res.status(400).json({ success: false, message: `Erreur upload (${err.code}): ${err.message}` });
      }
      return res.status(400).json({ success: false, message: err.message || 'Format ou fichier invalide.' });
    }
    next();
  });
};

// POST /api/upload - Upload single image to centralized uploads/<category>/
router.post('/', multerWrapper(upload.single('image')), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Aucun fichier image sélectionné.' });
    }

    const ext = path.extname(req.file.filename).toLowerCase();
    if (!validateImageMagicBytes(req.file.path, ext)) {
      try { fs.unlinkSync(req.file.path); } catch {}
      return res.status(400).json({ success: false, message: 'Contenu de fichier invalide (magic bytes non conformes).' });
    }

    const cat = normalizeCategory(req.query.category || req.body?.category);
    const relativePath = `uploads/${cat}/${req.file.filename}`;
    const dims = getImageDimensions(req.file.path);

    return res.json({
      success: true,
      url: `/${relativePath}`,
      relativePath,
      filename: req.file.filename,
      category: cat,
      size: req.file.size,
      width: dims.width,
      height: dims.height,
      provider: 'local'
    });
  } catch (err) {
    console.error('Erreur upload:', err);
    res.status(500).json({ success: false, message: err.message || 'Erreur lors du téléchargement.' });
  }
});

// POST /api/upload/multiple - Upload multiple images to centralized uploads/<category>/
router.post('/multiple', multerWrapper(upload.array('images', 30)), (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ success: false, message: 'Aucun fichier image sélectionné.' });
    }

    const cat = normalizeCategory(req.query.category || req.body?.category);
    const results = [];

    for (const file of req.files) {
      const ext = path.extname(file.filename).toLowerCase();
      if (!validateImageMagicBytes(file.path, ext)) {
        try { fs.unlinkSync(file.path); } catch {}
        continue;
      }
      const relativePath = `uploads/${cat}/${file.filename}`;
      const dims = getImageDimensions(file.path);
      results.push({
        url: `/${relativePath}`,
        relativePath,
        filename: file.filename,
        category: cat,
        size: file.size,
        width: dims.width,
        height: dims.height,
        provider: 'local'
      });
    }

    if (results.length === 0) {
      return res.status(400).json({ success: false, message: 'Aucun fichier image valide.' });
    }

    return res.json({
      success: true,
      files: results,
      urls: results.map((r) => r.url)
    });
  } catch (err) {
    console.error('Erreur upload multiple:', err);
    res.status(500).json({ success: false, message: err.message || 'Erreur lors du téléchargement.' });
  }
});

// GET /api/upload/list - List centralized images with optional category & search filter
router.get('/list', (req, res) => {
  try {
    const { category = 'all', search = '' } = req.query;
    const images = listCentralizedImages({ category, search });
    return res.json({
      success: true,
      categories: ALLOWED_CATEGORIES,
      total: images.length,
      images
    });
  } catch (err) {
    console.error('Error listing uploaded images:', err);
    return res.status(500).json({ success: false, message: 'Failed to list uploaded images.' });
  }
});

// GET /api/upload/usages - Check where an image is referenced before deletion
router.get('/usages', async (req, res) => {
  try {
    const target = resolveSafeUploadPath(req.query.path || req.query.url || '');
    if (!target) {
      return res.status(400).json({ success: false, message: 'Invalid image path.' });
    }
    const usages = await findImageUsages(target.relative);
    return res.json({ success: true, relativePath: target.relative, inUse: usages.length > 0, usages });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/upload/replace - Safely replace an existing image file keeping its path intact
router.put('/replace', multerWrapper(upload.single('image')), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No replacement image provided.' });
    }
    const target = resolveSafeUploadPath(req.body?.targetPath || req.query.targetPath || '');
    if (!target || !fs.existsSync(target.resolved)) {
      try { fs.unlinkSync(req.file.path); } catch {}
      return res.status(404).json({ success: false, message: 'Target image not found.' });
    }

    const newExt = path.extname(req.file.filename).toLowerCase();
    if (!validateImageMagicBytes(req.file.path, newExt)) {
      try { fs.unlinkSync(req.file.path); } catch {}
      return res.status(400).json({ success: false, message: 'Invalid image file content.' });
    }

    fs.copyFileSync(req.file.path, target.resolved);
    try { fs.unlinkSync(req.file.path); } catch {}

    const stat = fs.statSync(target.resolved);
    const dims = getImageDimensions(target.resolved);
    return res.json({
      success: true,
      url: `/${target.relative}`,
      relativePath: target.relative,
      size: stat.size,
      width: dims.width,
      height: dims.height
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/upload - Safely delete an unused image (blocks if in use unless force=true)
router.delete('/', async (req, res) => {
  try {
    const { relativePath, url, filename, category, force } = { ...req.query, ...req.body };
    let target = null;

    if (relativePath || url) {
      target = resolveSafeUploadPath(relativePath || url);
    } else if (filename) {
      const cat = normalizeCategory(category || 'general');
      target = resolveSafeUploadPath(`uploads/${cat}/${path.basename(filename)}`);
    }

    if (!target) {
      return res.status(400).json({ success: false, message: 'Missing or invalid image path.' });
    }

    if (!fs.existsSync(target.resolved) || !fs.statSync(target.resolved).isFile()) {
      return res.status(404).json({ success: false, message: 'File not found in centralized uploads folder.' });
    }

    const usages = await findImageUsages(target.relative);
    if (usages.length > 0 && String(force) !== 'true') {
      return res.status(409).json({
        success: false,
        inUse: true,
        usages,
        message: 'Image is currently referenced in the database. Pass force=true to delete anyway.'
      });
    }

    fs.unlinkSync(target.resolved);
    return res.json({ success: true, provider: 'local', relativePath: target.relative });
  } catch (err) {
    console.error('Error deleting uploaded image:', err);
    return res.status(500).json({ success: false, message: err.message || 'Failed to delete image.' });
  }
});

// GET /api/upload/status - Storage status
router.get('/status', (req, res) => {
  res.json({
    cloudinaryConfigured: false,
    storage: 'Centralized Local Storage (/uploads)',
    categories: ALLOWED_CATEGORIES
  });
});

export default router;
