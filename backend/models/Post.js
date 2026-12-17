import { createMySQLModel } from './MySQLModel.js';

const Post = createMySQLModel({
  table: 'posts',
  columns: [
    '_id', 'wordpressId', 'title', 'slug', 'excerpt', 'content', 'coverImage',
    'category', 'categories', 'tags', 'tagsDetails', 'author', 'readTime',
    'views', 'featured', 'status', 'originalUrl',
    'publishedAt', 'modifiedAt', 'createdAt', 'updatedAt'
  ],
  jsonFields: ['categories', 'tags', 'tagsDetails', 'author'],
  booleanFields: ['featured'],
  dateFields: ['publishedAt', 'modifiedAt', 'createdAt', 'updatedAt'],
  defaults: {
    views: 0,
    featured: false,
    status: 'publish',
    categories: [],
    tags: [],
    tagsDetails: []
  }
});

export default Post;
