import { join } from 'node:path';

import { checkLanguage, outdated } from './rules.mjs';
import { languagesIn, readAll, ROOT, TEMPLATE } from './texts.mjs';

const COMPLETE = [TEMPLATE, 'de'];
// a private repo checks its own folder with the same rules
const [folder] = process.argv.slice(2);
const source = folder ?? join(ROOT, 'locales');
let failed = false;

for (const language of languagesIn(source)) {
  try {
    check(language);
  } catch (error) {
    console.error(`${language}\n  error: ${error.message}`);
    failed = true;
  }
}

process.exit(failed ? 1 : 0);

function check(language) {
  const { errors, missing } = checkLanguage(source, language, folder ? Infinity : undefined);
  const total = readAll(source, TEMPLATE).size;
  console.log(`${language}: ${total - missing.length} of ${total} texts`);

  if (COMPLETE.includes(language)) errors.push(...missing.map((key) => `${key} is missing`));
  for (const error of errors) console.error(`  error: ${error}`);
  failed ||= errors.length > 0;

  for (const key of outdated(source, language)) console.warn(`  check again: the English text of ${key} changed after this translation`);
}
