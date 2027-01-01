// node tools/gallery-check.js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const gallery = path.join(root, 'fx-devices/gallery');
const records = require('../fx-devices/gallery/index.json');
const files = new Set(['index.json']);
const ids = new Set();
for (const item of records) {
  const { name, id, image, map } = item;
  assert(name && /^[a-f0-9]{12}$/.test(id) && !ids.has(id), name);
  assert(Number.isFinite(Date.parse(item.madeAt)), 'Missing or invalid creation date for ' + name);
  ids.add(id);
  if (image) {
    assert(image.startsWith('/fx-devices/') && !image.includes('..'), name);
    const img = fs.readFileSync(path.join(root, image));
    assert.equal(img.toString('ascii', 8, 12), 'WEBP', name);
    if (image.startsWith('/fx-devices/gallery/')) files.add(path.basename(image));
    continue;
  }
  const data = fs.readFileSync(path.join(gallery, id + '.json'), 'utf8');
  files.add(id + '.json');
  assert.doesNotMatch(data, /\/Users\/|\/private\/|Another build of FXD|match this layout|No controls in this device/i, name);
  const { controls, width, ops } = JSON.parse(data);
  if (map) {
    assert(controls.length && controls.every(([label]) => typeof label === 'string' && label.trim()), name);
  } else {
    assert(width > 0 && ops.length && ops.every(op => typeof op[0] === 'string'), name);
  }
}
assert.deepEqual(new Set(fs.readdirSync(gallery)), files);
console.log(records.length + ' gallery entries verified');
