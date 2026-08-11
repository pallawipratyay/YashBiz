// ============================================================
//  YashBiz Marketing - Settings API Verification Script
//  Verifies the full Settings module end-to-end using Node's
//  built-in fetch (Node 18+).
// ============================================================
const API = process.env.API_URL || 'http://localhost:5000/api';
const results = [];
const log = (name, ok, detail = '') => {
  results.push({ name, ok });
  console.log(`${ok ? '✅' : '❌'} ${name}${detail ? ` — ${detail}` : ''}`);
};

let adminToken = '';
let userToken = '';
let userEmail = '';
let userPassword = '';
let createdUserId = '';

const req = async (method, path, token, body) => {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${API}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch { /* ignore */ }
  return { status: res.status, data };
};

const run = async () => {
// ---- Setup admin ----
  const adminEmail = process.env.TEST_ADMIN_EMAIL || 'admin@example.com';
  const adminPassword = process.env.TEST_ADMIN_PASSWORD || 'Admin@123';
  try {
    const r = await req('POST', '/auth/login', null, { email: adminEmail, password: adminPassword });
    adminToken = r.data?.token;
    log('Setup admin', !!adminToken, r.data?.message);
  } catch (e) { log('Setup admin', false, e.message); }

  // ---- Setup regular user ----
  userEmail = `user_${Date.now()}@yashbiz.com`;
  userPassword = 'User@1234';
  try {
    const r = await req('POST', '/auth/register', null, { name: 'Test User', email: userEmail, password: userPassword });
    userToken = r.data?.token;
    log('Register regular user', !!userToken);
  } catch (e) { log('Register regular user', false, e.message); }

  if (!adminToken || !userToken) { console.log('Aborting: missing tokens'); return; }

  // ---- Profile ----
  let r = await req('GET', '/account/profile', userToken);
  log('Get profile', r.status === 200 && r.data?.data?.user?.email === userEmail, r.data?.message);

  r = await req('PUT', '/account/profile', userToken, { name: 'Updated User', phone: '+15551234567' });
  log('Update profile (name+phone)', r.status === 200 && r.data?.data?.user?.name === 'Updated User' && r.data?.data?.user?.phone === '+15551234567', r.data?.message);

  // ---- Duplicate email ----
  const adminProfile = await req('GET', '/account/profile', adminToken);
  const adminEmailAddr = adminProfile.data?.data?.user?.email;
  r = await req('PUT', '/account/profile', userToken, { email: adminEmailAddr });
  log('Duplicate email prevented', r.status === 400, r.data?.message);

// ---- Notifications ----
  r = await req('PUT', '/account/notifications', userToken, { email: false, browser: true, leadAssignment: false, campaign: true });
  log('Update notification settings', r.status === 200 && r.data?.data?.notificationPreferences?.email === false, r.data?.message);

  // ---- Theme ----
  r = await req('PUT', '/account/theme', userToken, { theme: 'dark' });
  log('Update theme preference', r.status === 200 && r.data?.data?.theme === 'dark', r.data?.message);

  // ---- RBAC ----
  for (const route of ['company', 'system', 'users']) {
    r = await req('GET', `/account/${route}`, userToken);
    log(`RBAC: user blocked from /${route}`, r.status === 403, r.data?.message);
  }

  // ---- Company (admin) ----
  r = await req('PUT', '/account/company', adminToken, { name: 'YashBiz Inc', email: 'hello@yashbiz.com', phone: '+15550001111', address: '123 Main St', website: 'https://yashbiz.com' });
  log('Update company settings', r.status === 200 && r.data?.data?.company?.name === 'YashBiz Inc', r.data?.message);

  r = await req('GET', '/account/company', adminToken);
  log('Company settings persist', r.data?.data?.company?.name === 'YashBiz Inc');

  // ---- System (admin) ----
  r = await req('PUT', '/account/system', adminToken, { currency: 'INR', timezone: 'Asia/Kolkata', dateFormat: 'DD/MM/YYYY', defaultLeadStatus: 'qualified', defaultCampaignStatus: 'active' });
  log('Update system settings', r.status === 200 && r.data?.data?.system?.currency === 'INR', r.data?.message);

  r = await req('GET', '/account/system', adminToken);
  log('System settings persist', r.data?.data?.system?.currency === 'INR' && r.data?.data?.system?.timezone === 'Asia/Kolkata');

  // ---- User management (admin) ----
  r = await req('GET', '/account/users', adminToken);
  log('List users', r.status === 200 && Array.isArray(r.data?.data?.users), r.data?.message);

  r = await req('POST', '/account/users', adminToken, { name: 'New Hire', email: `hire_${Date.now()}@yashbiz.com`, password: 'Hire@1234', role: 'sales' });
  createdUserId = r.data?.data?.user?.id || r.data?.data?.user?._id;
  log('Create user', r.status === 201 && !!createdUserId, r.data?.message);

  if (createdUserId) {
    r = await req('PUT', `/account/users/${createdUserId}`, adminToken, { role: 'manager', isActive: false });
    log('Update user role/status', r.status === 200 && r.data?.data?.user?.role === 'manager' && r.data?.data?.user?.isActive === false, r.data?.message);

    r = await req('DELETE', `/account/users/${createdUserId}`, adminToken);
    log('Delete user', r.status === 200, r.data?.message);
  }

  // ---- Security ----
  r = await req('GET', '/account/security/login-history', userToken);
  log('Get login history', r.status === 200 && Array.isArray(r.data?.data?.loginHistory), r.data?.message);

r = await req('GET', '/account/security/sessions', userToken);
  log('Get active sessions', r.status === 200 && Array.isArray(r.data?.data?.sessions), r.data?.message);

  // ---- Change password (last, since it invalidates the token) ----
  r = await req('PUT', '/account/password', userToken, { currentPassword: 'WrongPass', newPassword: 'Newpass@123', confirmPassword: 'Newpass@123' });
  log('Wrong current password rejected', r.status === 400, r.data?.message);

  r = await req('PUT', '/account/password', userToken, { currentPassword: userPassword, newPassword: 'Newpass@123', confirmPassword: 'Newpass@123' });
  log('Change password success', r.status === 200 && (r.data?.message || '').includes('Password changed'), r.data?.message);

  // ---- Password change invalidates existing token (security) ----
  r = await req('GET', '/account/profile', userToken);
  log('Old token invalidated after password change', r.status === 401, r.data?.message);

  // ---- Summary ----
  const passed = results.filter((x) => x.ok).length;
  const failed = results.filter((x) => !x.ok).length;
  console.log(`\n===== SUMMARY: ${passed} passed, ${failed} failed =====`);
  process.exit(failed > 0 ? 1 : 0);
};

run().catch((e) => { console.error('Fatal:', e.message); process.exit(1); });
