// Unit tests for `plugin-options/`: parser-agnostic pure-logic validators,
// configurable injectors, target resolvers, and the debug-output formatter. These
// modules are config-layer (no AST involved) so the tests don't go through `runBoth`
import {
  VALID_METHODS,
  VALID_MODES,
  validateOptions,
} from '../../packages/core-js-polyfill-provider/plugin-options/validate.js';
import {
  createModuleInjectors,
  isPolyfillModule,
  polyfillOrderComparator,
  sortByPolyfillOrder,
} from '../../packages/core-js-polyfill-provider/plugin-options/inject.js';
import {
  buildShouldInjectPolyfill,
  buildTargetsNeedPolyfill,
  formatTargets,
  getUnsupportedTargets,
  resolveTargets,
} from '../../packages/core-js-polyfill-provider/plugin-options/targets.js';
import { createDebugOutputFactory } from '../../packages/core-js-polyfill-provider/plugin-options/debug-output.js';
import { initPluginOptions } from '../../packages/core-js-polyfill-provider/plugin-options/init.js';
import { createPolyfillContext } from '../../packages/core-js-polyfill-provider/index.js';
import knownBuiltInReturnTypes from '../../packages/core-js-compat/known-built-in-return-types.json' with { type: 'json' };
import builtInDefinitions from '../../packages/core-js-compat/built-in-definitions.json' with { type: 'json' };
import compatEntries from '../../packages/core-js-compat/entries.json' with { type: 'json' };
import { reportCount, reportedPolyfills } from './debug-report.mjs';
import { createChecker } from './harness.mjs';

const { check, checkDeep, checkTruthy, doesNotThrow, finish, throwsWith } = createChecker('plugin-options');

// minimal happy-path skeleton for validateOptions; tests override specific keys
const validBase = {
  method: 'usage-global',
  version: '4.0',
};

// --- VALID_METHODS / VALID_MODES ---

check('VALID_METHODS is a Set', VALID_METHODS instanceof Set, true);
checkTruthy('VALID_METHODS has entry-global', VALID_METHODS.has('entry-global'));
checkTruthy('VALID_METHODS has usage-global', VALID_METHODS.has('usage-global'));
checkTruthy('VALID_METHODS has usage-pure', VALID_METHODS.has('usage-pure'));
check('VALID_METHODS rejects unknown', VALID_METHODS.has('unknown-method'), false);

check('VALID_MODES is a Set', VALID_MODES instanceof Set, true);
checkTruthy('VALID_MODES has actual', VALID_MODES.has('actual'));
checkTruthy('VALID_MODES has stable + es + full', VALID_MODES.has('stable') && VALID_MODES.has('es') && VALID_MODES.has('full'));

// --- validateOptions: happy path ---

doesNotThrow('validateOptions/minimal happy path', () => validateOptions(validBase));

doesNotThrow('validateOptions/full happy path', () => validateOptions({
  ...validBase,
  mode: 'actual',
  importStyle: 'import',
  absoluteImports: true,
  debug: false,
  ignoreBrowserslistConfig: false,
  configPath: '/path/to/config',
  browserslistEnv: 'production',
  package: 'core-js',
  additionalPackages: ['@my/fork'],
  targets: { ie: 11 },
  include: ['es.array.at'],
  exclude: ['web.url'],
}));

// --- validateOptions: method enum ---

throwsWith('validateOptions/method invalid value', () => validateOptions({ ...validBase, method: 'unknown' }), '`method` must be one of');
throwsWith('validateOptions/method missing', () => validateOptions({ ...validBase, method: undefined }), '`method`');

// --- validateOptions: mode enum (optional) ---

doesNotThrow('validateOptions/mode undefined OK', () => validateOptions({ ...validBase, mode: undefined }));
doesNotThrow('validateOptions/mode null OK (isEmpty-style)', () => validateOptions({ ...validBase, mode: null }));
throwsWith('validateOptions/mode invalid value', () => validateOptions({ ...validBase, mode: 'unknown' }), '`mode` must be one of');

// --- validateOptions: importStyle ---

doesNotThrow('validateOptions/importStyle import', () => validateOptions({ ...validBase, importStyle: 'import' }));
doesNotThrow('validateOptions/importStyle require', () => validateOptions({ ...validBase, importStyle: 'require' }));
throwsWith('validateOptions/importStyle invalid', () => validateOptions({ ...validBase, importStyle: 'foo' }), '`importStyle`');
// same nullish acceptance as every other option, and `init` is what turns it into ONE spelling
doesNotThrow('validateOptions/importStyle null OK', () => validateOptions({ ...validBase, importStyle: null }));

// --- validateOptions: boolean options ---

for (const key of ['absoluteImports', 'debug', 'ignoreBrowserslistConfig']) {
  doesNotThrow(`validateOptions/${ key } boolean OK`, () => validateOptions({ ...validBase, [key]: true }));
  doesNotThrow(`validateOptions/${ key } false OK`, () => validateOptions({ ...validBase, [key]: false }));
  // `isEmpty` treats null and undefined symmetrically so conditional-spread
  // (`{ debug: cond ? true : null }`) clears the option without crashing
  doesNotThrow(`validateOptions/${ key } null OK`, () => validateOptions({ ...validBase, [key]: null }));
  doesNotThrow(`validateOptions/${ key } undefined OK`, () => validateOptions({ ...validBase, [key]: undefined }));
  throwsWith(`validateOptions/${ key } non-boolean`, () => validateOptions({ ...validBase, [key]: 'yes' }), `\`${ key }\``);
  // error message reflects nullish acceptance (`null, or undefined`) - users see
  // the actual contract not a half-truth
  throwsWith(
    `validateOptions/${ key } error message mentions null`,
    () => validateOptions({ ...validBase, [key]: 42 }),
    'null, or undefined',
  );
}

// --- validateOptions: string options ---

for (const key of ['configPath', 'browserslistEnv', 'version']) {
  doesNotThrow(`validateOptions/${ key } string OK`, () => validateOptions({ ...validBase, [key]: 'value' }));
  doesNotThrow(`validateOptions/${ key } null OK`, () => validateOptions({ ...validBase, [key]: null }));
  throwsWith(`validateOptions/${ key } non-string`, () => validateOptions({ ...validBase, [key]: 42 }), `\`${ key }\``);
}

// `configPath` / `browserslistEnv` intentionally accept `''` (build tools commonly
// pipe `process.env.VAR || ''`); `targets` rejects empty as suspicious. asymmetric
// by design - documented in validate.js. see `audit-config-path-empty-string` /
// `audit-browserslist-env-empty` for the integration-level contract
doesNotThrow('validateOptions/configPath empty string OK (env-var passthrough)', () => validateOptions({ ...validBase, configPath: '' }));
doesNotThrow(
  'validateOptions/browserslistEnv empty string OK (env-var passthrough)',
  () => validateOptions({ ...validBase, browserslistEnv: '' }),
);

// --- validateOptions: shouldInjectPolyfill ---

doesNotThrow('validateOptions/shouldInjectPolyfill function', () => validateOptions({ ...validBase, shouldInjectPolyfill: () => true }));
throwsWith(
  'validateOptions/shouldInjectPolyfill non-function',
  () => validateOptions({ ...validBase, shouldInjectPolyfill: 'no' }),
  '`shouldInjectPolyfill`',
);

// --- validateOptions: include/exclude vs shouldInjectPolyfill conflict ---

// empty arrays are intentionally NOT a conflict - users can use conditional spread
// to clear include/exclude without removing shouldInjectPolyfill
doesNotThrow('validateOptions/empty include + shouldInjectPolyfill OK', () => validateOptions({
  ...validBase,
  include: [],
  shouldInjectPolyfill: () => true,
}));
throwsWith(
  'validateOptions/non-empty include + shouldInjectPolyfill conflict',
  () => validateOptions({
    ...validBase,
    include: ['es.array.at'],
    shouldInjectPolyfill: () => true,
  }),
  '`include` and `exclude` are not supported when using `shouldInjectPolyfill`',
);
throwsWith(
  'validateOptions/non-empty exclude + shouldInjectPolyfill conflict',
  () => validateOptions({
    ...validBase,
    exclude: ['web.url'],
    shouldInjectPolyfill: () => true,
  }),
  '`include` and `exclude`',
);

// --- validateOptions: package ---

doesNotThrow('validateOptions/package undefined OK', () => validateOptions({ ...validBase, package: undefined }));
// `null = same as absent` per index.d.ts (`package?: string | null`); conditional-spread
// shapes like `{ package: cond ? '@my/fork' : null }` must not throw at validate time
doesNotThrow('validateOptions/package null OK', () => validateOptions({ ...validBase, package: null }));
doesNotThrow('validateOptions/package valid string', () => validateOptions({ ...validBase, package: '@my/fork' }));
throwsWith('validateOptions/package non-string', () => validateOptions({ ...validBase, package: 42 }), '`package`');
throwsWith('validateOptions/package empty string', () => validateOptions({ ...validBase, package: '' }), '`package`');
throwsWith('validateOptions/package pure slash', () => validateOptions({ ...validBase, package: '/' }), '`package`');
throwsWith('validateOptions/package multi slash', () => validateOptions({ ...validBase, package: '///' }), '`package`');

// --- validateOptions: additionalPackages ---

doesNotThrow('validateOptions/additionalPackages undefined OK', () => validateOptions({ ...validBase, additionalPackages: undefined }));
doesNotThrow('validateOptions/additionalPackages null OK', () => validateOptions({ ...validBase, additionalPackages: null }));
doesNotThrow('validateOptions/additionalPackages empty array OK', () => validateOptions({ ...validBase, additionalPackages: [] }));
doesNotThrow(
  'validateOptions/additionalPackages valid array',
  () => validateOptions({ ...validBase, additionalPackages: ['@my/fork', 'core-js-pure'] }),
);
throwsWith(
  'validateOptions/additionalPackages non-array',
  () => validateOptions({ ...validBase, additionalPackages: 'foo' }),
  '`additionalPackages`',
);
// labels point to the failing index so users of long lists get a direct pointer
// to the bad entry instead of a generic `[*]` wildcard
throwsWith(
  'validateOptions/additionalPackages contains non-string',
  () => validateOptions({ ...validBase, additionalPackages: ['ok', 42] }),
  '`additionalPackages[1]`',
);
throwsWith(
  'validateOptions/additionalPackages contains undefined',
  () => validateOptions({ ...validBase, additionalPackages: ['ok', undefined] }),
  '`additionalPackages[1]`',
);
throwsWith(
  'validateOptions/additionalPackages contains empty string',
  () => validateOptions({ ...validBase, additionalPackages: ['ok', ''] }),
  '`additionalPackages[1]`',
);
throwsWith(
  'validateOptions/additionalPackages contains pure slash',
  () => validateOptions({ ...validBase, additionalPackages: ['ok', '/'] }),
  '`additionalPackages[1]`',
);
// first bad entry decides the index; later bad entries are silent until the first is fixed
throwsWith(
  'validateOptions/additionalPackages first bad item wins index',
  () => validateOptions({ ...validBase, additionalPackages: [42, ''] }),
  '`additionalPackages[0]`',
);
// index reflects position past valid prefix entries, not the count of bad ones
throwsWith(
  'validateOptions/additionalPackages index past long prefix',
  () => validateOptions({ ...validBase, additionalPackages: ['a', 'b', 'c', 'd', 42] }),
  '`additionalPackages[4]`',
);

// all-good long list (size > 1) - confirm validator iterates the whole array without bailing
doesNotThrow('validateOptions/additionalPackages all-good long list', () => validateOptions({
  ...validBase,
  additionalPackages: ['@scope/a', '@scope/b', '@scope/c', '@scope/d', '@scope/e'],
}));

// all-bad array - first-bad-wins behavior holds even when every entry is invalid
throwsWith(
  'validateOptions/additionalPackages all bad - first wins',
  () => validateOptions({ ...validBase, additionalPackages: [42, '', '/', null] }),
  '`additionalPackages[0]`',
);

// single-element bad array - confirm `[0]` index format (no off-by-one)
throwsWith(
  'validateOptions/additionalPackages single-element bad',
  () => validateOptions({ ...validBase, additionalPackages: [42] }),
  '`additionalPackages[0]`',
);
throwsWith(
  'validateOptions/additionalPackages single-element empty string',
  () => validateOptions({ ...validBase, additionalPackages: [''] }),
  '`additionalPackages[0]`',
);
throwsWith(
  'validateOptions/additionalPackages single-element pure slash',
  () => validateOptions({ ...validBase, additionalPackages: ['/'] }),
  '`additionalPackages[0]`',
);

// non-array shape (number) bails at the outer Array.isArray check, NOT the index-aware
// per-item loop - the label stays the bare `additionalPackages` without a `[i]` suffix
throwsWith(
  'validateOptions/additionalPackages non-array number label has no index',
  () => {
    try { validateOptions({ ...validBase, additionalPackages: 42 }); } catch (error) {
      // re-throw if the label has a stray `[` (would mean the inner loop fired)
      if (/additionalPackages\[/.test(error.message)) throw new Error(`unexpected index label: ${ error.message }`);
      throw error;
    }
  },
  '`additionalPackages`',
);

// --- validateOptions: cross-section interactions ---

for (const validate of [validateOptions, createPolyfillContext]) {
  throwsWith(
    `${ validate.name }/invalid filter keeps the plugin prefix and index`,
    () => validate({ ...validBase, include: ['es.math.sign', 42] }),
    '[core-js] `include[1]` must be a string or RegExp (received 42)',
  );
  for (const [value, received] of [[new Set(), '(received [Set] {})'], [new Map(), '(received [Map] {})']]) {
    throwsWith(`${ validate.name }/collection filter ${ received }`, () => validate({ ...validBase, exclude: value }), received);
  }
  const missing = new Error('Missing configuration');
  const exclude = Object.defineProperty([], 0, {
    get() { throw missing; },
  });
  let caught;
  try {
    validate({ ...validBase, exclude });
  } catch (error) {
    caught = error;
  }
  check(`${ validate.name }/propagates the filter getter error`, caught, missing);
  check(`${ validate.name }/leaves the getter error unbranded`, missing.message, 'Missing configuration');
}

// each section validates independently; mixing valid + invalid across fields surfaces
// the first failing field in validation order. include is checked BEFORE additionalPackages,
// so a bad include element wins over a bad additionalPackages element
throwsWith(
  'validateOptions/include-bad + additionalPackages-bad - include wins',
  () => validateOptions({
    ...validBase,
    include: [42],
    additionalPackages: [42],
  }),
  '`include[0]`',
);

// exclude is also checked before additionalPackages
throwsWith(
  'validateOptions/exclude-bad + additionalPackages-bad - exclude wins',
  () => validateOptions({
    ...validBase,
    exclude: [{}],
    additionalPackages: [''],
  }),
  '`exclude[0]`',
);

// valid include + valid exclude + valid additionalPackages - no error (all-good integration)
doesNotThrow('validateOptions/all three list fields valid', () => validateOptions({
  ...validBase,
  include: ['es.array.at'],
  exclude: ['web.url'],
  additionalPackages: ['@scope/extra'],
}));

// valid include + valid additionalPackages + invalid targets - targets is validated last,
// so it surfaces only when the earlier sections pass
throwsWith(
  'validateOptions/lists ok + targets bad',
  () => validateOptions({
    ...validBase,
    include: ['es.array.at'],
    additionalPackages: ['@scope/extra'],
    targets: () => ({}),
  }),
  '`targets`',
);

// package bad + additionalPackages bad: package is checked first within the package
// pair so its label wins. confirms isolation of single-vs-array package validators
throwsWith(
  'validateOptions/package-bad + additionalPackages-bad - package wins',
  () => validateOptions({
    ...validBase,
    package: 42,
    additionalPackages: [42],
  }),
  '`package`',
);

// --- validateOptions: targets ---

doesNotThrow('validateOptions/targets string', () => validateOptions({ ...validBase, targets: 'defaults' }));
doesNotThrow('validateOptions/targets object', () => validateOptions({ ...validBase, targets: { ie: 11 } }));
doesNotThrow('validateOptions/targets array', () => validateOptions({ ...validBase, targets: ['last 2 versions'] }));
// An empty object requests local target resolution. Empty strings and arrays are invalid.
doesNotThrow('validateOptions/targets empty object passes the shape check', () => validateOptions({ ...validBase, targets: {} }));
throwsWith('validateOptions/targets function', () => validateOptions({ ...validBase, targets: () => ({}) }), '`targets`');
throwsWith('validateOptions/targets boolean', () => validateOptions({ ...validBase, targets: true }), '`targets`');
throwsWith('validateOptions/targets number', () => validateOptions({ ...validBase, targets: 42 }), '`targets`');
throwsWith('validateOptions/targets empty string', () => validateOptions({ ...validBase, targets: '' }), '`targets`');
throwsWith('validateOptions/targets empty array', () => validateOptions({ ...validBase, targets: [] }), '`targets`');

// --- validateOptions: adversarial input hardening ---

// A throwing prototype trap must not mask the option type error.
{
  const adversarialProxy = new Proxy({}, {
    getPrototypeOf() { throw new Error('adversarial trap'); },
  });
  throwsWith(
    'validateOptions/Proxy with throwing getPrototypeOf as debug value',
    () => validateOptions({ ...validBase, debug: adversarialProxy }),
    '`debug`',
  );
}

// A constructor name can throw or return a value that cannot be interpolated.
{
  const symbolCtorName = Object.create({ constructor: { get name() { return Symbol('X'); } } });
  throwsWith(
    'validateOptions/Symbol constructor.name does not mask shape error',
    () => validateOptions({ ...validBase, debug: symbolCtorName }),
    '`debug`',
  );
  const throwingCtorName = Object.create({ constructor: { get name() { throw new Error('boom'); } } });
  throwsWith(
    'validateOptions/throwing constructor.name getter does not mask shape error',
    () => validateOptions({ ...validBase, debug: throwingCtorName }),
    '`debug`',
  );
}

// `resolveTargets` wraps upstream errors with `[core-js] failed to resolve targets:`.
// when the thrown value's `.message` getter or `String(error)` throws (adversarial
// Proxy as the thrown payload), the wrapping must still emit a readable diagnostic
// - mirrors the same hardening in `buildShouldInjectPolyfill`
{
  // targetsParser walks own enumerable keys on the targets object - a Proxy with
  // a throwing `ownKeys` trap forces it to throw an adversarial error, hitting
  // resolveTargets's catch block. the catch's `.message` extraction itself runs
  // against an adversarial error payload (its own `message` getter throws)
  const adversarialError = new Proxy(new Error(), {
    get(target, prop) {
      if (prop === 'message') throw new Error('inner from message getter');
      return target[prop];
    },
  });
  const targetsThatThrows = new Proxy({}, {
    ownKeys() { throw adversarialError; },
  });
  throwsWith(
    'resolveTargets/wraps adversarial-message error without crashing',
    () => resolveTargets({
      targets: targetsThatThrows,
      configPath: undefined,
      ignoreBrowserslistConfig: false,
      browserslistEnv: undefined,
      getBabelTargets: undefined,
    }),
    '[core-js] failed to resolve targets:',
  );
}

// --- polyfillOrderComparator ---

// known modules sort in compat-data registry order (es.* before web.*); use specific
// well-known modules to avoid coupling to exact internal ordering changes
const orderKnownKnown = polyfillOrderComparator('es.array.at', 'web.url.constructor');
checkTruthy(
  'polyfillOrderComparator/known < known (registry-driven)',
  orderKnownKnown < 0,
  `expected es.array.at < web.url.constructor, got ${ orderKnownKnown }`,
);

// unknown vs unknown: lex comparison fallback (both miss the registry)
check('polyfillOrderComparator/unknown < unknown lex', polyfillOrderComparator('aaa.unknown', 'zzz.unknown'), -1);
check('polyfillOrderComparator/unknown > unknown lex', polyfillOrderComparator('zzz.unknown', 'aaa.unknown'), 1);
check('polyfillOrderComparator/unknown === unknown', polyfillOrderComparator('aaa.unknown', 'aaa.unknown'), 0);

// known always precedes unknown regardless of lex order - the split is what keeps the
// comparator a strict weak order. prior version fell through to lex on any non-finite
// delta, which let mixed-group lex break transitivity
check('polyfillOrderComparator/known before lex-smaller unknown', polyfillOrderComparator('web.url.constructor', 'aaa.unknown') < 0, true);
check('polyfillOrderComparator/lex-smaller unknown after known', polyfillOrderComparator('aaa.unknown', 'web.url.constructor') > 0, true);

// transitivity: a < b, b < c => a < c across mixed known / unknown inputs.
// the failure mode the fix targets: known `web.url.constructor` < known `es.array.at` (by rank
// since es.* precedes web.* would actually flip - keep the example direction-agnostic by reading
// pairwise results). assert the transitive closure holds rather than fixing a literal triple
{
  const sample = ['es.array.at', 'web.url.constructor', 'aaa.unknown', 'zzz.unknown'];
  let transitive = true;
  let counterExample = null;
  for (const a of sample) for (const b of sample) for (const c of sample) {
    const ab = polyfillOrderComparator(a, b);
    const bc = polyfillOrderComparator(b, c);
    const ac = polyfillOrderComparator(a, c);
    if (ab < 0 && bc < 0 && ac >= 0) {
      transitive = false;
      counterExample = { a, b, c, ab, bc, ac };
    }
  }
  checkTruthy('polyfillOrderComparator/transitive on mixed inputs', transitive, `counter-example: ${ JSON.stringify(counterExample) }`);
}

// antisymmetry: cmp(a, b) and cmp(b, a) have opposite signs (or both zero)
{
  const sample = ['es.array.at', 'web.url.constructor', 'aaa.unknown', 'zzz.unknown', 'es.object.entries'];
  let antisymmetric = true;
  for (const a of sample) for (const b of sample) {
    const ab = polyfillOrderComparator(a, b);
    const ba = polyfillOrderComparator(b, a);
    if (Math.sign(ab) !== -Math.sign(ba)) antisymmetric = false;
  }
  checkTruthy('polyfillOrderComparator/antisymmetric on mixed inputs', antisymmetric);
}

// reflexivity: a known entry compared with itself yields 0 (same registry rank)
check('polyfillOrderComparator/known reflexive zero', polyfillOrderComparator('es.array.at', 'es.array.at'), 0);

// reflexivity for unknown names too - lex fallback's `a === b` branch
check('polyfillOrderComparator/unknown reflexive zero', polyfillOrderComparator('xyz.unknown', 'xyz.unknown'), 0);

// --- sortByPolyfillOrder ---

// happy path: known modules sorted by registry order
{
  const sorted = sortByPolyfillOrder(['web.url.constructor', 'es.array.at']);
  check('sortByPolyfillOrder/registry order', sorted[0], 'es.array.at');
}

// known modules cluster before unknown ones; within each group internal ordering holds
{
  const sorted = sortByPolyfillOrder(['zzz.unknown', 'es.array.at', 'aaa.unknown', 'web.url.constructor']);
  check('sortByPolyfillOrder/known cluster before unknown', sorted.indexOf('web.url.constructor') < sorted.indexOf('aaa.unknown'), true);
  check('sortByPolyfillOrder/unknown aaa before zzz', sorted.indexOf('aaa.unknown') < sorted.indexOf('zzz.unknown'), true);
}

// idempotent: re-sorting an already-sorted array returns the same order
{
  const once = sortByPolyfillOrder(['web.url.constructor', 'es.array.at', 'es.object.entries']);
  const twice = sortByPolyfillOrder(once);
  check('sortByPolyfillOrder/idempotent', JSON.stringify(once), JSON.stringify(twice));
}

// non-mutating: source array preserved
{
  const src = ['web.url.constructor', 'es.array.at'];
  sortByPolyfillOrder(src);
  check('sortByPolyfillOrder/non-mutating', JSON.stringify(src), '["web.url.constructor","es.array.at"]');
}

// empty input passes through unchanged (no-op edge case)
check('sortByPolyfillOrder/empty array', JSON.stringify(sortByPolyfillOrder([])), '[]');

// the contract call sites rely on: any ITERABLE in, a fresh array out. without it they each
// materialised their own copy first and every sort paid for two
check(
  'sortByPolyfillOrder/accepts a Set',
  JSON.stringify(sortByPolyfillOrder(new Set(['web.url.constructor', 'es.array.at']))),
  '["es.array.at","web.url.constructor"]',
);
check(
  'sortByPolyfillOrder/accepts Map keys',
  JSON.stringify(sortByPolyfillOrder(new Map([['web.url.constructor', 1], ['es.array.at', 1]]).keys())),
  '["es.array.at","web.url.constructor"]',
);

// single element passes through (no comparator invocation at all)
check('sortByPolyfillOrder/single element known', JSON.stringify(sortByPolyfillOrder(['es.array.at'])), '["es.array.at"]');
check('sortByPolyfillOrder/single element unknown', JSON.stringify(sortByPolyfillOrder(['zzz.unknown'])), '["zzz.unknown"]');

// all-unknown input -> pure lexicographic order (every element falls through the
// known/unknown split into the lex branch)
{
  const sorted = sortByPolyfillOrder(['zzz.unknown', 'aaa.unknown', 'mmm.unknown']);
  check('sortByPolyfillOrder/all unknown pure lex', JSON.stringify(sorted), '["aaa.unknown","mmm.unknown","zzz.unknown"]');
}

// all-known input -> stable registry-rank order; integration check that idempotence
// holds across the full pipeline (not just two elements)
{
  const sorted = sortByPolyfillOrder([
    'web.url.constructor',
    'es.object.entries',
    'es.array.at',
    'es.array.from',
  ]);
  check('sortByPolyfillOrder/all known by registry rank', sorted.indexOf('es.object.entries') < sorted.indexOf('es.array.at'), true);
  check('sortByPolyfillOrder/all known web after es', sorted.indexOf('es.array.from') < sorted.indexOf('web.url.constructor'), true);
}

// large mixed input (>=5 entries spanning both groups + lex pairs) - exercises the
// full comparator decision tree under sort
{
  const sorted = sortByPolyfillOrder([
    'zzz.unknown',
    'web.url.constructor',
    'aaa.unknown',
    'es.array.at',
    'mmm.unknown',
    'es.object.entries',
  ]);
  // all known modules cluster before all unknown
  const lastKnownIdx = Math.max(
    sorted.indexOf('es.array.at'),
    sorted.indexOf('es.object.entries'),
    sorted.indexOf('web.url.constructor'),
  );
  const firstUnknownIdx = Math.min(
    sorted.indexOf('aaa.unknown'),
    sorted.indexOf('mmm.unknown'),
    sorted.indexOf('zzz.unknown'),
  );
  check('sortByPolyfillOrder/mixed known cluster before unknown', lastKnownIdx < firstUnknownIdx, true);
  // known-group order matches registry rank
  check(
    'sortByPolyfillOrder/mixed known by rank (es.object.entries < es.array.at)',
    sorted.indexOf('es.object.entries') < sorted.indexOf('es.array.at'),
    true,
  );
  // unknown-group order matches lex
  check(
    'sortByPolyfillOrder/mixed unknown by lex',
    sorted.indexOf('aaa.unknown') < sorted.indexOf('mmm.unknown')
      && sorted.indexOf('mmm.unknown') < sorted.indexOf('zzz.unknown'),
    true,
  );
}

// duplicates preserve count (sort is stable enough at the comparator level for
// equal-rank pairs to keep relative input order)
{
  const sorted = sortByPolyfillOrder(['es.array.at', 'es.array.at', 'zzz.unknown']);
  check('sortByPolyfillOrder/duplicates kept', sorted.length, 3);
  check('sortByPolyfillOrder/duplicates clustered', sorted[0] === sorted[1], true);
}

// --- createModuleInjectors ---

{
  const injected = [];
  const injectors = createModuleInjectors({
    mode: 'actual',
    getModulesForEntry: entry => entry === 'actual/promise/constructor'
      ? ['es.object.to-string', 'es.promise.constructor']
      : entry === 'modules/es.array.at' ? ['es.array.at'] : [],
    getDebugOutput: () => null,
    injectGlobal: m => injected.push(m),
    getEmitted: () => injected,
  });

  injectors.injectModulesForModeEntry('promise/constructor');
  check('createModuleInjectors/forModeEntry injectGlobal[0]', injected[0], 'es.object.to-string');
  check('createModuleInjectors/forModeEntry injectGlobal[1]', injected[1], 'es.promise.constructor');

  injectors.injectModulesForEntry('modules/es.array.at');
  check('createModuleInjectors/forEntry injectGlobal[2]', injected[2], 'es.array.at');
}

// the report prints what the injector holds when it is asked, not a ledger of the requests: a
// request the emission later dropped is absent, and an import the emission added without a request
// through here (a re-homed user import) is present
{
  const emitted = new Set(['es.array.at']);
  const logs = [];
  const { log } = console;
  console.log = (...args) => logs.push(args.join(' '));
  try {
    const injectors = createModuleInjectors({
      mode: 'actual',
      getModulesForEntry: () => ['es.array.from'],
      getDebugOutput: () => ({ format: items => `report:${ [...items].join(',') }` }),
      injectGlobal: m => emitted.add(m),
      getEmitted: () => emitted,
    });
    injectors.injectModulesForModeEntry('array/from');
    emitted.delete('es.array.from');
    injectors.outputDebug();
  } finally {
    console.log = log;
  }
  checkDeep('createModuleInjectors/outputDebug prints the emitted set', logs, ['report:es.array.at']);
}

// --- isPolyfillModule ---

check('isPolyfillModule/module', isPolyfillModule('es.array.at'), true);
check('isPolyfillModule/entry path', isPolyfillModule('array/at'), false);
check('isPolyfillModule/inherited key', isPolyfillModule('constructor'), false);

// WIDENING THE MODE MAY NEVER NARROW THE INJECTED SET, over the real definitions rather than over
// a scenario someone remembered. The receiver's own obligation is asked at the STABLE layer
// (`staticEntryNeedsReceiver`) instead of off the count the CONFIGURED layer happened to yield, and
// the two answers differ exactly where a static's entries are absent from `mode` yet present in
// `stable` - the web entries, which no `es/` layer carries. Such a cell would inject the member's
// modules and drop the constructor the narrower mode had injected for the same read, so the count
// of them has to stay zero as the definitions grow.
// The reverse cells are the point of the rule and are listed, not forbidden: a member outside every
// stable layer now takes its receiver's constructor along
{
  function hasEntry(entry) { return (compatEntries[entry]?.length ?? 0) > 0; }
  // the control: the test means nothing unless these spellings are the ones the data uses, and
  // unless a web entry really does split the layers an `es` one does not
  checkTruthy(
    'mode-monotonicity/control - a web entry is stable-only',
    !hasEntry('es/url/constructor') && hasEntry('stable/url/constructor'),
  );
  checkTruthy('mode-monotonicity/control - an es entry is in both', hasEntry('es/array/from') && hasEntry('stable/array/from'));

  const narrowing = [];
  let cells = 0;
  for (const [object, members] of Object.entries(builtInDefinitions.statics)) {
    const objectDeps = builtInDefinitions.globals[object]?.global?.dependencies ?? [];
    for (const [key, member] of Object.entries(members)) {
      const deps = member?.global?.dependencies ?? [];
      if (!deps.length) continue;
      cells++;
      for (const mode of VALID_MODES) {
        // the baseline's injection was a no-op unless the receiver itself resolves at this mode
        if (objectDeps.every(entry => !hasEntry(`${ mode }/${ entry }`))) continue;
        if (deps.some(entry => hasEntry(`${ mode }/${ entry }`))) continue;
        if (deps.some(entry => hasEntry(`stable/${ entry }`))) narrowing.push(`${ mode }/${ object }.${ key }`);
      }
    }
  }
  checkTruthy('mode-monotonicity/the enumeration reaches the statics table', cells > 100);
  checkDeep('mode-monotonicity/no static loses its receiver as the mode widens', narrowing, []);
}

// The receiver's second reason, pinned to the data rather than left in a comment: a static that is
// its own object's AND a PROPOSAL still needs the constructor injected, because a proposal module
// reaches the constructor to hang itself off instead of defining it. A cell the reason fires on has
// to be one it helps at SOME layer - at a wide one the member may already pull the whole family,
// and the reason is then paid for by the narrow layers where it does not
{
  function hasEntry(entry) { return compatEntries[entry] ?? []; }
  function isProposal(entry) { return hasEntry(`stable/${ entry }`).length === 0; }
  const idle = [];
  let helps = 0;
  for (const [object, members] of Object.entries(builtInDefinitions.statics)) {
    const objectDeps = builtInDefinitions.globals[object]?.global?.dependencies ?? [];
    for (const [key, member] of Object.entries(members)) {
      const deps = member?.global?.dependencies ?? [];
      if (!deps.some(isProposal)) continue;
      // a receiver the table polyfills nowhere - `Object`, `String`, an unshimmed proposal
      // constructor - makes the injection a no-op, so firing on it costs nothing and proves nothing
      if ([...VALID_MODES].every(mode => objectDeps.every(entry => !hasEntry(`${ mode }/${ entry }`).length))) continue;
      const adds = [...VALID_MODES].some(mode => {
        const injected = new Set(deps.flatMap(entry => hasEntry(`${ mode }/${ entry }`)));
        return objectDeps.flatMap(entry => hasEntry(`${ mode }/${ entry }`)).some(module => !injected.has(module));
      });
      if (adds) helps++;
      else idle.push(`${ object }.${ key }`);
    }
  }
  // the one cell where the reason is idle rather than wrong: at every layer below `full` neither the
  // member nor its receiver resolves to anything, and at `full` the member's entry already pulls the
  // whole `AsyncIterator` family the receiver would have brought. The injection dedups, so the cost
  // is nothing - but a NEW name here is the reason reaching past what it is for
  checkDeep('receiver-obligation/the proposal reason fires on no cell it never helps', idle.sort(), ['AsyncIterator.from']);
  checkTruthy('receiver-obligation/... and it helps on some', helps > 0);
}

// null debug output (debug:false) skips bookkeeping without crashing
{
  const injected = [];
  const injectors = createModuleInjectors({
    mode: 'actual',
    getModulesForEntry: entry => entry === 'actual/symbol/iterator' ? ['es.symbol.iterator'] : [],
    getDebugOutput: () => null,
    injectGlobal: m => injected.push(m),
  });
  doesNotThrow('createModuleInjectors/null debug-output safe', () => injectors.injectModulesForModeEntry('symbol/iterator'));
  check('createModuleInjectors/null debug-output still injects', injected[0], 'es.symbol.iterator');
}

// outputDebug guards `typeof console` so a console-less runtime with debug:true does not throw a bare
// ReferenceError (matches the snapshot-cache opt-in-debug sink). the throw is captured manually and the
// global restored BEFORE asserting - the checker's own reporting must not run inside the delete window
{
  const injected = [];
  const injectors = createModuleInjectors({
    mode: 'actual',
    getModulesForEntry: () => [],
    getDebugOutput: () => ({ format: () => 'debug output' }),
    injectGlobal: m => injected.push(m),
    getEmitted: () => injected,
  });
  const savedConsole = globalThis.console;
  let threw = false;
  try {
    delete globalThis.console;
    try {
      injectors.outputDebug();
    } catch {
      threw = true;
    }
  } finally {
    globalThis.console = savedConsole;
  }
  check('createModuleInjectors/outputDebug guards typeof console (no throw)', threw, false);
}

// --- resolveTargets ---

{
  const parsed = resolveTargets({ targets: { ie: 11 } });
  checkTruthy('resolveTargets/explicit targets returns Map-like', parsed && typeof parsed.entries === 'function');
}

// getBabelTargets fallback when no explicit targets
{
  const parsed = resolveTargets({
    targets: undefined,
    getBabelTargets: () => ({ chrome: '50' }),
  });
  checkTruthy('resolveTargets/babel targets fallback', parsed && parsed.size > 0);
}

// resolveTargets wraps upstream errors with `[core-js]` prefix
throwsWith('resolveTargets/wraps error with prefix', () => resolveTargets({
  targets: 'not a valid browserslist query xyz',
}), '[core-js] failed to resolve targets');

// A query that names no supported engine still needs a diagnostic.
for (const targets of [{ op_mini: 'all' }, { browsers: {} }, { unknown_engine: '1' }]) {
  throwsWith(
    `resolveTargets/explicit targets ${ JSON.stringify(targets) } resolving to no engine throw`,
    () => resolveTargets({ targets }),
    '`targets` resolved to no engine',
  );
}
throwsWith(
  'resolveTargets/babel targets resolving to no engine throw',
  () => resolveTargets({ getBabelTargets: () => ({ unknown_engine: '1' }) }),
  'the babel targets resolved to no engine',
);

// A local setting bypasses Babel even when its targets would give the same answer.
{
  const { env } = process;
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'core-js-targets-'));
  const configPath = path.join(root, 'app');
  let calls = 0;
  const host = {
    getBabelTargets() {
      calls++;
      return { chrome: '135' };
    },
  };
  try {
    process.env = { ...env };
    delete process.env.BROWSERSLIST;
    delete process.env.BROWSERSLIST_CONFIG;
    delete process.env.BROWSERSLIST_ENV;
    await fs.outputFile(path.join(configPath, '.browserslistrc'), '[modern]\nchrome 135\n[legacy]\nie 11\n');
    await fs.outputFile(path.join(configPath, 'node_modules/browserslist-config-core-js-fixture/index.js'), "module.exports = ['ie 11'];");
    process.env.BROWSERSLIST_ENV = 'legacy';
    for (const targets of [undefined, 'browserslist config', ['extends browserslist-config-core-js-fixture']]) {
      const parsed = resolveTargets({ ...host, targets, configPath, browserslistEnv: '' });
      check(`resolveTargets/project lookup with empty env: ${ JSON.stringify(targets) }`, parsed?.get('ie'), '11');
    }
    delete process.env.BROWSERSLIST_ENV;
    for (const targets of [undefined, null, {}, { esmodules: false }, { browsers: '' }, { ESModules: false, Browsers: '' }]) {
      const label = `resolveTargets/${ JSON.stringify(targets) }`;
      check(`${ label }/no config`, resolveTargets({ ...host, targets, configPath: root }), null);
      const options = { ...host, targets, configPath };
      check(`${ label }/local legacy`, resolveTargets({ ...options, browserslistEnv: 'legacy' }).get('ie'), '11');
      check(`${ label }/local modern`, resolveTargets({ ...options, browserslistEnv: 'modern' }).get('chrome'), '135');
      check(`${ label }/ignore`, resolveTargets({ ...options, ignoreBrowserslistConfig: true }), null);
    }
    const intersect = { esmodules: 'intersect' };
    const local = { ...host, targets: intersect, configPath };
    checkDeep(
      'resolveTargets/intersect without config',
      [...resolveTargets({ ...local, configPath: root })],
      [...resolveTargets({ targets: { ...intersect, browsers: 'defaults' } })],
    );
    check('resolveTargets/intersect local env', resolveTargets({ ...local, browserslistEnv: 'modern' }).get('chrome'), '135');
    check('resolveTargets/intersect filters out the entire config', resolveTargets({ ...local, browserslistEnv: 'legacy' }), null);
    throwsWith('resolveTargets/intersect without lookup', () => resolveTargets({ ...local, ignoreBrowserslistConfig: true }), '`targets` resolved to no engine');
    for (const browsers of [[], 'ie 11']) {
      throwsWith(
        `resolveTargets/explicit empty intersection with ${ JSON.stringify(browsers) }`,
        () => resolveTargets({ ...local, browserslistEnv: 'modern', targets: { ...intersect, browsers } }),
        '`targets` resolved to no engine',
      );
    }
    for (const node of [false, undefined]) {
      throwsWith(
        `resolveTargets/config cannot mask node: ${ node }`,
        () => resolveTargets({ ...host, targets: { node }, configPath, browserslistEnv: 'modern' }),
        '`targets` resolved to no engine',
      );
    }
    check('resolveTargets/node zero is explicit', resolveTargets({ ...host, targets: { node: 0 }, configPath }).get('node'), '0');
    process.env.BROWSERSLIST = 'ie 11, chrome 56, firefox 68';
    checkDeep('resolveTargets/intersect env', [...resolveTargets({ ...host, targets: { ESModules: 'intersect' } })], [['chrome', '61'], ['firefox', '68']]);
    process.env.BROWSERSLIST = 'ie 11';
    throwsWith(
      'resolveTargets/env cannot mask a misplaced lookup option',
      () => resolveTargets({ ...host, targets: { ignoreBrowserslistConfig: true } }),
      '`targets` resolved to no engine',
    );
    check('resolveTargets/empty object reads env', resolveTargets({ ...host, targets: {} }).get('ie'), '11');
    check('resolveTargets/env selector alone overrides host', resolveTargets({ ...host, browserslistEnv: 'legacy' }).get('ie'), '11');
    check('resolveTargets/ignore env', resolveTargets({ ...host, ignoreBrowserslistConfig: true }), null);
    check('resolveTargets/empty object ignores env', resolveTargets({ ...host, targets: {}, ignoreBrowserslistConfig: true }), null);
    check('resolveTargets/explicit engine wins', resolveTargets({ ...host, targets: { chrome: 100 }, configPath }).get('chrome'), '100');
    check('resolveTargets/local settings never consult the host', calls, 0);
    check('resolveTargets/empty host result is final', resolveTargets({ getBabelTargets: () => ({}) }), null);
    check('resolveTargets/no local settings inherits the host', resolveTargets({ ...host, targets: null }).get('chrome'), '135');
  } finally {
    process.env = env;
    await fs.remove(root);
  }
}

// --- buildShouldInjectPolyfill ---

// no targets, no callback - everything polyfilled by default
{
  const should = buildShouldInjectPolyfill({});
  check('buildShouldInjectPolyfill/no constraints injects all', should('any.module'), true);
}

// include overrides targets that already support the module
{
  const parsedTargets = resolveTargets({ targets: { chrome: 200 } });
  const withoutInclude = buildShouldInjectPolyfill({ parsedTargets });
  check('buildShouldInjectPolyfill/modern target skips es.array.at', withoutInclude('es.array.at'), false);
  const withInclude = buildShouldInjectPolyfill({ parsedTargets, include: ['es.array.at'] });
  check('buildShouldInjectPolyfill/include forces es.array.at', withInclude('es.array.at'), true);
  check('buildShouldInjectPolyfill/include leaves unrelated module skipped', withInclude('es.array.from'), false);
}

// Only the option boundary coerces a scalar. The predicate builder still takes lists.
throwsWith(
  'buildShouldInjectPolyfill/a scalar include is not coerced into a list',
  () => buildShouldInjectPolyfill({ include: 'es.array.at' }),
  'map',
);
for (const key of ['include', 'exclude']) {
  throwsWith(
    `validateOptions/${ key } scalar RegExp conflicts with callback`,
    () => validateOptions({ ...validBase, [key]: /math/, shouldInjectPolyfill: () => true }),
    'not supported when using `shouldInjectPolyfill`',
  );
  for (const method of VALID_METHODS) {
    throwsWith(
      `createPolyfillContext/${ method }/${ key } root entry is never a filter`,
      () => createPolyfillContext({ method, ignoreBrowserslistConfig: true, [key]: 'modules/es.math.sign' }),
      'Use module names instead',
    );
  }
}
for (const [include, exclude] of [
  ['array/at', 'actual/array/instance/at'],
  ['array/prototype/at', 'array/at'],
  [/math/g, /math/],
  [/es|web/y, /^(?:es|web)/],
]) {
  throwsWith(
    `createPolyfillContext/equivalent filters ${ include } and ${ exclude }`,
    () => createPolyfillContext({ method: 'usage-pure', ignoreBrowserslistConfig: true, include, exclude }),
    'matched both',
  );
}
// The slashes in the string are literal. Only its middle alternative matches a module.
const mathPattern = /es\.math\.sign|es\.math\.sinh|es\.math\.trunc/;
doesNotThrow('createPolyfillContext/string and RegExp keys are distinct', () => createPolyfillContext({
  ignoreBrowserslistConfig: true,
  method: 'usage-global',
  include: mathPattern,
  exclude: String(mathPattern),
}));
doesNotThrow('createPolyfillContext/overlap is not a duplicate', () => createPolyfillContext({
  ignoreBrowserslistConfig: true,
  method: 'usage-pure',
  include: [/es/, 'array/at'],
  exclude: [/es/y, 'array/from'],
}));

// --- buildTargetsNeedPolyfill ---

// the targets' verdict with no user filter in it: what the helper entries are decided by
{
  const needsAll = buildTargetsNeedPolyfill(null);
  check('buildTargetsNeedPolyfill/no targets need everything', needsAll('es.array.at'), true);
  const ie = buildTargetsNeedPolyfill(resolveTargets({ targets: { ie: 11 } }));
  check('buildTargetsNeedPolyfill/ie 11 needs es.array.at', ie('es.array.at'), true);
  const modern = buildTargetsNeedPolyfill(resolveTargets({ targets: { chrome: 200 } }));
  check('buildTargetsNeedPolyfill/a modern engine does not need es.array.at', modern('es.array.at'), false);
  check('buildTargetsNeedPolyfill/a module without a compat row is needed', modern('esnext.array.unknown-proposal'), true);
  // the fused predicate is this answer under the user filters: an exclude flips it, the targets do not
  const should = buildShouldInjectPolyfill({ exclude: ['es.array.at'], parsedTargets: resolveTargets({ targets: { ie: 11 } }) });
  check('buildShouldInjectPolyfill/exclude beats the targets', should('es.array.at'), false);
  check('buildTargetsNeedPolyfill/... while the targets alone still need it', ie('es.array.at'), true);
}

// exclude wins over include
{
  const should = buildShouldInjectPolyfill({
    include: ['es.array.at'],
    exclude: ['es.array.at'],
  });
  check('buildShouldInjectPolyfill/exclude wins over include', should('es.array.at'), false);
}

// userCallback wraps default decision
{
  const calls = [];
  const should = buildShouldInjectPolyfill({
    userCallback: (mod, base) => {
      calls.push({ mod, base });
      return false;
    },
  });
  check('buildShouldInjectPolyfill/userCallback overrides', should('any.module'), false);
  check('buildShouldInjectPolyfill/userCallback called with (mod, base)', calls[0].mod, 'any.module');
  check('buildShouldInjectPolyfill/userCallback base=true', calls[0].base, true);
}

// userCallback errors get wrapped with `[core-js]` prefix + module name
throwsWith(
  'buildShouldInjectPolyfill/userCallback error wrapped',
  () => {
    const should = buildShouldInjectPolyfill({
      userCallback: () => { throw new Error('inner-fail'); },
    });
    should('es.array.at');
  },
  '[core-js] shouldInjectPolyfill("es.array.at") threw: inner-fail',
);

// primitive throw inside userCallback (non-Error) also gets wrapped
throwsWith(
  'buildShouldInjectPolyfill/userCallback primitive throw',
  () => {
    const should = buildShouldInjectPolyfill({
      userCallback: () => { throw 'primitive'; },
    });
    should('es.array.at');
  },
  '[core-js] shouldInjectPolyfill("es.array.at") threw: primitive',
);

// the wrapper preserves the original through `cause`, and `cause` must stay NON-ENUMERABLE:
// a post-hoc `wrapped.cause = error` makes it an own enumerable property, so the original
// payload leaks into `JSON.stringify(err)` / `{ ...err }` / a bundler's structured report
{
  const inner = new Error('inner-fail');
  const should = buildShouldInjectPolyfill({ userCallback: () => { throw inner; } });
  let thrown = null;
  try {
    should('es.array.at');
  } catch (error) {
    thrown = error;
  }
  check('buildShouldInjectPolyfill/wrap carries the original as cause', thrown?.cause, inner);
  check('buildShouldInjectPolyfill/cause is not enumerable', Object.keys(thrown ?? {}).includes('cause'), false);
  check('buildShouldInjectPolyfill/cause does not leak through spread', 'cause' in { ...thrown }, false);
}

// a module name spelled like an `Object.prototype` key must not read the inherited member as its
// compat row: `compatData` is a plain JSON object, so a bare bracket read answers with a FUNCTION
// there, and the row lookup then reads that function's own properties as engine versions. an
// engine whose name collides with one of them (`name` -> the function's own name string) turns
// the version compare into a hard `Invalid version` TypeError. every real browserslist engine
// spelling is indistinguishable either way, so this is the shape that discriminates
{
  for (const name of ['toString', 'constructor', 'hasOwnProperty', 'valueOf']) {
    checkDeep(
      `getUnsupportedTargets/inherited key ${ name } carries no compat row`,
      getUnsupportedTargets(name, new Map([['name', '11']])),
      { name: '11' },
    );
  }
  const should = buildShouldInjectPolyfill({ parsedTargets: new Map([['name', '11']]) });
  check('buildShouldInjectPolyfill/inherited key carries no compat row', should('toString'), true);
}

// --- getUnsupportedTargets ---

// known module against too-old target reports that target as unsupported
{
  const parsed = resolveTargets({ targets: { ie: 11 } });
  const unsupported = getUnsupportedTargets('es.array.at', parsed);
  checkTruthy(
    'getUnsupportedTargets/known module + old IE',
    Object.keys(unsupported).length > 0,
    `expected unsupported, got ${ JSON.stringify(unsupported) }`,
  );
}

// unknown module against any parsedTargets returns all targets (no compat info -> all unsupported)
{
  const parsed = resolveTargets({ targets: { ie: 11 } });
  const unsupported = getUnsupportedTargets('unknown.module.xyz', parsed);
  checkTruthy('getUnsupportedTargets/unknown module returns all', unsupported.ie === '11');
}

// no parsedTargets returns empty object
check('getUnsupportedTargets/no targets returns empty', JSON.stringify(getUnsupportedTargets('es.array.at', null)), '{}');

// --- formatTargets ---

check('formatTargets/empty', formatTargets({}), '{}');
check('formatTargets/single', formatTargets({ ie: '11' }), '{ "ie":"11" }');
check('formatTargets/multi', formatTargets({ ie: '11', chrome: '60' }), '{ "ie":"11", "chrome":"60" }');

// --- createDebugOutputFactory ---

// factory returns per-file collectors with isolated state
{
  const parsed = resolveTargets({ targets: { ie: 11 } });
  const factory = createDebugOutputFactory({ method: 'usage-global', parsedTargets: parsed });
  const file1 = factory();
  const file2 = factory();
  file1.warn('file-one-note');
  // file2's collector must not see file1's notes
  checkTruthy('debugOutput/per-file isolation', !file2.format([]).includes('file-one-note'));
}

// the report is rendered over the EMITTED set handed to `format`: the collector keeps no ledger of
// requests, so what it prints cannot drift from what the injector holds
{
  const factory = createDebugOutputFactory({ method: 'usage-global', parsedTargets: null });
  const collector = factory();
  checkTruthy('debugOutput/lists the emitted set', collector.format(['es.array.at']).includes('  es.array.at'));
  checkTruthy('debugOutput/an empty emitted set is "did not add"', collector.format([]).includes('did not add any polyfill'));
}

// each listed module carries ITS OWN unsupported-target suffix. the two halves are unit-tested
// above in isolation; this locks their COMPOSITION on the report line. the target set is chosen so
// the two modules RENDER DIFFERENTLY - one unsupported by it, one supported - because under a set
// that leaves both unsupported every module renders the same string and feeding the wrong one to
// the lookup would be invisible
{
  const parsed = resolveTargets({ targets: { chrome: 70 } });
  const collector = createDebugOutputFactory({ method: 'usage-global', parsedTargets: parsed })();
  const lines = collector.format(['es.array.at', 'es.array.from']).split('\n');
  function lineFor(mod) {
    return lines.find(line => line.trimStart().startsWith(`${ mod } `) || line.trimStart() === mod);
  }
  checkTruthy('debugOutput/the two modules render different suffixes', formatTargets(getUnsupportedTargets('es.array.at', parsed))
    !== formatTargets(getUnsupportedTargets('es.array.from', parsed)));
  check(
    'debugOutput/suffix of the unsupported module',
    lineFor('es.array.at')?.trimStart(),
    `es.array.at ${ formatTargets(getUnsupportedTargets('es.array.at', parsed)) }`,
  );
  check(
    'debugOutput/suffix of the supported module',
    lineFor('es.array.from')?.trimStart(),
    `es.array.from ${ formatTargets(getUnsupportedTargets('es.array.from', parsed)) }`,
  );
  // the suffix belongs to a MODULE, whose compat row names the targets that made it necessary; an
  // ENTRY (the pure emission) has no row and prints bare. the rule is per item, not per method: a
  // report holding both prints each in its own form
  const pureCollector = createDebugOutputFactory({ method: 'usage-pure', parsedTargets: parsed })();
  const pureLines = pureCollector.format(['array/at', 'es.array.at']).split('\n');
  check('debugOutput/an entry prints bare', pureLines.find(line => line.trimStart().startsWith('array/at'))?.trimStart(), 'array/at');
  check(
    'debugOutput/a re-homed module prints its suffix in a pure report',
    pureLines.find(line => line.trimStart().startsWith('es.array.at'))?.trimStart(),
    `es.array.at ${ formatTargets(getUnsupportedTargets('es.array.at', parsed)) }`,
  );
}

// A filter can suppress even a module that the targets require.
for (const method of ['entry-global', 'usage-global', 'usage-pure']) {
  const collector = createDebugOutputFactory({ method, parsedTargets: new Map([['ie', '11']]) })();
  collector.markEntryFound();
  collector.warn('the following polyfills:');
  const logs = ['compiler: DEBUG enabled', collector.format([])];
  check(`debugOutput/one ${ method } report among compiler logs`, reportCount(logs), 1);
  check(`debugOutput/empty ${ method } before warnings`, reportedPolyfills(logs), 'The core-js@4 polyfill did not add any polyfill.');
}

// entry-global without markEntryFound -> "entry point not found"
{
  const factory = createDebugOutputFactory({ method: 'entry-global', parsedTargets: null });
  const out = factory().format([]);
  checkTruthy('debugOutput/entry-global no entry found', out.includes('entry point for the core-js@4 polyfill has not been found'));
}

// warnings block appears after polyfill list
{
  const factory = createDebugOutputFactory({ method: 'usage-global', parsedTargets: null });
  const collector = factory();
  collector.warn('test-warning-message');
  const out = collector.format(['es.array.at']);
  checkTruthy('debugOutput/warnings block', out.includes('Warnings:') && out.includes('test-warning-message'));
}

// warnings print in sorted order regardless of emission order - traversal order is
// implementation-dependent, so a stable listing keeps debug output diffable
{
  const factory = createDebugOutputFactory({ method: 'usage-global', parsedTargets: null });
  const collector = factory();
  collector.warn('zeta-warning');
  collector.warn('alpha-warning');
  const out = collector.format([]);
  const alpha = out.indexOf('alpha-warning');
  const zeta = out.indexOf('zeta-warning');
  checkTruthy('debugOutput/warnings sorted', alpha !== -1 && zeta !== -1 && alpha < zeta);
}

// --- configuration -> a non-empty module set, or an explicit diagnostic ---

// the product class: a configuration under which injection is entirely off with nothing said. every
// row either polyfills the probe (`es.array.at` under ie 11, which every sane configuration owes) or
// refuses at construction with a branded diagnostic. the rows are the silent-zero shapes found:
// targets naming no known engine, a sticky exclude stripped to a substring, an escaped-dot regex
// string read as an entry path, an entry included from a layer the mode does not ship, a `mode`
// outside the enum. An explicit exclusion of every module is the user's own decision.
{
  const PROBE = 'actual/array/at';
  const rows = [
    ['empty targets without lookup', { method: 'usage-global', targets: {}, ignoreBrowserslistConfig: true }, 'polyfills'],
    ['control: ie 11', { method: 'usage-global', targets: { ie: 11 } }, 'polyfills'],
    ['targets naming no known engine', { method: 'usage-global', targets: { op_mini: 'all' } }, 'diagnostic'],
    ['targets naming an unknown engine', { method: 'usage-global', targets: { unknown_engine: '1' } }, 'diagnostic'],
    ['sticky exclude', { method: 'usage-global', targets: { ie: 11 }, exclude: [/array/y] }, 'diagnostic'],
    ['escaped-dot regex string exclude', { method: 'usage-global', targets: { ie: 11 }, exclude: ['es\\.array\\.from'] }, 'polyfills'],
    ['escaped-dot regex string exclude, pure', { method: 'usage-pure', targets: { ie: 11 }, exclude: ['es\\.array\\.from'] }, 'polyfills'],
    ['entry included outside its mode', { method: 'usage-pure', targets: { ie: 11 }, include: ['iterator/range'] }, 'diagnostic'],
    ['entry included at its mode', { method: 'usage-pure', targets: { ie: 11 }, mode: 'full', include: ['iterator/range'] }, 'polyfills'],
  ];
  for (const [label, options, expected] of rows) {
    let outcome;
    try {
      const ctx = createPolyfillContext({ version: '4.0', ...options });
      outcome = ctx.getModulesForEntry(PROBE).length ? 'polyfills' : 'silent zero';
    } catch (error) {
      outcome = error.message.startsWith('[core-js] ') ? 'diagnostic' : `unbranded: ${ error.message }`;
    }
    check(`configuration-outcome/${ label }`, outcome, expected);
  }
  let direct;
  try {
    createPolyfillContext({ method: 'usage-global', mode: 'bogus', version: '4.0' });
    direct = 'silent zero';
  } catch (error) {
    direct = error.message.startsWith('[core-js] `mode` must be one of') ? 'diagnostic' : `unbranded: ${ error.message }`;
  }
  check('configuration-outcome/mode outside the enum on the direct surface', direct, 'diagnostic');
}

// --- initPluginOptions: integration ---

// orchestrator validates + resolves targets + builds shouldInjectPolyfill
{
  const resolved = initPluginOptions({
    method: 'usage-global',
    version: '4.0',
    mode: 'actual',
    targets: { ie: 11 },
  });
  checkTruthy('initPluginOptions/returns shouldInjectPolyfill', typeof resolved.shouldInjectPolyfill === 'function');
  checkTruthy('initPluginOptions/mode passes through', resolved.mode === 'actual');
  checkTruthy('initPluginOptions/version passes through', resolved.version === '4.0');
}

// `importStyle` leaves here in ONE spelling: an absent option and a `null` one are the same
// answer, so a consumer asking `=== undefined` and one asking `??` cannot disagree about
// whether the user declared an emission style
{
  const base = { method: 'usage-global', version: '4.0', targets: { ie: 11 } };
  check('initPluginOptions/importStyle null normalizes', initPluginOptions({ ...base, importStyle: null }).importStyle, undefined);
  check('initPluginOptions/importStyle absent', initPluginOptions(base).importStyle, undefined);
  check('initPluginOptions/importStyle explicit passes through', initPluginOptions({ ...base, importStyle: 'require' }).importStyle, 'require');
}

// unknown top-level key triggers Unknown plugin option error
throwsWith('initPluginOptions/unknown key', () => initPluginOptions({
  method: 'usage-global',
  version: '4.0',
  thisIsBogus: true,
}), 'Unknown plugin option');

// multiple unknown keys pluralised
throwsWith('initPluginOptions/multiple unknown keys', () => initPluginOptions({
  method: 'usage-global',
  version: '4.0',
  bogusA: 1,
  bogusB: 2,
}), 'Unknown plugin options');

// a removed option must be REJECTED rather than silently ignored, so a config carried over
// from an older setup fails loudly instead of quietly resolving a different entry layer
throwsWith('initPluginOptions/removed shippedProposals rejected', () => initPluginOptions({
  method: 'usage-global',
  version: '4.0',
  shippedProposals: true,
}), 'Unknown plugin option: shippedProposals');

// Each supported option should pass under its own name and fail with a typo.
const HAPPY_PATH_VALUES = {
  absoluteImports: false,
  additionalPackages: ['@my/fork'],
  browserslistEnv: 'production',
  configPath: '/some/path',
  debug: false,
  exclude: ['es.array.at'],
  ignoreBrowserslistConfig: false,
  importStyle: 'import',
  include: ['es.string.at'],
  method: 'usage-global',
  mode: 'actual',
  package: 'core-js',
  shouldInjectPolyfill: undefined,
  targets: { ie: 11 },
  version: '4.0',
};

const KNOWN_OPTION_NAMES = Object.keys(HAPPY_PATH_VALUES);

for (const key of KNOWN_OPTION_NAMES) {
  // happy path - exclude the cross-section conflict (`shouldInjectPolyfill` + `include`)
  if (key === 'shouldInjectPolyfill') continue;
  doesNotThrow(`initPluginOptions/known key '${ key }' accepted`, () => initPluginOptions({
    ...validBase,
    targets: { ie: 11 },
    [key]: HAPPY_PATH_VALUES[key],
  }));
}

for (const key of KNOWN_OPTION_NAMES) {
  const typo = `${ key }X`;
  throwsWith(
    `initPluginOptions/typo '${ typo }' rejected`,
    () => initPluginOptions({ ...validBase, [typo]: HAPPY_PATH_VALUES[key] }),
    `Unknown plugin option: ${ typo }`,
  );
}

// multiple unknown keys at once -> pluralised error
throwsWith(
  'initPluginOptions/multiple unknown keys pluralised',
  () => initPluginOptions({ ...validBase, fooX: 1, barX: 2 }),
  'Unknown plugin options: fooX, barX',
);

// validateOptions with no args at all - default `= {}` engages, throws on missing `method`
throwsWith('validateOptions/no args throws on method missing', () => validateOptions(), '`method` must be one of');

// Every in-place mutator must tell the element resolver whether it can introduce new values.
for (const [effect, names] of [
  [true, ['fill', 'push', 'splice', 'unshift']],
  ['existing', ['copyWithin', 'pop', 'reverse', 'shift', 'sort']],
]) {
  for (const name of names) {
    check(`known-built-in-return-types/Array#${ name } mutation`, knownBuiltInReturnTypes.instanceMethods.Array[name]?.mutatesElements, effect);
  }
}

finish();
