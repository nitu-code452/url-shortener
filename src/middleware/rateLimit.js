const rateLimit = require('express-rate-limit');

// Strict limit on creating links (abuse / spam protection)
const createLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.CREATE_LIMIT) || 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many links created from this IP, please try again in 15 minutes.' },
});

// Looser limit for the rest of the API (stats etc.)
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 100,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many requests, slow down.' },
});

module.exports = { createLimiter, apiLimiter };
