export const blogPosts = ['docs/!(AGENTS).md', 'docs/zh_CN/*.md'];

export const ignores = [
  '.work/**',
  'docs/web/blog/**',
  'docs/web/@(changelog|contributing|security).md',
  'packages/core-js-bundle/*.js',
  'packages/core-js-compat/!(package).json',
  'packages/core-js-pure/override/**',
  'tests/transpiler-fixtures/**/*.mjs',
  'tests/**/bundles/**',
  'tests/compat/compat-data.js',
  'tests/@(unit-@(global|pure)|e2e-usage-pure)/index.js',
  'tests/e2e-libs/artifacts/**',
  'tests/transpiler-differential/tmp/**',
  'tests/type-definitions/tmp/**',
  'website/dist/**',
  'website/src/public/*',
  'website/templates/**',
];
