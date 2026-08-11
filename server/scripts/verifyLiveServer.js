// ============================================================
//  Live Server Verification - "user" role access
//  Verifies against the RUNNING server (http://localhost:5000):
//    1. GET /api/reports/daily  -> expect 200 (Reports access)
//    2. POST /api/campaigns     -> expect 201 (Campaign create)
//  Uses a real "user" role account via login.
// ============================================================
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Campaign = require('../models/Campaign');

const BASE = 'http://localhost:5000/api';
const TEST_EMAIL = `liveauth-${Date.now()}@test.com`;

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
  let user = null;
  let campaignId = null;
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/yashbiz_marketing');

    // 1. Create a user with role "user"
    user = await User.create({ name: 'Live Auth Tester', email: TEST_EMAIL, password: 'TestPass123!', role: 'user' });
    console.log(`Created test user with role "${user.role}"`);

    // 2. Login
    const login = await request('/auth/login', { method: 'POST', body: JSON.stringify({ email: TEST_EMAIL, password: 'TestPass123!' }) });
    console.log(`POST /auth/login -> ${login.status}`);
    if (login.status !== 200) { console.log('FAIL: login failed'); process.exit(1); }
    const token = login.body.token;
    const authHeaders = { Authorization: `Bearer ${token}` };

    // 3. Reports access
    const report = await request('/reports/daily', { headers: authHeaders });
    console.log(`GET /reports/daily -> ${report.status} ${report.status === 200 ? '(Reports OK)' : '(FAILED)'} ${report.body ? ('(' + (report.body.message || '') + ')') : ''}`);

    // 4. Create campaign
    const campaign = await request('/campaigns', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name: 'Live Auth Test Campaign',
        description: 'Temporary campaign to verify user role can create campaigns.',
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
    console.log(`POST /campaigns -> ${campaign.status} ${campaign.status === 201 ? '(Campaign create OK)' : '(FAILED)'} ${campaign.body ? ('(' + (campaign.body.message || '') + ')') : ''}`);
    if (campaign.body?.data?.campaign?._id) { campaignId = campaign.body.data.campaign._id; }

    const reportOk = report.status === 200;
    const campaignOk = campaign.status === 201;

    console.log('');
    if (reportOk && campaignOk) {
      console.log('LIVE VERIFICATION PASSED: role "user" can load Reports and create Campaigns.');
    } else {
      console.log('LIVE VERIFICATION FAILED.');
    }
    process.exit(reportOk && campaignOk ? 0 : 1);
  } catch (error) {
    console.error('Live verification error:', error.message);
    process.exit(1);
  } finally {
    try {
      if (user) await User.deleteOne({ _id: user._id });
      if (campaignId) await Campaign.deleteOne({ _id: campaignId });
      console.log('Test data cleaned up.');
      await mongoose.disconnect();
    } catch {}
  }
})();
