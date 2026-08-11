// ============================================================
//  YashBiz Marketing - Employee Sync Utility
//  Populates/updates the Employee collection from active Users
//  with employee roles. Used on server startup and via the
//  /api/employees/sync admin endpoint.
// ============================================================

const User = require('../models/User');
const Employee = require('../models/Employee');

// Roles that map to Employee records.
const { ROLES: EMPLOYEE_SYNC_ROLES } = require('./roles');

/**
 * Sync the Employee collection with the User collection.
 * Creates Employee records for active users with employee roles
 * (matching by email) and updates existing records if needed.
 *
 * @returns {Promise<{ totalUsers, created, updated, skipped }>}
 */
const syncEmployeesFromUsers = async () => {
  const activeUsers = await User.find({
    role: { $in: EMPLOYEE_SYNC_ROLES },
    isActive: true,
  }).select('_id name email role isActive createdAt phone profilePicture');

  let created = 0;
  let updated = 0;
  let skipped = 0;

  for (const user of activeUsers) {
    const existingEmployee = await Employee.findOne({ email: user.email });

if (!existingEmployee) {
      await Employee.create({
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: true,
        hireDate: user.createdAt || new Date(),
        status: user.isActive ? 'active' : 'inactive',
        phone: user.phone || '',
        profilePhoto: user.profilePicture || '',
        userId: user._id,
      });
      created++;
      continue;
    }

    let needsUpdate = false;
    if (existingEmployee.userId === null || existingEmployee.userId === undefined || String(existingEmployee.userId) !== String(user._id)) {
      existingEmployee.userId = user._id;
      needsUpdate = true;
    }
    if (existingEmployee.name !== user.name) {
      existingEmployee.name = user.name;
      needsUpdate = true;
    }
    if (existingEmployee.role !== user.role) {
      existingEmployee.role = user.role;
      needsUpdate = true;
    }
    if (existingEmployee.isActive !== user.isActive) {
      existingEmployee.isActive = user.isActive;
      existingEmployee.status = user.isActive ? 'active' : 'inactive';
      needsUpdate = true;
    }
    if ((existingEmployee.phone || '') !== (user.phone || '')) {
      existingEmployee.phone = user.phone || '';
      needsUpdate = true;
    }
    if ((existingEmployee.profilePhoto || '') !== (user.profilePicture || '')) {
      existingEmployee.profilePhoto = user.profilePicture || '';
      needsUpdate = true;
    }

    if (needsUpdate) {
      await existingEmployee.save();
      updated++;
    } else {
      skipped++;
    }
  }

  return { totalUsers: activeUsers.length, created, updated, skipped };
};

module.exports = { syncEmployeesFromUsers, EMPLOYEE_SYNC_ROLES };
