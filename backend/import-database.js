import 'dotenv/config';
import * as mysql from 'mysql2/promise';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function importDatabase() {
    let connection;

    try {
        connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            port: Number(process.env.DB_PORT || 3306),
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            multipleStatements: true
        });

        console.log('Connected to AWS RDS!');

        const schemaPath = path.join(
            __dirname, 'database', 'schema.sql'
        );

        const seedPath = path.join(
            __dirname, 'database', 'seed.sql'
        );

        const schema = fs.readFileSync(schemaPath, 'utf8');
        const seed = fs.readFileSync(seedPath, 'utf8');

        console.log('Importing schema...');
        await connection.query(schema);
        console.log('Schema imported successfully!');

        console.log('Importing sample data...');
        await connection.query(seed);
        console.log('Seed data imported successfully!');

        const [tables] = await connection.query(
            'SHOW TABLES FROM ecommerce_db'
        );

        console.log('Tables created:', tables.length);
        console.log('Database setup completed!');

    } catch (error) {
        console.error('Import failed:', error.message);
        process.exitCode = 1;
    } finally {
        if (connection) await connection.end();
    }
}

importDatabase();