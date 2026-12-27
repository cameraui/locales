import { loadFile } from '../messages.js';
import { FILES } from './files.js';

import type { TextKey } from '../index.js';
import type { LoadedTexts } from '../messages.js';
import type { InterfaceTexts } from './texts.js';

export type { Message, Messages } from '../messages.js';
export type { InterfaceTexts } from './texts.js';

export type InterfaceKey = TextKey<InterfaceTexts>;

export function loadInterface(language: string): Promise<LoadedTexts> {
  return loadFile(FILES, language);
}
