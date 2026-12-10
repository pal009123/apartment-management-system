const { Pool } = require("pg");
const { attachDatabasePool } = require("@vercel/functions");
const logger = require("../utils/logger");

let poolInstance = null;

/**
 * Lazily initializes and returns the shared PostgreSQL connection pool
 * connected to Supabase PostgreSQL.
 */
function getPool() {
  if (poolInstance) {
    return poolInstance;
  }

  const connectionString =
    process.env.DATABASE_URL_POOLED || process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured in environment variables");
  }

  const isLocal =
    connectionString.includes("127.0.0.1") ||
    connectionString.includes("localhost");

  poolInstance = new Pool({
    connectionString,
    ssl: isLocal ? false : { rejectUnauthorized: false },
    max: process.env.VERCEL ? 5 : 10,
    idleTimeoutMillis: 20000,
    connectionTimeoutMillis: 10000
  });

  attachDatabasePool(poolInstance);

  poolInstance.on("error", (err) => {
    logger.error("Unexpected PostgreSQL pool error", { error: err.message });
  });

  return poolInstance;
}

async function query(text, params = []) {
  return getPool().query(text, params);
}

async function connectDB() {
  try {
    const res = await query("SELECT current_database() AS db, now() AS server_time");
    logger.info("Supabase PostgreSQL connected", {
      database: res.rows[0]?.db,
      serverTime: res.rows[0]?.server_time
    });
    return true;
  } catch (error) {
    logger.error("Supabase PostgreSQL connection failed", {
      error: error.message,
      stack: error.stack
    });
    process.exit(1);
  }
}

async function checkDatabaseHealth() {
  try {
    if (!process.env.DATABASE_URL && !process.env.DATABASE_URL_POOLED) {
      return "unconfigured";
    }
    await query("SELECT 1");
    return "connected";
  } catch {
    return "disconnected";
  }
}

module.exports = {
  getPool,
  query,
  connectDB,
  checkDatabaseHealth
};
