import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { flatten, isPlural, readAll, readTopic, TEMPLATE, topicsIn } from './texts.mjs';

// the languages a camera.ui server can store, xx is the made-up one of pseudo.mjs
const LANGUAGES = 'ar bg bn ca cs da de el en es et fa fi fr he hi hr hu id it ja ko lt lv ms nb nl pl pt ro ru sk sl sr sv th tr uk ur vi zh xx'.split(' ');
const MAX_DEPTH = 3;
// titles of a push stay on one line on iOS, Android shows about two lines of text next to a picture
const PUSH_TITLE = 32;
const PUSH_BODY = 110;

export function checkLanguage(dir, language, maxDepth = MAX_DEPTH) {
  const template = readAll(dir, TEMPLATE);
  const texts = readAll(dir, language);
  const errors = LANGUAGES.includes(language) ? [] : [`${language} is not a language code camera.ui knows`];

  for (const [key, value] of texts) {
    const wanted = template.get(key);
    if (wanted === undefined) errors.push(`${key} does not exist in ${TEMPLATE}`);
    else errors.push(...checkText(language, key, value, wanted));
    if (key.split('.').length > maxDepth) errors.push(`${key} is nested too deep`);
  }
  return { errors, missing: [...template.keys()].filter((key) => !texts.has(key)) };
}

function checkText(language, key, value, wanted) {
  if (isPlural(wanted) !== isPlural(value)) return [`${key} ${isPlural(wanted) ? 'needs plural forms' : 'has no plural forms in English'}`];

  const errors = [];
  const forms = isPlural(value) ? Object.values(value) : [value];
  if (forms.some((text) => typeof text !== 'string' || !text.trim())) return [`${key} is empty`];

  if (isPlural(value)) {
    const needed = new Intl.PluralRules(language).resolvedOptions().pluralCategories;
    // only fractions and huge round numbers use "many" there, the texts count things
    const optional = ['ca', 'es', 'fr', 'it', 'pt'].includes(language) ? ['many'] : [];
    for (const form of needed) if (!(form in value) && !optional.includes(form)) errors.push(`${key} needs the form "${form}"`);
    for (const form of Object.keys(value)) if (!needed.includes(form)) errors.push(`${key} has the form "${form}", ${language} does not use it`);
  }

  const known = placeholders(isPlural(wanted) ? wanted.other : wanted);
  for (const [form, text] of isPlural(value) ? Object.entries(value) : [[null, value]]) {
    const used = placeholders(text);
    for (const name of used) if (!known.includes(name)) errors.push(`${key} uses {${name}}, English does not`);
    for (const name of known) {
      if (used.includes(name) || (name === 'count' && form && standsForOneNumber(language, form))) continue;
      errors.push(`${key}${form ? ` (${form})` : ''} is missing {${name}}`);
    }
    const limit = pushLimit(key, wanted);
    if (text.length > limit) errors.push(`${key} has ${text.length} characters, ${limit} at most`);
  }
  return [...new Set(errors)];
}

function pushLimit(key, wanted) {
  if (!key.startsWith('events.')) return Infinity;
  if (key.endsWith('_title') || /^events\.(subject|trigger|audio)\./.test(key)) return PUSH_TITLE;
  const english = isPlural(wanted) ? Object.values(wanted) : [wanted];
  return Math.max(PUSH_BODY, ...english.map((text) => text.length));
}

function placeholders(text) {
  return [...text.matchAll(/\{\{\w+\}\}|\{(\w+)\}/g)].map((match) => match[1] ?? match[0]);
}

// "One person" works in English, in Russian the same form also counts 21 and 31
function standsForOneNumber(language, form) {
  const rules = new Intl.PluralRules(language);
  return Array.from({ length: 201 }, (_, n) => rules.select(n)).filter((category) => category === form).length === 1;
}

// texts whose English line is newer in git than the line of the translation
export function outdated(dir, language) {
  if (language === TEMPLATE) return [];
  const out = [];
  for (const topic of topicsIn(dir, language)) {
    const english = changedAt(join(dir, TEMPLATE, `${topic}.json`));
    const own = changedAt(join(dir, language, `${topic}.json`));
    if (!english || !own) continue;
    for (const key of flatten(readTopic(dir, language, topic)).keys()) {
      if ((english.get(key) ?? 0) > (own.get(key) ?? 0)) out.push(`${topic}.${key}`);
    }
  }
  return out;
}

function changedAt(file) {
  let blame;
  try {
    blame = execFileSync('git', ['blame', '--line-porcelain', '--', file], {
      cwd: dirname(file),
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      maxBuffer: 1 << 28,
    });
  } catch {
    return null;
  }
  const times = [...blame.matchAll(/^committer-time (\d+)$/gm)].map((match) => Number(match[1]));
  const keys = keysByLine(readFileSync(file, 'utf8'));
  const out = new Map();
  keys.forEach((key, line) => {
    if (key) out.set(key, Math.max(out.get(key) ?? 0, times[line]));
  });
  return out;
}

// the key every line belongs to, a plural form counts for its text
function keysByLine(json) {
  const plural = new Set([...flatten(JSON.parse(json))].filter(([, value]) => isPlural(value)).map(([key]) => key));
  const path = [];
  return json.split('\n').map((line) => {
    const name = /^\s*"([^"]+)":/.exec(line)?.[1];
    const parent = path.join('.');
    if (name && line.trimEnd().endsWith('{')) path.push(name);
    else if (/^\s*\},?$/.test(line)) path.pop();
    else if (name) return plural.has(parent) ? parent : [...path, name].join('.');
    return null;
  });
}
