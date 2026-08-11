const dotenv = require('dotenv');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
// Register the Employee schema before User's post-save sync hook runs.
require('../models/Employee');

dotenv.config({ path: require('path').resolve(__dirname, '..', '.env') });

const required = ['ADMIN_NAME', 'ADMIN_EMAIL', 'ADMIN_PASSWORD'];
const missing = required.filter((key) => !String(process.env[key] || '').trim());

const seedAdmin = async () => {
  if (missing.length) {
    throw new Error(`Missing required environment variable(s): ${missing.join(', ')}`);
  }

  const name = process.env.ADMIN_NAME.trim();
  const email = process.env.ADMIN_EMAIL.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (name.length < 2 || name.length > 100) throw new Error('ADMIN_NAME must be between 2 and 100 characters.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('ADMIN_EMAIL must be a valid email address.');
  if (password.length < 8) throw new Error('ADMIN_PASSWORD must be at least 8 characters.');

  await connectDB();
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    if (existingUser.role !== 'admin') throw new Error(`An account with ${email} already exists and is not an admin. Choose a different ADMIN_EMAIL or promote it through authorized user management.`);
    console.log(`Admin already exists: ${email}`);
    return;
  }

  // User's pre-save hook hashes the password with bcryptjs before persistence.
  const admin = await User.create({ name, email, password, role: 'admin', isActive: true });
  console.log(`Admin created: ${admin.email}`);
};

seedAdmin()
  .catch((error) => {
    console.error(`Admin seed failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
