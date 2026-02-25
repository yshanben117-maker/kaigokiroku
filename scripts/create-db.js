const { Client } = require('pg');
require('dotenv').config({ path: '.env.local' });

async function createDb() {
    const client = new Client({
        user: process.env.DB_USER || 'postgres',
        host: process.env.DB_HOST || '127.0.0.1',
        database: 'postgres',
        password: process.env.DB_PASSWORD || 'postgres',
        port: parseInt(process.env.DB_PORT || '5432'),
    });

    try {
        await client.connect();
        const res = await client.query("SELECT datname FROM pg_database WHERE datname = 'care_record_app'");
        if (res.rowCount === 0) {
            console.log('Creating database care_record_app...');
            await client.query('CREATE DATABASE care_record_app');
            console.log('Database created.');
        } else {
            console.log('Database already exists.');
        }
    } catch (err) {
        console.error('Error:', err);
    } finally {
        await client.end();
    }
}

createDb();
