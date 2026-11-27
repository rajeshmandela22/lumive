
import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();

// Create MySQL connection pool for AWS RDS
const db = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,

    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,

    enableKeepAlive: true,
    keepAliveInitialDelay: 0
});

// Test MySQL database connection
export const testConnection = async () => {
    let connection;

    try {
        connection = await db.getConnection();

        // Verify database connectivity
        await connection.ping();

        console.log("MySQL Database Connected Successfully!");

        return true;

    } catch (error) {
        console.error(
            "Database Connection Failed:",
            error.message
        );

        return false;

    } finally {
        if (connection) {
            connection.release();
        }
    }
};

// Export database pool
export { db };

export default db;
