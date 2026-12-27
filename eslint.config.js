import js from '@eslint/js';
import globals from 'globals';
import ts from 'typescript-eslint';

export default ts.config({ ignores: ['dist/**', 'src/languages.ts', 'src/*/files.ts', 'src/*/texts.ts'] }, js.configs.recommended, ...ts.configs.recommended, {
  languageOptions: { globals: globals.node },
});
