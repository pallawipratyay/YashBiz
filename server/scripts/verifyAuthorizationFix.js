// ============================================================
//  YashBiz Marketing - Authorization Fix Verification
//  Verifies that the "user" role can now access:
//    - Reports (/api/reports)
//    - Campaigns (/api/campaigns create)
//  Runs WITHOUT a database:
//    - Reads the route files to confirm 'user' is in authorize(...)
//    - Exercises the authorize middleware directly for role 'user'
// ============================================================

const fs = require('fs');
const path = require('path');
const { authorize } = require('../middleware/authMiddleware');

const readRolesFromRoute = (routeFile) => {
  const source = fs.readFileSync(path.join(__dirname, '..', 'routes', routeFile), 'utf8');
  const match = source.match(/authorize\(([^)]*)\)/);
  if (!match) return null;
  return match[1]
    .split(',')
    .map((role) => role.trim().replace(/^'|'$/g, '').replace(/^"|"$/g, ''))
    .filter(Boolean);
};

const testRole = (routeName, routeFile, role) => {
  const roles = readRolesFromRoute(routeFile);
  if (!roles) {
    console.log(`FAIL ${routeName}: could not find authorize(...) in ${routeFile}`);
    return false;
  }
  const allowed = roles.includes(role);
  const req = { user: { role } };
  const res = {};
  let middlewareOk = false;
  authorize(...roles)(req, res, (err) => {
    middlewareOk = !err;
  });
  console.log(`${allowed && middlewareOk ? 'OK  ' : 'FAIL'} ${routeName}: role "${role}" ${allowed && middlewareOk ? 'ALLOWED' : 'DENIED'} (route roles: ${roles.join(', ')})`);
  return allowed && middlewareOk;
};

(async () => {
  console.log('--- Verifying "user" role authorization ---');
  const reportOk = testRole('Reports (/api/reports)', 'reportRoutes.js', 'user');
  const campaignOk = testRole('Campaigns (/api/campaigns)', 'campaignRoutes.js', 'user');

  console.log('');
  if (reportOk && campaignOk) {
    console.log('VERIFICATION PASSED: role "user" can access Reports and Campaigns.');
    process.exit(0);
  } else {
    console.log('VERIFICATION FAILED: role "user" is still blocked for a required route.');
    process.exit(1);
  }
})();
