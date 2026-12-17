import { isMySQLConnected } from './config/mysql.js';

// In-Memory store fallback (when MySQL is unavailable)
export const memoryStore = {
  users: [],
  tours: [],
  destinations: [],
  reviews: [],
  blogs: [],
  bookings: [],
  contacts: [],
  seo: [],
  heroSliders: []
};

export const isMongoConnected = () => isMySQLConnected();
export const isDbConnected = () => isMySQLConnected();
