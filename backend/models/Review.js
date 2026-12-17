import { createMySQLModel } from './MySQLModel.js';

const Review = createMySQLModel({
  table: 'commentaires',
  columns: [
    '_id', 'slug', 'heading', 'title', 'image', 'img',
    'shortDescription', 'longDescription', 'comment', 'excerpt',
    'authorName', 'authorCity', 'tourTitle', 'category', 'rating',
    'travelDate', 'status', 'featured', 'createdAt', 'updatedAt'
  ],
  booleanFields: ['featured'],
  defaults: {
    rating: 5,
    status: 'approved',
    featured: false
  }
});

export default Review;
