// Missing rows and disabled oracles cannot fail their own runtime checks. Lock their registration
// separately, using source-form expectations rather than the imports either emitter happens to add.
import { createChecker } from '../polyfill-provider/harness.mjs';
import { importSet } from './import-sources.mjs';

export function checkCorpusCoverage(corpus) {
  const { check, checkDeep, finish } = createChecker('differential-corpus-coverage');
  const first = '@core-js/pure/actual/global-this';
  const second = '@core-js/pure/actual/set';
  for (const [name, source, expected] of [
    ['same line', 'import R from \'@core-js/pure/actual/global-this\'; import C from \'@core-js/pure/actual/set\';', [first, second]],
    ['multiline', 'import {\n default as R\n} from\n\'@core-js/pure/actual/global-this\';', [first]],
    ['bare', 'import \'core-js/actual/set\';', ['core-js/actual/set']],
    ['requires', 'const R = require(\'core-js/actual/global-this\'); const C = require(\'core-js/actual/set\');', ['core-js/actual/global-this', 'core-js/actual/set']],
    ['comment', '// import \'core-js/actual/set\';\nimport R from \'@core-js/pure/actual/global-this\';', [first]],
    ['string beside import', 'import R from \'@core-js/pure/actual/global-this\'; const text = "require(\'core-js/actual/set\')";', [first]],
    ['export', 'export { default as C } from \'@core-js/pure/actual/set\';', [second]],
    ['dynamic', 'const R = import(\'@core-js/pure/actual/global-this\');', [first]],
    ['wrapper return', 'const C = require(\'core-js/actual/set\'); return C;', ['core-js/actual/set']],
    ['jsx', 'import C from \'@core-js/pure/actual/set\'; const element = <C/>;', [second]],
    ['both packages', "import '@core-js/pure/actual/set'; import 'core-js/actual/set';", [second, 'core-js/actual/set']],
    ['package roots', "import '@core-js/pure'; import 'core-js'; import '@core-js/compat';", ['@core-js/pure', 'core-js']],
    ['foreign', 'import C from "foreign/actual/set";', []],
    ['empty', '', []],
  ]) checkDeep(`import collection/${ name }`, [...importSet(source)], expected);
  // Fixed source matrices: runtime parity alone cannot notice an omitted row or strip flag.
  const matrices = {
    'mirror-host-forms': [112, 112],
    'spread-shifted-slot': [8, 8],
    'constructor-argument-write': [10, 10],
    'optional-name-chain-root-call': [3, 0],
    'symbol-iter-proxy-receiver': [7, 0],
    'retained-receiver-reentry': [48, 48],
    'decided-fallback-reads': [130, 120],
    'write-position': [85, 67],
    'optional-mixed': [4, 4],
    'ts-wrapper': [9, 9],
    'destructure-grammar': [2122, 1093],
    'sole-hop-instance-leaf': [6, 0],
    'namespace-argument': [24, 20],
    'missing-ctor-residual': [24, 24],
    'se-split-native-ctor': [4, 3],
    'segmented-pattern-defaults': [20, 20],
    'static-rest-host': [96, 74],
    'getter-realm-escape': [4, 4],
    'scoped-container-escape': [12, 12],
    'mutated-sibling': [3, 3],
    'mutated-narrow-chain': [2, 2],
    'mutated-wrapper-assign': [5, 5],
    'selecting-inner-default': [26, 21],
    'object-hop-pairing': [164, 84],
    'parameter-receiver': [100, 60],
    'captured-container-write': [80, 46],
    'destructure-matrix': [1738, 1371],
    'selection-container-reads': [15, 13],
    'decided-for-of-head-reads': [330, 324],
    'keyed-captures-beside-siblings': [148, 145],
    'retained-wrapper-order': [16, 7],
    'destructure-evaluation': [38, 33],
    'symbol-first-receiver-read': [62, 58],
    'literal-head': [23, 23],
    'nested-leaf-source-order': [90, 0],
    'nested-leaf-claim-read': [9, 9],
    'retained-wrapper-namespace': [16, 8],
    'alias-rings': [6, 3],
  };
  const families = new Map([
    ['wrapped-selecting-receiver', new Map()],
    ['nested-instance-surface', new Map()],
    ['sealed-key-claims', new Map()],
    ['array-property-order', new Map()],
    ['sole-chain-computed-targets', new Map()],
    ['inner-default-host-fallback', new Map()],
    ['realm-receiver', new Map()],
    ['call-paired-slot', new Map()],
    ...Object.keys(matrices).map(name => [name, new Map()]),
  ]);
  const freshFamilies = new Set([
    'constructor-alias-writes',
    'ctor-held-in-container-slot',
    'definition-time-receiver',
    'getter-realm-escape',
    'inline-return-escaped-carrier',
    'inline-return-opaque-forwarder',
    'inline-return-opaque-static',
    'loop-alias-owner',
    'patched-global-read-order',
    'raw-static-reads-over-held-constructors',
    'returned-container-write',
    'scoped-container-escape',
  ]);
  const destructureEdges = corpus.filter(row => row.name.startsWith('destructure-edge: '));
  check('destructure edge row count', destructureEdges.length, 251);
  for (const { name, isolated } of destructureEdges) check(`${ name } starts with a fresh namespace`, isolated, true);
  const repeatedReads = corpus.filter(({ name }) => name === 'patched-global-read-order/function-read-ahead'
    || /^read-write-order\/(?:loop-|reentry-)/u.test(name));
  check('registered repeated global reads', repeatedReads.length, 11);
  for (const { name, strip, isolated, missing } of repeatedReads) {
    const required = name.endsWith('/reentry-realm-member') ? ['Array.from', 'Map.groupBy'] : ['Promise'];
    checkDeep(`${ name } executes in a fresh realm with the observed globals missing`, [strip, isolated, missing], [true, true, required]);
  }
  const rebound = destructureEdges.filter(row => row.code.includes('class C extends B') && row.code.includes('return make();'));
  checkDeep('super.of observes the replacement class', rebound.map(row => [row.strip, row.code.includes('class { static of()')]), [[true, true]]);
  const flat = corpus.find(row => row.name === 'grammar/stmt/array-call/flat/plain');
  checkDeep('one stripped slice-flat program', corpus.filter(row => row.code === flat?.code).map(row => row.strip), [true]);
  const iteratorInstalls = destructureEdges.filter(row => row.name.includes('Iterator.from ||='));
  checkDeep('destructure edge strips the Iterator.from installation', iteratorInstalls.map(row => row.strip), [true]);
  for (const { name, code, strip, isolated, missing } of corpus) {
    const separator = name.search(/[/:]/u);
    const prefix = name.slice(0, separator);
    if (freshFamilies.has(prefix) || name.startsWith('call-paired-slot/handout-')
      || name.startsWith('write-position/static-slot/') || name === 'write-position/enum/rest-excludes-selected-method'
      || name.startsWith('settled-receivers/head-source/')
      || prefix === 'loop-opaque-read' && /\/(?:alias|dynamic|pattern|static)$/u.test(name)) {
      check(`${ name } starts with a fresh namespace`, isolated, true);
    }
    if (prefix === 'optional-name-chain-root-call' || prefix === 'symbol-iter-proxy-receiver') {
      check(`${ name } observes the rigged realm aliases`, code.includes('export const r = withRiggedAliases('), true);
    }
    if (prefix === 'namespace-argument' && strip) checkDeep(`${ name } removes the observed static`, missing, ['Reflect.ownKeys']);
    if (prefix === 'missing-ctor-residual') checkDeep(`${ name } removes the constructors`, missing, ['Set', 'Promise']);
    const family = families.get(prefix);
    if (!family) continue;
    const cell = name.slice(separator + 1);
    check(`${ name } is unique`, family.has(cell), false);
    family.set(cell, strip);
  }

  for (const [family, host, cells] of [
    ['inner-default-host-fallback', 'iife', ['flat-stmt-undefined', 'nested-only-stmt-undefined', 'class-field-absent']],
    ['realm-receiver', 'typescript', ['bare', 'non-null', 'grouped']],
    ['write-position', 'if', ['shadow-false', 'shadow-true']],
    ['write-position', 'switch', ['shadow-false', 'shadow-true']],
    ['write-position', 'conditional-helper', ['fill(box)', 'fill(...[box])', 'fill.apply(null, [box])', 'next-iteration']],
    ['write-position', 'closure', ['class-initialization']],
    ['write-position', 'enum', ['rest-excludes-selected-method']],
    [
      'write-position',
      'static-slot',
      [
        'class-reassignment',
        'alias-shadow',
        'class-scope',
        'written-slot',
        'helper-slot',
        'numeric-key',
        'string-key',
        'plus-enum',
        'plus-enum-string',
        'plus-enum-member',
        'plus-undefined',
        'numeric-and-string',
        'hoisted-var',
      ],
    ],
  ]) for (const cell of cells) {
    check(`${ family }/${ host }/${ cell } runs stripped`, families.get(family).get(`${ host }/${ cell }`), true);
  }

  for (const slot of ['written-call-bound-slot', 'written-literal-slot']) {
    check(`call-paired-slot/${ slot } runs stripped`, families.get('call-paired-slot').get(slot), true);
  }

  const hosts = [
    'element',
    'element-default',
    'element-prefix',
    'double',
    'param-default',
    'iife-arg',
    'keyed',
    'keyed-array',
    'array-keyed',
    'hop-default',
    'index-key',
    'assign',
    'spread-shift',
    'spread-level',
    'later-key',
  ];
  const wrapped = families.get('wrapped-selecting-receiver');
  check('wrapped selecting matrix', wrapped.size, 120);
  const served = hosts.flatMap(host => [`${ host }/ternary-user/false`, `${ host }/or-ctor/true`]);
  served.push('iife-arg/ternary-ctor/true', 'iife-arg/and-ctor/true', 'spread-level/ternary-ctor/true', 'spread-level/and-ctor/true');
  checkDeep('wrapped selecting stripped cells', [...wrapped].filter(([, strip]) => strip).map(([cell]) => cell).sort(), served.sort());

  const nested = families.get('nested-instance-surface');
  check('nested instance matrix', nested.size, 48);
  for (const receiver of ['ctor-entry', 'realm-slot', 'proxy-step-ctor']) {
    for (const host of ['decl', 'assign', 'for-of', 'bodyless-if']) {
      for (const leaf of ['plain', 'defaulted', 'symbol', 'symbol-defaulted']) {
        check(`nested instance parity row ${ receiver }/${ host }/${ leaf }`, nested.get(`${ receiver }/${ host }/${ leaf }`), false);
      }
    }
  }
  const sealed = families.get('sealed-key-claims');
  check('sealed key matrix', sealed.size, 20);
  for (const host of ['declaration', 'parameter-default']) {
    for (const effect of ['static', 'instance', 'destructure', 'for-of-left', 'for-in-left']) {
      for (const rig of ['', '-rigged']) {
        check(`sealed key native boundary ${ host }/${ effect }${ rig }`, sealed.get(`${ host }/${ effect }${ rig }`), false);
      }
    }
  }
  const heads = families.get('decided-for-of-head-reads');
  for (const selection of ['or', 'nullish', 'or-effect-right']) {
    for (const host of ['nested-level', 'array-sibling']) {
      check(`nullable Map head ${ selection }/${ host }`, heads.get(`map-null/const/${ selection }/${ host }`), true);
    }
  }
  for (const host of ['declaration', 'assignment']) {
    check(`array mirror ${ host }`, families.get('array-property-order').get(`array-mirror-neighbour-${ host }-true`), true);
  }
  check('computed target beside a sibling', families.get('sole-chain-computed-targets').get('beside-a-sibling'), true);
  for (const [name, [size, stripped]] of Object.entries(matrices)) {
    const family = families.get(name);
    check(`${ name } row count`, family.size, size);
    check(`${ name } requested strip count`, family.values().filter(Boolean).toArray().length, stripped);
  }
  // Host-local counts pin the larger matrix without copying its admission predicate.
  for (const [host, [size, stripped]] of Object.entries({
    const: [92, 78],
    let: [89, 72],
    var: [91, 72],
    assign: [97, 81],
    assignValue: [91, 91],
    assignBodyless: [89, 78],
    assignSeq: [89, 80],
    wrapMulti: [89, 71],
    wrapSoleDecl: [91, 64],
    wrapMultiDecl: [88, 58],
    forOfConst: [98, 70],
    forOfAssign: [92, 65],
    paramDefault: [97, 67],
    paramArg: [95, 62],
    arrowDefault: [89, 57],
    exportConst: [92, 74],
    exportLet: [88, 75],
    exportVar: [89, 77],
    exportMulti: [92, 79],
  })) {
    const cells = [...families.get('destructure-matrix')].filter(([cell]) => cell.startsWith(`${ host }/`));
    check(`${ host } matrix size`, cells.length, size);
    check(`${ host } matrix strip count`, cells.filter(([, strip]) => strip).length, stripped);
  }
  for (const host of ['unbraced-var', 'loop-head']) {
    check(`${ host } host claim order`, families.get('nested-leaf-source-order').get(`${ host }/host-claim-ahead`), false);
    check(`${ host } host claim injection`, families.get('nested-leaf-claim-read').get(host), true);
  }
  finish();
}
