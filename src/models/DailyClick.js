const mongoose = require('mongoose');

// One document per link per day; incremented on every redirect.
const dailyClickSchema = new mongoose.Schema({
  link: { type: mongoose.Schema.Types.ObjectId, ref: 'Link', required: true },
  day: { type: String, required: true }, // 'YYYY-MM-DD' (UTC)
  count: { type: Number, default: 0 },
});

dailyClickSchema.index({ link: 1, day: 1 }, { unique: true });

module.exports = mongoose.model('DailyClick', dailyClickSchema);
