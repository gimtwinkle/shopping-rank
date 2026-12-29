import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const file = readFileSync(new URL('../content/picks.json', import.meta.url), 'utf8');
const kinds = JSON.parse(file);
const answers = Object.values(kinds);

test('picks.json carries no rank or score', () => {
  assert.doesNotMatch(file, /rank|score|weight|순위|점수|총점|\d+\s*위/i);
});

test('its words claim only what the data shows', () => {
  assert.doesNotMatch(file, /최고|1위|최저가/);
});

test('every product has a price with its date, and there are at most two alternatives', () => {
  assert.ok(answers.length);
  for (const { dataDate, pick, alternatives } of answers) {
    assert.ok(alternatives.length <= 2);
    assert.match(dataDate, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(typeof pick.comment, 'string');
  }
  for (const item of answers.flatMap(({ pick, alternatives }) => [pick, ...alternatives])) {
    assert.ok(item.price > 0 && item.size && item.store, item.name);
    assert.match(item.checkedOn, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(typeof item.soldOut, 'boolean');
    assert.match(item.coupangId, /^\d+\?itemId=\d+&vendorItemId=\d+$/);
  }
});

test('no search word means two kinds', () => {
  const words = Object.entries(kinds).flatMap(([kind, { words = [] }]) => [kind, ...words]);
  assert.equal(new Set(words).size, words.length);
  assert.ok(words.every(word => !/\s/.test(word)));
});
