// The coarse mutation gate closes alias chains by NAME: a function whose local is spelled like the
// next function's parameter chains the two, so N such functions make one chain N names long. The
// closure is counted in global-object probes instead of timed - one per name a closure takes in - and
// a walk that rebuilt and rescanned the chain below every hop grows with the cube of the chain
import { createChecker } from './harness.mjs';
import { collectFileCensus, POSSIBLE_GLOBAL_OBJECTS } from '../../packages/core-js-polyfill-provider/helpers/ast-patterns.js';
import { escapedCtorReferencesReducer, mutationShapesReducer } from '../../packages/core-js-polyfill-provider/detect-usage/mutations.js';

const { check, checkTruthy, finish, runBoth } = createChecker('mutation-gate-complexity');

const counts = new Map();
for (const [shape, hop] of [
  ['plain alias', k => `n${ k }`],
  ['member alias', k => `n${ k }.x`],
]) for (const size of [16, 32, 64]) {
  const functions = Array.from({ length: size }, (unused, k) => `function f${ k }(n${ k }) { const n${ k + 1 } = ${ hop(k) }; n${ k + 1 }.k${ k } = Map; return n${ k + 1 }; }`);
  runBoth(`${ shape } chain/${ size }`, functions.join('\n'), (parser, program, label) => {
    let probes = 0;
    POSSIBLE_GLOBAL_OBJECTS.has = function (value) {
      probes++;
      return Set.prototype.has.call(this, value);
    };
    try {
      collectFileCensus(program.node, [mutationShapesReducer()]);
    } finally {
      delete POSSIBLE_GLOBAL_OBJECTS.has;
    }
    // every write's receiver closes over the chain below it: a gate that stopped walking is fast for free
    checkTruthy(`${ label }: ${ probes } probes read the chain`, probes >= size);
    counts.set(`${ parser.name }/${ shape }/${ size }`, probes);
  });
}
// doubling the chain at most quadruples the probes: each write takes in every name below it once
for (const series of new Set(counts.keys().map(key => key.slice(0, key.lastIndexOf('/'))))) {
  for (const [small, large] of [[16, 32], [32, 64]]) {
    const ratio = counts.get(`${ series }/${ large }`) / counts.get(`${ series }/${ small }`);
    checkTruthy(`${ series }: ${ small } -> ${ large } functions grows the probes ${ ratio.toFixed(1) }x, at most 5x`, ratio <= 5);
  }
}
// The same imported method has one possible installation per call, however many times the body writes it.
const calls = 16;
runBoth('repeated writes to one imported static', `
  import M from '@core-js/pure/actual/map/constructor';
  function put(x) { ${ 'x.groupBy = () => 81;'.repeat(16) } }
  ${ 'put(M);'.repeat(calls) }
`, (parser, program, label) => {
  const { containerSlotIndex } = collectFileCensus(program.node, [escapedCtorReferencesReducer(), mutationShapesReducer()]);
  const sites = containerSlotIndex.importedWrites.get('groupBy').get('@core-js/pure/actual/map/constructor');
  check(`${ label }/call sites`, sites.length, calls);
  check(`${ label }/distinct calls`, new Set(sites).size, calls);
});

// A call to an exported writer only needs its enclosing guards when an argument can be a static owner.
for (const [argument, guard, written] of [['state', '', false], ['Map', '', true], ['Map', 'if (false)', false]]) {
  const source = `export function write(target) { target.from = custom; } const state = {}; ${ guard } write(${ argument });`;
  runBoth(`exported writer/${ argument }/${ guard }`, source, (parser, program, label) => {
    const statement = program.node.body.at(-1);
    const { set } = Map.prototype;
    let indexed = false;
    try {
      // eslint-disable-next-line no-extend-native -- Detect construction of a source path for the call statement.
      Map.prototype.set = function (node, path) {
        if (node === statement && path?.node === node && path.parentPath) indexed = true;
        return set.call(this, node, path);
      };
      const { mutationRoots } = collectFileCensus(program.node, [mutationShapesReducer(null, true), escapedCtorReferencesReducer()]);
      check(`${ label }/Map write`, mutationRoots.names.has('Map'), written);
    } finally {
      // eslint-disable-next-line no-extend-native -- Restore the original method.
      Map.prototype.set = set;
    }
    if (argument === 'state') check(`${ label }/indexed call without a static owner`, indexed, false);
  });
}

// Borrow-receiver bucket memoization along alias chains must scale linearly rather than re-checking every borrow per alias.
const borrowProbes = new Map();
for (const size of [8, 16, 32]) {
  const aliases = Array.from({ length: size }, (unused, k) => `const s${ k + 1 } = s${ k };`).join('\n');
  const borrows = Array.from({ length: size }, () => `fn.call(s${ size }, Array);`).join('\n');
  const methodCalls = Array.from({ length: size + 1 }, (unused, k) => `s${ k }.m(Array);`).join('\n');
  const source = `export function f() { const s0 = { m(x) { x.from = 1; } }; ${ aliases } const fn = s${ size }.m; ${ borrows } ${ methodCalls } }`;
  runBoth(`borrow alias chain/${ size }`, source, (parser, program, label) => {
    const borrowArgs = new Set();
    for (const stmt of program.node.body[0].declaration.body.body) {
      if (stmt.type !== 'ExpressionStatement' || stmt.expression.type !== 'CallExpression') continue;
      const [arg] = stmt.expression.arguments;
      if (arg?.type === 'Identifier' && arg.name === `s${ size }`) borrowArgs.add(arg);
    }
    const original = WeakMap.prototype.get;
    let probes = 0;
    try {
      // eslint-disable-next-line no-extend-native -- Count synchronous borrow lookups on receiver nodes; restore in finally.
      WeakMap.prototype.get = function (key) {
        if (borrowArgs.has(key)) probes++;
        return original.call(this, key);
      };
      collectFileCensus(program.node, [escapedCtorReferencesReducer({ preserveRealmReads: true }), mutationShapesReducer(null, true)]);
    } finally {
      // eslint-disable-next-line no-extend-native -- Restore the exact original lookup.
      WeakMap.prototype.get = original;
    }
    checkTruthy(`${ label }: ${ probes } probes evaluated borrows`, probes >= size);
    borrowProbes.set(`${ parser.name }/${ size }`, probes);
  });
}
for (const parserName of ['babel', 'oxc']) {
  for (const [small, large] of [[8, 16], [16, 32]]) {
    const ratio = borrowProbes.get(`${ parserName }/${ large }`) / borrowProbes.get(`${ parserName }/${ small }`);
    checkTruthy(`${ parserName }/borrow alias chain ${ small } -> ${ large } scales ${ ratio.toFixed(1) }x, at most 2.5x`, ratio <= 2.5);
  }
}
finish();
