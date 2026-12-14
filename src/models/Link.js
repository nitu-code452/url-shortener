const mongoose = require('mongoose');

const linkSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, index: true },
    originalUrl: { type: String, required: true },
    // secret returned once at creation; needed to view stats or disable the link
    ownerKey: { type: String, required: true, select: false },
    expiresAt: { type: Date, default: null },
    disabled: { type: Boolean, default: false },
    totalClicks: { type: Number, default: 0 },
    lastClickedAt: Date,
  },
  { timestamps: true }
);

linkSchema.methods.isExpired = function () {
  return this.disabled || (this.expiresAt && this.expiresAt <= new Date());
};

module.exports = mongoose.model('Link', linkSchema);
