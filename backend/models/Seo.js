import { createMySQLModel } from './MySQLModel.js';

const Seo = createMySQLModel({
  table: 'seos',
  columns: [
    '_id', 'pageKey', 'pageName', 'title', 'description', 'keywords',
    'ogTitle', 'ogDescription', 'ogImage', 'canonicalUrl', 'structuredData',
    'createdAt', 'updatedAt'
  ]
});

export default Seo;
