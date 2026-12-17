import { createMySQLModel } from './MySQLModel.js';

const CustomUrl = createMySQLModel({
  table: 'customurls',
  columns: [
    '_id', 'customPath', 'targetUrl', 'targetType', 'targetId',
    'redirectType', 'active', 'description', 'createdAt', 'updatedAt'
  ],
  booleanFields: ['active'],
  defaults: {
    targetType: 'custom',
    redirectType: 200,
    active: true
  }
});

export default CustomUrl;
