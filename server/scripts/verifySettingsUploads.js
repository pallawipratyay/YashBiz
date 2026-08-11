// ============================================================
//  YashBiz Marketing - Settings Upload Verification
//  Tests avatar upload and company logo upload endpoints.
// ============================================================
const fs = require('fs');
const path = require('path');
const API = process.env.API_URL || 'http://localhost:5000/api';

const ADMIN_EMAIL = process.env.TEST_ADMIN_EMAIL || 'admin@example.com';
const ADMIN_PASSWORD = process.env.TEST_ADMIN_PASSWORD || 'Admin@123';

const results = [];
const log = (name, ok, detail = '') => {
  results.push({ name, ok });
  console.log(`${ok ? '✅' : '❌'} ${name}${detail ? ` — ${detail}` : ''}`);
};

const login = async (email, password) => {
  const res = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  return data.token;
};

const uploadFile = async (token, url, fieldName, filePath) => {
  const buf = fs.readFileSync(filePath);
  const form = new FormData();
  form.append(fieldName, new Blob([buf]), path.basename(filePath));
  const res = await fetch(`${API}${url}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  const data = await res.json();
  return { status: res.status, data };
};

const run = async () => {
  const adminToken = await login(ADMIN_EMAIL, ADMIN_PASSWORD);
  if (!adminToken) { log('Admin login', false); process.exit(1); }
  log('Admin login', true);

  const avatarPath = path.join(__dirname, '..', 'test-upload.png');
  const logoPath = path.join(__dirname, '..', 'test-upload.png');

  // Avatar upload
  const avatar = await uploadFile(adminToken, '/account/profile/avatar', 'avatar', avatarPath);
  log('Avatar upload', avatar.status === 200 && !!avatar.data?.data?.user?.profilePicture, avatar.data?.message);

  // Logo upload
  const logo = await uploadFile(adminToken, '/account/company/logo', 'logo', logoPath);
  log('Company logo upload', logo.status === 200 && !!logo.data?.data?.company?.logo, logo.data?.message);

  // Verify logo persisted
  const company = await fetch(`${API}/account/company`, { headers: { Authorization: `Bearer ${adminToken}` } });
  const companyData = await company.json();
  log('Company logo persists', !!companyData?.data?.company?.logo);

  // Invalid file rejection
  fs.writeFileSync(path.join(__dirname, '..', 'test-upload.txt'), 'not an image');
  try {
    const bad = await uploadFile(adminToken, '/account/profile/avatar', 'avatar', path.join(__dirname, '..', 'test-upload.txt'));
    log('Non-image rejected', bad.status === 400 || bad.status === 500, bad.data?.message);
  } catch (e) {
    log('Non-image rejected', true, e.message);
  }

  const passed = results.filter((x) => x.ok).length;
  const failed = results.filter((x) => !x.ok).length;
  console.log(`\n===== UPLOAD SUMMARY: ${passed} passed, ${failed} failed =====`);
  process.exit(failed > 0 ? 1 : 0);
};

run().catch((e) => { console.error('Fatal:', e.message); process.exit(1); });
