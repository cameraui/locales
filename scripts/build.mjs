import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

import { isPlural, languagesIn, readAll, readTopic, ROOT, TEMPLATE, topicsIn } from './texts.mjs';

// the interface does not load these with the rest
const SEPARATE_TOPICS = ['server_notifications', 'home_assistant', 'desktop', 'apple_tv', 'mobile_app'];
// primelocale names these with a region
const REGIONAL = { nb: 'nb-NO', sr: 'sr-RS', zh: 'zh-CN' };

const source = join(ROOT, 'locales');
const target = join(ROOT, 'dist', 'texts');
const languages = languagesIn(source);
const english = readAll(source, TEMPLATE);
const { resolve } = createRequire(import.meta.url);
const componentLicense = readFileSync(join(dirname(resolve('primelocale/en.json')), 'LICENSE'), 'utf8').trim();

const list = languages.map((code) => ({
  code,
  name: new Intl.DisplayNames([code], { type: 'language' }).of(code),
  percent: Math.floor((readAll(source, code).size / english.size) * 100),
}));
writeFileSync(
  join(ROOT, 'src', 'languages.ts'),
  `export const LANGUAGES = ${JSON.stringify(list, null, 2)} as const;\n\nexport type Language = (typeof LANGUAGES)[number];\n\nexport type LanguageCode = Language['code'];\n`,
);

for (const topic of topicsIn(source, TEMPLATE)) {
  const type = `import type { PluralForms } from '../index.js';\n\nexport type Texts = ${typeOf(readTopic(source, TEMPLATE, topic))};\n`;
  const translated = languages.filter((language) => topicsIn(source, language).includes(topic));

  // one file per language for the browser, one with all of them for the server
  for (const language of translated) {
    mkdirSync(join(target, topic), { recursive: true });
    const texts = readTopic(source, language, topic);
    writeFileSync(join(target, topic, `${language}.js`), `export default ${JSON.stringify(texts)};\n`);
    writeFileSync(
      join(target, topic, `${language}.d.ts`),
      `import type { Texts } from '../${topic}.js';\n\ndeclare const texts: ${language === TEMPLATE ? 'Texts' : 'Record<string, unknown>'};\nexport default texts;\n`,
    );
  }
  writeFileSync(
    join(target, `${topic}.js`),
    `${translated.map((language) => `import ${language} from './${topic}/${language}.js';`).join('\n')}\n\nexport default { ${translated.join(', ')} };\n`,
  );
  writeFileSync(
    join(target, `${topic}.d.ts`),
    `${type.replace('PluralForms', 'Catalog, PluralForms')}\ndeclare const catalog: Catalog<Texts>;\nexport default catalog;\n`,
  );
}

writeInterface();

// one file per language with every topic the interface shows, gaps already in English
function writeInterface() {
  const topics = topicsIn(source, TEMPLATE).filter((topic) => !SEPARATE_TOPICS.includes(topic));
  const dir = join(ROOT, 'dist', 'interface');
  mkdirSync(dir, { recursive: true });
  for (const language of languages) {
    const own = topicsIn(source, language);
    const texts = Object.fromEntries(
      topics.map((topic) => [topic, merge(readTopic(source, TEMPLATE, topic), own.includes(topic) ? readTopic(source, language, topic) : {})]),
    );
    const translated = readAll(source, language);
    const gaps = [...english].filter(([key, value]) => isPlural(value) && !translated.has(key) && topics.includes(key.split('.')[0])).map(([key]) => key);
    writeFileSync(
      join(dir, `${language}.js`),
      `/*!\nPrimeLocale\n\n${componentLicense}\n*/\nexport const texts = ${JSON.stringify(texts)};\n\nexport const components = ${JSON.stringify(componentTexts(language))};\n\nexport const englishPlurals = ${JSON.stringify(gaps)};\n`,
    );
  }
  writeFileSync(
    join(ROOT, 'src', 'interface', 'files.ts'),
    `import type { LanguageFile } from '../messages.js';\nimport type { InterfaceTexts } from './texts.js';\n\nexport const FILES: Record<string, () => Promise<LanguageFile<InterfaceTexts>>> = {\n${languages
      .map((language) => `  // @ts-ignore\n  ${language}: () => import('./${language}.js'),`)
      .join('\n')}\n};\n`,
  );
  writeFileSync(
    join(ROOT, 'src', 'interface', 'texts.ts'),
    `import type { PluralForms } from '../index.js';\n\nexport interface InterfaceTexts {\n${topics
      .map((topic) => `  ${topic}: ${typeOf(readTopic(source, TEMPLATE, topic))};`)
      .join('\n')}\n}\n`,
  );
}

function merge(template, texts) {
  return Object.fromEntries(
    Object.entries(template).map(([key, value]) => [key, typeof value === 'string' || isPlural(value) ? (texts[key] ?? value) : merge(value, texts[key] ?? {})]),
  );
}

function componentTexts(language) {
  const file = (code) => JSON.parse(readFileSync(resolve(`primelocale/${code}.json`), 'utf8'))[code];
  try {
    return file(REGIONAL[language] ?? language);
  } catch {
    console.warn(`${language}: no component texts in primelocale, English is used`);
    return file(TEMPLATE);
  }
}

function typeOf(value) {
  if (typeof value === 'string') return 'string';
  if (isPlural(value)) return 'PluralForms';
  return `{ ${Object.entries(value)
    .map(([key, child]) => `${JSON.stringify(key)}: ${typeOf(child)}`)
    .join('; ')} }`;
}
