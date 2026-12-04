const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

// Architecture boundaries (see CLAUDE.md "Architecture"):
//   app/  ->  features  ->  shared  ->  core
// A layer may import from layers to its right, never to its left.
// Features are reached only through their public index ('@/features/<name>').

const noDeepFeatureImports = {
  group: ['@/features/*/*'],
  message: "Import a feature through its public API: '@/features/<name>' (its index.ts).",
};

const noLegacyFolders = {
  group: ['@/components/*', '@/hooks/*', '@/lib/*', '@/stores/*', '@/db/*', '@/constants/*'],
  message: 'Legacy folder. Code now lives in src/core, src/shared or src/features.',
};

const restrict = (...patterns) => ({
  'no-restricted-imports': ['error', { patterns: [noLegacyFolders, ...patterns] }],
});

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'graphify-out/*'],
  },
  {
    files: ['app/**/*.{ts,tsx}'],
    rules: restrict(noDeepFeatureImports),
  },
  {
    files: ['src/features/**/*.{ts,tsx}'],
    rules: restrict(noDeepFeatureImports),
  },
  {
    files: ['src/shared/**/*.{ts,tsx}'],
    rules: restrict({
      group: ['@/features', '@/features/*'],
      message: 'shared/ must not depend on features/. Move the code down or pass it in as props.',
    }),
  },
  {
    files: ['src/core/**/*.{ts,tsx}'],
    rules: restrict({
      group: ['@/features', '@/features/*', '@/shared', '@/shared/*'],
      message: 'core/ is the bottom layer: it must not import shared/ or features/.',
    }),
  },
]);
