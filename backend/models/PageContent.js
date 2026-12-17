import { createMySQLModel } from './MySQLModel.js';

const PageContent = createMySQLModel({
  table: 'pagecontents',
  columns: ['_id', 'pageKey', 'title', 'content', 'createdAt', 'updatedAt'],
  jsonFields: ['content'],
  defaults: {
    content: {}
  }
});

export default PageContent;
