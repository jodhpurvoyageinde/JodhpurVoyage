import express from 'express';
import { v2 as cloudinary } from 'cloudinary';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

// Configure Cloudinary if credentials exist
const configureCloudinary = () => {
  if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET
    });
    return true;
  }
  if (process.env.CLOUDINARY_URL) {
    cloudinary.config();
    return true;
  }
  return false;
};

// Ensure local uploads directory exists
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer disk storage config
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    cb(null, 'img-' + uniqueSuffix + ext);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 12 * 1024 * 1024 }, // 12 MB max
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|webp|gif|svg|bmp|tiff|avif/;
    const extname = allowed.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowed.test(file.mimetype) || file.mimetype.startsWith('image/');
    if (extname || mimetype) {
      return cb(null, true);
    }
    cb(new Error('Format de fichier non supporté. Veuillez utiliser JPG, PNG, WEBP ou SVG.'));
  }
});

// Middleware to catch Multer errors gracefully
const multerWrapper = (middleware) => (req, res, next) => {
  middleware(req, res, (err) => {
    if (err) {
      console.error('Multer upload middleware error:', err);
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({ success: false, message: 'Fichier trop volumineux. La taille maximale est de 12 Mo.' });
        }
        return res.status(400).json({ success: false, message: `Erreur upload (${err.code}): ${err.message}` });
      }
      return res.status(400).json({ success: false, message: err.message || 'Format ou fichier invalide.' });
    }
    next();
  });
};

// POST /api/upload - Upload image from local machine (Cloudinary with local fallback)
router.post('/', multerWrapper(upload.single('image')), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Aucun fichier image sélectionné.' });
    }

    const hasCloudinary = configureCloudinary();

    if (hasCloudinary) {
      try {
        const result = await cloudinary.uploader.upload(req.file.path, {
          folder: 'jodhpurvoyage',
          resource_type: 'auto'
        });

        // Remove temp local copy after successful Cloudinary upload
        try {
          if (fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
          }
        } catch (e) {}

        return res.json({
          success: true,
          url: result.secure_url,
          public_id: result.public_id,
          format: result.format,
          provider: 'cloudinary'
        });
      } catch (cloudErr) {
        console.warn('Cloudinary upload warning, falling back to local file server:', cloudErr.message);
      }
    }

    // Fallback to local uploads
    const host = req.get('host');
    const protocol = req.protocol;
    const localUrl = `${protocol}://${host}/uploads/${req.file.filename}`;

    return res.json({
      success: true,
      url: localUrl,
      filename: req.file.filename,
      provider: 'local'
    });
  } catch (err) {
    console.error('Erreur upload:', err);
    res.status(500).json({ message: err.message || 'Erreur lors du téléchargement de l\'image.' });
  }
});

// POST /api/upload/multiple - Upload multiple images at once
router.post('/multiple', multerWrapper(upload.array('images', 30)), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ message: 'Aucun fichier image sélectionné.' });
    }

    const hasCloudinary = configureCloudinary();
    const results = [];

    for (const file of req.files) {
      if (hasCloudinary) {
        try {
          const result = await cloudinary.uploader.upload(file.path, {
            folder: 'jodhpurvoyage',
            resource_type: 'auto'
          });

          try {
            if (fs.existsSync(file.path)) {
              fs.unlinkSync(file.path);
            }
          } catch (e) {}

          results.push({
            url: result.secure_url,
            public_id: result.public_id,
            format: result.format,
            provider: 'cloudinary'
          });
          continue;
        } catch (cloudErr) {
          console.warn('Cloudinary upload warning, falling back to local file server:', cloudErr.message);
        }
      }

      const host = req.get('host');
      const protocol = req.protocol;
      const localUrl = `${protocol}://${host}/uploads/${file.filename}`;
      results.push({
        url: localUrl,
        filename: file.filename,
        provider: 'local'
      });
    }

    return res.json({
      success: true,
      files: results,
      urls: results.map(r => r.url)
    });
  } catch (err) {
    console.error('Erreur upload multiple:', err);
    res.status(500).json({ message: err.message || 'Erreur lors du téléchargement des images.' });
  }
});

// GET /api/upload/list - List all uploaded images (local /uploads + Cloudinary if configured)
router.get('/list', async (req, res) => {
  try {
    const images = [];
    const host = req.get('host');
    const protocol = req.protocol;
    const allowedExt = /\.(jpeg|jpg|png|webp|gif|svg|bmp|tiff|avif)$/i;

    if (fs.existsSync(uploadDir)) {
      const files = fs.readdirSync(uploadDir);
      for (const file of files) {
        if (!allowedExt.test(file)) continue;
        const filePath = path.join(uploadDir, file);
        try {
          const stat = fs.statSync(filePath);
          if (stat.isFile()) {
            images.push({
              url: `${protocol}://${host}/uploads/${encodeURIComponent(file)}`,
              filename: file,
              provider: 'local',
              size: stat.size,
              createdAt: stat.mtimeMs
            });
          }
        } catch (e) {}
      }
    }

    if (configureCloudinary()) {
      try {
        const cloudRes = await cloudinary.api.resources({
          type: 'upload',
          prefix: 'jodhpurvoyage/',
          max_results: 100
        });
        if (Array.isArray(cloudRes?.resources)) {
          for (const item of cloudRes.resources) {
            images.push({
              url: item.secure_url,
              public_id: item.public_id,
              filename: item.public_id.split('/').pop(),
              provider: 'cloudinary',
              size: item.bytes,
              createdAt: new Date(item.created_at).getTime()
            });
          }
        }
      } catch (cloudErr) {
        console.warn('Cloudinary list warning:', cloudErr.message);
      }
    }

    images.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    return res.json({ success: true, images });
  } catch (err) {
    console.error('Error listing uploaded images:', err);
    return res.status(500).json({ success: false, message: 'Failed to list uploaded images.' });
  }
});

// DELETE /api/upload - Delete an uploaded image from local folder or Cloudinary
router.delete('/', async (req, res) => {
  try {
    const { filename, public_id, provider } = { ...req.query, ...req.body };

    if (!filename && !public_id) {
      return res.status(400).json({ success: false, message: 'Missing filename or public_id.' });
    }

    if ((provider === 'cloudinary' || (!filename && public_id)) && configureCloudinary()) {
      const result = await cloudinary.uploader.destroy(public_id);
      return res.json({ success: true, provider: 'cloudinary', result });
    }

    if (filename) {
      const safeName = path.basename(filename);
      const filePath = path.join(uploadDir, safeName);
      if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
        fs.unlinkSync(filePath);
        return res.json({ success: true, provider: 'local', filename: safeName });
      }
      return res.status(404).json({ success: false, message: 'File not found in uploads folder.' });
    }

    return res.status(400).json({ success: false, message: 'Unable to delete image.' });
  } catch (err) {
    console.error('Error deleting uploaded image:', err);
    return res.status(500).json({ success: false, message: err.message || 'Failed to delete image.' });
  }
});

// GET /api/upload/status - Check Cloudinary configuration status
router.get('/status', (req, res) => {
  const isConfigured = !!(
    (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET) ||
    process.env.CLOUDINARY_URL
  );

  res.json({
    cloudinaryConfigured: isConfigured,
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || null,
    storage: isConfigured ? 'Cloudinary (Cloud)' : 'Local File Server (/uploads)'
  });
});

export default router;
