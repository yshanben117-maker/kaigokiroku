require('dotenv').config({ path: '.env.local' });
const { Pool } = require('pg');

const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'care_record_app',
  password: process.env.DB_PASSWORD || 'postgres',
  port: parseInt(process.env.DB_PORT || '5432'),
});

async function initDb() {
  const client = await pool.connect();
  try {
    console.log('Creating tables...');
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
    console.log('Tables created successfully.');

    // Create test user (Vulnerability: Weak password hash, just base64 for now for easy testing and as part of the "vulnerable" setup)
    // Actually, let's just insert a plain string or a very weak hash. We will just use 'password123' without hashing.
    console.log('Inserting test data...');
    await client.query(`
      INSERT INTO Staff (login_id, password_hash, name, role)
      VALUES ('admin', 'password123', '管理者（テスト）', 'admin')
      ON CONFLICT (login_id) DO NOTHING;
    `);

    // Generate ~130 dummy residents with max 35 per day
    console.log('Generating dummy residents...');
    const daysCount = [0, 0, 0, 0, 0, 0, 0]; // Sun to Sat
    const residents = [];

    // 苗字と名前のサンプル
    const lastNames = ['佐藤', '鈴木', '高橋', '田中', '伊藤', '渡辺', '山本', '中村', '小林', '加藤', '吉田', '山田', '佐々木', '山口', '松本', '井上', '木村', '林', '斎藤', '清水', '原田', '岡田'];
    const firstNames = ['一', '二郎', '三郎', '太郎', '花子', '春子', '夏子', '秋子', '冬子', 'まさ', 'とみ', 'きよ', 'しず', 'よし', 'まさお', 'ひろし', 'あきら', 'みのる', 'すすむ', 'さちを'];

    for (let i = 1; i <= 130; i++) {
      const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
      const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
      const name = `${lastName} ${firstName}`;

      // Each person comes 1 to 2 times a week on average to keep daily max < 35
      // 130 people * ~1.5 times = 195 visits / 6 days (Mon-Sat) = ~32.5 / day
      const visitDays = [];
      const numVisits = Math.random() > 0.5 ? 2 : 1;

      // Try to pick days that are not fully booked (>34)
      // Assuming Day Care is Mon(1) to Sat(6)
      const availableDays = [1, 2, 3, 4, 5, 6].filter(d => daysCount[d] < 35);

      // Randomly shuffle available days
      for (let j = availableDays.length - 1; j > 0; j--) {
        const k = Math.floor(Math.random() * (j + 1));
        [availableDays[j], availableDays[k]] = [availableDays[k], availableDays[j]];
      }

      // Pick the first 'numVisits' days
      for (let j = 0; j < Math.min(numVisits, availableDays.length); j++) {
        const day = availableDays[j];
        visitDays.push(day);
        daysCount[day]++;
      }

      // Sort days (e.g. "1,3,5")
      const scheduled_days = visitDays.sort().join(',');

      residents.push({ name, scheduled_days });
    }

    console.log('Daily allocation:', daysCount);

    // Batch insert
    let insertQuery = 'INSERT INTO Resident (name, scheduled_days) VALUES ';
    const values = [];
    const paramCount = 2; // name, scheduled_days

    residents.forEach((r, idx) => {
      const baseParam = idx * paramCount;
      insertQuery += `($${baseParam + 1}, $${baseParam + 2}),`;
      values.push(r.name, r.scheduled_days);
    });

    // Remove trailing comma
    insertQuery = insertQuery.slice(0, -1) + ' ON CONFLICT DO NOTHING;';

    await client.query(insertQuery, values);

    console.log('Test data inserted successfully.');
  } catch (err) {
    console.error('Error initializing database:', err);
  } finally {
    client.release();
    pool.end();
  }
}

initDb();
