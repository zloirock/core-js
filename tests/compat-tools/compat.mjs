import { deepEqual, ok, throws } from 'node:assert/strict';
import compat from '@core-js/compat/compat.js';

deepEqual(compat({
  modules: [
    'core-js/es/math',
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
    'es.array.at',
    'es.math.acosh',
    'es.math.asinh',
    'es.math.atanh',
    'es.math.cbrt',
    'es.math.clz32',
    'es.math.expm1',
    'es.math.f16round',
    'es.math.log1p',
    'es.math.log2',
    'es.math.sum-precise',
    'es.math.to-string-tag',
    'es.string.iterator',
  ],
  targets: {
    'es.object.to-string': { firefox: '27' },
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
    'es.math.acosh': { firefox: '27' },
    'es.math.asinh': { firefox: '27' },
    'es.math.atanh': { firefox: '27' },
    'es.array.at': { firefox: '27' },
    'es.math.cbrt': { firefox: '27' },
    'es.math.clz32': { firefox: '27' },
    'es.math.expm1': { firefox: '27' },
    'es.math.f16round': { firefox: '27' },
    'es.math.log1p': { firefox: '27' },
    'es.math.log2': { firefox: '27' },
    'es.math.sum-precise': { firefox: '27' },
    'es.math.to-string-tag': { firefox: '27' },
    'es.string.iterator': { firefox: '27' },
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

deepEqual(compat({ exclude: null }), compat(), 'exclude: null means no exclusions');

for (const exclude of [false, 0, '', [null], ['']]) {
  throws(() => compat({ exclude }), TypeError, `invalid exclude: ${ JSON.stringify(exclude) }`);
}

throws(() => compat({ modules: [''] }), TypeError, 'an empty module name is invalid');
deepEqual(compat({ modules: '' }), compat(), 'modules: an empty string means all modules');

for (const [version, expected] of [['3.16', 'esnext.array.at'], ['3.17', 'es.array.at']]) {
  deepEqual(compat({ modules: ['es.array.at', 'esnext.array.at'], version }), {
    list: [expected],
    targets: { [expected]: {} },
  }, `modules available in core-js ${ version }`);
}

for (const version of [null, undefined]) {
  deepEqual(compat({ version }), compat(), `version: ${ version } means the latest version`);
}

for (const version of ['', false]) {
  throws(() => compat({ version }), TypeError, `invalid version: ${ JSON.stringify(version) }`);
}

throws(() => compat({ version: 0 }), RangeError, 'version: 0');

for (const exclude of [
  'es.array.at',
  /^es\.array\.at$/,
  ['es.array.at'],
  'core-js/stable/array/at',
  'esnext.array.at',
  /^esnext\.array\.at$/,
  ['esnext.array.at'],
  'core-js/proposals/relative-indexing-method',
]) {
  deepEqual(compat({
    modules: ['es.array.at', 'esnext.array.at'],
    exclude,
    targets: 'ie 11',
  }), { list: [], targets: {} }, `exclude stabilized aliases: ${ JSON.stringify(exclude) }`);
}

deepEqual(compat({
  modules: 'esnext.array.at',
  exclude: 'es.array.at',
  targets: 'ie 11',
}), { list: [], targets: {} }, 'exclude a stable module when only its alias is selected');

for (const exclude of ['es.array.at', 'esnext.array.at']) {
  deepEqual(compat({
    modules: ['es.array.at', 'esnext.array.at'],
    exclude,
    targets: 'chrome 100',
    inverse: true,
  }), { list: [], targets: {} }, 'inverse respects excluded stabilized aliases');
}

deepEqual(compat({
  modules: ['es.math.f16round', 'esnext.math.f16round', 'esnext.math.clamp'],
  exclude: /^es\.math\./,
  targets: 'ie 11',
}), {
  list: ['esnext.math.clamp'],
  targets: { 'esnext.math.clamp': { ie: '11' } },
}, 'excluding stable math modules preserves unrelated proposals');

deepEqual(compat({
  modules: 'es.array.at',
  exclude: 'esnext.array.at',
  targets: 'ie 11',
}), { list: [], targets: {} }, 'exclude an alias when only its stable module is selected');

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
  compat({ modules: 'core-js', targets: { chrome: 93 } }),
  'no modules',
);

deepEqual(compat({
  modules: 'core-js/es/math',
  targets: {
    chrome: 40,
    firefox: 27,
  },
}), {
  list: [
    'es.object.to-string',
    'es.array.iterator',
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
    'es.math.log2',
    'es.math.sinh',
    'es.math.sum-precise',
    'es.math.tanh',
    'es.math.to-string-tag',
    'es.string.iterator',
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
    'es.string.iterator': { chrome: '40', firefox: '27' },
  },
}, 'some targets');

deepEqual(
  compat({ targets: 'and_chr >= 80, and_ff >= 68, Android >= 5' }),
  compat({ targets: { android: '37', 'chrome-android': '80', 'firefox-android': '68' } }),
  'mobile browserslist ranges include all required polyfills',
);

for (const version of ['^14.0.0', '~14.0', '>= 14', ' 14', 'version14', '14 || 20']) {
  deepEqual(compat({ modules: ['es.array.at', 'es.array.includes'], targets: { node: version } }), {
    list: ['es.array.at'],
    targets: { 'es.array.at': { node: version } },
  }, `target version uses the first number in "${ version }"`);
}

throws(() => compat({ modules: [], targets: { node: 'beta' } }), RangeError, 'invalid target version with no modules');

for (const targets of ['safari TP', { safari: 'tp' }, { browsers: { safari: 'latest' } }]) {
  deepEqual(compat({ modules: ['es.array.at', 'esnext.array.filter-out'], targets }), {
    list: ['esnext.array.filter-out'],
    targets: { 'esnext.array.filter-out': { safari: '999999999' } },
  }, 'latest Safari needs polyfills only for unsupported features');
}

const { list: inverted1 } = compat({ targets: { esmodules: true }, inverse: true });

ok(inverted1.includes('es.symbol.iterator'), 'inverse #1');
ok(!inverted1.includes('esnext.iterator.range'), 'inverse #2');
// TODO: enable after adding new stabilized aliases in `core-js@4`
// ok(!inverted1.includes('esnext.array.at'), 'inverse #3');

const { list: inverted2 } = compat({ modules: 'core-js/es/math', targets: { esmodules: true }, inverse: true });

ok(inverted2.includes('es.math.acosh'), 'inverse #4');
ok(!inverted2.includes('es.map.constructor'), 'inverse #5');

deepEqual(compat({
  modules: [
    'es.array.from-async',
    'es.array.sort',
    'es.array.to-spliced',
    'es.uint8-array.set-from-base64',
    'web.structured-clone',
    'web.url',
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

echo(chalk.green('compat tool tested'));
