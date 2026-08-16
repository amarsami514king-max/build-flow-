const appRoot = document.getElementById('app');

const state = {
  session: null,
  dashboard: null,
  admins: [],
  notifications: [],
};

const api = async (url, options = {}) => {
  const response = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || 'Request failed');
  }
  return data;
};

function setPageTitle(title) {
  document.title = `${title} | BUILDFLOW`;
}

function renderLoading() {
  appRoot.innerHTML = `
    <div class="auth-screen fade-in">
      <div class="auth-card">
        <div class="empty-state" style="padding: 32px;">
          <div class="loader" style="width: 48px;height: 48px;border-radius:50%;border:4px solid rgba(110,231,255,0.2);border-top-color: var(--primary);margin: 0 auto 16px; animation: spin 1s linear infinite;"></div>
          <h3>Loading BUILDFLOW...</h3>
        </div>
      </div>
    </div>
  `;
  const style = document.createElement('style');
  style.textContent = '@keyframes spin { to { transform: rotate(360deg);} }';
  document.head.appendChild(style);
}

function showNotification(message, type = 'info') {
  const item = { id: Date.now(), message, type };
  state.notifications.push(item);
  renderToast(item);
}

function renderToast(item) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.style.position = 'fixed';
  toast.style.right = '20px';
  toast.style.bottom = '20px';
  toast.style.zIndex = '999';
  toast.style.padding = '12px 16px';
  toast.style.borderRadius = '12px';
  toast.style.background = item.type === 'error' ? 'rgba(255,95,125,0.15)' : 'rgba(110,231,255,0.12)';
  toast.style.border = '1px solid rgba(255,255,255,0.08)';
  toast.style.boxShadow = '0 28px 60px rgba(0,0,0,0.35)';
  toast.textContent = item.message;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 2600);
}

async function loadSession() {
  try {
    const session = await api('/api/session');
    state.session = session.admin;
    await loadDashboard();
  } catch (error) {
    state.session = null;
    renderLanding();
  }
}

async function loadDashboard() {
  const data = await api('/api/dashboard');
  state.dashboard = data;
  state.admins = await api('/api/admins');
  renderDashboard();
}

function getFormattedTime(dateString) {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  }).format(date);
}

function renderLanding() {
  setPageTitle('Home');
  appRoot.innerHTML = `
    <div class="app-shell fade-in">
      <header class="topbar">
        <div class="container topbar-inner">
          <div class="brand">
            <div class="brand-mark"><i class="fa-solid fa-bolt"></i></div>
            <span>BuildFlow</span>
          </div>
          <nav class="nav-items">
            <a href="#platform">Platform</a>
            <a href="#features">Features</a>
            <a href="#security">Security</a>
            <a href="#contact">Contact</a>
          </nav>
          <div class="nav-actions">
            <button class="btn" id="landing-login-btn">Admin Login</button>
            <button class="btn btn-primary" id="landing-demo-btn">Book Demo</button>
          </div>
          <button class="btn mobile-toggle" id="mobile-menu-btn"><i class="fa-solid fa-bars"></i></button>
        </div>
      </header>

      <main>
        <section class="hero">
          <div class="container hero-grid">
            <div class="hero-copy">
              <h1>Build smarter operations with <span class="text-gradient">BUILDFLOW</span>.</h1>
              <p>Manage your team, secure your admin access, track coins, and monitor performance from a premium, high-velocity dashboard crafted for modern companies.</p>
              <div class="hero-actions">
                <button class="btn btn-primary" id="hero-login-btn">Access Admin Portal</button>
                <button class="btn" id="hero-more-btn">Explore Platform</button>
              </div>
              <div class="stats-row">
                <div class="stat-box">
                  <div class="label">Admins</div>
                  <div class="value" data-counter="120">120</div>
                </div>
                <div class="stat-box">
                  <div class="label">Projects</div>
                  <div class="value" data-counter="350">350</div>
                </div>
                <div class="stat-box">
                  <div class="label">Efficiency</div>
                  <div class="value" data-counter="98">98%</div>
                </div>
              </div>
            </div>
            <div class="hero-visual">
              <div class="visual-card floaty">
                <div class="visual-figure" aria-label="BuildFlow team workspace"></div>
                <div class="dashboard-mini">
                  <div class="mini-header">
                    <div>
                      <div style="color: var(--muted); font-size: 0.7rem; letter-spacing: 0.08em; text-transform: uppercase;">Live Overview</div>
                    </div>
                    <span class="pill"><i class="fa-solid fa-circle"></i> Online</span>
                  </div>
                  <div class="mini-grid">
                    <div class="mini-card">
                      <div style="color: var(--muted); font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.08em;">Admins</div>
                      <strong>84</strong>
                    </div>
                    <div class="mini-card">
                      <div style="color: var(--muted); font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.08em;">Coins</div>
                      <strong>48k</strong>
                    </div>
                  </div>
                  <div class="mini-list">
                    <div class="list-item"><span>Team Sync</span><span class="badge"></span></div>
                    <div class="list-item"><span>System Health</span><strong>99.9%</strong></div>
                    <div class="list-item"><span>Payroll Flow</span><strong>Stable</strong></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section class="section" id="features">
          <div class="container">
            <div class="section-head">
              <div>
                <p>Built for modern teams</p>
                <h2>Everything your operations need.</h2>
              </div>
            </div>
            <div class="feature-grid">
              <article class="feature-card">
                <div class="feature-icon"><i class="fa-solid fa-users-gear"></i></div>
                <h3>Team Management</h3>
                <p>Create accounts, assign roles, manage access, and keep every employee aligned with real-time leadership controls.</p>
              </article>
              <article class="feature-card">
                <div class="feature-icon"><i class="fa-solid fa-coins"></i></div>
                <h3>Coins System</h3>
                <p>Send rewards, manage balances, and monitor every transfer with transparent, traceable coin transactions.</p>
              </article>
              <article class="feature-card">
                <div class="feature-icon"><i class="fa-solid fa-shield-halved"></i></div>
                <h3>Secure Access</h3>
                <p>Protect your admins with encrypted credentials, secure sessions, and strict authorization boundaries.</p>
              </article>
            </div>
          </div>
        </section>
      </main>
    </div>
  `;

  bindLandingEvents();
  animateCounters();
}

function bindLandingEvents() {
  document.getElementById('landing-login-btn')?.addEventListener('click', () => renderLogin());
  document.getElementById('landing-demo-btn')?.addEventListener('click', () => renderLogin());
  document.getElementById('hero-login-btn')?.addEventListener('click', () => renderLogin());
  document.getElementById('hero-more-btn')?.addEventListener('click', () => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' }));
  document.getElementById('mobile-menu-btn')?.addEventListener('click', () => showNotification('Mobile menu ready for responsive use.', 'info'));
}

function renderLogin() {
  setPageTitle('Login');
  appRoot.innerHTML = `
    <div class="auth-screen fade-in">
      <div class="auth-card">
        <div class="brand" style="margin-bottom: 18px;">
          <div class="brand-mark"><i class="fa-solid fa-bolt"></i></div>
          <span>BuildFlow</span>
        </div>
        <h2>Admin Login</h2>
        <p>Sign in with your secure administrator credentials.</p>
        <form id="login-form" class="form-grid">
          <div class="input-group">
            <label for="username">Username</label>
            <input id="username" name="username" type="text" placeholder="amar101597" required />
          </div>
          <div class="input-group">
            <label for="password">Password</label>
            <input id="password" name="password" type="password" placeholder="••••••••••" required />
          </div>
          <div class="form-meta">
            <span>Protected admin access</span>
            <span><i class="fa-solid fa-lock"></i> Secure</span>
          </div>
          <div class="form-actions">
            <button type="button" class="btn" id="back-home-btn">Back Home</button>
            <button type="submit" class="btn btn-primary">Login</button>
          </div>
        </form>
      </div>
    </div>
  `;

  document.getElementById('login-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;

    try {
      const result = await api('/api/login', {
        method: 'POST',
        body: JSON.stringify({ username, password })
      });
      state.session = result.admin;
      await loadDashboard();
    } catch (error) {
      showNotification(error.message, 'error');
    }
  });

  document.getElementById('back-home-btn').addEventListener('click', renderLanding);
}

function renderDashboard() {
  setPageTitle('Dashboard');
  const role = state.session?.role || 'employee';
  const isMain = role === 'main_admin';

  const adminList = (state.dashboard?.adminBalances || []).map((admin) => `
    <tr data-admin-row="${admin.username}">
      <td>${admin.username}</td>
      <td><span class="role-badge role-${admin.role.replace('_', '-')}">${admin.role}</span></td>
      <td><span class="status-pill status-${admin.status === 'active' ? 'active' : 'suspended'}">${admin.status}</span></td>
      <td>${admin.unlimited ? '99999999' : admin.balance}</td>
      <td>
        ${isMain ? `
          <div style="display:flex; gap:8px; flex-wrap: wrap;">
            <button class="btn" data-edit-admin="${admin.id}" ${admin.role === 'main_admin' ? 'disabled' : ''}>Edit</button>
            <button class="btn" data-toggle-status="${admin.id}" ${admin.role === 'main_admin' ? 'disabled' : ''}>${admin.status === 'active' ? 'Suspend' : 'Activate'}</button>
            <button class="btn btn-danger" data-delete-admin="${admin.id}" ${admin.role === 'main_admin' ? 'disabled' : ''}>Delete</button>
          </div>
        ` : ''}
      </td>
    </tr>
  `).join('');

  const activityList = (state.dashboard?.recentActivity || []).map((activity) => `
    <div class="activity-item">
      <div class="activity-icon"><i class="fa-solid fa-wave-square"></i></div>
      <div>
        <div style="font-weight:700;">${activity.message}</div>
        <div style="color: var(--muted); font-size: 0.85rem; margin-top: 4px;">${activity.username || 'System'} • ${getFormattedTime(activity.created_at)}</div>
      </div>
    </div>
  `).join('');

  const txList = (state.dashboard?.transactionHistory || []).slice(0, 6).map((tx) => `
    <tr>
      <td>${tx.from_username || 'Main'}</td>
      <td>${tx.to_username || 'Main'}</td>
      <td>${tx.amount}</td>
      <td>${getFormattedTime(tx.created_at)}</td>
    </tr>
  `).join('');

  appRoot.innerHTML = `
    <div class="app-shell fade-in">
      <header class="topbar">
        <div class="container topbar-inner">
          <div class="brand">
            <div class="brand-mark"><i class="fa-solid fa-bolt"></i></div>
            <span>BuildFlow</span>
          </div>
          <nav class="nav-items">
            <a href="#">Overview</a>
            <a href="#">Admins</a>
            <a href="#">Coins</a>
            <a href="#">Reports</a>
          </nav>
          <div class="nav-actions">
            <button class="btn" id="notify-btn"><i class="fa-solid fa-bell"></i> Alerts</button>
            <button class="btn btn-primary" id="logout-btn">Logout</button>
          </div>
        </div>
      </header>

      <main class="dashboard-layout">
        <div class="container">
          <div class="section-head" style="margin-bottom: 18px;">
            <div>
              <p>Welcome back</p>
              <h2>${state.session?.username}</h2>
            </div>
            ${isMain ? '<button class="btn btn-primary" id="create-admin-btn">Create Admin</button>' : ''}
          </div>

          <section class="dashboard-grid">
            <div class="metric-card">
              <div class="kicker">Total Admins</div>
              <div class="value">${state.dashboard?.totalAdmins ?? 0}</div>
              <div class="delta">Live count</div>
            </div>
            <div class="metric-card">
              <div class="kicker">Active Admins</div>
              <div class="value">${state.dashboard?.activeAdmins ?? 0}</div>
              <div class="delta">Currently online</div>
            </div>
            <div class="metric-card">
              <div class="kicker">Total Coins Sent</div>
              <div class="value">${state.dashboard?.totalCoinsSent ?? 0}</div>
              <div class="delta">All-time transfers</div>
            </div>
            <div class="metric-card">
              <div class="kicker">Your Coins</div>
              <div class="value">${state.dashboard?.adminBalances?.find(a => a.id === state.session?.id)?.unlimited ? '99999999' : (state.dashboard?.adminBalances?.find(a => a.id === state.session?.id)?.balance || 0)}</div>
              <div class="delta">${state.dashboard?.adminBalances?.find(a => a.id === state.session?.id)?.unlimited ? 'Main admin balance' : 'Available balance'}</div>
            </div>
          </section>

          <section class="content-grid">
            <div class="panel">
              <div class="panel-header" style="display:grid; gap:12px;">
                <div style="display:flex; justify-content:space-between; gap:12px; flex-wrap:wrap; align-items:center;">
                  <h3>Admin Accounts</h3>
                  ${isMain ? '<button class="btn btn-primary" id="quick-create-btn">+ Add</button>' : ''}
                </div>
                <div class="input-group" style="margin:0;">
                  <input id="admin-search" type="search" placeholder="Search admins..." />
                </div>
              </div>
              <div class="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Username</th>
                      <th>Role</th>
                      <th>Status</th>
                      <th>Balance</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${adminList || '<tr><td colspan="5"><div class="empty-state">No admins available.</div></td></tr>'}
                  </tbody>
                </table>
              </div>
            </div>

            <div class="panel">
              <div class="panel-header">
                <h3>Recent Activity</h3>
              </div>
              <div class="activity-list">
                ${activityList || '<div class="empty-state">No recent activity.</div>'}
              </div>
            </div>
          </section>

          <section class="content-grid" style="margin-top: 24px;">
            <div class="panel">
              <div class="panel-header">
                <h3>Coin Transactions</h3>
              </div>
              <div class="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>From</th>
                      <th>To</th>
                      <th>Amount</th>
                      <th>Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${txList || '<tr><td colspan="4"><div class="empty-state">No transactions available.</div></td></tr>'}
                  </tbody>
                </table>
              </div>
            </div>

            <div class="panel">
              <div class="panel-header">
                <h3>Quick Actions</h3>
              </div>
              <div class="form-grid">
                <div class="input-group">
                  <label>Send Coins</label>
                  <select id="coin-recipient">
                    ${(state.admins || []).filter(admin => admin.id !== state.session?.id).map(admin => `<option value="${admin.id}">${admin.username}</option>`).join('') || '<option value="">No recipients</option>'}
                  </select>
                </div>
                <div class="input-group">
                  <label>Amount</label>
                  <input id="coin-amount" type="number" min="1" placeholder="250" />
                </div>
                <div class="input-group">
                  <label>Note</label>
                  <input id="coin-note" type="text" placeholder="Project reward" />
                </div>
                <button class="btn btn-primary" id="send-coins-btn">Send Coins</button>
                ${isMain ? `<button class="btn" id="view-admins-btn">Manage Admins</button>` : ''}
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  `;

  attachDashboardEvents();
}

function attachDashboardEvents() {
  document.getElementById('logout-btn')?.addEventListener('click', async () => {
    await api('/api/logout', { method: 'POST' });
    state.session = null;
    renderLanding();
  });

  document.getElementById('notify-btn')?.addEventListener('click', () => showNotification('System notifications are active.', 'info'));

  document.getElementById('create-admin-btn')?.addEventListener('click', handleCreateAdmin);
  document.getElementById('quick-create-btn')?.addEventListener('click', handleCreateAdmin);
  document.getElementById('admin-search')?.addEventListener('input', (event) => {
    const value = event.target.value.toLowerCase();
    document.querySelectorAll('[data-admin-row]').forEach((row) => {
      const name = row.dataset.adminRow.toLowerCase();
      row.style.display = name.includes(value) ? '' : 'none';
    });
  });

  document.getElementById('send-coins-btn')?.addEventListener('click', async () => {
    const toAdminId = document.getElementById('coin-recipient')?.value;
    const amount = Number(document.getElementById('coin-amount')?.value);
    const note = document.getElementById('coin-note')?.value || 'Admin transfer';

    try {
      await api('/api/coins/send', {
        method: 'POST',
        body: JSON.stringify({ toAdminId, amount, note })
      });
      showNotification('Coins sent successfully.', 'success');
      await loadDashboard();
    } catch (error) {
      showNotification(error.message, 'error');
    }
  });

  document.querySelectorAll('[data-edit-admin]').forEach((button) => {
    button.addEventListener('click', async () => {
      const id = Number(button.dataset.editAdmin);
      const username = window.prompt('Update username', state.admins.find((admin) => admin.id === id)?.username || '');
      if (username === null) return;
      const password = window.prompt('Update password (leave empty to keep current)', '');
      const role = window.prompt('Update role', state.admins.find((admin) => admin.id === id)?.role || 'employee');
      if (role === null) return;

      try {
        await api(`/api/admins/${id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            username: username.trim() || undefined,
            password: password || undefined,
            role: role.trim() || undefined,
          })
        });
        showNotification('Admin updated successfully.', 'success');
        await loadDashboard();
      } catch (error) {
        showNotification(error.message, 'error');
      }
    });
  });

  document.querySelectorAll('[data-toggle-status]').forEach((button) => {
    button.addEventListener('click', async () => {
      const id = Number(button.dataset.toggleStatus);
      const status = button.textContent.includes('Suspend') ? 'suspended' : 'active';
      try {
        await api(`/api/admins/${id}/status`, {
          method: 'PATCH',
          body: JSON.stringify({ status })
        });
        showNotification(`Admin ${status === 'suspended' ? 'suspended' : 'activated'}.`, 'info');
        await loadDashboard();
      } catch (error) {
        showNotification(error.message, 'error');
      }
    });
  });

  document.querySelectorAll('[data-delete-admin]').forEach((button) => {
    button.addEventListener('click', async () => {
      const id = Number(button.dataset.deleteAdmin);
      try {
        await api(`/api/admins/${id}`, { method: 'DELETE' });
        showNotification('Admin deleted.', 'info');
        await loadDashboard();
      } catch (error) {
        showNotification(error.message, 'error');
      }
    });
  });
}

async function handleCreateAdmin() {
  const username = window.prompt('Enter employee/admin username');
  if (!username) return;
  const password = window.prompt('Enter password for this account');
  if (!password) return;
  const role = window.prompt('Enter role (employee/admin)', 'employee');

  try {
    await api('/api/admins', {
      method: 'POST',
      body: JSON.stringify({ username: username.trim(), password, role: role?.trim() || 'employee' })
    });
    showNotification('Admin account created.', 'success');
    await loadDashboard();
  } catch (error) {
    showNotification(error.message, 'error');
  }
}

function animateCounters() {
  document.querySelectorAll('[data-counter]').forEach((el) => {
    const target = Number(el.dataset.counter.replace(/[^\d.]/g, ''));
    const suffix = el.dataset.counter.includes('%') ? '%' : '';
    let current = 0;
    const tick = () => {
      current += target / 35;
      if (current >= target) current = target;
      el.textContent = `${Math.round(current)}${suffix}`;
      if (current < target) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

renderLoading();
loadSession();
