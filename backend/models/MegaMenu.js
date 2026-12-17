import { createMySQLModel } from './MySQLModel.js';

const MegaMenu = createMySQLModel({
  table: 'megamenus',
  columns: [
    '_id', 'key', 'topBar', 'aboutMenu', 'destinationsMenu',
    'surMesureMenu', 'infosMenu', 'inspirationMenu',
    'createdAt', 'updatedAt'
  ],
  jsonFields: ['topBar', 'aboutMenu', 'destinationsMenu', 'surMesureMenu', 'infosMenu', 'inspirationMenu'],
  defaults: {
    key: 'default',
    topBar: {},
    aboutMenu: {},
    destinationsMenu: {},
    surMesureMenu: {},
    infosMenu: {},
    inspirationMenu: {}
  }
});

export default MegaMenu;
