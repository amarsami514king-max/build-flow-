const test = require('node:test');
const assert = require('node:assert/strict');

const { initDatabase, seedMainAdmin, createAdmin, createCoinTransaction, getDashboardData } = require('../src/db');

test('database initializes and seeds main admin account', async () => {
  const db = await initDatabase(':memory:');
  const mainAdmin = await seedMainAdmin(db);

  assert.equal(mainAdmin.username, 'amar101597');
  assert.ok(mainAdmin.passwordHash.length > 20);

  const dashboard = await getDashboardData(db);
  assert.equal(dashboard.totalAdmins, 1);
  assert.equal(dashboard.activeAdmins, 1);
  assert.equal(dashboard.adminBalances[0].balance, 99999999);
});

test('coin transaction records and balances work', async () => {
  const db = await initDatabase(':memory:');
  const mainAdmin = await seedMainAdmin(db);
  const employee = await createAdmin(db, {
    username: 'employee01',
    password: 'SecurePass@123',
    role: 'employee'
  }, mainAdmin.id);

  await createCoinTransaction(db, {
    fromAdminId: mainAdmin.id,
    toAdminId: employee.id,
    amount: 250,
    note: 'Onboarding reward'
  });

  const dashboard = await getDashboardData(db);
  assert.equal(dashboard.totalCoinsSent, 250);
  assert.equal(dashboard.adminBalances[1].balance, 250);
});
