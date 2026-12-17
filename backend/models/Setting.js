import { createMySQLModel } from './MySQLModel.js';

const Setting = createMySQLModel({
  table: 'settings',
  columns: [
    '_id', 'siteName', 'siteTagline', 'supportEmail', 'supportPhone',
    'address', 'socialLinks', 'currency', 'currencySymbol',
    'bookingConfirmationEmail', 'maintenanceMode', 'createdAt', 'updatedAt'
  ],
  jsonFields: ['socialLinks'],
  booleanFields: ['bookingConfirmationEmail', 'maintenanceMode'],
  defaults: {
    currency: 'EUR',
    currencySymbol: '€',
    bookingConfirmationEmail: true,
    maintenanceMode: false,
    socialLinks: {}
  }
});

export default Setting;
