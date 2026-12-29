import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const file = readFileSync(new URL('../content/picks.json', import.meta.url), 'utf8');
const picks = JSON.parse(file);

test('picks.json carries no rank or score', () => {
  assert.doesNotMatch(file, /rank|score|weight|순위|점수|총점|\d+\s*위/i);
});

test('its words claim only what the data shows', () => {
  assert.doesNotMatch(file, /최고|1위|최저가/);
});

test('every product has a price with its date, and there are at most two alternatives', () => {
  assert.ok(picks.alternatives.length <= 2);
  assert.match(picks.dataDate, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(typeof picks.pick.comment, 'string');
  for (const item of [picks.pick, ...picks.alternatives]) {
    assert.ok(item.price > 0 && item.size && item.store, item.name);
    assert.match(item.checkedOn, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(typeof item.soldOut, 'boolean');
    assert.match(item.coupangId, /^\d+\?itemId=\d+&vendorItemId=\d+$/);
  }
});
