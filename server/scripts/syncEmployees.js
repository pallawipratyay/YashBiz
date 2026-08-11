// ============================================================
//  Script to populate Employee collection from User collection
//  Creates Employee documents for all active Users with role 'employee', 'sales', or 'marketing'
// ============================================================

const mongoose = require('mongoose');
const User = require('../models/User');
const Employee = require('../models/Employee');

require('dotenv').config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/yashbiz-marketing';

async function syncEmployees() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

// Find all active users with employee roles
    const employeeRoles = ['employee', 'sales', 'marketing', 'manager'];
    const users = await User.find({
      role: { $in: employeeRoles },
      isActive: true
    });

    console.log(`Found ${users.length} users with employee roles`);

    let createdCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;

    for (const user of users) {
      try {
        const existingEmployee = await Employee.findOne({ email: user.email });

        if (!existingEmployee) {
          // Create new Employee record
await Employee.create({
            name: user.name,
            email: user.email,
            role: user.role,
            isActive: user.isActive,
            hireDate: user.createdAt || new Date(),
            userId: user._id,
          });
          console.log(`✓ Created employee for user: ${user.name} (${user.email})`);
          createdCount++;
        } else {
          // Update existing Employee record
          existingEmployee.name = user.name;
          existingEmployee.role = user.role;
          existingEmployee.isActive = user.isActive;
          await existingEmployee.save();
          console.log(`✓ Updated employee for user: ${user.name} (${user.email})`);
          updatedCount++;
        }
      } catch (error) {
        console.error(`✗ Error processing user ${user.email}:`, error.message);
        skippedCount++;
      }
    }

    console.log('\n=== Summary ===');
    console.log(`Created: ${createdCount} employees`);
    console.log(`Updated: ${updatedCount} employees`);
    console.log(`Skipped: ${skippedCount} employees`);

    // Verify the count
    const totalEmployees = await Employee.countDocuments();
    console.log(`\nTotal employees in collection: ${totalEmployees}`);

  } catch (error) {
    console.error('Error syncing employees:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('\nDisconnected from MongoDB');
  }
}

syncEmployees();
