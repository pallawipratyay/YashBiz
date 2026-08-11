const BASE_URL = 'http://localhost:5000/api';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const log = (label, data, color) => {
  const colors = {
    green: '\x1b[32m', red: '\x1b[31m', yellow: '\x1b[33m',
    blue: '\x1b[34m', reset: '\x1b[0m',
  };
  console.log(`${colors[color] || ''}${label}${colors.reset}`, data !== undefined ? data : '');
};

const assert = (condition, passMsg, failMsg) => {
  if (condition) log('  ✓ PASS', passMsg, 'green');
  else { log('  ✗ FAIL', failMsg, 'red'); process.exitCode = 1; }
};

const decodeJwt = (token) => {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(Buffer.from(base64, 'base64').toString('binary'));
  } catch { return null; }
};

const api = async (method, path, body, token) => {
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  let data;
  try { data = await res.json(); } catch { data = null; }
  return { status: res.status, data };
};

let adminToken = '';
let hrToken = '';
let employeeToken = '';
let createdUserIds = {};

const run = async () => {
  log('\n========================================', '', 'blue');
  log('YASHBIZ MARKETING - FULL AUTH & RBAC TEST', '', 'blue');
  log('========================================\n', '', 'blue');

  // ---- 1. Check admin-exists: should be false ----
  log('1. GET /auth/admin-exists (no admin yet)');
  try {
    const r = await api('GET', '/auth/admin-exists');
    log('   Response:', r.data);
    assert(r.data.exists === false, 'admin-exists returns {exists: false}', `Expected exists=false got ${r.data.exists}`);
  } catch (e) { log('   ERROR:', e.message, 'red'); process.exitCode = 1; }

  // ---- 2. First-time Admin creation ----
  log('\n2. POST /auth/setup-admin (create first Admin)');
  try {
    const r = await api('POST', '/auth/setup-admin', {
      name: 'Super Admin', email: 'admin@yashbiz.com',
      password: 'Admin@1234', confirmPassword: 'Admin@1234',
    });
    log('   Status:', r.status);
    log('   Response:', { ...r.data, data: { user: { ...r.data.data.user, password: '[HIDDEN]' } } });
    assert(r.status === 201, 'HTTP 201 Created', `Expected 201 got ${r.status}`);
    assert(r.data.data.user.role === 'admin', 'User role is "admin"', `Got role ${r.data.data.user.role}`);
    assert(r.data.data.user.isActive === true, 'User isActive=true', `Got isActive=${r.data.data.user.isActive}`);
    assert(r.data.data.user.password === undefined, 'Password NOT returned in response', 'Password leaked!');
  } catch (e) { log('   ERROR:', e.message, 'red'); process.exitCode = 1; }

  // ---- 3. Check admin-exists again: should be true ----
  log('\n3. GET /auth/admin-exists (after admin creation)');
  try {
    const r = await api('GET', '/auth/admin-exists');
    assert(r.data.exists === true, 'admin-exists returns {exists: true}', `Expected exists=true got ${r.data.exists}`);
  } catch (e) { log('   ERROR:', e.message, 'red'); process.exitCode = 1; }

  // ---- 4. Try to create SECOND Admin - should be REJECTED (409) ----
  log('\n4. POST /auth/setup-admin (second attempt - should be REJECTED)');
  try {
    const r = await api('POST', '/auth/setup-admin', {
      name: 'Hacker Admin', email: 'hacker@yashbiz.com',
      password: 'Hacker@1234', confirmPassword: 'Hacker@1234',
    });
    assert(false, 'Second Admin was REJECTED', `Second Admin was ACCEPTED (${r.status})! THIS IS A SECURITY ISSUE!`);
  } catch (e) {
    const status = e.cause?.status || e.status;
    // we need to use the result from api() which doesn't throw
  }
  // Re-run with non-throwing style
  const r4 = await api('POST', '/auth/setup-admin', {
    name: 'Hacker Admin 2', email: 'hacker2@yashbiz.com',
    password: 'Hacker@1234', confirmPassword: 'Hacker@1234',
  });
  log('   Status:', r4.status);
  log('   Response:', r4.data);
  assert(r4.status === 409, `HTTP 409 Conflict rejected second Admin`, `Expected 409 got ${r4.status}`);
  assert(r4.data.message.includes('Only one Admin'), 'Error message says "Only one Admin allowed"', `Wrong message: ${r4.data.message}`);

  // ---- 5. Admin Login ----
  log('\n5. POST /auth/login (Admin login)');
  try {
    const r = await api('POST', '/auth/login', {
      email: 'admin@yashbiz.com', password: 'Admin@1234',
    });
    adminToken = r.data.token;
    log('   Status:', r.status);
    log('   Token received (truncated):', adminToken.substring(0, 40) + '...');
    assert(r.status === 200, 'Login HTTP 200', `Got ${r.status}`);
    assert(adminToken.length > 50, 'JWT token received', 'No token!');

    const payload = decodeJwt(adminToken);
    log('   JWT payload:', payload);
    assert(payload !== null, 'JWT is decodable', 'JWT invalid');
    assert(payload.userId !== undefined, 'JWT contains userId', 'No userId in JWT!');
    assert(payload.role === 'admin', 'JWT contains role="admin"', `Role: ${payload?.role}`);
  } catch (e) { log('   ERROR:', e.message, 'red'); process.exitCode = 1; }

  // ---- 6. Access /auth/me as Admin (valid JWT) ----
  log('\n6. GET /auth/me with valid Admin JWT');
  try {
    const r = await api('GET', '/auth/me', undefined, adminToken);
    log('   Status:', r.status);
    assert(r.status === 200, 'HTTP 200', `Got ${r.status}`);
    assert(r.data.data.user.role === 'admin', 'User is admin', `Role: ${r.data.data.user.role}`);
    assert(r.data.data.user.password === undefined, 'Password NOT returned', 'Password leaked!');
  } catch (e) { log('   ERROR:', e.message, 'red'); process.exitCode = 1; }

  // ---- 7. Try to access protected route WITHOUT token (401) ----
  log('\n7. GET /auth/me WITHOUT token (expect 401)');
  const r7 = await api('GET', '/auth/me');
  assert(r7.status === 401, `HTTP 401 without token`, `Expected 401 got ${r7.status}`);

  // ---- 8. Try to access protected route with INVALID token (401) ----
  log('\n8. GET /auth/me with INVALID token (expect 401)');
  const r8 = await api('GET', '/auth/me', undefined, 'invalid.token.here');
  assert(r8.status === 401, `HTTP 401 with invalid token`, `Expected 401 got ${r8.status}`);

  // ---- 9. Register HR user via public register (with role: hr) ----
  log('\n9. POST /auth/register (HR public registration)');
  try {
    const r = await api('POST', '/auth/register', {
      name: 'HR Manager', email: 'hr@yashbiz.com',
      password: 'HrPass@123', confirmPassword: 'HrPass@123', role: 'hr',
    });
    hrToken = r.data.token;
    log('   Status:', r.status);
    assert(r.status === 201, 'HTTP 201', `Got ${r.status}`);
    assert(r.data.data.user.role === 'hr', 'User role is "hr"', `Got role ${r.data.data.user.role}`);
    createdUserIds.hr = r.data.data.user.id;
  } catch (e) { log('   ERROR:', e.message, 'red'); process.exitCode = 1; }

  // ---- 10. Try to register with role: admin via public register (REJECTED) ----
  log('\n10. POST /auth/register with role:admin (should be REJECTED)');
  const r10 = await api('POST', '/auth/register', {
    name: 'Fake Admin', email: 'fakeadmin@yashbiz.com',
    password: 'Fake@1234', confirmPassword: 'Fake@1234', role: 'admin',
  });
  log('   Status:', r10.status);
  log('   Response:', r10.data);
  assert(r10.status === 400, `HTTP 400 rejects public admin registration`, `Expected 400 got ${r10.status}`);

  // ---- 11. Register all other roles ----
  const otherRoles = [
    { key: 'sm', name: 'Sales Mgr', email: 'salesmgr@yashbiz.com', role: 'sales_manager' },
    { key: 'se', name: 'Sales Exec', email: 'salesexec@yashbiz.com', role: 'sales_executive' },
    { key: 'mm', name: 'Marketing Mgr', email: 'marketing@yashbiz.com', role: 'marketing_manager' },
    { key: 'acct', name: 'Accountant', email: 'accountant@yashbiz.com', role: 'accountant' },
    { key: 'emp', name: 'Regular Employee', email: 'employee@yashbiz.com', role: 'employee' },
  ];

  for (const u of otherRoles) {
    log(`\n11x. POST /auth/register (${u.role})`);
    try {
      const r = await api('POST', '/auth/register', {
        name: u.name, email: u.email,
        password: 'TestPass@123', confirmPassword: 'TestPass@123', role: u.role,
      });
      assert(r.status === 201, `HTTP 201 for ${u.role}`, `Got ${r.status}`);
      assert(r.data.data.user.role === u.role, `Role is "${u.role}"`, `Got ${r.data.data.user.role}`);
      if (u.key === 'emp') employeeToken = r.data.token;
      createdUserIds[u.key] = r.data.data.user.id;
    } catch (e) { log('   ERROR:', e.message, 'red'); process.exitCode = 1; }
  }

  // ---- 12. Try duplicate email registration ----
  log('\n12. POST /auth/register duplicate email (expect 409)');
  const r12 = await api('POST', '/auth/register', {
    name: 'Duplicate', email: 'hr@yashbiz.com',
    password: 'TestPass@123', confirmPassword: 'TestPass@123', role: 'employee',
  });
  assert(r12.status === 409, `HTTP 409 duplicate email`, `Expected 409 got ${r12.status}`);

  // ---- 13. Admin accesses Admin-only API (GET /account/users) ----
  log('\n13. GET /account/users as ADMIN (should work)');
  try {
    const r = await api('GET', '/account/users', undefined, adminToken);
    log('   Status:', r.status);
    log('   Users count:', r.data.data.users.length);
    assert(r.status === 200, 'HTTP 200 Admin lists users', `Got ${r.status}`);
    assert(r.data.data.users.length >= 7, `Got ${r.data.data.users.length} users (>=7 expected)`, 'User count wrong');
    const adminCount = r.data.data.users.filter((u) => u.role === 'admin').length;
    assert(adminCount === 1, `Exactly 1 Admin in DB (got ${adminCount})`, 'More than one Admin!');
  } catch (e) { log('   ERROR:', e.message, 'red'); process.exitCode = 1; }

  // ---- 14. EMPLOYEE tries to access Admin-only API (403) ----
  log('\n14. GET /account/users as EMPLOYEE (expect 403)');
  const r14 = await api('GET', '/account/users', undefined, employeeToken);
  assert(r14.status === 403, `HTTP 403 for Employee on Admin API`, `Expected 403 got ${r14.status}`);

  // ---- 15. HR tries to access Admin-only API (403) ----
  log('\n15. GET /account/users as HR (expect 403)');
  const r15 = await api('GET', '/account/users', undefined, hrToken);
  assert(r15.status === 403, `HTTP 403 for HR on Admin API`, `Expected 403 got ${r15.status}`);

  // ---- 16. Admin creates a NEW user via Admin User Management ----
  log('\n16. POST /account/users (Admin creates new HR user)');
  try {
    const r = await api('POST', '/account/users', {
      name: 'New HR', email: 'newhr@yashbiz.com',
      password: 'NewHr@1234', role: 'hr', isActive: true, phone: '',
    }, adminToken);
    log('   Status:', r.status);
    assert(r.status === 201, 'HTTP 201 Admin creates HR', `Got ${r.status}`);
    assert(r.data.data.user.role === 'hr', 'New user role is hr', `Got ${r.data.data.user.role}`);
    createdUserIds.newhr = r.data.data.user.id;
  } catch (e) { log('   ERROR:', e.message, 'red'); process.exitCode = 1; }

  // ---- 17. Admin CANNOT create another Admin via User Management ----
  log('\n17. POST /account/users (Admin tries to create ANOTHER Admin - REJECTED)');
  const r17 = await api('POST', '/account/users', {
    name: 'Second Admin', email: 'secondadmin@yashbiz.com',
    password: 'Second@1234', role: 'admin', isActive: true,
  }, adminToken);
  log('   Status:', r17.status);
  log('   Response:', r17.data);
  assert(r17.status === 403, `HTTP 403 rejects second Admin via Admin UI`, `Expected 403 got ${r17.status}`);

  // ---- 18. Admin changes role of user ----
  log('\n18. PATCH /account/users/:id/role (Admin promotes Employee -> Sales Manager)');
  try {
    const r = await api('PATCH', `/account/users/${createdUserIds.emp}/role`,
      { role: 'sales_manager', isActive: true }, adminToken
    );
    assert(r.status === 200, 'HTTP 200 role changed', `Got ${r.status}`);
    assert(r.data.data.user.role === 'sales_manager', 'Role updated to sales_manager', `Got ${r.data.data.user.role}`);
  } catch (e) { log('   ERROR:', e.message, 'red'); process.exitCode = 1; }

  // ---- 19. Admin CANNOT demote the only Admin ----
  log('\n19. PATCH /account/users/:id/role (Admin tries to demote sole Admin - REJECTED)');
  const me = await api('GET', '/auth/me', undefined, adminToken);
  const adminUserId = me.data.data.user.id;
  const r19 = await api('PATCH', `/account/users/${adminUserId}/role`,
    { role: 'employee', isActive: true }, adminToken
  );
  assert(r19.status === 403, `HTTP 403 cannot demote sole Admin`, `Expected 403 got ${r19.status}`);

  // ---- 20. Admin deactivates a user; they CANNOT login ----
  log('\n20. Admin deactivates HR -> HR cannot login (403)');
  try {
    const hrUserId = createdUserIds.hr;
    await api('PATCH', `/account/users/${hrUserId}/role`,
      { role: 'hr', isActive: false }, adminToken
    );
    const loginR = await api('POST', '/auth/login', { email: 'hr@yashbiz.com', password: 'HrPass@123' });
    assert(loginR.status === 403, `HTTP 403 for deactivated user login`, `Expected 403 got ${loginR.status}`);
  } catch (e) { log('   ERROR:', e.message, 'red'); process.exitCode = 1; }

  // ---- 21. Admin cannot delete own account ----
  log('\n21. Admin tries to DELETE own account (REJECTED)');
  const r21 = await api('DELETE', `/account/users/${adminUserId}`, undefined, adminToken);
  assert(r21.status === 400, `HTTP 400 rejects Admin self-delete`, `Expected 400 got ${r21.status}`);

  // ---- 22. Admin cannot DEACTIVATE sole Admin ----
  log('\n22. Admin tries to DEACTIVATE sole Admin (REJECTED)');
  const r22 = await api('PATCH', `/account/users/${adminUserId}/role`,
    { role: 'admin', isActive: false }, adminToken
  );
  assert(r22.status === 403, `HTTP 403 rejects sole Admin deactivation`, `Expected 403 got ${r22.status}`);

  // ---- 23. Delete a non-admin user ----
  log('\n23. DELETE /account/users (Admin deletes "newhr" user)');
  const r23 = await api('DELETE', `/account/users/${createdUserIds.newhr}`, undefined, adminToken);
  assert(r23.status === 200, `HTTP 200 user deleted`, `Expected 200 got ${r23.status}`);

  // ---- 24. Login with wrong password ----
  log('\n24. POST /auth/login with WRONG password (401)');
  const r24 = await api('POST', '/auth/login', { email: 'admin@yashbiz.com', password: 'WrongPass@999' });
  assert(r24.status === 401, `HTTP 401 for wrong password`, `Expected 401 got ${r24.status}`);

  // ---- 25. Register with NON_ALLOWED bogus role (rejected) ----
  log('\n25. POST /auth/register with BOGUS role (rejected)');
  const r25 = await api('POST', '/auth/register', {
    name: 'Bogus Role', email: 'bogus@yashbiz.com',
    password: 'TestPass@123', confirmPassword: 'TestPass@123', role: 'super_admin_bogus',
  });
  assert(r25.status === 400, `HTTP 400 rejects bogus role`, `Expected 400 got ${r25.status}`);

  // ---- Summary ----
  log('\n========================================', '', 'blue');
  if (process.exitCode === 1) {
    log('  ❌ SOME TESTS FAILED', 'See FAIL items above', 'red');
  } else {
    log('  ✅ ALL TESTS PASSED', 'Authentication & RBAC system works correctly!', 'green');
  }
  log('========================================\n', '', 'blue');
};

run().catch((e) => { console.error('Fatal error:', e); process.exit(1); });
