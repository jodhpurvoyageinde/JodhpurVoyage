import { createMySQLModel } from './MySQLModel.js';

const slugify = (str) =>
  String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const DestinationCategory = createMySQLModel({
  table: 'destinationcategories',
  columns: [
    '_id', 'name', 'slug', 'tagline', 'description', 'coverImage',
    'order', 'status', 'createdAt', 'updatedAt'
  ],
  defaults: {
    order: 0,
    status: 'active'
  },
  beforeSave: async (doc) => {
    if (!doc.slug && doc.name) {
      doc.slug = slugify(doc.name);
    }
  }
});

export default DestinationCategory;
