const crypto = require('crypto');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { ROLES: USER_ROLES } = require('../utils/roles');


const userSchema = new mongoose.Schema({
  name: { type: String, required: [true, 'Please provide a name'], trim: true, maxlength: [100, 'Name cannot exceed 100 characters'] },
email: { type: String, required: [true, 'Please provide an email'], unique: true, lowercase: true, trim: true, match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address'] },
  password: { type: String, required: [true, 'Please provide a password'], minlength: [8, 'Password must be at least 8 characters'], select: false },
  role: { type: String, enum: USER_ROLES, default: 'employee' },
  // Only the guarded setup-admin endpoint sets this. Its unique index prevents
  // concurrent first-time setup requests from creating multiple initial admins.
  isInitialAdmin: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },
  phone: { type: String, trim: true, maxlength: [20, 'Phone cannot exceed 20 characters'], default: '' },
  profilePicture: { type: String, trim: true, default: '' },
  themePreference: { type: String, enum: ['light', 'dark'], default: 'light' },
  notificationPreferences: {
    email: { type: Boolean, default: true },
    browser: { type: Boolean, default: true },
    leadAssignment: { type: Boolean, default: true },
    campaign: { type: Boolean, default: true },
  },
  passwordChangedAt: Date,
  resetPasswordToken: { type: String, select: false },
  resetPasswordExpire: { type: Date, select: false },
}, { timestamps: true });

userSchema.index({ isInitialAdmin: 1 }, { unique: true, partialFilterExpression: { isInitialAdmin: true } });
userSchema.index({ role: 1 }, { unique: true, partialFilterExpression: { role: 'admin' } });

userSchema.pre('save', async function enforceOneAdminRule(next) {
  try {
    if (this.role === 'admin') {
      const query = { role: 'admin' };
      if (!this.isNew) query._id = { $ne: this._id };
      const hasOtherAdmin = await this.constructor.exists(query);
      if (hasOtherAdmin) {
        const err = new Error('Only one Admin account is allowed in the system.');
        err.code = 11000;
        err.keyPattern = { role: 1 };
        return next(err);
      }
    }
    next();
  } catch (err) { next(err); }
});

userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
  if (!this.isNew) this.passwordChangedAt = new Date(Date.now() - 1000);
});

// Post-save hook to sync with Employee collection
userSchema.post('save', async function syncWithEmployee() {
  const employeeRoles = USER_ROLES;
  if (!employeeRoles.includes(this.role)) return;
  
  try {
    const Employee = mongoose.model('Employee');
    const existingEmployee = await Employee.findOne({ email: this.email });
    
    if (!existingEmployee) {
      // Create new Employee record for new user
      await Employee.create({
        name: this.name,
        email: this.email,
        role: this.role,
        isActive: this.isActive,
        hireDate: this.createdAt || new Date(),
        status: this.isActive ? 'active' : 'inactive',
        phone: this.phone || '',
        profilePhoto: this.profilePicture || '',
        userId: this._id,
      });
    } else {
      // Update existing Employee record
      existingEmployee.name = this.name;
      existingEmployee.role = this.role;
      existingEmployee.isActive = this.isActive;
      existingEmployee.status = this.isActive ? 'active' : 'inactive';
      existingEmployee.phone = this.phone || existingEmployee.phone;
      existingEmployee.profilePhoto = this.profilePicture || existingEmployee.profilePhoto;
      existingEmployee.userId = this._id;
      await existingEmployee.save();
    }
  } catch (error) {
    // Log error but don't fail the user save operation
    console.error('Error syncing user with employee collection:', error);
  }
});

userSchema.methods.comparePassword = function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.changedPasswordAfter = function changedPasswordAfter(jwtIssuedAt) {
  if (!this.passwordChangedAt) return false;
  return Math.floor(this.passwordChangedAt.getTime() / 1000) > jwtIssuedAt;
};

userSchema.methods.createPasswordResetToken = function createPasswordResetToken() {
  const token = crypto.randomBytes(32).toString('hex');
  this.resetPasswordToken = crypto.createHash('sha256').update(token).digest('hex');
  this.resetPasswordExpire = new Date(Date.now() + 15 * 60 * 1000);
  return token;
};

module.exports = mongoose.model('User', userSchema);
module.exports.USER_ROLES = USER_ROLES;
