const mongoose = require('mongoose');

const performanceReviewSchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true, index: true },
    reviewPeriod: { type: String, required: true, trim: true, maxlength: 50 },
    rating: { type: Number, required: true, min: [1, 'Rating must be at least 1'], max: [5, 'Rating cannot exceed 5'] },
    strengths: { type: String, trim: true, maxlength: 2000 },
    improvements: { type: String, trim: true, maxlength: 2000 },
    feedback: { type: String, trim: true, maxlength: 3000 },
    reviewer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

performanceReviewSchema.index({ employee: 1, createdAt: -1 });

module.exports = mongoose.model('PerformanceReview', performanceReviewSchema);
