const { test } = require('node:test');
const assert = require('node:assert/strict');
const math = require('../calculator.js');

test('percentage parser accepts decimal comma and dot without truncation', () => {
  assert.equal(math.percentage('12,5'), 12.5);
  assert.equal(math.percentage('0.25'), .25);
  assert.equal(math.percentage('100'), 100);
  for (const value of ['', '-1', '101', '12.345', 'NaN', 'Infinity', '1e2', '20abc']) assert.equal(math.percentage(value), null);
});

test('bulk rates support semicolons, newlines and percent symbols', () => {
  assert.deepEqual(math.parseRates('%40; 20%; 12,5'), [40, 20, 12.5]);
  assert.deepEqual(math.parseRates('40\n20+10'), [40, 20, 10]);
});

test('a malformed bulk entry rejects the entire batch', () => {
  for (const value of ['40;;20', '40;abc', '40;101', '40,20,10', '']) assert.throws(() => math.parseRates(value));
  assert.throws(() => math.parseRates(Array(21).fill('10').join(';')));
});

test('combination keeps precision until final rounding', () => {
  const result = math.combine([40, 25, 15]);
  assert.equal(result.raw, 61.75);
  assert.equal(result.final, 62);
  assert.equal(result.steps[1].contribution, 15);
  assert.equal(result.steps[2].remaining, 45);
  assert.equal(result.steps[2].contribution, 6.75);
});

test('decimal TVE rates are not converted to integers', () => {
  assert.equal(math.combine([12.5, 20]).raw, 30);
  assert.equal(math.combine([.25]).raw, .25);
});

test('age adjustment applies to remaining capacity, not ten percentage points', () => {
  const result = math.combine([50, 20], { age65:true, age:65 });
  assert.equal(result.base, 60);
  assert.equal(result.ageContribution, 4);
  assert.equal(result.raw, 64);
  assert.equal(result.ageApplied, true);
});

test('age adjustment is optional and blocks known ages below 65', () => {
  assert.equal(math.combine([50], { age65:false, age:70 }).raw, 50);
  assert.equal(math.combine([50], { age65:true, age:64 }).raw, 50);
  assert.equal(math.combine([50], { age65:true, age:null }).raw, 55);
  assert.equal(math.combine([], { age65:true }).raw, 0);
  assert.equal(math.combine([0], { age65:true }).ageApplied, false);
});

test('report age is based on the exact report date and birthday', () => {
  assert.equal(math.ageAt('1961-10-25', '2026-10-24'), 64);
  assert.equal(math.ageAt('1961-10-25', '2026-10-25'), 65);
  assert.equal(math.ageAt('1961-10-25', '2026-10-26'), 65);
});

test('invalid dates, future births and missing dates cannot supply an age', () => {
  assert.equal(math.ageAt('2023-02-29', '2026-10-25'), null);
  assert.equal(math.ageAt('2030-01-01', '2026-10-25'), null);
  assert.equal(math.ageAt('1961-10-25', ''), null);
  assert.equal(math.ageAt('', '2026-10-25'), null);
  assert.equal(math.ageAt('1961-10-25', '2026-13-01'), null);
});

test('combined percentage is independent of entry order and bounded by 100', () => {
  assert.equal(math.combine([40, 25, 15]).raw, math.combine([15, 40, 25]).raw);
  assert.equal(math.combine([100, 80, 90], { age65:true }).raw, 100);
  assert.equal(math.combine(Array(100).fill(50)).final, 100);
});

test('invalid calculation inputs are rejected instead of producing NaN', () => {
  for (const rates of [[-1], [101], [NaN], [Infinity], ['50'], null]) assert.throws(() => math.combine(rates));
});
