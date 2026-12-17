process.env.TIMING = true;

const { FIX } = process.env;
const CACHE_PATH = './tests/eslint/node_modules/.cache/eslint';
const CONCURRENCY = !await fs.pathExists(CACHE_PATH);

await $`eslint \
  --concurrency=${ CONCURRENCY ? 'auto' : 'off' } \
  --cache \
  --cache-strategy content \
  --cache-location ${ CACHE_PATH } \
  --config ./tests/eslint/eslint.config.js ./ \
  --fix=${ !!FIX } \
`;

// The Markdown processor emits only code blocks. Check the text separately,
// ignoring HTML directives meant for the examples.
await $`eslint \
  --config ./tests/eslint/markdown.config.js ${ '**/*.md' } \
  --no-inline-config \
  --fix=${ !!FIX } \
`;
