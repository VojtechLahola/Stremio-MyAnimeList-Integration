import test from 'node:test';
import assert from 'node:assert/strict';
import { seasonOf, seasonAfter, seasonLabel } from '../src/season.js';

test('maps months to anime seasons', () => {
  assert.deepEqual(seasonOf(new Date('2026-12-24T00:00:00Z')), { year: 2026, season: 'fall' });
  assert.deepEqual(seasonOf(new Date('2027-01-01T00:00:00Z')), { year: 2027, season: 'winter' });
  assert.deepEqual(seasonOf(new Date('2027-04-01T00:00:00Z')), { year: 2027, season: 'spring' });
});

test('the season after fall is winter of the next year', () => {
  assert.deepEqual(seasonAfter({ year: 2026, season: 'fall' }), { year: 2027, season: 'winter' });
  assert.deepEqual(seasonAfter({ year: 2027, season: 'winter' }), { year: 2027, season: 'spring' });
});

test('labels a season', () => {
  assert.equal(seasonLabel({ year: 2027, season: 'winter' }), 'Winter 2027');
});
