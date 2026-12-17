import mongoose from 'mongoose';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../.env') });

const MYSQL_CONFIG = {
  host: process.env.MYSQL_HOST || '127.0.0.1',
  port: Number(process.env.MYSQL_PORT || 3306),
  user: process.env.MYSQL_USER || 'root',
  password: process.env.MYSQL_PASSWORD ?? '',
  database: process.env.MYSQL_DATABASE || 'jodhpurvoyage',
  multipleStatements: true,
  charset: 'utf8mb4'
};

const toMysqlDateTime = (val) => {
  if (!val) return null;
  const d = val instanceof Date ? val : new Date(val);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 19).replace('T', ' ');
};

const toJson = (val, fallback = null) => {
  if (val === undefined || val === null) {
    return fallback !== null ? JSON.stringify(fallback) : null;
  }
  return JSON.stringify(val);
};

const toBool = (val, defaultVal = false) => {
  if (val === undefined || val === null) return defaultVal ? 1 : 0;
  return val ? 1 : 0;
};

const SCHEMA_SQL = `
CREATE DATABASE IF NOT EXISTS \`${MYSQL_CONFIG.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE \`${MYSQL_CONFIG.database}\`;

CREATE TABLE IF NOT EXISTS users (
  _id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role VARCHAR(50) DEFAULT 'admin',
  createdAt DATETIME NULL,
  updatedAt DATETIME NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS tours (
  _id VARCHAR(64) PRIMARY KEY,
  wordpressId INT NULL,
  title VARCHAR(500) NOT NULL,
  slug VARCHAR(255) NOT NULL UNIQUE,
  customUrl VARCHAR(500) NULL,
  subtitle TEXT NULL,
  badge VARCHAR(100) NULL,
  category TEXT NULL,
  categoryId VARCHAR(64) NULL,
  categories JSON NULL,
  region TEXT NULL,
  location TEXT NULL,
  theme TEXT NULL,
  duration VARCHAR(255) NULL,
  daysCount INT DEFAULT 0,
  price DECIMAL(10,2) DEFAULT 0,
  priceUnit VARCHAR(50) DEFAULT '€',
  rating DECIMAL(3,2) DEFAULT 5.00,
  reviewCount INT DEFAULT 0,
  image TEXT NULL,
  coverImage TEXT NULL,
  gallery JSON NULL,
  excerpt LONGTEXT NULL,
  overview LONGTEXT NULL,
  content LONGTEXT NULL,
  highlights JSON NULL,
  inclusions JSON NULL,
  exclusions JSON NULL,
  itinerary JSON NULL,
  faq JSON NULL,
  cities JSON NULL,
  tags JSON NULL,
  tagsDetails JSON NULL,
  author JSON NULL,
  readTime VARCHAR(50) NULL,
  views INT DEFAULT 0,
  featured TINYINT(1) DEFAULT 0,
  published TINYINT(1) DEFAULT 1,
  cultureSafari TINYINT(1) DEFAULT 0,
  status VARCHAR(50) DEFAULT 'publish',
  originalUrl TEXT NULL,
  seoTitle VARCHAR(500) NULL,
  seoDescription TEXT NULL,
  seoKeywords TEXT NULL,
  metaTitle VARCHAR(500) NULL,
  metaDescription TEXT NULL,
  metaKeywords TEXT NULL,
  publishedAt DATETIME NULL,
  modifiedAt DATETIME NULL,
  createdAt DATETIME NULL,
  updatedAt DATETIME NULL,
  INDEX idx_tours_slug (slug),
  INDEX idx_tours_published (published),
  INDEX idx_tours_featured (featured),
  INDEX idx_tours_category (category(191))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS destinationcategories (
  _id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL UNIQUE,
  tagline TEXT NULL,
  description LONGTEXT NULL,
  coverImage TEXT NULL,
  \`order\` INT DEFAULT 0,
  status VARCHAR(50) DEFAULT 'active',
  createdAt DATETIME NULL,
  updatedAt DATETIME NULL,
  INDEX idx_destcat_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS cities (
  _id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL UNIQUE,
  customUrl VARCHAR(500) NULL,
  region VARCHAR(255) NULL,
  tagline TEXT NULL,
  shortDescription LONGTEXT NULL,
  fullDescription LONGTEXT NULL,
  bestTimeToVisit VARCHAR(255) NULL,
  climateInfo TEXT NULL,
  image TEXT NULL,
  gallery JSON NULL,
  highlights JSON NULL,
  keyAttractions JSON NULL,
  featured TINYINT(1) DEFAULT 0,
  published TINYINT(1) DEFAULT 1,
  seoTitle VARCHAR(500) NULL,
  seoDescription TEXT NULL,
  seoKeywords TEXT NULL,
  metaTitle VARCHAR(500) NULL,
  metaDescription TEXT NULL,
  metaKeywords TEXT NULL,
  createdAt DATETIME NULL,
  updatedAt DATETIME NULL,
  INDEX idx_cities_slug (slug),
  INDEX idx_cities_published (published)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS destinations LIKE cities;

CREATE TABLE IF NOT EXISTS blogs (
  _id VARCHAR(64) PRIMARY KEY,
  title VARCHAR(500) NOT NULL,
  slug VARCHAR(255) NOT NULL UNIQUE,
  customUrl VARCHAR(500) NULL,
  excerpt LONGTEXT NULL,
  content LONGTEXT NULL,
  coverImage TEXT NULL,
  author JSON NULL,
  category VARCHAR(255) NULL,
  categoryId VARCHAR(64) NULL,
  readTime VARCHAR(50) NULL,
  tags JSON NULL,
  cities JSON NULL,
  published TINYINT(1) DEFAULT 1,
  featured TINYINT(1) DEFAULT 0,
  seoTitle VARCHAR(500) NULL,
  seoKeywords TEXT NULL,
  seoDescription TEXT NULL,
  publishedAt DATETIME NULL,
  createdAt DATETIME NULL,
  updatedAt DATETIME NULL,
  INDEX idx_blogs_slug (slug),
  INDEX idx_blogs_published (published)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS blogposts LIKE blogs;

CREATE TABLE IF NOT EXISTS commentaires (
  _id VARCHAR(64) PRIMARY KEY,
  slug VARCHAR(255) NULL,
  heading VARCHAR(500) NULL,
  title VARCHAR(500) NULL,
  image TEXT NULL,
  img TEXT NULL,
  shortDescription LONGTEXT NULL,
  longDescription LONGTEXT NULL,
  comment LONGTEXT NULL,
  excerpt LONGTEXT NULL,
  authorName VARCHAR(255) NULL,
  authorCity VARCHAR(255) NULL,
  tourTitle VARCHAR(500) NULL,
  category VARCHAR(255) NULL,
  rating DECIMAL(3,2) DEFAULT 5.00,
  travelDate VARCHAR(100) NULL,
  status VARCHAR(50) DEFAULT 'approved',
  featured TINYINT(1) DEFAULT 0,
  createdAt DATETIME NULL,
  updatedAt DATETIME NULL,
  INDEX idx_commentaires_slug (slug),
  INDEX idx_commentaires_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS reviews LIKE commentaires;

CREATE TABLE IF NOT EXISTS bookings (
  _id VARCHAR(64) PRIMARY KEY,
  bookingType VARCHAR(50) DEFAULT 'custom_trip',
  tourTitle VARCHAR(500) NULL,
  tourSlug VARCHAR(255) NULL,
  destinations JSON NULL,
  departureDate VARCHAR(100) NULL,
  durationDays VARCHAR(50) NULL,
  adultsCount INT DEFAULT 2,
  childrenCount INT DEFAULT 0,
  accommodationType VARCHAR(255) DEFAULT 'Hôtel de Charme / Haveli',
  budgetPerPerson VARCHAR(100) NULL,
  interests JSON NULL,
  notes LONGTEXT NULL,
  fullName VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(100) NOT NULL,
  country VARCHAR(100) DEFAULT 'France',
  preferredContact VARCHAR(50) DEFAULT 'email',
  status VARCHAR(50) DEFAULT 'nouveau',
  adminNotes LONGTEXT NULL,
  createdAt DATETIME NULL,
  updatedAt DATETIME NULL,
  INDEX idx_bookings_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS contactmessages (
  _id VARCHAR(64) PRIMARY KEY,
  fullName VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(100) NULL,
  subject VARCHAR(500) NULL,
  message LONGTEXT NOT NULL,
  status VARCHAR(50) DEFAULT 'nouveau',
  createdAt DATETIME NULL,
  updatedAt DATETIME NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS herosliders (
  _id VARCHAR(64) PRIMARY KEY,
  image TEXT NULL,
  badge VARCHAR(255) NULL,
  badgeIcon VARCHAR(100) NULL,
  title VARCHAR(500) NULL,
  titleHighlight VARCHAR(255) NULL,
  description LONGTEXT NULL,
  \`order\` INT DEFAULT 0,
  isActive TINYINT(1) DEFAULT 1,
  createdAt DATETIME NULL,
  updatedAt DATETIME NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS megamenus (
  _id VARCHAR(64) PRIMARY KEY,
  \`key\` VARCHAR(100) NOT NULL UNIQUE,
  topBar JSON NULL,
  aboutMenu JSON NULL,
  destinationsMenu JSON NULL,
  surMesureMenu JSON NULL,
  infosMenu JSON NULL,
  inspirationMenu JSON NULL,
  createdAt DATETIME NULL,
  updatedAt DATETIME NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS pagecontents (
  _id VARCHAR(64) PRIMARY KEY,
  pageKey VARCHAR(150) NOT NULL UNIQUE,
  title VARCHAR(500) NULL,
  content JSON NULL,
  createdAt DATETIME NULL,
  updatedAt DATETIME NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS whowearecontents (
  _id VARCHAR(64) PRIMARY KEY,
  \`key\` VARCHAR(100) NOT NULL UNIQUE,
  overview JSON NULL,
  landing JSON NULL,
  whoAreWe JSON NULL,
  teamPage JSON NULL,
  updatedBy JSON NULL,
  createdAt DATETIME NULL,
  updatedAt DATETIME NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS posts (
  _id VARCHAR(64) PRIMARY KEY,
  wordpressId INT NULL,
  title VARCHAR(500) NOT NULL,
  slug VARCHAR(255) NOT NULL,
  excerpt LONGTEXT NULL,
  content LONGTEXT NULL,
  coverImage TEXT NULL,
  category VARCHAR(255) NULL,
  categories JSON NULL,
  tags JSON NULL,
  tagsDetails JSON NULL,
  author JSON NULL,
  readTime VARCHAR(50) NULL,
  views INT DEFAULT 0,
  featured TINYINT(1) DEFAULT 0,
  status VARCHAR(50) DEFAULT 'publish',
  originalUrl TEXT NULL,
  publishedAt DATETIME NULL,
  modifiedAt DATETIME NULL,
  createdAt DATETIME NULL,
  updatedAt DATETIME NULL,
  INDEX idx_posts_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS seos (
  _id VARCHAR(64) PRIMARY KEY,
  pageKey VARCHAR(150) NOT NULL UNIQUE,
  pageName VARCHAR(255) NULL,
  title VARCHAR(500) NULL,
  description TEXT NULL,
  keywords TEXT NULL,
  ogTitle VARCHAR(500) NULL,
  ogDescription TEXT NULL,
  ogImage TEXT NULL,
  canonicalUrl TEXT NULL,
  structuredData LONGTEXT NULL,
  createdAt DATETIME NULL,
  updatedAt DATETIME NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS customurls (
  _id VARCHAR(64) PRIMARY KEY,
  customPath VARCHAR(500) NOT NULL UNIQUE,
  targetUrl VARCHAR(500) NOT NULL,
  targetType VARCHAR(50) DEFAULT 'custom',
  targetId VARCHAR(100) NULL,
  redirectType INT DEFAULT 200,
  active TINYINT(1) DEFAULT 1,
  description TEXT NULL,
  createdAt DATETIME NULL,
  updatedAt DATETIME NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS teams (
  _id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  role VARCHAR(255) NULL,
  bio LONGTEXT NULL,
  image TEXT NULL,
  \`order\` INT DEFAULT 0,
  experienceYears INT DEFAULT 0,
  socials JSON NULL,
  status VARCHAR(50) DEFAULT 'active',
  createdAt DATETIME NULL,
  updatedAt DATETIME NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS settings (
  _id VARCHAR(64) PRIMARY KEY,
  siteName VARCHAR(255) NULL,
  siteTagline VARCHAR(500) NULL,
  supportEmail VARCHAR(255) NULL,
  supportPhone VARCHAR(100) NULL,
  address TEXT NULL,
  socialLinks JSON NULL,
  currency VARCHAR(20) DEFAULT 'EUR',
  currencySymbol VARCHAR(10) DEFAULT '€',
  bookingConfirmationEmail TINYINT(1) DEFAULT 1,
  maintenanceMode TINYINT(1) DEFAULT 0,
  createdAt DATETIME NULL,
  updatedAt DATETIME NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
`;

const upsertDoc = async (conn, table, cols, values) => {
  const placeholders = cols.map(() => '?').join(', ');
  const colNames = cols.map((c) => `\`${c}\``).join(', ');
  const updates = cols
    .filter((c) => c !== '_id')
    .map((c) => `\`${c}\` = VALUES(\`${c}\`)`)
    .join(', ');
  const sql = `INSERT INTO \`${table}\` (${colNames}) VALUES (${placeholders}) ON DUPLICATE KEY UPDATE ${updates}`;
  await conn.execute(sql, values);
};

async function migrate() {
  console.log('🔌 Connecting to MongoDB...');
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  const db = mongoose.connection.db;
  console.log('✅ MongoDB connected.');

  console.log('🔌 Connecting to MySQL...');
  const conn = await mysql.createConnection({
    host: MYSQL_CONFIG.host,
    port: MYSQL_CONFIG.port,
    user: MYSQL_CONFIG.user,
    password: MYSQL_CONFIG.password,
    multipleStatements: true,
    charset: 'utf8mb4'
  });

  console.log('🏗️ Creating MySQL database & tables...');
  await conn.query(SCHEMA_SQL);
  console.log('✅ MySQL schema ready.');

  const migrateCollection = async (collectionName, tableName, mapper) => {
    const docs = await db.collection(collectionName).find({}).toArray();
    for (const doc of docs) {
      const { cols, vals } = mapper(doc);
      await upsertDoc(conn, tableName, cols, vals);
    }
    const [countRows] = await conn.execute(`SELECT COUNT(*) AS cnt FROM \`${tableName}\``);
    console.log(`📦 ${collectionName} -> ${tableName}: MongoDB=${docs.length}, MySQL=${countRows[0].cnt}`);
  };

  await migrateCollection('users', 'users', (d) => ({
    cols: ['_id', 'name', 'email', 'password', 'role', 'createdAt', 'updatedAt'],
    vals: [String(d._id), d.name || '', d.email || '', d.password || '', d.role || 'admin', toMysqlDateTime(d.createdAt), toMysqlDateTime(d.updatedAt)]
  }));

  await migrateCollection('destinationcategories', 'destinationcategories', (d) => ({
    cols: ['_id', 'name', 'slug', 'tagline', 'description', 'coverImage', 'order', 'status', 'createdAt', 'updatedAt'],
    vals: [String(d._id), d.name || '', d.slug || '', d.tagline || null, d.description || null, d.coverImage || null, d.order ?? 0, d.status || 'active', toMysqlDateTime(d.createdAt), toMysqlDateTime(d.updatedAt)]
  }));

  await migrateCollection('cities', 'cities', (d) => ({
    cols: ['_id', 'name', 'slug', 'customUrl', 'region', 'tagline', 'shortDescription', 'fullDescription', 'bestTimeToVisit', 'climateInfo', 'image', 'gallery', 'highlights', 'keyAttractions', 'featured', 'published', 'seoTitle', 'seoDescription', 'seoKeywords', 'metaTitle', 'metaDescription', 'metaKeywords', 'createdAt', 'updatedAt'],
    vals: [String(d._id), d.name || '', d.slug || '', d.customUrl || null, d.region || null, d.tagline || null, d.shortDescription || null, d.fullDescription || null, d.bestTimeToVisit || null, d.climateInfo || null, d.image || null, toJson(d.gallery, []), toJson(d.highlights, []), toJson(d.keyAttractions, []), toBool(d.featured, false), toBool(d.published, true), d.seoTitle || null, d.seoDescription || null, d.seoKeywords || null, d.metaTitle || null, d.metaDescription || null, d.metaKeywords || null, toMysqlDateTime(d.createdAt), toMysqlDateTime(d.updatedAt)]
  }));

  await migrateCollection('tours', 'tours', (d) => ({
    cols: ['_id', 'wordpressId', 'title', 'slug', 'customUrl', 'subtitle', 'badge', 'category', 'categoryId', 'categories', 'region', 'location', 'theme', 'duration', 'daysCount', 'price', 'priceUnit', 'rating', 'reviewCount', 'image', 'coverImage', 'gallery', 'excerpt', 'overview', 'content', 'highlights', 'inclusions', 'exclusions', 'itinerary', 'faq', 'cities', 'tags', 'tagsDetails', 'author', 'readTime', 'views', 'featured', 'published', 'cultureSafari', 'status', 'originalUrl', 'seoTitle', 'seoDescription', 'seoKeywords', 'metaTitle', 'metaDescription', 'metaKeywords', 'publishedAt', 'modifiedAt', 'createdAt', 'updatedAt'],
    vals: [String(d._id), d.wordpressId ?? null, d.title || '', d.slug || '', d.customUrl || null, d.subtitle || null, d.badge || null, d.category || null, d.categoryId ? String(d.categoryId) : null, toJson(d.categories, []), d.region || null, d.location || null, d.theme || null, d.duration || null, d.daysCount ?? 0, d.price ?? 0, d.priceUnit || '€', d.rating ?? 5, d.reviewCount ?? 0, d.image || null, d.coverImage || null, toJson(d.gallery, []), d.excerpt || null, d.overview || null, d.content || null, toJson(d.highlights, []), toJson(d.inclusions, []), toJson(d.exclusions, []), toJson(d.itinerary, []), toJson(d.faq, []), toJson(d.cities, []), toJson(d.tags, []), toJson(d.tagsDetails, []), toJson(d.author, null), d.readTime || null, d.views ?? 0, toBool(d.featured, false), toBool(d.published, true), toBool(d.cultureSafari, false), d.status || 'publish', d.originalUrl || null, d.seoTitle || null, d.seoDescription || null, d.seoKeywords || null, d.metaTitle || null, d.metaDescription || null, d.metaKeywords || null, toMysqlDateTime(d.publishedAt), toMysqlDateTime(d.modifiedAt), toMysqlDateTime(d.createdAt), toMysqlDateTime(d.updatedAt)]
  }));

  await migrateCollection('blogs', 'blogs', (d) => ({
    cols: ['_id', 'title', 'slug', 'customUrl', 'excerpt', 'content', 'coverImage', 'author', 'category', 'categoryId', 'readTime', 'tags', 'cities', 'published', 'featured', 'seoTitle', 'seoKeywords', 'seoDescription', 'publishedAt', 'createdAt', 'updatedAt'],
    vals: [String(d._id), d.title || '', d.slug || '', d.customUrl || null, d.excerpt || null, d.content || null, d.coverImage || null, toJson(d.author, null), d.category || null, d.categoryId ? String(d.categoryId) : null, d.readTime || null, toJson(d.tags, []), toJson(d.cities, []), toBool(d.published, true), toBool(d.featured, false), d.seoTitle || null, d.seoKeywords || null, d.seoDescription || null, toMysqlDateTime(d.publishedAt), toMysqlDateTime(d.createdAt), toMysqlDateTime(d.updatedAt)]
  }));

  await migrateCollection('commentaires', 'commentaires', (d) => ({
    cols: ['_id', 'slug', 'heading', 'title', 'image', 'img', 'shortDescription', 'longDescription', 'comment', 'excerpt', 'authorName', 'authorCity', 'tourTitle', 'category', 'rating', 'travelDate', 'status', 'featured', 'createdAt', 'updatedAt'],
    vals: [String(d._id), d.slug || null, d.heading || null, d.title || null, d.image || null, d.img || null, d.shortDescription || null, d.longDescription || null, d.comment || null, d.excerpt || null, d.authorName || null, d.authorCity || null, d.tourTitle || null, d.category || null, d.rating ?? 5, d.travelDate || null, d.status || 'approved', toBool(d.featured, false), toMysqlDateTime(d.createdAt), toMysqlDateTime(d.updatedAt)]
  }));

  await migrateCollection('contactmessages', 'contactmessages', (d) => ({
    cols: ['_id', 'fullName', 'email', 'phone', 'subject', 'message', 'status', 'createdAt', 'updatedAt'],
    vals: [String(d._id), d.fullName || '', d.email || '', d.phone || null, d.subject || null, d.message || '', d.status || 'nouveau', toMysqlDateTime(d.createdAt), toMysqlDateTime(d.updatedAt)]
  }));

  await migrateCollection('herosliders', 'herosliders', (d) => ({
    cols: ['_id', 'image', 'badge', 'badgeIcon', 'title', 'titleHighlight', 'description', 'order', 'isActive', 'createdAt', 'updatedAt'],
    vals: [String(d._id), d.image || null, d.badge || null, d.badgeIcon || null, d.title || null, d.titleHighlight || null, d.description || null, d.order ?? 0, toBool(d.isActive, true), toMysqlDateTime(d.createdAt), toMysqlDateTime(d.updatedAt)]
  }));

  await migrateCollection('megamenus', 'megamenus', (d) => ({
    cols: ['_id', 'key', 'topBar', 'aboutMenu', 'destinationsMenu', 'surMesureMenu', 'infosMenu', 'inspirationMenu', 'createdAt', 'updatedAt'],
    vals: [String(d._id), d.key || 'default', toJson(d.topBar, {}), toJson(d.aboutMenu, {}), toJson(d.destinationsMenu, {}), toJson(d.surMesureMenu, {}), toJson(d.infosMenu, {}), toJson(d.inspirationMenu, {}), toMysqlDateTime(d.createdAt), toMysqlDateTime(d.updatedAt)]
  }));

  await migrateCollection('pagecontents', 'pagecontents', (d) => ({
    cols: ['_id', 'pageKey', 'title', 'content', 'createdAt', 'updatedAt'],
    vals: [String(d._id), d.pageKey || '', d.title || null, toJson(d.content, {}), toMysqlDateTime(d.createdAt), toMysqlDateTime(d.updatedAt)]
  }));

  await migrateCollection('whowearecontents', 'whowearecontents', (d) => ({
    cols: ['_id', 'key', 'overview', 'landing', 'whoAreWe', 'teamPage', 'updatedBy', 'createdAt', 'updatedAt'],
    vals: [String(d._id), d.key || 'default', toJson(d.overview, {}), toJson(d.landing, {}), toJson(d.whoAreWe, {}), toJson(d.teamPage, {}), toJson(d.updatedBy, null), toMysqlDateTime(d.createdAt), toMysqlDateTime(d.updatedAt)]
  }));

  await migrateCollection('posts', 'posts', (d) => ({
    cols: ['_id', 'wordpressId', 'title', 'slug', 'excerpt', 'content', 'coverImage', 'category', 'categories', 'tags', 'tagsDetails', 'author', 'readTime', 'views', 'featured', 'status', 'originalUrl', 'publishedAt', 'modifiedAt', 'createdAt', 'updatedAt'],
    vals: [String(d._id), d.wordpressId ?? null, d.title || '', d.slug || '', d.excerpt || null, d.content || null, d.coverImage || null, d.category || null, toJson(d.categories, []), toJson(d.tags, []), toJson(d.tagsDetails, []), toJson(d.author, null), d.readTime || null, d.views ?? 0, toBool(d.featured, false), d.status || 'publish', d.originalUrl || null, toMysqlDateTime(d.publishedAt), toMysqlDateTime(d.modifiedAt), toMysqlDateTime(d.createdAt), toMysqlDateTime(d.updatedAt)]
  }));

  await migrateCollection('seos', 'seos', (d) => ({
    cols: ['_id', 'pageKey', 'pageName', 'title', 'description', 'keywords', 'ogTitle', 'ogDescription', 'ogImage', 'canonicalUrl', 'structuredData', 'createdAt', 'updatedAt'],
    vals: [String(d._id), d.pageKey || '', d.pageName || null, d.title || null, d.description || null, d.keywords || null, d.ogTitle || null, d.ogDescription || null, d.ogImage || null, d.canonicalUrl || null, typeof d.structuredData === 'string' ? d.structuredData : toJson(d.structuredData, null), toMysqlDateTime(d.createdAt), toMysqlDateTime(d.updatedAt)]
  }));

  await migrateCollection('customurls', 'customurls', (d) => ({
    cols: ['_id', 'customPath', 'targetUrl', 'targetType', 'targetId', 'redirectType', 'active', 'description', 'createdAt', 'updatedAt'],
    vals: [String(d._id), d.customPath || '', d.targetUrl || '', d.targetType || 'custom', d.targetId ? String(d.targetId) : null, d.redirectType ?? 200, toBool(d.active, true), d.description || null, toMysqlDateTime(d.createdAt), toMysqlDateTime(d.updatedAt)]
  }));

  await migrateCollection('teams', 'teams', (d) => ({
    cols: ['_id', 'name', 'role', 'bio', 'image', 'order', 'experienceYears', 'socials', 'status', 'createdAt', 'updatedAt'],
    vals: [String(d._id), d.name || '', d.role || null, d.bio || null, d.image || null, d.order ?? 0, d.experienceYears ?? 0, toJson(d.socials, {}), d.status || 'active', toMysqlDateTime(d.createdAt), toMysqlDateTime(d.updatedAt)]
  }));

  await migrateCollection('settings', 'settings', (d) => ({
    cols: ['_id', 'siteName', 'siteTagline', 'supportEmail', 'supportPhone', 'address', 'socialLinks', 'currency', 'currencySymbol', 'bookingConfirmationEmail', 'maintenanceMode', 'createdAt', 'updatedAt'],
    vals: [String(d._id), d.siteName || null, d.siteTagline || null, d.supportEmail || null, d.supportPhone || null, d.address || null, toJson(d.socialLinks, {}), d.currency || 'EUR', d.currencySymbol || '€', toBool(d.bookingConfirmationEmail, true), toBool(d.maintenanceMode, false), toMysqlDateTime(d.createdAt), toMysqlDateTime(d.updatedAt)]
  }));

  await conn.end();
  await mongoose.disconnect();
  console.log('🎉 Full MongoDB -> MySQL migration completed!');
}

migrate().catch((err) => {
  console.error('❌ Migration failed:', err);
  process.exit(1);
});
