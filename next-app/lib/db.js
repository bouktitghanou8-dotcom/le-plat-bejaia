import "server-only";
import mysql from "mysql2/promise";

const pool =
  globalThis.__mysqlPool ??
  mysql.createPool({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "multi_restaurant",
    waitForConnections: true,
    connectionLimit: 10,
    namedPlaceholders: false,
    dateStrings: false,
  });

if (process.env.NODE_ENV !== "production") {
  globalThis.__mysqlPool = pool;
}

export { pool };

export async function query(sql, params = []) {
  const [rows] = await pool.query(sql, params);
  return rows;
}

export async function queryOne(sql, params = []) {
  const rows = await query(sql, params);
  return rows[0] ?? null;
}

export async function exec(sql, params = []) {
  const [result] = await pool.query(sql, params);
  return {
    insertId: result.insertId ?? 0,
    affectedRows: result.affectedRows ?? 0,
  };
}

export async function withTransaction(fn) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
