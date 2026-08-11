// ============================================================
//  YashBiz Marketing - Employee Module E2E Verification
//  Uses the real running server (http://localhost:5000):
//    1. Logs in as admin
//    2. Creates an employee (validates required fields)
//    3. Prevents duplicate email
//    4. Lists employees (search + filter)
//    5. Updates an employee
//    6. Activates/deactivates an employee
//    7. Verifies admin-only access (normal user blocked -> 403)
//    8. Verifies lead assignment saves employeeId
//    9. Confirms records stored in MongoDB (employees collection)
//   10. Cleans up all test data
// ============================================================

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Employee = require('../models/Employee');
const Lead = require('../models/Lead');

const BASE = 'http://localhost:5000/api';
const results = [];
const log = (name, ok, detail = '') => {
  results.push({ name, ok });
  console.log(`${ok ? '✅' : '❌'} ${name}${detail ? ` — ${detail}` : ''}`);
};

const request = (path, options = {}) => {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  return fetch(`${BASE}${path}`, { ...options, headers }).then(async (res) => {
    const text = await res.text();
    let body;
    try { body = JSON.parse(text); } catch { body = text; }
    return { status: res.status, body };
  });
};

(async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/yashbiz_marketing');

    const adminEmail = process.env.TEST_ADMIN_EMAIL || 'admin@example.com';
    const adminPassword = process.env.TEST_ADMIN_PASSWORD || 'Admin@123';

    // Unique emails for isolation
    const stamp = Date.now();
    const employeeEmail = `emp_${stamp}@test.com`;
    const userEmail = `empuser_${stamp}@test.com`;
    const leadEmail = `leademp_${stamp}@test.com`;

    // ---- 1. Admin login ----
    const login = await request('/auth/login', { method: 'POST', body: JSON.stringify({ email: adminEmail, password: adminPassword }) });
    if (login.status !== 200 || !login.body?.token) {
      console.log('Aborting: could not log in as admin. Check TEST_ADMIN_EMAIL/TEST_ADMIN_PASSWORD.');
      process.exit(1);
    }
    const adminToken = login.body.token;
    const adminHeaders = { Authorization: `Bearer ${adminToken}` };
    log('Admin login', true);

    // ---- 2. Create employee ----
    const createRes = await request('/employees', {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({
        name: 'Employee Test',
        email: employeeEmail,
        phone: '9876543210',
        department: 'Sales',
        position: 'Sales Executive',
        role: 'sales',
        isActive: true,
        hireDate: '2024-01-15',
        address: '123 Test St',
      }),
    });
    const createdEmployee = createRes.body?.data?.employee;
    log('Create employee', createRes.status === 201 && !!createdEmployee && createdEmployee.email === employeeEmail, createRes.body?.message);

    // ---- 3. Duplicate email prevented ----
    const dupRes = await request('/employees', {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({ name: 'Duplicate', email: employeeEmail, role: 'employee', isActive: true }),
    });
    log('Duplicate email prevented', dupRes.status === 400, dupRes.body?.message);

    // ---- 4. Validation: missing required fields ----
    const invalidRes = await request('/employees', {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({ email: `bad_${stamp}@test.com` }),
    });
    log('Missing name rejected', invalidRes.status === 400, invalidRes.body?.message);

    // ---- 5. List employees (search) ----
    const listRes = await request('/employees?search=Employee Test', { headers: adminHeaders });
    const listEmployees = listRes.body?.data?.employees || [];
    log('List employees (search)', listRes.status === 200 && Array.isArray(listEmployees) && listEmployees.some((e) => e.email === employeeEmail), listRes.body?.message);

    // ---- 5b. Filter by active status ----
    const filterRes = await request('/employees?isActive=true', { headers: adminHeaders });
    log('Filter active employees', filterRes.status === 200 && Array.isArray(filterRes.body?.data?.employees), filterRes.body?.message);

    // ---- 6. Update employee ----
    const updateRes = await request(`/employees/${createdEmployee._id}`, {
      method: 'PUT',
      headers: adminHeaders,
      body: JSON.stringify({ name: 'Employee Updated', department: 'Marketing', position: 'Marketing Lead', role: 'marketing' }),
    });
    log('Update employee', updateRes.status === 200 && updateRes.body?.data?.employee?.name === 'Employee Updated', updateRes.body?.message);

    // ---- 7. Deactivate then activate ----
    const deactivateRes = await request(`/employees/${createdEmployee._id}/status`, {
      method: 'PATCH',
      headers: adminHeaders,
      body: JSON.stringify({ isActive: false }),
    });
    log('Deactivate employee', deactivateRes.status === 200 && deactivateRes.body?.data?.employee?.isActive === false, deactivateRes.body?.message);

    const activateRes = await request(`/employees/${createdEmployee._id}/status`, {
      method: 'PATCH',
      headers: adminHeaders,
      body: JSON.stringify({ isActive: true }),
    });
    log('Activate employee', activateRes.status === 200 && activateRes.body?.data?.employee?.isActive === true, activateRes.body?.message);

    // ---- 8. View employee details ----
    const viewRes = await request(`/employees/${createdEmployee._id}`, { headers: adminHeaders });
    log('View employee details', viewRes.status === 200 && !!viewRes.body?.data?.employee, viewRes.body?.message);

    // ---- 9. Admin-only access: create a normal "user" and try ----
    let blockedOk = false;
    let userToken = '';
    let userId = '';
    try {
      const user = await User.create({ name: 'Normal User', email: userEmail, password: 'UserPass123!', role: 'user' });
      userId = user._id;
    } catch (e) { /* ignore */ }
    if (userId) {
      const userLogin = await request('/auth/login', { method: 'POST', body: JSON.stringify({ email: userEmail, password: 'UserPass123!' }) });
      userToken = userLogin.body?.token;
      if (userToken) {
        const blocked = await request('/employees', { headers: { Authorization: `Bearer ${userToken}` } });
        blockedOk = blocked.status === 403;
        log('Normal user blocked from Employee API', blockedOk, blocked.body?.message);
      }
    }

    // ---- 10. Lead assignment saves employeeId ----
    const leadRes = await request('/leads', {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({
        name: 'Lead Employee Test',
        email: leadEmail,
        phone: '9876543211',
        source: 'web',
        status: 'new',
        assignedTo: createdEmployee._id,
      }),
    });
    const createdLead = leadRes.body?.data?.lead;
    log('Create lead with assigned employee', leadRes.status === 201 && !!createdLead && String(createdLead.assignedTo) === String(createdEmployee._id), leadRes.body?.message);

    // ---- 11. Confirm stored in MongoDB (employees collection) ----
    const storedEmployee = await Employee.findOne({ email: employeeEmail });
    log('Employee stored in MongoDB', !!storedEmployee && storedEmployee.email === employeeEmail);

    // ---- 12. Confirm assignable employees includes the created employee ----
    const assignable = await request('/leads/assignable-employees', { headers: adminHeaders });
    const assignableList = assignable.body?.data?.employees || [];
    log('Assignable employees list', assignable.status === 200 && Array.isArray(assignableList) && assignableList.some((e) => String(e._id) === String(createdEmployee._id)), assignable.body?.message);

    // ---- Dashboard shows employee totals ----
    const dashRes = await request('/dashboard', { headers: adminHeaders });
    const dashTotals = dashRes.body?.data?.totals || {};
    log('Dashboard employee totals', dashRes.status === 200 && typeof dashTotals.totalEmployees === 'number' && typeof dashTotals.activeEmployees === 'number' && typeof dashTotals.inactiveEmployees === 'number', dashRes.body?.message);

    // ---- 13. Cleanup ----
    if (createdEmployee?._id) await Employee.deleteOne({ _id: createdEmployee._id });
    if (createdLead?._id) await Lead.deleteOne({ _id: createdLead._id });
    if (userId) await User.deleteOne({ _id: userId });
    // Also remove any emp_/leademp_ test rows left behind
    await Employee.deleteMany({ email: new RegExp(`^(emp_|empuser_)${stamp}@test`) });
    await Lead.deleteMany({ email: leadEmail });
    console.log('\nTest data cleaned up.');

    const passed = results.filter((r) => r.ok).length;
    const failed = results.filter((r) => !r.ok).length;
    console.log(`\n===== EMPLOYEE MODULE SUMMARY: ${passed} passed, ${failed} failed =====`);
    await mongoose.disconnect();
    process.exit(failed > 0 ? 1 : 0);
  } catch (error) {
    console.error('Fatal error:', error.message);
    try { await mongoose.disconnect(); } catch {}
    process.exit(1);
  }
})();
