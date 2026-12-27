import assert from 'node:assert/strict';
import { test } from 'node:test';

import { loadInterface } from '../dist/interface/index.js';
import { toMessages } from '../dist/messages.js';

test('the interface gets finished messages in its language', async () => {
  const { messages, components } = await loadInterface('de');
  assert.equal(messages.events.tap_to_view({ values: {} }), 'Zum Ansehen tippen.');
  assert.equal(messages.events.subject.people({ values: { count: 1 } }), 'Person erkannt');
  assert.equal(messages.server_notifications, undefined);
  assert.equal(components.cancel, 'Abbrechen');
});

test('a language without texts gets english', async () => {
  const { messages } = await loadInterface('zz');
  assert.equal(messages.events.tap_to_view({ values: {} }), 'Tap to view.');
});

test('a plural text that is still english keeps the english rules', () => {
  const { cars } = toMessages('ru', { cars: { removed: { one: 'Car removed', other: '{count} cars removed' } } }, ['cars.removed']);
  assert.equal(cars.removed({ values: { count: 1 } }), 'Car removed');
  assert.equal(cars.removed({ values: { count: 21 } }), '21 cars removed');
});

test('a sentence can hold elements', () => {
  const { note } = toMessages('en', { note: 'Read the {terms} first.' });
  const link = { type: 'a' };
  assert.deepEqual(note({ values: { terms: link }, normalize: (parts) => parts }), ['Read the ', link, ' first.']);
  assert.equal(note({ values: { terms: 'terms' } }), 'Read the terms first.');
});
