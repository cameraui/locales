import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { flatten, isPlural, readTopic, ROOT, TEMPLATE, topicsIn } from './texts.mjs';

// a made-up language with longer texts and gaps, shows fixed texts and tight layouts, never committed
const dir = join(ROOT, 'locales');
const target = join(dir, 'xx');
rmSync(target, { recursive: true, force: true });

if (!process.argv.includes('--remove')) {
  mkdirSync(target);
  for (const topic of topicsIn(dir, TEMPLATE)) {
    const out = {};
    [...flatten(readTopic(dir, TEMPLATE, topic))].forEach(([key, value], index) => {
      if (index % 7 === 6) return;
      const parts = key.split('.');
      const name = parts.pop();
      let node = out;
      for (const part of parts) node = node[part] ??= {};
      node[name] = isPlural(value) ? Object.fromEntries(Object.entries(value).map(([form, text]) => [form, stretch(text)])) : stretch(value);
    });
    writeFileSync(join(target, `${topic}.json`), `${JSON.stringify(out, null, 2)}\n`);
  }
}

function stretch(text) {
  const accents = { a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú', A: 'Á', E: 'É', I: 'Í', O: 'Ó', U: 'Ú' };
  const accented = text.replace(/\{\w+\}|[aeiouAEIOU]/g, (match) => accents[match] ?? match);
  return `[${accented}${'~'.repeat(Math.ceil(text.length * 0.35))}]`;
}
