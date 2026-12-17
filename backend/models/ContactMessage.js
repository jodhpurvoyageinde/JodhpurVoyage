import { createMySQLModel } from './MySQLModel.js';

const ContactMessage = createMySQLModel({
  table: 'contactmessages',
  columns: [
    '_id', 'fullName', 'email', 'phone', 'subject', 'message',
    'status', 'createdAt', 'updatedAt'
  ],
  defaults: {
    status: 'nouveau'
  }
});

export default ContactMessage;
