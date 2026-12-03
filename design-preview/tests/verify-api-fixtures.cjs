const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {envValue} = require('../scripts/env.cjs');

const root = path.resolve(__dirname, '..');
const captureDir = path.resolve(
  envValue('WATTDESK_API_CAPTURE_DIR') || path.join(root, 'output', 'api-capture', 'test'),
);
const secretKey = /(?:password|passwd|access.?token|refresh.?token|authorization|cookie|secret)/i;

function walk(value, file, key = '') {
  if (secretKey.test(key)) {
    assert.equal(value, '<redacted>', `${file}: secret field ${key} was not redacted`);
  }
  if (Array.isArray(value)) {
    value.forEach(item => walk(item, file, key));
  } else if (value && typeof value === 'object') {
    Object.entries(value).forEach(([childKey, childValue]) => walk(childValue, file, childKey));
  }
}

function main() {
  assert.ok(fs.existsSync(captureDir), `API capture directory is missing: ${captureDir}`);
  const summaryPath = path.join(captureDir, 'summary.json');
  assert.ok(fs.existsSync(summaryPath), 'API capture summary is missing');
  const summary = JSON.parse(fs.readFileSync(summaryPath, 'utf8'));
  assert.equal(summary.profile, 'test');
  assert.ok(summary.requests.some(item => item.ok), 'No API request succeeded');
  assert.ok(!summary.requests.some(item => /(?:config|control|unbind|replace|delete|reply)/i.test(item.name)),
    'The read-only capture included a write-like request name');

  const files = fs.readdirSync(captureDir)
    .filter(name => name.endsWith('.json') && name !== 'summary.json');
  assert.ok(files.length > 0, 'No captured JSON files were found');
  const password = envValue('WATTDESK_TEST_PASSWORD');

  for (const name of files) {
    const file = path.join(captureDir, name);
    const raw = fs.readFileSync(file, 'utf8');
    const parsed = JSON.parse(raw);
    walk(parsed, file);
    if (password) assert.ok(!raw.includes(password), `${name}: test password remained in capture`);
  }

  console.log(`API fixture checks passed: ${files.length} files, secrets redacted.`);
}

main();
