// Ordinary dynamic URL construction still polyfills even with `import.meta.url` as base.
const file = JSON.parse('"./logo.svg"');
export const dynamic = new URL(file, import.meta.url);
