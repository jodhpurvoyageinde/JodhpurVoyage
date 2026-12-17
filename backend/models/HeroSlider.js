import { createMySQLModel } from './MySQLModel.js';

const HeroSlider = createMySQLModel({
  table: 'herosliders',
  columns: [
    '_id', 'image', 'badge', 'badgeIcon', 'title', 'titleHighlight',
    'description', 'order', 'isActive', 'createdAt', 'updatedAt'
  ],
  booleanFields: ['isActive'],
  defaults: {
    order: 0,
    isActive: true
  }
});

export default HeroSlider;
