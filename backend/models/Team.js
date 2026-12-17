import { createMySQLModel } from './MySQLModel.js';

const Team = createMySQLModel({
  table: 'teams',
  columns: [
    '_id', 'name', 'role', 'bio', 'image', 'order',
    'experienceYears', 'socials', 'status', 'createdAt', 'updatedAt'
  ],
  jsonFields: ['socials'],
  defaults: {
    order: 0,
    experienceYears: 0,
    socials: {},
    status: 'active'
  }
});

export default Team;
