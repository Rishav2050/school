const oracledb = require('oracledb');
require('dotenv').config();

// Ensure output format is OBJECT so rows are returned as objects, not arrays
oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;
// Fetch CLOBs as strings instead of Streams
oracledb.fetchAsString = [ oracledb.CLOB ];

let pool;

async function initialize() {
  try {
    pool = await oracledb.createPool({
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      connectString: process.env.DB_CONNECTION_STRING,
      poolMin: 2,
      poolMax: 10,
      poolIncrement: 1
    });
    console.log('Oracle Database connection pool initialized successfully.');
  } catch (err) {
    console.error('Failed to initialize Oracle connection pool:', err);
    throw err;
  }
}

async function execute(sql, binds = [], options = {}) {
  let connection;
  try {
    connection = await pool.getConnection();
    const result = await connection.execute(sql, binds, options);
    return result;
  } catch (err) {
    console.error('Database query execution failed:', err);
    throw err;
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch (err) {
        console.error('Error closing database connection:', err);
      }
    }
  }
}

async function close() {
  if (pool) {
    await pool.close();
  }
}

module.exports = {
  initialize,
  execute,
  close,
  oracledb
};
