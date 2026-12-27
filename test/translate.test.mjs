import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';

import { LANGUAGES, translate } from '../dist/index.js';
import events from '../dist/texts/events.js';
import { languagesIn, ROOT } from '../scripts/texts.mjs';

test('a text comes in the language, with its region ignored', () => {
  assert.equal(translate(events, 'de-AT', 'tap_to_view'), 'Zum Ansehen tippen.');
  assert.equal(translate(events, 'de', 'camera.offline_body', { camera: 'Garten {x}' }), 'Garten {x} nimmt nicht mehr auf');
});

test('english fills the gaps, with its own plural rules', () => {
  const catalog = { en: { cars: { one: '{count} car', other: '{count} cars' }, all: 'All' }, pl: { all: 'Wszystkie' } };
  assert.equal(translate(catalog, 'pl', 'all'), 'Wszystkie');
  assert.equal(translate(catalog, 'pl', 'cars', { count: 22 }), '22 cars');
  assert.equal(translate(catalog, 'xx', 'cars', { count: 1 }), '1 car');
});

test('a language uses its own plural forms', () => {
  const catalog = { en: { cars: { one: 'a', other: 'b' } }, pl: { cars: { one: '{count} auto', few: '{count} auta', many: '{count} aut', other: '{count} auta' } } };
  assert.deepEqual(
    [1, 3, 5, 22].map((count) => translate(catalog, 'pl', 'cars', { count })),
    ['1 auto', '3 auta', '5 aut', '22 auta'],
  );
});

test('counts are grouped and the templates of a user stay', () => {
  const catalog = { en: { cars: { one: '{count} car', other: '{count} cars' }, hint: 'Write {{name}} for {name}' } };
  assert.equal(translate(catalog, 'en', 'cars', { count: 12000 }), '12,000 cars');
  assert.equal(translate(catalog, 'en', 'hint', { name: 'Garden' }), 'Write {{name}} for Garden');
});

test('the language list has every folder with its own name', () => {
  assert.deepEqual(
    LANGUAGES.map(({ code }) => code),
    languagesIn(join(ROOT, 'locales')),
  );
  assert.equal(LANGUAGES.find(({ code }) => code === 'de').name, 'Deutsch');
});
