const router = require('express').Router();
const crypto = require('crypto');
const Link = require('../models/Link');
const DailyClick = require('../models/DailyClick');
const { generateCode, isValidCustomCode, normaliseUrl, today } = require('../utils/code');
const { createLimiter } = require('../middleware/rateLimit');

const baseUrl = () => process.env.BASE_URL || 'http://localhost:5000';

// Owner key can be sent as header (x-owner-key) or ?key=
const ownerKeyOf = (req) => req.get('x-owner-key') || req.query.key;

async function findOwned(req, res) {
  const link = await Link.findOne({ code: req.params.code }).select('+ownerKey');
  if (!link) {
    res.status(404).json({ message: 'Link not found' });
    return null;
  }
  const key = ownerKeyOf(req) || '';
  const a = Buffer.from(key);
  const b = Buffer.from(link.ownerKey);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    res.status(403).json({ message: 'Invalid owner key' });
    return null;
  }
  return link;
}

// POST /api/links  { url, customCode?, expiresInDays? }
router.post('/', createLimiter, async (req, res) => {
  const originalUrl = normaliseUrl(req.body.url);
  if (!originalUrl) return res.status(400).json({ message: 'Please provide a valid http(s) URL' });

  let { customCode, expiresInDays } = req.body;
  let code;
  if (customCode) {
    if (!isValidCustomCode(customCode)) {
      return res.status(400).json({ message: 'Custom code must be 3-30 letters, numbers, - or _' });
    }
    if (await Link.exists({ code: customCode })) return res.status(409).json({ message: 'That custom code is taken' });
    code = customCode;
  } else {
    // retry on the (very unlikely) chance of a collision
    for (let i = 0; i < 5 && !code; i++) {
      const candidate = generateCode();
      if (!(await Link.exists({ code: candidate }))) code = candidate;
    }
  }

  expiresInDays = Number(expiresInDays);
  const expiresAt = expiresInDays > 0 ? new Date(Date.now() + Math.min(expiresInDays, 365) * 86400000) : null;
  const ownerKey = crypto.randomBytes(16).toString('hex');

  const link = await Link.create({ code, originalUrl, ownerKey, expiresAt });
  res.status(201).json({
    code: link.code,
    shortUrl: `${baseUrl()}/${link.code}`,
    originalUrl: link.originalUrl,
    expiresAt: link.expiresAt,
    ownerKey, // shown once - keep it to see stats
    statsUrl: `${baseUrl()}/api/links/${link.code}/stats?key=${ownerKey}`,
  });
});

// GET /api/links/:code/stats?days=30  (owner only)
router.get('/:code/stats', async (req, res) => {
  const link = await findOwned(req, res);
  if (!link) return;

  const days = Math.min(Math.max(Number(req.query.days) || 30, 1), 365);
  const from = new Date(Date.now() - (days - 1) * 86400000);
  const rows = await DailyClick.find({ link: link._id, day: { $gte: today(from) } }).lean();
  const counts = Object.fromEntries(rows.map((r) => [r.day, r.count]));

  // fill missing days with 0 so the chart is continuous
  const clicksPerDay = [];
  for (let i = 0; i < days; i++) {
    const day = today(new Date(from.getTime() + i * 86400000));
    clicksPerDay.push({ day, clicks: counts[day] || 0 });
  }

  res.json({
    code: link.code,
    originalUrl: link.originalUrl,
    createdAt: link.createdAt,
    expiresAt: link.expiresAt,
    active: !link.isExpired(),
    totalClicks: link.totalClicks,
    lastClickedAt: link.lastClickedAt,
    clicksPerDay,
  });
});

// PATCH /api/links/:code  { disabled?, expiresInDays? }  (owner only)
router.patch('/:code', async (req, res) => {
  const link = await findOwned(req, res);
  if (!link) return;
  if (typeof req.body.disabled === 'boolean') link.disabled = req.body.disabled;
  if (req.body.expiresInDays !== undefined) {
    const d = Number(req.body.expiresInDays);
    link.expiresAt = d > 0 ? new Date(Date.now() + Math.min(d, 365) * 86400000) : null;
  }
  await link.save();
  res.json({ code: link.code, disabled: link.disabled, expiresAt: link.expiresAt, active: !link.isExpired() });
});

// Redirect handler, mounted at "/:code" in index.js
async function redirect(req, res, next) {
  const link = await Link.findOne({ code: req.params.code });
  if (!link) return next();
  if (link.isExpired()) {
    return res.status(410).send('<h2>This link has expired or been disabled.</h2>');
  }

  // count the click without making the visitor wait
  Promise.all([
    Link.updateOne({ _id: link._id }, { $inc: { totalClicks: 1 }, $set: { lastClickedAt: new Date() } }),
    DailyClick.updateOne({ link: link._id, day: today() }, { $inc: { count: 1 } }, { upsert: true }),
  ]).catch((err) => console.error('click tracking failed:', err.message));

  res.redirect(302, link.originalUrl);
}

module.exports = { router, redirect };
