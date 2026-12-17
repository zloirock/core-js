import { deepEqual, ok, throws } from 'node:assert/strict';
import compat from '@core-js/compat/compat.js';

// The default-target cases run without Browserslist environment overrides.
delete process.env.BROWSERSLIST;
delete process.env.BROWSERSLIST_CONFIG;

deepEqual(compat({
  modules: [
    'es/math',
    'es.array.at',
    /^es\.reflect/,
  ],
  exclude: [
    'es.reflect.prevent-extensions',
  ],
  targets: 'firefox 27',
}), {
  list: [
    'es.object.to-string',
    'es.reflect.namespace',
    'es.reflect.apply',
    'es.reflect.construct',
    'es.reflect.define-property',
    'es.reflect.delete-property',
    'es.reflect.get',
    'es.reflect.get-own-property-descriptor',
    'es.reflect.get-prototype-of',
    'es.reflect.has',
    'es.reflect.is-extensible',
    'es.reflect.own-keys',
    'es.reflect.set',
    'es.reflect.set-prototype-of',
    'es.reflect.to-string-tag',
    'es.array.iterator',
    'es.math.log2',
    'es.array.at',
    'es.math.acosh',
    'es.math.asinh',
    'es.math.atanh',
    'es.math.cbrt',
    'es.math.clz32',
    'es.math.expm1',
    'es.math.f16round',
    'es.math.log1p',
    'es.math.sum-precise',
    'es.math.to-string-tag',
  ],
  targets: {
    'es.object.to-string': { firefox: '27' },
    'es.reflect.namespace': { firefox: '27' },
    'es.reflect.apply': { firefox: '27' },
    'es.reflect.construct': { firefox: '27' },
    'es.reflect.define-property': { firefox: '27' },
    'es.reflect.delete-property': { firefox: '27' },
    'es.reflect.get': { firefox: '27' },
    'es.reflect.get-own-property-descriptor': { firefox: '27' },
    'es.reflect.get-prototype-of': { firefox: '27' },
    'es.reflect.has': { firefox: '27' },
    'es.reflect.is-extensible': { firefox: '27' },
    'es.reflect.own-keys': { firefox: '27' },
    'es.reflect.set': { firefox: '27' },
    'es.reflect.set-prototype-of': { firefox: '27' },
    'es.reflect.to-string-tag': { firefox: '27' },
    'es.array.iterator': { firefox: '27' },
    'es.array.at': { firefox: '27' },
    'es.math.acosh': { firefox: '27' },
    'es.math.asinh': { firefox: '27' },
    'es.math.atanh': { firefox: '27' },
    'es.math.cbrt': { firefox: '27' },
    'es.math.clz32': { firefox: '27' },
    'es.math.expm1': { firefox: '27' },
    'es.math.f16round': { firefox: '27' },
    'es.math.log1p': { firefox: '27' },
    'es.math.log2': { firefox: '27' },
    'es.math.sum-precise': { firefox: '27' },
    'es.math.to-string-tag': { firefox: '27' },
  },
}, 'basic');

deepEqual(compat({
  modules: [
    /^es\.math\.a/,
    /^es\.math\.c/,
  ],
  exclude: 'es.math.asinh',
}), {
  list: [
    'es.math.acosh',
    'es.math.atanh',
    'es.math.cbrt',
    'es.math.clz32',
    'es.math.cosh',
  ],
  targets: {
    'es.math.acosh': {},
    'es.math.atanh': {},
    'es.math.cbrt': {},
    'es.math.clz32': {},
    'es.math.cosh': {},
  },
}, 'no target');

deepEqual(compat({
  modules: /^es\.math\.a/,
}), {
  list: [
    'es.math.acosh',
    'es.math.asinh',
    'es.math.atanh',
  ],
  targets: {
    'es.math.acosh': {},
    'es.math.asinh': {},
    'es.math.atanh': {},
  },
}, 'no exclude');

const configPath = await fs.mkdtemp(path.join(os.tmpdir(), 'core-js-compat-'));
const configFile = path.join(configPath, 'targets');
const options = { modules: 'es.array.at', configPath };
const { env } = process;
try {
  await fs.writeFile(configFile, 'ie 11');
  process.env = { ...env, BROWSERSLIST_ROOT_PATH: configPath };
  deepEqual(compat(options).list, ['es.array.at'], 'no browserslist config');

  process.env.BROWSERSLIST = 'chrome 100';
  deepEqual(compat(options).list, [], 'BROWSERSLIST');
  deepEqual(compat({ ...options, ignoreBrowserslistConfig: true }).list, ['es.array.at'], 'ignore BROWSERSLIST');

  delete process.env.BROWSERSLIST;
  process.env.BROWSERSLIST_CONFIG = configFile;
  deepEqual(compat(options).targets, { 'es.array.at': { ie: '11' } }, 'BROWSERSLIST_CONFIG');
  deepEqual(compat({ ...options, targets: { node: 0 } }).targets, { 'es.array.at': { node: '0' } }, 'numeric zero is an explicit target');
} finally {
  process.env = env;
  await fs.remove(configPath);
}

deepEqual(compat({ exclude: null }), compat(), 'exclude: null means no exclusions');

for (const exclude of [false, 0, '', [null], ['']]) {
  throws(() => compat({ exclude }), TypeError, `invalid exclude: ${ JSON.stringify(exclude) }`);
}

throws(() => compat({ modules: [''] }), TypeError, 'an empty module name is invalid');
deepEqual(compat({ modules: '' }), compat(), 'modules: an empty string means the default set');

for (const version of [null, undefined]) {
  deepEqual(compat({ version }), compat(), `version: ${ version } means the latest version`);
}

for (const version of ['', false, 0]) {
  throws(() => compat({ version }), TypeError, `invalid version: ${ JSON.stringify(version) }`);
}

for (const version of ['^14.0.0', '~14.0', '>= 14', ' 14', 'version14', '14 || 20']) {
  deepEqual(compat({ modules: ['es.array.at', 'es.array.includes'], targets: { node: version } }), {
    list: ['es.array.at'],
    targets: { 'es.array.at': { node: version } },
  }, `target version uses the first number in "${ version }"`);
}

throws(() => compat({ modules: [], targets: { node: 'beta' } }), RangeError, 'invalid target version with no modules');

const noTargets = compat();

for (const targets of [
  {},
  [],
  { browsers: '' },
  { browsers: [] },
  { browsers: {} },
  { esmodules: false },
  { esmodules: 'intersect' },
  { esmodules: 'intersect', browsers: 'ie 11' },
  'kaios 2.5',
  'and_uc 15.5',
  'op_mini all',
  { ios_safari: '12' },
  { edge_chromium: 90 },
]) {
  deepEqual(compat({ targets }), noTargets, `empty targets: ${ JSON.stringify(targets) }`);
  deepEqual(compat({ targets, inverse: true }), { list: [], targets: {} }, `empty inverse targets: ${ JSON.stringify(targets) }`);
}

deepEqual(
  compat({ targets: 'chrome 100, kaios 2.5' }),
  compat({ targets: { chrome: '100' } }),
  'untracked engines do not disable filtering for tracked engines',
);

deepEqual(
  compat({ targets: { chrome: 93 } }),
  compat({ modules: 'actual', targets: { chrome: 93 } }),
  'no modules',
);

deepEqual(compat({
  modules: 'es/math',
  targets: {
    chrome: 40,
    firefox: 27,
  },
}), {
  list: [
    'es.object.to-string',
    'es.array.iterator',
    'es.math.log2',
    'es.math.acosh',
    'es.math.asinh',
    'es.math.atanh',
    'es.math.cbrt',
    'es.math.clz32',
    'es.math.cosh',
    'es.math.expm1',
    'es.math.f16round',
    'es.math.hypot',
    'es.math.log10',
    'es.math.log1p',
    'es.math.sinh',
    'es.math.sum-precise',
    'es.math.tanh',
    'es.math.to-string-tag',
  ],
  targets: {
    'es.object.to-string': { chrome: '40', firefox: '27' },
    'es.array.iterator': { chrome: '40', firefox: '27' },
    'es.math.acosh': { chrome: '40', firefox: '27' },
    'es.math.asinh': { chrome: '40', firefox: '27' },
    'es.math.atanh': { chrome: '40', firefox: '27' },
    'es.math.cbrt': { firefox: '27' },
    'es.math.clz32': { firefox: '27' },
    'es.math.cosh': { chrome: '40' },
    'es.math.expm1': { firefox: '27' },
    'es.math.f16round': { chrome: '40', firefox: '27' },
    'es.math.hypot': { chrome: '40' },
    'es.math.log10': { chrome: '40' },
    'es.math.log1p': { firefox: '27' },
    'es.math.log2': { chrome: '40', firefox: '27' },
    'es.math.sinh': { chrome: '40' },
    'es.math.sum-precise': { chrome: '40', firefox: '27' },
    'es.math.tanh': { chrome: '40' },
    'es.math.to-string-tag': { chrome: '40', firefox: '27' },
  },
}, 'some targets');

deepEqual(
  compat({ targets: 'and_chr >= 80, and_ff >= 68, Android >= 5' }),
  compat({ targets: { android: '37', 'chrome-android': '80', 'firefox-android': '68' } }),
  'mobile browserslist ranges include all required polyfills',
);

for (const targets of ['safari TP', { safari: 'tp' }, { browsers: { safari: 'latest' } }]) {
  deepEqual(compat({ modules: ['es.array.at', 'esnext.string.dedent'], targets }), {
    list: ['esnext.string.dedent'],
    targets: { 'esnext.string.dedent': { safari: '999999999' } },
  }, 'latest Safari needs polyfills only for unsupported features');
}

const { list: inverted1 } = compat({ targets: { esmodules: true }, inverse: true });

ok(inverted1.includes('es.symbol.iterator'), 'inverse #1');
ok(!inverted1.includes('esnext.iterator.range'), 'inverse #2');
ok(!inverted1.includes('es.array.at'), 'inverse #3');

const { list: inverted2 } = compat({ modules: 'es/math', targets: { esmodules: true }, inverse: true });

ok(inverted2.includes('es.math.acosh'), 'inverse #4');
ok(!inverted2.includes('es.map.constructor'), 'inverse #5');

deepEqual(compat({
  modules: [
    'es.array.from-async',
    'es.array.sort',
    'es.array.to-spliced',
    'es.uint8-array.set-from-base64',
    'web.structured-clone',
    'web.url.constructor',
  ],
  targets: { ladybird: '2026.48.2' },
}), {
  list: [
    'es.array.to-spliced',
    'es.uint8-array.set-from-base64',
    'web.structured-clone',
  ],
  targets: {
    'es.array.to-spliced': { ladybird: '2026.48.2' },
    'es.uint8-array.set-from-base64': { ladybird: '2026.48.2' },
    'web.structured-clone': { ladybird: '2026.48.2' },
  },
}, 'ladybird target');

deepEqual(compat({
  modules: ['arrow-functions', 'shorthand-properties'],
  targets: { ladybird: '2026.48.2' },
  __external: true,
}).list, [], 'syntax for the ladybird target');

// the polyfill of the constructors already has these methods
for (const targets of [{ deno: '1.30' }, { gas: 'latest' }]) deepEqual(compat({
  modules: /^web\.url-search-params\./,
  targets,
}).list, ['web.url-search-params.constructor'], `methods of polyfilled constructors, ${ JSON.stringify(targets) }`);

// native constructors appeared in Cloudflare Workers with `size`, but without the `value` argument of the other methods
deepEqual(compat({
  modules: /^web\.url-search-params\./,
  targets: { cloudflare: '2022.10.30' },
}).list, [
  'web.url-search-params.constructor',
  'web.url-search-params.delete',
  'web.url-search-params.has',
], 'methods of constructors with a range of incomplete native versions');

echo(chalk.green('compat tool tested'));
