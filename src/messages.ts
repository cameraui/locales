import { format, isText } from './index.js';

import type { Params, Text } from './index.js';

interface MessageContext {
  values: Record<string, unknown>;
  normalize: (parts: unknown[]) => unknown;
}

export type Message = (context: MessageContext) => string;

export interface Messages {
  [key: string]: Message | Messages;
}

export interface LanguageFile<T> {
  texts: T;
  components: Record<string, unknown>;
  // plural texts the language lacks, they follow the English rules
  englishPlurals?: string[];
}

export interface LoadedTexts {
  messages: Messages;
  components: Record<string, unknown>;
}

export async function loadFile<T extends object>(files: Record<string, () => Promise<LanguageFile<T>>>, language: string): Promise<LoadedTexts> {
  const spoken = language in files ? language : 'en';
  const { texts, components, englishPlurals } = await files[spoken]();
  return { messages: toMessages(spoken, texts, englishPlurals), components };
}

export function toMessages(language: string, texts: object, englishPlurals: string[] = [], prefix = ''): Messages {
  return Object.fromEntries(
    Object.entries(texts).map(([name, value]) => {
      const key = prefix + name;
      if (!isText(value)) return [name, toMessages(language, value, englishPlurals, `${key}.`)];
      return [name, message(englishPlurals.includes(key) ? 'en' : language, value)];
    }),
  );
}

function message(language: string, text: Text): Message {
  return ({ values, normalize }) => {
    // i18n-t fills a placeholder with elements, such as a link inside a sentence
    if (typeof text === 'string' && Object.values(values).some((value) => typeof value === 'object')) {
      return normalize(text.split(/(\{\w+\})/).map((part) => values[part.slice(1, -1)] ?? part)) as string;
    }
    return format(language, text, values as Params);
  };
}
