import assert from 'node:assert/strict';
import { test } from 'node:test';

import { formatLocale } from '../dist/index.js';

function onDevice(languages, run) {
  const before = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', { value: { languages }, configurable: true });
  try {
    run();
  } finally {
    if (before) Object.defineProperty(globalThis, 'navigator', before);
    else delete globalThis.navigator;
  }
}

test('the region of the device counts when it speaks the language', () => {
  onDevice(['de-AT', 'en-GB'], () => {
    assert.match(formatLocale('en'), /^en-GB-u-hc-h/);
    assert.match(formatLocale('de'), /^de-AT-u-hc-h/);
    assert.match(formatLocale('fr'), /^fr-u-hc-h/);
  });
});

test('the clock of the device stays', () => {
  const { hourCycle } = new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions();
  assert.equal(new Intl.DateTimeFormat(formatLocale('en'), { hour: 'numeric' }).resolvedOptions().hourCycle, hourCycle);
});
