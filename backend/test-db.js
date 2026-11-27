
import { testConnection, db } from "./config/database.js";

try {
    const connected = await testConnection();

    if (!connected) {
        process.exitCode = 1;
    }
} catch (error) {
    console.error(error);
    process.exitCode = 1;
} finally {
    await db.end();
}
