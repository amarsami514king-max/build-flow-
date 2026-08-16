const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');

const DEFAULT_DB_PATH = path.join(__dirname, '..', 'data', 'buildflow.db');

function openDatabase(dbPath = DEFAULT_DB_PATH) {
  if (!fs.existsSync(path.dirname(dbPath))) {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  return new sqlite3.Database(dbPath);
}

function run(db, sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function onRun(err) {
      if (err) return reject(err);
      resolve({ id: this.lastID, changes: this.changes });
    });
  });
}

function get(db, sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) return reject(err);
      resolve(row);
    });
  });
}

function all(db, sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) return reject(err);
      resolve(rows);
    });
  });
}

async function initDatabase(dbPath = DEFAULT_DB_PATH) {
  const db = openDatabase(dbPath);

  await run(db, `
    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'employee',
      status TEXT NOT NULL DEFAULT 'active',
      created_by INTEGER,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      last_login TEXT,
      FOREIGN KEY (created_by) REFERENCES admins(id)
    )
  `);

  await run(db, `
    CREATE TABLE IF NOT EXISTS coin_transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      from_admin_id INTEGER NOT NULL,
      to_admin_id INTEGER NOT NULL,
      amount INTEGER NOT NULL,
      note TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (from_admin_id) REFERENCES admins(id),
      FOREIGN KEY (to_admin_id) REFERENCES admins(id)
    )
  `);

  await run(db, `
    CREATE TABLE IF NOT EXISTS activities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      admin_id INTEGER,
      type TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (admin_id) REFERENCES admins(id)
    )
  `);

  return db;
}

function toAdminRecord(record) {
  if (!record) return record;
  return {
    ...record,
    passwordHash: record.password_hash,
  };
}

async function seedMainAdmin(db) {
  const exists = await get(db, 'SELECT * FROM admins WHERE username = ?', ['amar101597']);
  if (exists) {
    return toAdminRecord(exists);
  }

  const passwordHash = await bcrypt.hash('amarsami@512', 10);
  const result = await run(db, `
    INSERT INTO admins (username, password_hash, role, status, created_by)
    VALUES (?, ?, 'main_admin', 'active', NULL)
  `, ['amar101597', passwordHash]);

  const admin = await get(db, 'SELECT * FROM admins WHERE id = ?', [result.id]);
  await run(db, `
    INSERT INTO activities (admin_id, type, message)
    VALUES (?, 'system', 'Main admin account created')
  `, [admin.id]);
  return toAdminRecord(admin);
}

async function createAdmin(db, { username, password, role = 'employee', status = 'active', createdById = null }, creatorId = null) {
  const existing = await get(db, 'SELECT * FROM admins WHERE username = ?', [username]);
  if (existing) {
    const error = new Error('Username already exists');
    error.code = 'USERNAME_TAKEN';
    throw error;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const result = await run(db, `
    INSERT INTO admins (username, password_hash, role, status, created_by)
    VALUES (?, ?, ?, ?, ?)
  `, [username, passwordHash, role, status, creatorId ?? createdById]);

  const newAdmin = await get(db, 'SELECT * FROM admins WHERE id = ?', [result.id]);
  await run(db, `
    INSERT INTO activities (admin_id, type, message)
    VALUES (?, 'admin_created', 'Admin account created')
  `, [newAdmin.id]);

  return toAdminRecord(newAdmin);
}

async function getAdminByUsername(db, username) {
  const admin = await get(db, 'SELECT * FROM admins WHERE username = ?', [username]);
  return toAdminRecord(admin);
}

async function getAdminById(db, adminId) {
  const admin = await get(db, 'SELECT * FROM admins WHERE id = ?', [adminId]);
  return toAdminRecord(admin);
}

async function updateAdmin(db, adminId, updates = {}) {
  const fields = [];
  const values = [];

  if (updates.username) {
    const existing = await getAdminByUsername(db, updates.username);
    if (existing && existing.id !== adminId) {
      const error = new Error('Username already exists');
      error.code = 'USERNAME_TAKEN';
      throw error;
    }
    fields.push('username = ?');
    values.push(updates.username);
  }

  if (updates.password) {
    fields.push('password_hash = ?');
    values.push(await bcrypt.hash(updates.password, 10));
  }

  if (updates.role) {
    fields.push('role = ?');
    values.push(updates.role);
  }

  if (updates.status) {
    fields.push('status = ?');
    values.push(updates.status);
  }

  if (!fields.length) {
    return getAdminById(db, adminId);
  }

  values.push(adminId);
  await run(db, `UPDATE admins SET ${fields.join(', ')} WHERE id = ?`, values);
  return getAdminById(db, adminId);
}

async function setAdminStatus(db, adminId, status) {
  await run(db, 'UPDATE admins SET status = ? WHERE id = ?', [status, adminId]);
}

async function deleteAdmin(db, adminId) {
  await run(db, 'DELETE FROM admins WHERE id = ?', [adminId]);
}

async function getAdmins(db) {
  return all(db, 'SELECT * FROM admins ORDER BY id ASC');
}

async function createCoinTransaction(db, { fromAdminId, toAdminId, amount, note = '' }) {
  if (Number(amount) <= 0) {
    const error = new Error('Amount must be greater than zero');
    error.code = 'INVALID_AMOUNT';
    throw error;
  }

  const sender = await getAdminById(db, fromAdminId);
  const recipient = await getAdminById(db, toAdminId);

  if (!sender || !recipient) {
    const error = new Error('Invalid admin IDs');
    error.code = 'INVALID_ADMIN';
    throw error;
  }

  const { totalBalance } = await getCoinSummary(db, toAdminId);
  await run(db, `
    INSERT INTO coin_transactions (from_admin_id, to_admin_id, amount, note)
    VALUES (?, ?, ?, ?)
  `, [fromAdminId, toAdminId, amount, note]);

  await run(db, `
    INSERT INTO activities (admin_id, type, message)
    VALUES (?, 'coin_sent', ?)
  `, [toAdminId, `Coins received: ${amount} from ${sender.username}`]);

  return { sender, recipient, totalBalance };
}

async function getCoinSummary(db, adminId) {
  const admin = await getAdminById(db, adminId);
  if (admin && admin.role === 'main_admin') {
    return {
      received: 99999999,
      sent: 0,
      totalBalance: 99999999,
      unlimited: true,
    };
  }

  const rows = await all(db, `
    SELECT COALESCE(SUM(CASE WHEN to_admin_id = ? THEN amount ELSE 0 END), 0) AS received,
           COALESCE(SUM(CASE WHEN from_admin_id = ? THEN amount ELSE 0 END), 0) AS sent
    FROM coin_transactions
  `, [adminId, adminId]);

  const result = rows[0] || { received: 0, sent: 0 };
  return {
    received: Number(result.received || 0),
    sent: Number(result.sent || 0),
    totalBalance: Number(result.received || 0) - Number(result.sent || 0),
    unlimited: false,
  };
}

async function getTransactionHistory(db) {
  return all(db, `
    SELECT t.*, f.username AS from_username, r.username AS to_username
    FROM coin_transactions t
    LEFT JOIN admins f ON f.id = t.from_admin_id
    LEFT JOIN admins r ON r.id = t.to_admin_id
    ORDER BY t.created_at DESC
  `);
}

async function getRecentActivity(db, limit = 10) {
  return all(db, `
    SELECT a.*, ad.username
    FROM activities a
    LEFT JOIN admins ad ON ad.id = a.admin_id
    ORDER BY a.created_at DESC
    LIMIT ?
  `, [limit]);
}

async function getDashboardData(db) {
  const totalAdmins = await get(db, 'SELECT COUNT(*) AS count FROM admins');
  const activeAdmins = await get(db, "SELECT COUNT(*) AS count FROM admins WHERE status = 'active'");
  const totalCoinsSent = await get(db, 'SELECT COALESCE(SUM(amount),0) AS total FROM coin_transactions');
  const adminRows = await getAdmins(db);

  const adminBalances = [];
  for (const admin of adminRows) {
    const balance = await getCoinSummary(db, admin.id);
    adminBalances.push({ ...admin, balance: balance.totalBalance, unlimited: balance.unlimited ?? false });
  }

  return {
    totalAdmins: totalAdmins.count,
    activeAdmins: activeAdmins.count,
    totalCoinsSent: Number(totalCoinsSent.total || 0),
    adminBalances,
    recentActivity: await getRecentActivity(db, 8),
    transactionHistory: await getTransactionHistory(db),
  };
}

module.exports = {
  initDatabase,
  seedMainAdmin,
  createAdmin,
  getAdminByUsername,
  getAdminById,
  updateAdmin,
  setAdminStatus,
  deleteAdmin,
  getAdmins,
  createCoinTransaction,
  getCoinSummary,
  getTransactionHistory,
  getRecentActivity,
  getDashboardData,
  run,
  get,
  all,
};
