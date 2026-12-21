import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import morgan from 'morgan';
import path from 'path';
import { fileURLToPath } from 'url';
import { connectMySQL, isMySQLConnected } from './config/mysql.js';

import authRoutes from './routes/authRoutes.js';
import tourRoutes from './routes/tourRoutes.js';
import destinationRoutes from './routes/destinationRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';
import contactRoutes from './routes/contactRoutes.js';
import reviewRoutes from './routes/reviewRoutes.js';
import blogRoutes from './routes/blogRoutes.js';
import statsRoutes from './routes/statsRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';
import seoRoutes from './routes/seoRoutes.js';
import customUrlRoutes from './routes/customUrlRoutes.js';
import megaMenuRoutes from './routes/megaMenuRoutes.js';
import pageRoutes from './routes/pageRoutes.js';
import heroSliderRoutes from './routes/heroSliderRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });
if (!process.env.MYSQL_DATABASE && !process.env.DATABASE_URL) {
  dotenv.config();
}

const app = express();
app.enable('trust proxy');
const PORT = process.env.PORT || 5000;
const API_PREFIX = (process.env.API_PREFIX || '/api').replace(/\/+$/, '');

// Middleware
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}

// Static files for images (serve images from the root images folder and uploaded images)
const rootImagesPath = path.join(__dirname, '../images');
app.use('/images', express.static(rootImagesPath));

const uploadsPath = path.join(__dirname, 'uploads');
app.use('/uploads', express.static(uploadsPath, {
  maxAge: '30d',
  etag: true,
  lastModified: true
}));

// API Routes setup with configurable API_PREFIX
const registerRoutes = (prefix) => {
  app.use(`${prefix}/auth`, authRoutes);
  app.use(`${prefix}/tours`, tourRoutes);
  app.use(`${prefix}/destinations`, destinationRoutes);
  app.use(`${prefix}/category`, destinationRoutes);
  app.use(`${prefix}/categories`, destinationRoutes);
  app.use(`${prefix}/bookings`, bookingRoutes);
  app.use(`${prefix}/contacts`, contactRoutes);
  app.use(`${prefix}/reviews`, reviewRoutes);
  app.use(`${prefix}/blogs`, blogRoutes);
  app.use(`${prefix}/stats`, statsRoutes);
  app.use(`${prefix}/upload`, uploadRoutes);
  app.use(`${prefix}/seo`, seoRoutes);
  app.use(`${prefix}/custom-urls`, customUrlRoutes);
  app.use(`${prefix}/mega-menu`, megaMenuRoutes);
  app.use(`${prefix}/pages`, pageRoutes);
  app.use(`${prefix}/hero-slider`, heroSliderRoutes);
};

// Mount configured API prefix
registerRoutes(API_PREFIX);

// If custom API_PREFIX is set, also maintain /api alias for backward compatibility
if (API_PREFIX !== '/api') {
  registerRoutes('/api');
}

// Health check endpoint
app.get(`${API_PREFIX}/health`, (req, res) => {
  res.json({
    status: 'OK',
    app: 'Jodhpur Voyage API',
    database: 'mysql',
    apiPrefix: API_PREFIX,
    dbStatus: isMySQLConnected() ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString()
  });
});

if (API_PREFIX !== '/api') {
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'OK',
      app: 'Jodhpur Voyage API',
      database: 'mysql',
      apiPrefix: API_PREFIX,
      dbStatus: isMySQLConnected() ? 'connected' : 'disconnected',
      timestamp: new Date().toISOString()
    });
  });
}

// Root API info
const apiInfoHandler = (req, res) => {
  res.json({
    message: 'Bienvenue sur l’API Jodhpur Voyage',
    version: '1.0.0',
    apiPrefix: API_PREFIX,
    documentation: `${API_PREFIX}/health`,
    customUrlsEndpoint: `${API_PREFIX}/custom-urls`
  });
};

app.get('/', apiInfoHandler);
app.get(API_PREFIX, apiInfoHandler);
if (API_PREFIX !== '/api') {
  app.get('/api', apiInfoHandler);
}

// Global 404 Handler
app.use((req, res, next) => {
  res.status(404).json({ message: `Route non trouvée: ${req.originalUrl}` });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Erreur API non interceptée:', err.stack);
  res.status(500).json({
    message: 'Une erreur interne est survenue sur le serveur',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Serveur Backend Jodhpur Voyage démarré sur http://localhost:${PORT}`);
  console.log(`📡 API Health Check disponible sur http://localhost:${PORT}/api/health`);
  connectMySQL();
});

export default app;
