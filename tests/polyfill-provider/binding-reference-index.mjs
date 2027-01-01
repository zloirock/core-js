// A binding reference query resolves only its spelling, without confusing namesakes.
// The full closure index completes the same census, and reset renews its scope context.
import { adapters, createChecker } from './harness.mjs';
import { createBindingAnalysis } from '../../packages/core-js-polyfill-provider/resolve-node-type/binding-analysis.js';
import { collectFileCensus } from '../../packages/core-js-polyfill-provider/helpers/ast-patterns.js';
import { escapedCtorReferencesReducer } from '../../packages/core-js-polyfill-provider/detect-usage/mutations.js';

const { check, checkDeep, checkTruthy, finish } = createChecker('binding-reference-index');

function analysisFor(program, extra = {}) {
  const lookups = new Map();
  const analysis = createBindingAnalysis({
    KNOWN_STATIC_METHOD_RETURN_TYPES: {},
    getScopeBinding({ scope, name }) {
      lookups.set(name, (lookups.get(name) ?? 0) + 1);
      return scope.getBinding(name);
    },
    memoize(cache, key, build) {
      if (!cache.has(key)) cache.set(key, build());
      return cache.get(key);
    },
    findProgramPath() { return program; },
    ...extra,
  });
  return { analysis, lookups };
}

for (const parser of adapters) for (const size of [32, 128]) {
  const source = `function read(value = []) { return value; } read();
    ${ Array.from({ length: size }, (_, index) => `const noise${ index } = ${ index }; void noise${ index };`).join('\n') }`;
  const program = parser.parseAndScope(source);
  const { analysis, lookups } = analysisFor(program);
  const binding = program.scope.getBinding('read');
  const partial = analysis.buildProgramIndex(program, 'read');
  check(`${ parser.name }/${ size }/reference count`, partial.identifierByBinding.get(binding)?.length, 1);
  checkDeep(`${ parser.name }/${ size }/only the requested spelling is resolved`, [...lookups], [['read', 1]]);
  check(`${ parser.name }/${ size }/same index reused`, analysis.buildProgramIndex(program, 'read'), partial);
  check(`${ parser.name }/${ size }/repeated query does no work`, lookups.get('read'), 1);
  analysis.buildProgramIndex(program, 'absent');
  check(`${ parser.name }/${ size }/absent spelling does no work`, lookups.has('absent'), false);
  const complete = analysis.buildProgramIndex(program);
  check(`${ parser.name }/${ size }/full query completes the same index`, complete, partial);
  check(`${ parser.name }/${ size }/full query keeps the first answer`, lookups.get('read'), 1);
  check(`${ parser.name }/${ size }/counter control: full query resolves other names`, lookups.get(`noise${ size - 1 }`), 1);
  check(`${ parser.name }/${ size }/full reference count`, complete.identifierByBinding.size, size + 2);
  const resolved = lookups.entries().toArray();
  analysis.buildProgramIndex(program);
  checkDeep(`${ parser.name }/${ size }/completed query does no work`, lookups.entries().toArray(), resolved);
  analysis.reset({ currentTreeReferences: true });
  lookups.clear();
  check(`${ parser.name }/${ size }/reference consumer finds the call`, analysis.collectBindingReferences(binding, program)?.length, 1);
  checkDeep(`${ parser.name }/${ size }/reference consumer keeps the query narrow`, [...lookups], [['read', 1]]);
}

// Both query orders cover the same bindings, including references under TS and JSX wrappers.
for (const parser of adapters) for (const order of [['first', null], [null, 'first']]) {
  const program = parser.parseAndScope('const first = []; const Second = () => null; void (first as unknown); void <Second />;', 'module', ['jsx']);
  const { analysis } = analysisFor(program);
  for (const name of order) analysis.buildProgramIndex(program, name);
  const complete = analysis.buildProgramIndex(program);
  for (const name of ['first', 'Second']) {
    const binding = program.scope.getBinding(name);
    check(`${ parser.name }/${ order.join('/') }/${ name }/wrapped reference`, complete.identifierByBinding.get(binding)?.length, 1);
    check(`${ parser.name }/${ order.join('/') }/${ name }/declaration lookup`, complete.bindingByDeclaration.get(binding.path.node)?.get(name), binding);
  }
}

for (const parser of adapters) {
  const source = 'const item = []; void item; { const item = "x"; void item; }';
  const program = parser.parseAndScope(source);
  const { analysis } = analysisFor(program);
  const index = analysis.buildProgramIndex(program, 'item');
  check(`${ parser.name }/namesakes stay separate`, index.identifierByBinding.size, 2);
  checkDeep(`${ parser.name }/each namesake has its own read`, index.identifierByBinding.values().map(paths => paths.length).toArray(), [1, 1]);
  const declarations = index.identifierByBinding.keys().map(binding => binding.path.node);
  check(`${ parser.name }/declaration identities stay separate`, new Set(declarations).size, 2);
  for (const [binding, paths] of index.identifierByBinding) {
    check(`${ parser.name }/reference resolves to its own binding`, paths[0].scope.getBinding('item'), binding);
    check(`${ parser.name }/equivalent view lookup`, index.bindingByDeclaration.get(binding.path.node)?.get('item'), binding);
  }
}

// A fresh scope context over the same source nodes must not reuse an earlier reference set.
for (const parser of adapters) {
  const program = parser.parseAndScope('const first = []; const second = []; void first; void second;');
  const { analysis, lookups } = analysisFor(program);
  const first = program.scope.getBinding('first');
  const initial = analysis.buildProgramIndex(program, 'first');
  check(`${ parser.name }/initial source reference`, initial.identifierByBinding.get(first)?.length, 1);
  const use = parser.pickPath(program, 'Identifier', path => path.node.name === 'second' && path.parent.type === 'UnaryExpression');
  use.node.name = 'first';
  program.scope.crawl();
  analysis.reset({ currentTreeReferences: true });
  const rebuilt = analysis.buildProgramIndex(program, 'first');
  checkTruthy(`${ parser.name }/reset replaces the index`, rebuilt !== initial);
  check(`${ parser.name }/reset resolves both live references`, rebuilt.identifierByBinding.get(program.scope.getBinding('first'))?.length, 2);
  checkTruthy(`${ parser.name }/reset repeats required scope work`, lookups.get('first') > 1);
}

// Lazy census-backed ESTree reference lookup matches the full census on plain JS (including
// parenthesized writes, static blocks and export specifiers) and falls back on TS/JSX or reset.
{
  const estree = adapters.find(each => each.name !== 'babel');
  const plain = 'const p = ["a", "b"]; (p)[0] = [1]; class C { static { void p; } } export { p };';
  const program = estree.parseAndScope(plain);
  const { referenceNodesByName } = collectFileCensus(program.node, [
    escapedCtorReferencesReducer({ collectReferenceNodes: true, publishBindingFacts: false }),
  ], { isolated: true });
  checkTruthy('estree/census reference table built for plain JS', Array.isArray(referenceNodesByName?.p));
  let censusMapCalls = 0;
  const { analysis: lazy } = analysisFor(program, {
    getCensusReferenceNodes() {
      censusMapCalls++;
      return referenceNodesByName;
    },
  });
  const { analysis: full } = analysisFor(program);
  const binding = program.scope.getBinding('p');
  const lazyRefs = lazy.collectBindingReferences(binding, program);
  const fullRefs = full.collectBindingReferences(binding, program);
  checkTruthy('estree/lazy census map consulted', censusMapCalls > 0);
  checkDeep(
    'estree/lazy census references match full index',
    lazyRefs.map(p => p.node.start).sort((a, b) => a - b),
    fullRefs.map(p => p.node.start).sort((a, b) => a - b),
  );
  lazy.reset({ currentTreeReferences: true });
  full.reset({ currentTreeReferences: true });
  const beforeResetCall = censusMapCalls;
  checkDeep(
    'estree/currentTreeReferences bypasses lazy census map',
    lazy.collectBindingReferences(binding, program).map(p => p.node.start),
    full.collectBindingReferences(binding, program).map(p => p.node.start),
  );
  check('estree/currentTreeReferences does not read census map', censusMapCalls, beforeResetCall);
  const tsProg = estree.parseAndScope('const p: unknown[] = ["a"]; void (p as unknown); export { p };');
  const tsCensus = collectFileCensus(tsProg.node, [
    escapedCtorReferencesReducer({ collectReferenceNodes: true, publishBindingFacts: false }),
  ], { isolated: true });
  check('estree/TS disables lazy census reference map', tsCensus.referenceNodesByName, null);

  // Lazy census lookup uses the per-name table up to 64 nodes and falls back to the full index
  // at 65+ nodes without reading `rawNodes` elements, keeping exact reference parity.
  for (const totalNodes of [64, 65]) {
    const uses = Array.from({ length: totalNodes }, () => 'void x;').join(' ');
    const boundaryProg = estree.parseAndScope(`const x = [1]; ${ uses }`);
    const { referenceNodesByName: table } = collectFileCensus(boundaryProg.node, [
      escapedCtorReferencesReducer({ collectReferenceNodes: true, publishBindingFacts: false }),
    ], { isolated: true });
    const raw = table?.x;
    check(`estree/boundary-${ totalNodes }/raw-count`, raw?.length, totalNodes);
    const [firstNode] = raw;
    let elemReads = 0;
    Object.defineProperty(raw, 0, {
      configurable: true,
      enumerable: true,
      get() {
        elemReads++;
        return firstNode;
      },
    });
    const { analysis: lazyBoundary } = analysisFor(boundaryProg, {
      getCensusReferenceNodes: () => table,
    });
    const { analysis: fullBoundary } = analysisFor(boundaryProg);
    const xBinding = boundaryProg.scope.getBinding('x');
    const gotLazy = lazyBoundary.collectBindingReferences(xBinding, boundaryProg).map(p => p.node.start).sort((a, b) => a - b);
    const gotFull = fullBoundary.collectBindingReferences(xBinding, boundaryProg).map(p => p.node.start).sort((a, b) => a - b);
    checkDeep(`estree/boundary-${ totalNodes }/refs-match`, gotLazy, gotFull);
    check(`estree/boundary-${ totalNodes }/elem-reads`, elemReads > 0, totalNodes <= 64);
  }
}

finish();
