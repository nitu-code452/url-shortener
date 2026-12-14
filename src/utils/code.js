const crypto = require('crypto');

const ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const RESERVED = new Set(['api', 'stats', 'health', 'index', 'public']);

// Random base62 code using crypto (unbiased via rejection sampling)
function generateCode(length = 7) {
  let out = '';
  while (out.length < length) {
    const byte = crypto.randomBytes(1)[0];
    if (byte < 248) out += ALPHABET[byte % 62]; // 248 = 62 * 4
  }
  return out;
}

function isValidCustomCode(code) {
  return /^[a-zA-Z0-9_-]{3,30}$/.test(code) && !RESERVED.has(code.toLowerCase());
}

function normaliseUrl(input) {
  try {
    const url = new URL(String(input).trim());
    if (!['http:', 'https:'].includes(url.protocol)) return null;
    return url.toString();
  } catch {
    return null;
  }
}

const today = (d = new Date()) => d.toISOString().slice(0, 10);

module.exports = { generateCode, isValidCustomCode, normaliseUrl, today };
