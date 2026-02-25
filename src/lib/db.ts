import { Pool } from 'pg';

const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'care_record_app',
  password: process.env.DB_PASSWORD || 'postgres',
  port: parseInt(process.env.DB_PORT || '5432'),
});

export const query = (text: string, params?: any[]) => {
  return pool.query(text, params);
};

export async function initDb() {
  const client = await pool.connect();
  try {
    await client.query(`
      DROP TABLE IF EXISTS DailyRecord, Resident, Staff CASCADE;

      CREATE TABLE Staff (
        id SERIAL PRIMARY KEY,
        login_id VARCHAR(50) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        name VARCHAR(100) NOT NULL,
        role VARCHAR(20) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE Resident (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        scheduled_days VARCHAR(50),
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE DailyRecord (
        id SERIAL PRIMARY KEY,
        resident_id INTEGER REFERENCES Resident(id),
        record_date DATE NOT NULL,
        attendance VARCHAR(20) DEFAULT '出席',
        temperature DECIMAL(4,1),
        bp_high INTEGER,
        bp_low INTEGER,
        pulse INTEGER,
        spo2 INTEGER,
        meal_amount INTEGER,
        meal_type VARCHAR(50),
        excretion VARCHAR(255),
        bathing BOOLEAN DEFAULT false,
        memo TEXT,
        created_by INTEGER REFERENCES Staff(id),
        updated_by INTEGER REFERENCES Staff(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('Database tables initialized successfully');
  } catch (err) {
    console.error('Error initializing database tables:', err);
  } finally {
    client.release();
  }
}
