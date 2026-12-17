import { createMySQLModel } from './MySQLModel.js';

const slugify = (str) =>
  String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const Destination = createMySQLModel({
  table: 'cities',
  columns: [
    '_id', 'name', 'slug', 'customUrl', 'region', 'tagline',
    'shortDescription', 'fullDescription', 'bestTimeToVisit', 'climateInfo',
    'image', 'gallery', 'highlights', 'keyAttractions', 'featured', 'published',
    'seoTitle', 'seoDescription', 'seoKeywords',
    'metaTitle', 'metaDescription', 'metaKeywords',
    'createdAt', 'updatedAt'
  ],
  jsonFields: ['gallery', 'highlights', 'keyAttractions'],
  booleanFields: ['featured', 'published'],
  defaults: {
    featured: false,
    published: true,
    gallery: [],
    highlights: [],
    keyAttractions: []
  },
  beforeSave: async (doc) => {
    if (!doc.slug && doc.name) {
      doc.slug = slugify(doc.name);
    }
  }
});

export default Destination;
