const test = require('node:test');
const assert = require('node:assert');
const { generateCode, isValidCustomCode, normaliseUrl } = require('../src/utils/code');

test('generateCode returns base62 codes of the requested length', () => {
  const code = generateCode(9);
  assert.strictEqual(code.length, 9);
  assert.match(code, /^[0-9a-zA-Z]+$/);
});

test('generateCode is (practically) unique', () => {
  const set = new Set(Array.from({ length: 5000 }, () => generateCode()));
  assert.strictEqual(set.size, 5000);
});

test('custom code validation', () => {
  assert.ok(isValidCustomCode('my-link_1'));
  assert.ok(!isValidCustomCode('ab'));
  assert.ok(!isValidCustomCode('api'));
  assert.ok(!isValidCustomCode('has space'));
});

test('normaliseUrl accepts only http(s)', () => {
  assert.strictEqual(normaliseUrl('https://example.com'), 'https://example.com/');
  assert.strictEqual(normaliseUrl('javascript:alert(1)'), null);
  assert.strictEqual(normaliseUrl('not a url'), null);
});
