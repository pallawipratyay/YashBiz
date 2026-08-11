const mongoose = require('mongoose');

const ATTENDANCE_STATUSES = ['present', 'absent', 'leave', 'remote'];

const attendanceSchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true, index: true },
    date: { type: Date, required: true },
    status: { type: String, enum: ATTENDANCE_STATUSES, default: 'present' },
    checkIn: { type: Date, default: null },
    checkOut: { type: Date, default: null },
    remarks: { type: String, trim: true, maxlength: [500, 'Remarks cannot exceed 500 characters'] },
    recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

attendanceSchema.index({ employee: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('Attendance', attendanceSchema);
module.exports.ATTENDANCE_STATUSES = ATTENDANCE_STATUSES;
