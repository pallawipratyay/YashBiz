const mongoose = require('mongoose');

const EMPLOYEE_STATUSES = ['active', 'inactive', 'on_leave'];
const { ROLES: EMPLOYEE_ROLES } = require('../utils/roles');
const EMPLOYEE_GENDERS = ['male', 'female', 'other', 'prefer_not_to_say'];

const emergencyContactSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      trim: true,
      maxlength: [150, 'Emergency contact name cannot exceed 150 characters'],
      default: '',
    },
    phone: {
      type: String,
      trim: true,
      maxlength: [20, 'Emergency contact phone cannot exceed 20 characters'],
      default: '',
    },
    relation: {
      type: String,
      trim: true,
      maxlength: [100, 'Emergency contact relation cannot exceed 100 characters'],
      default: '',
    },
  },
  { _id: false }
);

const employeeSchema = new mongoose.Schema(
  {
    employeeId: {
      type: String,
      unique: true,
      trim: true,
      uppercase: true,
      index: true,
    },
    profilePhoto: {
      type: String,
      trim: true,
      default: '',
    },
    name: {
      type: String,
      required: [true, 'Please provide an employee name'],
      trim: true,
      maxlength: [150, 'Employee name cannot be more than 150 characters'],
    },
    email: {
      type: String,
      required: [true, 'Please provide an employee email'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/,
        'Please provide a valid email address',
      ],
    },
    phone: {
      type: String,
      trim: true,
      maxlength: [20, 'Phone cannot exceed 20 characters'],
      default: '',
    },
    gender: {
      type: String,
      enum: EMPLOYEE_GENDERS,
      default: 'prefer_not_to_say',
    },
    dateOfBirth: {
      type: Date,
      default: null,
    },
    address: {
      type: String,
      trim: true,
      maxlength: [500, 'Address cannot exceed 500 characters'],
      default: '',
    },
    department: {
      type: String,
      trim: true,
      maxlength: [100, 'Department cannot be more than 100 characters'],
      default: '',
    },
    position: {
      type: String,
      trim: true,
      maxlength: [100, 'Position cannot be more than 100 characters'],
      default: '',
    },
    role: {
      type: String,
      enum: EMPLOYEE_ROLES,
      default: 'employee',
    },
    salary: {
      type: Number,
      default: 0,
      min: [0, 'Salary cannot be negative'],
    },
    hireDate: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: EMPLOYEE_STATUSES,
      default: 'active',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    emergencyContact: {
      type: emergencyContactSchema,
      default: () => ({}),
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

employeeSchema.virtual('designation').get(function designation() {
  return this.position;
});

employeeSchema.virtual('joiningDate').get(function joiningDate() {
  return this.hireDate;
});

employeeSchema.pre('validate', async function ensureEmployeeDefaults() {
  if (!this.employeeId) {
    const prefix = 'YB-EMP';
    const random = Math.floor(1000 + Math.random() * 9000);
    this.employeeId = `${prefix}-${Date.now().toString().slice(-6)}-${random}`;
  }

  if (this.status === 'inactive') this.isActive = false;
  if (this.status === 'active' || this.status === 'on_leave') this.isActive = true;

  if (this.isModified('isActive') && !this.isModified('status')) {
    this.status = this.isActive ? 'active' : 'inactive';
  }
});

employeeSchema.index({ department: 1, role: 1, status: 1, isActive: 1 });
employeeSchema.index({ name: 1, email: 1, employeeId: 1 });

module.exports = mongoose.model('Employee', employeeSchema);
module.exports.EMPLOYEE_STATUSES = EMPLOYEE_STATUSES;
module.exports.EMPLOYEE_ROLES = EMPLOYEE_ROLES;
module.exports.EMPLOYEE_GENDERS = EMPLOYEE_GENDERS;
