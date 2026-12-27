import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import { checkLanguage, outdated } from '../scripts/rules.mjs';

const english = { cars: { one: 'One car', other: '{count} cars' }, home: { hello: 'Hello {name}', bye: 'Bye' } };

function folder(t, languages) {
  const dir = mkdtempSync(join(tmpdir(), 'locales-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const [language, texts] of Object.entries(languages)) write(dir, language, texts);
  return dir;
}

function write(dir, language, texts) {
  mkdirSync(join(dir, language), { recursive: true });
  writeFileSync(join(dir, language, 'common.json'), `${JSON.stringify(texts, null, 2)}\n`);
}

test('gaps are no error', (t) => {
  const dir = folder(t, { en: english, fr: { home: { bye: 'Salut' } } });
  assert.deepEqual(checkLanguage(dir, 'fr'), { errors: [], missing: ['common.cars', 'common.home.hello'] });
});

test('real mistakes are', (t) => {
  const pl = { cars: { one: 'auto', other: '{count} auta' }, home: { hello: 'Cześć {nmae}', bye: ' ' }, extra: 'x' };
  const dir = folder(t, { en: english, pl, 'pt-BR': {} });
  assert.deepEqual(checkLanguage(dir, 'pl').errors, [
    'common.cars needs the form "few"',
    'common.cars needs the form "many"',
    'common.home.hello uses {nmae}, English does not',
    'common.home.hello is missing {name}',
    'common.home.bye is empty',
    'common.extra does not exist in en',
  ]);
  assert.equal(checkLanguage(dir, 'pt-BR').errors.length, 1);
});

test('a form that counts several numbers has to name the number', (t) => {
  const dir = folder(t, {
    en: english,
    de: { cars: { one: 'Ein Auto', other: '{count} Autos' } },
    ru: { cars: { one: 'одна машина', few: '{count} машины', many: '{count} машин', other: '{count} машины' } },
  });
  assert.deepEqual(checkLanguage(dir, 'de').errors, []);
  assert.deepEqual(checkLanguage(dir, 'ru').errors, ['common.cars (one) is missing {count}']);
});

test('a translation older than its english text is named', (t) => {
  const dir = folder(t, { en: english, fr: { cars: { one: 'une', other: '{count}' }, home: { hello: 'Bonjour {name}', bye: 'Salut' } } });
  const commit = (time) => {
    const env = { ...process.env, GIT_AUTHOR_DATE: `${time} +0000`, GIT_COMMITTER_DATE: `${time} +0000` };
    const git = (...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...args], { cwd: dir, env });
    git('init', '-q');
    git('add', '.');
    git('commit', '-qm', 'x');
  };
  commit(1700000000);
  assert.deepEqual(outdated(dir, 'fr'), []);

  write(dir, 'en', { cars: { one: 'One car', other: '{count} vehicles' }, home: { hello: 'Hi {name}', bye: 'Bye' } });
  commit(1700000100);
  assert.deepEqual(outdated(dir, 'fr'), ['common.cars', 'common.home.hello']);

  write(dir, 'fr', { cars: { one: 'une', other: '{count} véhicules' }, home: { hello: 'Bonjour {name}', bye: 'Salut' } });
  commit(1700000200);
  assert.deepEqual(outdated(dir, 'fr'), ['common.home.hello']);
});
