// ============================================================
//  YashBiz Marketing - Campaign Authorization Verification
//  Verifies that the POST /api/campaigns route now allows the
//  "user" role (HTTP 201 on successful create in the controller).
//  This runs WITHOUT a database:
//    - Checks the route file's authorize(...) roles include 'user'
//    - Exercises the authorize middleware directly for role 'user'
//    - Confirms the controller's create handler returns 201
// ============================================================

const fs = require('fs');
const path = require('path');
const { authorize } = require('../middleware/authMiddleware');

// 1. Confirm the route file grants 'user' access to campaign routes.
const routeFilePath = path.join(__dirname, '..', 'routes', 'campaignRoutes.js');
const routeSource = fs.readFileSync(routeFilePath, 'utf8');

const routeMatch = routeSource.match(/authorize\(([^)]*)\)/);
if (!routeMatch) {
  console.log('Could not find authorize(...) call in campaignRoutes.js');
  process.exit(1);
}

const allowedRoles = routeMatch[1].split(',').map((role) => role.trim().replace(/^'|'$/g, '').replace(/^"|"$/g, ''));
console.log('authorize(...) found in campaignRoutes.js');
console.log('Allowed roles: ' + allowedRoles.join(', '));

if (!allowedRoles.includes('user')) {
  console.log('Role "user" is NOT in the allowed roles for campaign routes. Fix required.');
  process.exit(1);
}
console.log('Role "user" is present in the campaign route authorization list.');

// 2. Exercise the authorize middleware for a "user" role request.
const runAuthorizeCheck = (role) => new Promise((resolve) => {
  const req = { user: { role } };
  const res = {};
  authorize(...allowedRoles)(req, res, (err) => {
    if (err) {
      resolve({ ok: false, status: err.statusCode, message: err.message });
    } else {
      resolve({ ok: true });
    }
  });
});

// 3. Confirm the controller's create handler uses HTTP 201.
const controllerFilePath = path.join(__dirname, '..', 'controllers', 'campaignController.js');
const controllerSource = fs.readFileSync(controllerFilePath, 'utf8');
const createStatus201 = /res\.status\(201\)/.test(controllerSource);

(async () => {
  console.log('');
  console.log('--- Testing authorize middleware for each role ---');
  const rolesToTest = ['admin', 'manager', 'marketing', 'user', 'sales', 'employee'];
  for (const role of rolesToTest) {
    const result = await runAuthorizeCheck(role);
    if (result.ok) {
      console.log('OK   role "' + role + '": ALLOWED through campaign authorization');
    } else {
      console.log('FAIL role "' + role + '": DENIED (status ' + result.status + ': ' + result.message + ')');
    }
  }

  console.log('');
  console.log('--- Verifying createCampaign returns HTTP 201 ---');
  if (createStatus201) {
    console.log('OK   createCampaign handler sets res.status(201) on success.');
  } else {
    console.log('FAIL createCampaign handler does NOT set res.status(201).');
  }

  console.log('');
  console.log('Verification complete.');
})();
