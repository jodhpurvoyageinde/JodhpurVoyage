import { createMySQLModel } from './MySQLModel.js';

const Booking = createMySQLModel({
  table: 'bookings',
  columns: [
    '_id', 'bookingType', 'tourTitle', 'tourSlug', 'destinations',
    'departureDate', 'durationDays', 'adultsCount', 'childrenCount',
    'accommodationType', 'budgetPerPerson', 'interests', 'notes',
    'fullName', 'email', 'phone', 'country', 'preferredContact',
    'status', 'adminNotes', 'createdAt', 'updatedAt'
  ],
  jsonFields: ['destinations', 'interests'],
  defaults: {
    bookingType: 'custom_trip',
    adultsCount: 2,
    childrenCount: 0,
    accommodationType: 'Hôtel de Charme / Haveli',
    country: 'France',
    preferredContact: 'email',
    status: 'nouveau',
    destinations: [],
    interests: []
  }
});

export default Booking;
