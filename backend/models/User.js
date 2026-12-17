import bcrypt from 'bcryptjs';
import { createMySQLModel } from './MySQLModel.js';

const User = createMySQLModel({
  table: 'users',
  columns: ['_id', 'name', 'email', 'password', 'role', 'createdAt', 'updatedAt'],
  defaults: { role: 'admin' },
  beforeSave: async (doc) => {
    if (doc.email) doc.email = doc.email.toLowerCase().trim();
    if (doc.password && !doc.password.startsWith('$2a$') && !doc.password.startsWith('$2b$')) {
      const salt = await bcrypt.genSalt(10);
      doc.password = await bcrypt.hash(doc.password, salt);
    }
  },
  methods: {
    async matchPassword(enteredPassword) {
      return await bcrypt.compare(enteredPassword, this.password);
    }
  }
});

export default User;
