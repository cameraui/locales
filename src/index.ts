export { LANGUAGES } from './languages.js';

export type { Language, LanguageCode } from './languages.js';

export interface PluralForms {
  zero?: string;
  one?: string;
  two?: string;
  few?: string;
  many?: string;
  other: string;
}

export type Text = string | PluralForms;

export type Params = Record<string, string | number>;

type IsText<T> = T extends string ? true : keyof T extends keyof PluralForms ? true : false;

export type TextKey<T> = { [K in keyof T & string]: IsText<T[K]> extends true ? K : `${K}.${TextKey<T[K]>}` }[keyof T & string];

export type Catalog<T> = { en: T } & Record<string, unknown>;

const FORMS = ['zero', 'one', 'two', 'few', 'many', 'other'];
const pluralRules = new Map<string, Intl.PluralRules>();

export function translate<T>(catalog: Catalog<T>, language: string, key: TextKey<T>, params: Params = {}): string {
  const base = language.toLowerCase().split(/[-_]/)[0];
  const own = find(catalog[base], key);
  const text = own ?? find(catalog.en, key);
  if (text === undefined) return key;
  return format(own === undefined ? 'en' : base, text, params);
}

export function format(language: string, text: Text, params: Params = {}): string {
  if (typeof text === 'string') return fill(text, params);
  const count = Number(params.count);
  return fill(pluralForm(language, text, count), { ...params, count: count.toLocaleString(language) });
}

export function formatLocale(language: string): string {
  const { navigator } = globalThis as { navigator?: { languages?: readonly string[] } };
  const regional = navigator?.languages?.find((tag) => tag.split('-')[0] === language) ?? language;
  const { hourCycle } = new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions();
  return new Intl.Locale(regional, { hourCycle }).toString();
}

export function isText(value: unknown): value is Text {
  if (typeof value === 'string') return true;
  return typeof value === 'object' && value !== null && 'other' in value && Object.keys(value).every((key) => FORMS.includes(key));
}

function find(texts: unknown, key: string): Text | undefined {
  return key.split('.').reduce<unknown>((node, part) => (node as Record<string, unknown> | undefined)?.[part], texts) as Text | undefined;
}

function pluralForm(language: string, forms: PluralForms, count: number): string {
  let rules = pluralRules.get(language);
  if (!rules) {
    rules = new Intl.PluralRules(language);
    pluralRules.set(language, rules);
  }
  return forms[rules.select(count)] ?? forms.other;
}

function fill(text: string, params: Params): string {
  // {{name}} belongs to the user's own templates and stays
  return text.replace(/\{\{\w+\}\}|\{(\w+)\}/g, (placeholder, name?: string) => (name !== undefined && name in params ? String(params[name]) : placeholder));
}
