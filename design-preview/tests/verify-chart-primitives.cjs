const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');

(async () => {
  const {createSampledSmoothPath} = await import(pathToFileURL(
    path.join(__dirname, '../src/components/chart-primitives.js'),
  ).href);

  const sourcePointCount = 50_000;
  const values = Array.from({length:sourcePointCount}, (_, index) =>
    index === 25_000 ? 100 : Math.sin(index / 21)
  );
  values[31_000] = null;
  const result = createSampledSmoothPath(values, {
    width:1000,
    height:220,
    maxPoints:240,
    mapY(value) {
      if (value === 100) return 0;
      return 110 - value * 20;
    },
  });

  assert.equal(result.sourcePointCount, sourcePointCount);
  assert.ok(
    result.renderedPointCount > 0 && result.renderedPointCount <= 240,
    'display sampling caps dense series path work',
  );
  assert.match(result.path, /^M/, 'sampled paths keep SVG move commands');
  assert.match(result.path, /C/, 'sampled paths keep smooth cubic segments');
  assert.equal(
    (result.path.match(/M/g) || []).length,
    2,
    'null readings still break the path into separate runs',
  );
  assert.match(
    result.path,
    /\s0\.00(?:C|\s)/,
    'bucket sampling preserves isolated extrema instead of losing spikes',
  );

  const empty = createSampledSmoothPath([null, undefined, ''], {
    maxPoints:100,
  });
  assert.deepEqual(empty, {
    path:'',
    sourcePointCount:3,
    renderedPointCount:0,
  });

  const fragmented = Array.from({length:5_000}, (_, index) =>
    index % 2 ? null : index
  );
  const fragmentedResult = createSampledSmoothPath(fragmented, {
    maxPoints:100,
    mapY:value => value,
  });
  assert.ok(
    fragmentedResult.renderedPointCount <= 100,
    'path sampling remains bounded even with thousands of null-separated runs',
  );

  console.log('Chart primitives: passed');
})().catch(error => {
  console.error(error?.stack || error);
  process.exitCode = 1;
});
