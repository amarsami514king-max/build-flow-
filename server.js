const express = require('express');
const session = require('express-session');
const cors = require('cors');
const path = require('path');
const bcrypt = require('bcryptjs');
const { initDatabase, seedMainAdmin, getAdminByUsername, getAdminById, getAdmins, createAdmin, createCoinTransaction, setAdminStatus, deleteAdmin, getDashboardData, updateAdmin } = require('./src/db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
  secret: 'buildflow-session-secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: false,
    maxAge: 1000 * 60 * 60 * 8,
  }
}));

function requireAuth(req, res, next) {
  if (!req.session || !req.session.adminId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
}

function requireMainAdmin(req, res, next) {
  if (!req.session || !req.session.adminId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  if (req.session.role !== 'main_admin') {
    return res.status(403).json({ error: 'Main admin access required' });
  }
  next();
}

async function initApp() {
  const db = await initDatabase();
  app.locals.db = db;
  await seedMainAdmin(db);

  app.get('/api/health', (req, res) => {
    res.json({ ok: true, app: 'BUILDFLOW' });
  });

  app.post('/api/login', async (req, res) => {
    const { username, password } = req.body || {};
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required.' });
    }

    const admin = await getAdminByUsername(app.locals.db, username);
    if (!admin) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const isValid = await bcrypt.compare(password, admin.password_hash);
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    if (admin.status !== 'active') {
      return res.status(403).json({ error: 'This account is suspended.' });
    }

    req.session.adminId = admin.id;
    req.session.role = admin.role;
    req.session.username = admin.username;

    return res.json({
      success: true,
      admin: {
        id: admin.id,
        username: admin.username,
        role: admin.role,
        status: admin.status,
      }
    });
  });

  app.post('/api/logout', (req, res) => {
    req.session.destroy(() => res.json({ success: true }));
  });

  app.get('/api/session', requireAuth, async (req, res) => {
    const admin = await getAdminById(app.locals.db, req.session.adminId);
    if (!admin) {
      return res.status(401).json({ error: 'Session invalid' });
    }
    res.json({ admin: { id: admin.id, username: admin.username, role: admin.role, status: admin.status } });
  });

  app.get('/api/dashboard', requireAuth, async (req, res) => {
    const data = await getDashboardData(app.locals.db);
    res.json(data);
  });

  app.get('/api/admins', requireAuth, async (req, res) => {
    const admins = await getAdmins(app.locals.db);
    const sanitized = admins.map(admin => ({
      id: admin.id,
      username: admin.username,
      role: admin.role,
      status: admin.status,
      created_by: admin.created_by,
      created_at: admin.created_at,
    }));
    res.json(sanitized);
  });

  app.post('/api/admins', requireMainAdmin, async (req, res) => {
    const { username, password, role = 'employee' } = req.body || {};
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required.' });
    }

    try {
      const created = await createAdmin(app.locals.db, {
        username,
        password,
        role,
      }, req.session.adminId);

      res.status(201).json({ success: true, admin: created });
    } catch (error) {
      if (error.code === 'USERNAME_TAKEN') {
        return res.status(409).json({ error: 'Username already exists.' });
      }
      res.status(500).json({ error: 'Unable to create account.' });
    }
  });

  app.patch('/api/admins/:id', requireMainAdmin, async (req, res) => {
    const { username, password, role, status } = req.body || {};
    const adminId = Number(req.params.id);

    try {
      const updated = await updateAdmin(app.locals.db, adminId, { username, password, role, status });
      res.json({ success: true, admin: updated });
    } catch (error) {
      if (error.code === 'USERNAME_TAKEN') {
        return res.status(409).json({ error: 'Username already exists.' });
      }
      res.status(500).json({ error: 'Unable to update account.' });
    }
  });

  app.patch('/api/admins/:id/status', requireMainAdmin, async (req, res) => {
    const { status } = req.body || {};
    const adminId = Number(req.params.id);
    if (!['active', 'suspended'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status value.' });
    }

    await setAdminStatus(app.locals.db, adminId, status);
    res.json({ success: true });
  });

  app.delete('/api/admins/:id', requireMainAdmin, async (req, res) => {
    const adminId = Number(req.params.id);
    if (adminId === req.session.adminId) {
      return res.status(400).json({ error: 'Main admin cannot be deleted.' });
    }
    await deleteAdmin(app.locals.db, adminId);
    res.json({ success: true });
  });

  app.post('/api/coins/send', requireMainAdmin, async (req, res) => {
    const { toAdminId, amount, note } = req.body || {};
    if (!toAdminId || !amount) {
      return res.status(400).json({ error: 'Recipient and amount are required.' });
    }

    try {
      const tx = await createCoinTransaction(app.locals.db, {
        fromAdminId: req.session.adminId,
        toAdminId: Number(toAdminId),
        amount: Number(amount),
        note: note || 'Admin transfer',
      });
      res.status(201).json({ success: true, transaction: tx });
    } catch (error) {
      if (error.code === 'INVALID_AMOUNT') {
        return res.status(400).json({ error: error.message });
      }
      return res.status(500).json({ error: 'Unable to send coins.' });
    }
  });

  app.get('/api/coins/history', requireAuth, async (req, res) => {
    const { getTransactionHistory } = require('./src/db');
    const history = await getTransactionHistory(app.locals.db);
    res.json(history);
  });

  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
  });

  app.listen(PORT, () => {
    console.log(`BUILDFLOW server running on http://localhost:${PORT}`);
  });
}

initApp().catch((error) => {
  console.error('Failed to initialize app:', error);
  process.exit(1);
});
