import { createMySQLModel } from './MySQLModel.js';

const slugify = (str) =>
  String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const BlogPost = createMySQLModel({
  table: 'blogs',
  columns: [
    '_id', 'title', 'slug', 'customUrl', 'excerpt', 'content', 'coverImage',
    'author', 'category', 'categoryId', 'readTime', 'tags', 'cities',
    'published', 'featured', 'seoTitle', 'seoKeywords', 'seoDescription',
    'publishedAt', 'createdAt', 'updatedAt'
  ],
  jsonFields: ['author', 'tags', 'cities'],
  booleanFields: ['published', 'featured'],
  dateFields: ['publishedAt', 'createdAt', 'updatedAt'],
  defaults: {
    published: true,
    featured: false,
    tags: [],
    cities: []
  },
  beforeSave: async (doc) => {
    if (!doc.slug && doc.title) {
      doc.slug = slugify(doc.title);
    }
  }
});

export default BlogPost;
