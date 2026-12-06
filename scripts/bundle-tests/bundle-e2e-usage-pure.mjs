import { generateTestsIndex } from './generate-tests-index.mjs';

const CONFIGS = {
  babel: 'webpack.usage-pure-babel.config.js',
  'unplugin-pre': 'webpack.usage-pure-unplugin-pre.config.mjs',
  'unplugin-pre-post': 'webpack.usage-pure-unplugin-pre-post.config.mjs',
  'unplugin-post': 'webpack.usage-pure-unplugin-post.config.mjs',
};
// positional tokens name the bundles to build, for a consumer that runs only some of them:
// the karma leg takes two. a bare run builds them all
const bundles = argv._.length ? argv._ : Object.keys(CONFIGS);
for (const bundle of bundles) {
  if (!Object.hasOwn(CONFIGS, bundle)) throw new Error(`unknown e2e-usage-pure bundle '${ bundle }' - supported: ${ Object.keys(CONFIGS).join(', ') }`);
}

// the e2e leg also picks up `.ts` files: TS-type-driven dispatch (class-field narrowing,
// annotation unions) otherwise has NO runtime oracle - only compile-time fixtures
await generateTestsIndex({ name: 'e2e-usage-pure', pkg: '@core-js/pure', filter: /^[a-z]/, extensions: ['.js', '.ts'], exportCore: false });

echo(chalk.green('e2e-usage-pure index generated'));

await Promise.all(bundles.map(bundle => $`webpack \
  --entry ../../tests/e2e-usage-pure/index.js \
  --output-filename e2e-usage-pure-${ bundle }.js \
  --config ${ CONFIGS[bundle] } \
`));

// ES5-syntax gate over the ie11-targeted e2e bundles: any emit channel that inserts AST
// content behind the lowering passes (a Program-exit slot mutation once froze a raw arrow
// out of a kept call argument) breaks these bundles ONLY on the legacy browser itself -
// parse each with an ES5 parser so the class fails right here instead of in a karma run
// nobody has an IE11 for
const { parse } = await import('acorn');
for (const bundle of bundles) {
  const source = await fs.readFile(`../../tests/bundles/e2e-usage-pure-${ bundle }.js`, 'utf8');
  try {
    parse(source, { ecmaVersion: 5 });
  } catch (error) {
    throw new Error(`e2e-usage-pure-${ bundle }.js is not ES5: ${ error.message }`);
  }
}
echo(chalk.green('e2e-usage-pure bundled, bundles parse as ES5'));
