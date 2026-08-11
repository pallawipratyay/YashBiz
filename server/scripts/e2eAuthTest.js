// ============================================================
//  YashBiz Marketing - End-to-End "user" Role HTTP Test
//  Uses the real running server (http://localhost:5000):
//    1. Creates a temporary user with role "user"
//    2. Logs in to obtain a JWT
//    3. GET /api/reports/daily  -> expect 200 (Reports access)
//    4. POST /api/campaigns     -> expect 201 (Campaign create)
//    5. Cleans up the test user & campaign
// ============================================================

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Campaign = require('../models/Campaign');

const BASE = 'http://localhost:5000/api';
const TEST_EMAIL = `authfix-${Date.now()}@test.com`;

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

    // 1. Create a user with role "user"
    const user = await User.create({ name: 'Auth Fix Tester', email: TEST_EMAIL, password: 'TestPass123!', role: 'user' });
    console.log(`Created test user with role "${user.role}": ${TEST_EMAIL}`);

    // 2. Login
    const login = await request('/auth/login', { method: 'POST', body: JSON.stringify({ email: TEST_EMAIL, password: 'TestPass123!' }) });
    if (login.status !== 200) {
      console.log(`FAIL login status ${login.status}`);
      process.exit(1);
    }
    const token = login.body.token;
    console.log('Login OK (got JWT).');
    const authHeaders = { Authorization: `Bearer ${token}` };

    // 3. Reports access
    const report = await request('/reports/daily', { headers: authHeaders });
    console.log(`GET /reports/daily -> ${report.status} ${report.status === 200 ? '(Reports OK)' : '(FAILED)'}`);

    // 4. Create campaign
    const campaign = await request('/campaigns', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name: 'Auth Fix Test Campaign',
        description: 'Temporary campaign created to verify user role can create campaigns.',
        channel: 'email',
        status: 'draft',
        budget: 1000,
        spent: 0,
        performance: 0,
        reach: 0,
        leadsGenerated: 0,
        conversionRate: 0,
        startDate: new Date().toISOString().slice(0, 10),
        endDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
      }),
    });
    console.log(`POST /campaigns -> ${campaign.status} ${campaign.status === 201 ? '(Campaign create OK)' : '(FAILED)'}`);

    const reportOk = report.status === 200;
    const campaignOk = campaign.status === 201;

    // 5. Cleanup
    await User.deleteOne({ _id: user._id });
    if (campaign.body?.data?.campaign?._id) {
      await Campaign.deleteOne({ _id: campaign.body.data.campaign._id });
    }
    console.log('Test user and campaign cleaned up.');

    console.log('');
    if (reportOk && campaignOk) {
      console.log('E2E VERIFICATION PASSED: role "user" can load Reports and create Campaigns.');
    } else {
      console.log('E2E VERIFICATION FAILED.');
    }
    await mongoose.disconnect();
    process.exit(reportOk && campaignOk ? 0 : 1);
  } catch (error) {
    console.error('E2E test error:', error.message);
    try { await mongoose.disconnect(); } catch {}
    process.exit(1);
  }
})();
