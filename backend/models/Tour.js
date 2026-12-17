import { createMySQLModel } from './MySQLModel.js';

const slugify = (str) =>
  String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const Tour = createMySQLModel({
  table: 'tours',
  columns: [
    '_id', 'wordpressId', 'title', 'slug', 'customUrl', 'subtitle', 'badge',
    'category', 'categoryId', 'categories', 'region', 'location', 'theme',
    'duration', 'daysCount', 'price', 'priceUnit', 'rating', 'reviewCount',
    'image', 'coverImage', 'gallery', 'excerpt', 'overview', 'content',
    'highlights', 'inclusions', 'exclusions', 'itinerary', 'faq', 'cities',
    'tags', 'tagsDetails', 'author', 'readTime', 'views', 'featured',
    'published', 'cultureSafari', 'status', 'originalUrl',
    'seoTitle', 'seoDescription', 'seoKeywords',
    'metaTitle', 'metaDescription', 'metaKeywords',
    'publishedAt', 'modifiedAt', 'createdAt', 'updatedAt'
  ],
  jsonFields: [
    'categories', 'gallery', 'highlights', 'inclusions', 'exclusions',
    'itinerary', 'faq', 'cities', 'tags', 'tagsDetails', 'author'
  ],
  booleanFields: ['featured', 'published', 'cultureSafari'],
  dateFields: ['publishedAt', 'modifiedAt', 'createdAt', 'updatedAt'],
  defaults: {
    price: 0,
    priceUnit: '€',
    rating: 5,
    reviewCount: 0,
    daysCount: 0,
    views: 0,
    featured: false,
    published: true,
    cultureSafari: false,
    status: 'publish',
    gallery: [],
    highlights: [],
    inclusions: [],
    exclusions: [],
    itinerary: [],
    faq: [],
    cities: [],
    tags: [],
    categories: []
  },
  beforeSave: async (doc) => {
    if (!doc.slug && doc.title) {
      doc.slug = slugify(doc.title);
    }
  }
});

export default Tour;
