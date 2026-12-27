import { readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const TEMPLATE = 'en';
const FORMS = ['zero', 'one', 'two', 'few', 'many', 'other'];

export function languagesIn(dir) {
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
}

export function topicsIn(dir, language) {
  return readdirSync(join(dir, language))
    .filter((file) => file.endsWith('.json'))
    .map((file) => basename(file, '.json'))
    .sort();
}

export function readTopic(dir, language, topic) {
  const json = readFileSync(join(dir, language, `${topic}.json`), 'utf8');
  try {
    return JSON.parse(json);
  } catch (error) {
    throw new Error(`${language}/${topic}.json: ${error.message}`);
  }
}

export function isPlural(value) {
  return typeof value === 'object' && value !== null && typeof value.other === 'string' && Object.keys(value).every((key) => FORMS.includes(key));
}

export function flatten(texts, prefix = '', out = new Map()) {
  for (const [name, value] of Object.entries(texts)) {
    const key = prefix ? `${prefix}.${name}` : name;
    if (typeof value === 'object' && value !== null && !Array.isArray(value) && !isPlural(value)) flatten(value, key, out);
    else out.set(key, value);
  }
  return out;
}

export function readAll(dir, language) {
  const out = new Map();
  for (const topic of topicsIn(dir, language)) {
    for (const [key, value] of flatten(readTopic(dir, language, topic))) out.set(`${topic}.${key}`, value);
  }
  return out;
}
