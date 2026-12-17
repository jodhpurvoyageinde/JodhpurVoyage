import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../.env') });

const mysqlConfig = {
  host: process.env.MYSQL_HOST || '127.0.0.1',
  port: Number(process.env.MYSQL_PORT || 3306),
  user: process.env.MYSQL_USER || 'root',
  password: process.env.MYSQL_PASSWORD ?? '',
  database: process.env.MYSQL_DATABASE || 'jodhpurvoyage',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4'
};

export const pool = mysql.createPool(mysqlConfig);

let mysqlConnected = false;

export const connectMySQL = async () => {
  try {
    const conn = await pool.getConnection();
    await conn.ping();
    conn.release();
    mysqlConnected = true;
    console.log(`🌟 MySQL connecté avec succès (${mysqlConfig.database} @ ${mysqlConfig.host}:${mysqlConfig.port}) !`);
    return true;
  } catch (err) {
    mysqlConnected = false;
    console.error('⚠️ Erreur de connexion MySQL:', err.message);
    return false;
  }
};

export const isMySQLConnected = () => mysqlConnected;

export const query = async (sql, params = []) => {
  const [rows] = await pool.execute(sql, params);
  return rows;
};

export default pool;
