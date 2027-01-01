// Cross-parser tests for `detect-usage` helpers. Each helper accepts raw AST nodes
// + a minimal `adapter` contract (`getStringValue`, `hasBinding`); both parsers must
// produce identical results because the plugin-side adapters consume the same helpers
import {
  getEntrySource,
  mayBeEntryStatement,
  scanExistingCoreJSImports,
} from '../../packages/core-js-polyfill-provider/detect-usage/entries.js';
import {
  isKnownGlobalName,
  isSourcedSymbolIteratorMeta,
  KNOWN_FUNCTION_GLOBALS,
  KNOWN_NAMESPACE_GLOBALS,
  staticReceiverHint,
  SYMBOL_STATIC_KEYS,
} from '../../packages/core-js-polyfill-provider/detect-usage/globals.js';
import {
  asSymbolRef,
  bindingSymbolKey,
  callYieldedLiteral,
  computedKeyWellKnownSymbolName,
  chainReadsThroughSeal,
  descendToChainRoot,
  foldableRealmHop,
  globalProxyMemberName,
  isKnownStaticGlobal,
  isStaticPlacement,
  inlineCallHasObservableEffects,
  keySideEffectsOnly,
  mutationGuardKeepingHop,
  moduleDefaultSource,
  ownChainOptionalCount,
  proxyGlobalMemberCtorPureSwap,
  PROXY_HOP_VALUE_CARRIERS,
  probeRenderedReceiver,
  receiverSideEffectsOnly,
  resolveKey,
  resolveStringKey,
  resolveObjectName,
  returnedReceiverHasEffects,
  unwrapParensCollectingEffects,
} from '../../packages/core-js-polyfill-provider/detect-usage/resolve.js';
import {
  computedPropKeyHostsMachinery,
  landRunOnDeepestBackedSpan,
  planClaimlessCallRootedNav,
  proxyRunLandingPure,
  resolveSymbolIteratorEntry,
  tagSymbolSourcedMeta,
} from '../../packages/core-js-polyfill-provider/detect-usage/members.js';
import {
  aliasWriteCtorNames,
  buildDestructuringInitMeta,
  buildDestructureLeafMeta,
  collectDestructureUnionCandidates,
  prepareDestructureUnion,
  destructureAssignmentValueIsCaptured,
  destructurePatternHostPath,
  destructurePropLeafMeta,
  attachMemberUnionExtras,
  collectMemberUnionCandidates,
  flattenFallbackBranches,
  isConstantLiteralReceiver,
  isReReferenceableReceiver,
  isSeFreeBranchingReceiver,
  isSeFreeMemberReceiver,
  resolvePositionalElementSlot,
  staticContainerReceiverName,
  walkStaticReceiverChain,
} from '../../packages/core-js-polyfill-provider/detect-usage/destructure.js';
import { createClassHelpers, ctorAliasShapesReducer } from '../../packages/core-js-polyfill-provider/helpers/class-walk.js';
import { hopNamesMissingAbleCtor, peelArrayWrapperPair } from '../../packages/core-js-polyfill-provider/detect-usage/destructure-plan.js';
import {
  checkTypeAnnotations,
  mutatedStaticLandingVerdict,
  annotationNameIsGlobal,
  typeOnlyImportShadows,
  walkTypeAnnotationGlobals,
  isPolyfillableOptional,
} from '../../packages/core-js-polyfill-provider/detect-usage/annotations.js';
import {
  bareAssignmentPatternLeafPath,
  patternSlotCertainDefault,
  bindingInvisibleFromUseRegion,
  BRACE_STATEMENT_HOST_TYPES,
  catchPropRewriteObservable,
  findVarOwnerDeclaring,
  hoistedDeclarationInScope,
  synthHoistedBinding,
  isForXWriteTarget,
  LET_SCOPE_HOST_TYPES,
  nestedTSRuntimeDeclarationsReducer,
  noReassignmentReachesUsage,
  reassignmentDominatesUsage,
  RUNTIME_BLOCK_TYPES,
  SOURCE_ORDER_STATEMENT_HOST_TYPES,
  STATEMENT_LIST_HOST_TYPES,
  TS_EXPR_WRAPPERS,
  collectFileCensus,
  nodePositionKey,
  reachingReassignmentValueNode,
  reassignmentValueEnumeration,
  varInitDominatesUsage,
  wrapScopeBindingLookup,
  bindsModuleDefault,
  isTransparentWrapper,
  unwrapTransparentSeq,
  unwrapRuntimeExpr,
  isTypeAnnotationNodeType,
  callPairing,
  isApplyForwarderFunction,
  destructureReceiverNode,
  resolveFallbackReceiver,
  resolveCallArgument,
  resolveCallArgumentCoords,
  argumentOverridesSlot,
  effectiveArgsLength,
} from '../../packages/core-js-polyfill-provider/helpers/ast-patterns.js';
import {
  escapedCtorReferencesReducer,
  createDetectionAdapter,
  mutationShapesReducer,
} from '../../packages/core-js-polyfill-provider/detect-usage/mutations.js';
import { createUsageHandlerCore } from '../../packages/core-js-polyfill-provider/detect-usage/visitors.js';
import { collectPrePassSites as collectBabelPrePassSites, createBabelAdapter } from '../../packages/core-js-babel-plugin/internals/detect-usage.js';
import { collectPrePassSites, createEstreeAdapter } from '../../packages/core-js-unplugin/internals/detect-usage.js';
import { parse as babelParse } from '@babel/parser';
import * as babelTypes from '@babel/types';
import { types as estreeTypes } from '../../packages/core-js-unplugin/internals/estree-compat.js';
import { adapters, createChecker, expectError, findTypeNode } from './harness.mjs';

const { check, checkDeep, checkTruthy, finish, runBoth } = createChecker('detect-usage');

// collect the globals a type annotation surfaces, reaching the TS node by raw-AST descent so the
// oxc leg actually runs: estree-toolkit does not visit TS type-annotation nodes, so the old
// `pickPath('TS...') ?? return` made the oxc leg a silent no-op. a missing node throws (loud fail
// via runBoth's catch), never a vacuous skip
function annotationGlobals(prog, type) {
  const node = findTypeNode(prog.node ?? prog, type);
  if (!node) throw new Error(`no ${ type } node found`);
  const found = [];
  walkTypeAnnotationGlobals(node, name => found.push(name), annotationWalkCtx(prog));
  return found;
}

// the walk resolves a qualified chain's ROOT through the adapter (a proxy-global NAME is only the
// realm when nothing local shadows it), so the harness supplies the same two lookups the plugins'
// adapters do. a raw-AST caller (the Flow leg) passes no scope and every name reads as unbound
const annotationWalkAdapter = {
  hasBinding({ scope, name }) { return !!scope?.getBinding?.(name); },
  getBinding({ scope, name }) { return scope?.getBinding?.(name) ?? null; },
};
function annotationWalkCtx(prog) {
  return { scope: prog?.scope ?? null, adapter: annotationWalkAdapter, path: prog?.scope ? prog : null };
}

// minimal adapter contract for entries helpers - both parsers store the literal value
// on `node.value` (babel's StringLiteral, oxc's Literal both work)
const minimalAdapter = {
  isStringLiteral(node) {
    return node?.type === 'StringLiteral'
      || node?.type === 'Literal' && typeof node.value === 'string';
  },
  getStringValue(node) {
    return this.isStringLiteral(node) ? node.value : null;
  },
  hasBinding({ scope, name }) {
    return !!scope?.getBinding?.(name);
  },
};

// --- KNOWN_FUNCTION_GLOBALS / KNOWN_NAMESPACE_GLOBALS / isKnownGlobalName ---

check('KNOWN_FUNCTION_GLOBALS is a Set', KNOWN_FUNCTION_GLOBALS instanceof Set, true);
check('KNOWN_NAMESPACE_GLOBALS is a Set', KNOWN_NAMESPACE_GLOBALS instanceof Set, true);
check('isKnownGlobalName/Promise', isKnownGlobalName('Promise'), true);
check('isKnownGlobalName/Symbol', isKnownGlobalName('Symbol'), true);
check('isKnownGlobalName/Math', isKnownGlobalName('Math'), true);
check('isKnownGlobalName/proxy', isKnownGlobalName('globalThis'), true);
check('isKnownGlobalName/injectable timer', isKnownGlobalName('setImmediate'), true);
check('isKnownGlobalName/notAGlobal', isKnownGlobalName('notAGlobal_xyz'), false);
// the injectable-globals catalogue is keyed off built-in-definitions, so newer constructor
// globals (Iterator / AsyncIterator) are recognized too - not just the legacy hardcoded sets
check('isKnownGlobalName/Iterator', isKnownGlobalName('Iterator'), true);
check('isKnownGlobalName/AsyncIterator', isKnownGlobalName('AsyncIterator'), true);

// Ordinary identifiers cannot request a global polyfill, but their stored-realm hook must
// still run: an alias need not spell a known global. Real globals retain the shadow check,
// including injectable names outside the return-type catalogue. The two ordinary names are
// intentionally unbound here: their rejection must not depend on a successful scope lookup.
for (const method of ['usage-global', 'usage-pure']) {
  runBoth(
    `global visitor/name screening/${ method }`,
    'ordinary; realmAlias; Map; Iterator; AsyncIterator; structuredClone; function f(Map) { Map; }',
    (adapter, prog, lbl) => {
      const queried = [];
      const hooked = [];
      const emitted = [];
      const core = createUsageHandlerCore({
        method,
        adapter: {
          hasBinding({ scope, name }) {
            queried.push(name);
            return !!scope.getBinding(name);
          },
        },
        suppressKeptNavRoot(path) {
          hooked.push(path.node.name);
          return path.node.name === 'realmAlias';
        },
        onUsage(meta) { emitted.push(meta.name); },
      });
      for (const statement of adapter.collectPaths(prog, 'ExpressionStatement')) {
        core.emitGlobalUsage(statement.get('expression'));
      }
      checkDeep(`${ lbl } globals and shadow`, emitted, ['Map', 'Iterator', 'AsyncIterator', 'structuredClone']);
      checkDeep(`${ lbl } unknown names need no scope query`, queried, ['Map', 'Iterator', 'AsyncIterator', 'structuredClone', 'Map']);
      checkDeep(
        `${ lbl } alias hook precedes screening`,
        hooked,
        ['ordinary', 'realmAlias', 'Map', 'Iterator', 'AsyncIterator', 'structuredClone', 'Map'],
      );
    },
  );
  runBoth(`member visitor/user properties/${ method }`, `
    function read(point) { this.instanceSlot; point.argumentSlot; return () => this.values; }
    class Points extends Array {
      fieldSlot = 0;
      static dataSlot = 1;
      static blockSlot = 2;
      static defaultSlot = 3;
      static staticSlot = 4;
      field = () => this.fieldSlot;
      static data = this.dataSlot;
      static { this.blockSlot; }
      static read(point = this.defaultSlot) { return this.staticSlot; }
      static #method = (function () { return () => this.functionSlot; }) as () => unknown;
      static nested() { return function () { return this.localSlot; }; }
    }
    const heldPoint = new Points();
    heldPoint.fieldSlot;
    this.realmSlot;
  `, (parser, program, label) => {
    const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method });
    const { getBinding } = adapter;
    let pointLookups = 0;
    let heldLookups = 0;
    adapter.getBinding = query => {
      if (query.name === 'point') pointLookups++;
      else if (query.name === 'heldPoint') heldLookups++;
      return getBinding(query);
    };
    const emitted = [];
    const core = createUsageHandlerCore({ method, adapter, onUsage(meta) { emitted.push(meta.key); } });
    const members = parser.collectPaths(program, 'MemberExpression');
    for (const member of members) core.emitMemberUsage(member);
    checkDeep(`${ label } receiver and key`, emitted, ['values', 'dataSlot', 'blockSlot', 'defaultSlot', 'staticSlot', 'functionSlot', 'realmSlot']);
    check(`${ label } one binding lookup for the ordinary parameter`, pointLookups, 1);
    check(`${ label } one lookup for the constructed receiver`, heldLookups, 1);
    const [parameter] = program.node.body[0].params;
    adapter.parameterStaticSources.set(parameter, 'Map');
    core.emitMemberUsage(members.find(path => path.node.property.name === 'argumentSlot'));
    check(`${ label } constructor parameter keeps its fallback`, emitted.at(-1), 'argumentSlot');
  });
}

// --- staticReceiverHint (instance-method-on-static gate) ---
// constructors -> 'function': lets the resolver bail Array.prototype methods read off the
// constructor (`Array.concat`) while resolving genuine Function.prototype methods (`Array.name`)
check('staticReceiverHint/constructor', staticReceiverHint('static', 'Array'), 'function');
check('staticReceiverHint/constructor Map', staticReceiverHint('static', 'Map'), 'function');
for (const name of ['Iterator', 'AsyncIterator']) {
  check(`staticReceiverHint/abstract constructor ${ name }`, staticReceiverHint('static', name), 'function');
}
// namespaces / proxy globals -> 'object'
check('staticReceiverHint/namespace', staticReceiverHint('static', 'Math'), 'object');
check('staticReceiverHint/proxy-global', staticReceiverHint('static', 'globalThis'), 'object');
// non-static placement carries no hint - prototype dispatch narrows by the real receiver type
check('staticReceiverHint/prototype placement', staticReceiverHint('prototype', 'Array'), null);
// value globals are not in the catalogues -> null, so `NaN.toFixed` keeps the default fold
check('staticReceiverHint/value global', staticReceiverHint('static', 'NaN'), null);
check('staticReceiverHint/unknown name', staticReceiverHint('static', 'notAGlobal_xyz'), null);
check('staticReceiverHint/missing object', staticReceiverHint('static', null), null);

// --- getEntrySource ---

// `mayBeEntryStatement` is the ONE definition of the accepted-statement set, and a caller that
// pre-filters a body walk asks it instead of re-listing the types. the coupling that makes that
// safe is asserted here: whatever the predicate rejects, the resolver rejects too - so a new
// accepting arm added without widening the set fails closed in ONE place instead of reaching
// one emitter's detector and not the other's
runBoth(
  'mayBeEntryStatement/rejected types resolve to null',
  'label: 0;\nclass C {}\nfunction f() {}\nlet v = require("core-js");\nexport const e = 1;',
  (adapter, prog, lbl) => {
    for (const type of ['LabeledStatement', 'ClassDeclaration', 'FunctionDeclaration', 'VariableDeclaration', 'ExportNamedDeclaration']) {
      const path = adapter.pickPath(prog, type);
      checkTruthy(`${ lbl } ${ type } found`, path);
      check(`${ lbl } ${ type } predicate`, mayBeEntryStatement(path.node), false);
      check(`${ lbl } ${ type } resolver`, getEntrySource(path.node, minimalAdapter, null), null);
    }
    // and the two accepted types are exactly the ones the predicate admits
    check(`${ lbl } accepted set`, ['ImportDeclaration', 'ExpressionStatement'].every(type => mayBeEntryStatement({ type })), true);
    check(`${ lbl } nullish node`, mayBeEntryStatement(null), false);
  },
);

// TS `import X = require('core-js/...')` binds a value like `import X from` and `const X = require()`
// do - a binding import, never a side-effect entry: neither the predicate nor the resolver admits it
runBoth('mayBeEntryStatement/TS import-equals is a binding import, not an entry', 'x;', (adapter, prog, lbl) => {
  const [decl] = adapter.parseAndScope('import X = require("core-js/actual/array/at");', 'module', ['typescript']).node.body;
  check(`${ lbl } predicate`, mayBeEntryStatement(decl), false);
  check(`${ lbl } resolver`, getEntrySource(decl, minimalAdapter, null), null);
});

// bare side-effect import: `import 'core-js'`
runBoth('getEntrySource/bare ImportDeclaration', 'import "core-js";', (adapter, prog, lbl) => {
  const path = adapter.pickPath(prog, 'ImportDeclaration');
  check(lbl, getEntrySource(path.node, minimalAdapter, null), 'core-js');
});

// ImportDeclaration with named specifiers is NOT an entry (entry == side-effect import)
runBoth('getEntrySource/ImportDeclaration with specifiers returns null', 'import x from "core-js";', (adapter, prog, lbl) => {
  const path = adapter.pickPath(prog, 'ImportDeclaration');
  check(lbl, getEntrySource(path.node, minimalAdapter, null), null);
});

// require call: `require('core-js/actual/promise')`
runBoth('getEntrySource/require call', 'require("core-js/actual/promise");', (adapter, prog, lbl) => {
  const path = adapter.pickPath(prog, 'ExpressionStatement');
  check(lbl, getEntrySource(path.node, minimalAdapter, null), 'core-js/actual/promise');
});

// shadowed require should return null when scope binding exists
runBoth('getEntrySource/shadowed require returns null', 'function f(require) { require("core-js"); }', (adapter, prog, lbl) => {
  // pick the inner ExpressionStatement (require call inside function)
  const path = adapter.pickPath(prog, 'ExpressionStatement');
  // use the function scope's view - call expression's containing scope sees the param
  const callScope = path.scope ?? null;
  check(lbl, getEntrySource(path.node, minimalAdapter, callScope), null);
});

// template literal source: `require(`core-js/actual/promise`)` (single-quasi)
runBoth('getEntrySource/template literal source', 'require(`core-js/actual/promise`);', (adapter, prog, lbl) => {
  const path = adapter.pickPath(prog, 'ExpressionStatement');
  check(lbl, getEntrySource(path.node, minimalAdapter, null), 'core-js/actual/promise');
});

// top-level await: `await import('core-js')`
runBoth('getEntrySource/await import', 'await import("core-js");', (adapter, prog, lbl) => {
  const path = adapter.pickPath(prog, 'ExpressionStatement');
  check(lbl, getEntrySource(path.node, minimalAdapter, null), 'core-js');
});

// bare dynamic import (not awaited) returns null - intentionally ignored
runBoth('getEntrySource/bare dynamic import returns null', 'import("core-js");', (adapter, prog, lbl) => {
  const path = adapter.pickPath(prog, 'ExpressionStatement');
  check(lbl, getEntrySource(path.node, minimalAdapter, null), null);
});

// --- scanExistingCoreJSImports ---

// scans the program body for existing `core-js/modules/...` and `core-js-pure/...` imports
runBoth('scanExistingCoreJSImports/finds global module import', 'import "core-js/modules/es.array.at"; const x = 1;', (adapter, prog, lbl) => {
  const globals = [];
  scanExistingCoreJSImports(prog.node, {
    packages: ['core-js'],
    pkg: 'core-js',
    mode: 'usage-global',
    adapter: minimalAdapter,
    onGlobalImport: name => globals.push(name),
  });
  checkDeep(lbl, globals, ['es.array.at']);
});

// `mode` is the entry namespace (`actual` / `stable` / `es` / `full` / `proposals`),
// not the method name. `core-js-pure/actual/promise` matches mode=`actual`
runBoth('scanExistingCoreJSImports/finds pure import (named binding)', 'import promise from "core-js-pure/actual/promise"; const x = promise;', (adapter, prog, lbl) => {
  const pures = [];
  scanExistingCoreJSImports(prog.node, {
    packages: ['core-js-pure'],
    pkg: 'core-js-pure',
    mode: 'actual',
    adapter: minimalAdapter,
    onPureImport: (entry, name) => pures.push({ entry, name }),
  });
  checkTruthy(lbl, pures.length === 1 && pures[0].entry === 'promise', `expected entry='promise', got ${ JSON.stringify(pures) }`);
});

// TS `import X = require('<pure>/<mode>/...')` - the require-style pure import tsc/esbuild emit.
// without recognising it, the `phase: 'pre+post'` post re-scan misses it and re-emits a duplicate
runBoth('scanExistingCoreJSImports/finds pure TSImportEquals require', 'import promise = require("core-js-pure/actual/promise"); const x = promise;', (adapter, prog, lbl) => {
  const pures = [];
  scanExistingCoreJSImports(prog.node, {
    packages: ['core-js-pure'],
    pkg: 'core-js-pure',
    mode: 'actual',
    adapter: minimalAdapter,
    onPureImport: (entry, name) => pures.push({ entry, name }),
  });
  checkTruthy(
    lbl,
    pures.length === 1 && pures[0].entry === 'promise' && pures[0].name === 'promise',
    `expected entry='promise' name='promise', got ${ JSON.stringify(pures) }`,
  );
});

// the exported spelling registers the same binding: neither the wrapper nor the modifier changes
// what the name holds
runBoth('scanExistingCoreJSImports/exported pure TSImportEquals require registers', 'export import promise = require("core-js-pure/actual/promise");', (adapter, prog, lbl) => {
  const pures = [];
  scanExistingCoreJSImports(prog.node, {
    packages: ['core-js-pure'],
    pkg: 'core-js-pure',
    mode: 'actual',
    adapter: minimalAdapter,
    onPureImport: (entry, name) => pures.push({ entry, name }),
  });
  checkTruthy(
    lbl,
    pures.length === 1 && pures[0].entry === 'promise' && pures[0].name === 'promise',
    `expected entry='promise' name='promise', got ${ JSON.stringify(pures) }`,
  );
});

// a NON-pure `import X = require('<pkg>/modules/...')` is a binding import like `import X from
// '<pkg>/modules/...'`: not an existing global import to remove and re-emit, so it never reaches
// onGlobalImport and stays where the author wrote it, binding intact
runBoth('scanExistingCoreJSImports/global TSImportEquals require is a binding import', 'import X = require("core-js/modules/es.array.at");', (adapter, prog, lbl) => {
  const globals = [];
  scanExistingCoreJSImports(prog.node, {
    packages: ['core-js'],
    pkg: 'core-js',
    mode: 'usage-global',
    adapter: minimalAdapter,
    onGlobalImport: mod => globals.push(mod),
  });
  check(lbl, globals.length, 0);
});

// no matches: ignores user imports unrelated to core-js
runBoth('scanExistingCoreJSImports/ignores foreign import', 'import "lodash";', (adapter, prog, lbl) => {
  const globals = [];
  const pures = [];
  scanExistingCoreJSImports(prog.node, {
    packages: ['core-js'],
    pkg: 'core-js',
    mode: 'usage-global',
    adapter: minimalAdapter,
    onGlobalImport: name => globals.push(name),
    onPureImport: name => pures.push(name),
  });
  checkTruthy(lbl, globals.length === 0 && pures.length === 0);
});

// matchEntrySubpath must `continue` (not bail) when an earlier package is a path-prefix that fails
// the sub-prefix: `core-js/` matches the source but `extra/...` isn't under `modules/`, so the later
// `core-js/extra` package - which IS a full match - must still be tried (order-independent)
runBoth('scanExistingCoreJSImports/later package matches after prefix-package sub-prefix miss', 'import "core-js/extra/modules/es.array.at";', (adapter, prog, lbl) => {
  const globals = [];
  scanExistingCoreJSImports(prog.node, {
    packages: ['core-js', 'core-js/extra'],
    pkg: 'core-js',
    mode: 'usage-global',
    adapter: minimalAdapter,
    onGlobalImport: name => globals.push(name),
  });
  checkDeep(lbl, globals, ['es.array.at']);
});

// --- unwrapTransparentSeq ---

// oxc emits `ParenthesizedExpression` by default, while babel strips parens unless
// `createParenthesizedExpressions: true` is passed. Cover both unwrapped and parenthesized nodes.
runBoth('unwrapTransparentSeq/Identifier passes through', 'x;', (adapter, prog, lbl) => {
  const path = adapter.pickPath(prog, 'Identifier');
  check(lbl, unwrapTransparentSeq(path.node).type, 'Identifier');
});

for (const [label, node] of [
  ['babel', babelParse('(x);', { sourceType: 'module', createParenthesizedExpressions: true }).program.body[0].expression],
  ['oxc', adapters[1].parseAndScope('(x);').node.body[0].expression],
]) {
  check(`unwrapTransparentSeq/ParenthesizedExpression shape [${ label }]`, node.type, 'ParenthesizedExpression');
  check(`unwrapTransparentSeq/ParenthesizedExpression peeled [${ label }]`, unwrapTransparentSeq(node).type, 'Identifier');
  const effects = [];
  const inner = unwrapParensCollectingEffects(node, effects);
  checkTruthy(`unwrapParensCollectingEffects/ParenthesizedExpression peeled [${ label }]`, inner.type === 'Identifier' && effects.length === 0);
}

// TSAsExpression wrapper - both parsers surface the cast node in the runtime tree, so a missing
// node is a loud failure (via runBoth's catch), never a silent skip
runBoth('unwrapTransparentSeq/TSAsExpression peeled', 'x as number;', (adapter, prog, lbl) => {
  const path = adapter.pickPath(prog, 'TSAsExpression');
  check(lbl, unwrapTransparentSeq(path.node).type, 'Identifier');
});

// TSNonNullExpression wrapper
runBoth('unwrapTransparentSeq/TSNonNullExpression peeled', 'x!;', (adapter, prog, lbl) => {
  const path = adapter.pickPath(prog, 'TSNonNullExpression');
  check(lbl, unwrapTransparentSeq(path.node).type, 'Identifier');
});

// TSSatisfiesExpression wrapper
runBoth('unwrapTransparentSeq/TSSatisfiesExpression peeled', 'x satisfies number;', (adapter, prog, lbl) => {
  const path = adapter.pickPath(prog, 'TSSatisfiesExpression');
  check(lbl, unwrapTransparentSeq(path.node).type, 'Identifier');
});

// --- unwrapParensCollectingEffects ---

// no wrappers: returns same node, no effects collected
runBoth('unwrapParensCollectingEffects/Identifier no effects', 'x;', (adapter, prog, lbl) => {
  const path = adapter.pickPath(prog, 'Identifier');
  const effects = [];
  const inner = unwrapParensCollectingEffects(path.node, effects);
  checkTruthy(lbl, inner.type === 'Identifier' && effects.length === 0);
});

// --- bindsModuleDefault ---

// default specifier: `import X from 'm'`
runBoth('bindsModuleDefault/default specifier', 'import X from "m";', (adapter, prog, lbl) => {
  const spec = adapter.pickPath(prog, 'ImportDefaultSpecifier');
  check(lbl, bindsModuleDefault(spec.node), true);
});

// named-as-default: `import { default as X } from 'm'`
runBoth('bindsModuleDefault/named default alias', 'import { default as X } from "m";', (adapter, prog, lbl) => {
  const spec = adapter.pickPath(prog, 'ImportSpecifier');
  check(lbl, bindsModuleDefault(spec.node), true);
});

// regular named: `import { x } from 'm'` is NOT default
runBoth('bindsModuleDefault/named non-default', 'import { x } from "m";', (adapter, prog, lbl) => {
  const spec = adapter.pickPath(prog, 'ImportSpecifier');
  check(lbl, bindsModuleDefault(spec.node), false);
});

// namespace specifier: `import * as X from 'm'` is NOT default
runBoth('bindsModuleDefault/namespace specifier', 'import * as X from "m";', (adapter, prog, lbl) => {
  const spec = adapter.pickPath(prog, 'ImportNamespaceSpecifier');
  check(lbl, bindsModuleDefault(spec.node), false);
});

// --- isTransparentWrapper ---

runBoth('isTransparentWrapper/TSAsExpression', 'x as number;', (adapter, prog, lbl) => {
  const path = adapter.pickPath(prog, 'TSAsExpression');
  check(lbl, isTransparentWrapper(path.node), true);
});

runBoth('isTransparentWrapper/Identifier (not wrapper)', 'x;', (adapter, prog, lbl) => {
  const path = adapter.pickPath(prog, 'Identifier');
  check(lbl, isTransparentWrapper(path.node), false);
});

// --- PROXY_HOP_VALUE_CARRIERS ---

// both emitters' proxy-hop collapse gates spell no carrier type of their own any more - they ask
// this set and nothing else. a type dropped here turns a value-OBSERVING carrier into a collapse
// boundary, and `{ x } = globalThis.self.Array || Set` stops throwing on a realm without `self`
// exactly where the source does. enumerate the domain member by member: a size check would pass
// any substitution
check('PROXY_HOP_VALUE_CARRIERS/SequenceExpression', PROXY_HOP_VALUE_CARRIERS.has('SequenceExpression'), true);
check('PROXY_HOP_VALUE_CARRIERS/LogicalExpression', PROXY_HOP_VALUE_CARRIERS.has('LogicalExpression'), true);
check('PROXY_HOP_VALUE_CARRIERS/ConditionalExpression', PROXY_HOP_VALUE_CARRIERS.has('ConditionalExpression'), true);
check('PROXY_HOP_VALUE_CARRIERS/ParenthesizedExpression', PROXY_HOP_VALUE_CARRIERS.has('ParenthesizedExpression'), true);
check('PROXY_HOP_VALUE_CARRIERS/ChainExpression', PROXY_HOP_VALUE_CARRIERS.has('ChainExpression'), true);
// the TS / Flow wrappers ride in through the spread, so a cast source stays gated by one list
for (const type of TS_EXPR_WRAPPERS) {
  check(`PROXY_HOP_VALUE_CARRIERS/${ type }`, PROXY_HOP_VALUE_CARRIERS.has(type), true);
}
// a member read is NOT a carrier: the gates test it on its own edge (the read must hang off the
// collapsing chain), and folding it in here would make any enclosing member look transparent
check('PROXY_HOP_VALUE_CARRIERS/MemberExpression', PROXY_HOP_VALUE_CARRIERS.has('MemberExpression'), false);
check('PROXY_HOP_VALUE_CARRIERS/CallExpression', PROXY_HOP_VALUE_CARRIERS.has('CallExpression'), false);

// --- isStaticPlacement ---

// returns the string 'static' for known globals / Capitalised idents, null otherwise -
// boolean coercion would lose the explicit-vs-fallback distinction the caller uses
check('isStaticPlacement/Array (built-in)', isStaticPlacement('Array'), 'static');
check('isStaticPlacement/Object (built-in)', isStaticPlacement('Object'), 'static');
check('isStaticPlacement/Math', isStaticPlacement('Math'), 'static');
check('isStaticPlacement/Promise', isStaticPlacement('Promise'), 'static');
// capitalised but unknown -> still 'static' (fallback heuristic for class-like names)
check('isStaticPlacement/Capitalised unknown', isStaticPlacement('SomeRandomClass_xyz'), 'static');
// lowercase starts -> null (not a static placement)
check('isStaticPlacement/lowercase', isStaticPlacement('someFunction_xyz'), null);
// a FOLDED computed key reaches here as an arbitrary string, and the answer licenses the name to be
// spelled as a bare member tail - so a capitalised NON-identifier is not a placement. `$` and the
// Unicode identifier classes stay accepted: the gate is identifier validity, not an ASCII word test
check('isStaticPlacement/folded well-known symbol', isStaticPlacement('Symbol.iterator'), null);
check('isStaticPlacement/dashed string key', isStaticPlacement('App-Key'), null);
check('isStaticPlacement/dotted string key', isStaticPlacement('A.b'), null);
check('isStaticPlacement/spaced string key', isStaticPlacement('A b'), null);
check('isStaticPlacement/quote in string key', isStaticPlacement("A'b"), null);
check('isStaticPlacement/newline in string key', isStaticPlacement('A\nb'), null);
check('isStaticPlacement/empty string key', isStaticPlacement(''), null);
check('isStaticPlacement/dollar in ident', isStaticPlacement('A$b'), 'static');
check('isStaticPlacement/digits in ident', isStaticPlacement('A1'), 'static');
check('isStaticPlacement/unicode continue', isStaticPlacement('Abé'), 'static');

// --- isKnownStaticGlobal ---

// a KEY read off the realm names a built-in only under a name the realm is known to carry: the
// capitalisation convention above admits any user global, whose slot may be empty
check('isKnownStaticGlobal/constructor', isKnownStaticGlobal('Map'), true);
check('isKnownStaticGlobal/namespace', isKnownStaticGlobal('Math'), true);
check('isKnownStaticGlobal/proxy global', isKnownStaticGlobal('self'), true);
check('isKnownStaticGlobal/capitalised user global', isKnownStaticGlobal('Deno'), false);
check('isKnownStaticGlobal/identifier-valid user key', isKnownStaticGlobal('A$b'), false);
check('isKnownStaticGlobal/lowercase user key', isKnownStaticGlobal('userSlot'), false);
// a known lowercase global function is no static receiver: the placement half still decides
check('isKnownStaticGlobal/lowercase global function', isKnownStaticGlobal('parseInt'), false);
check('isKnownStaticGlobal/non-identifier key', isKnownStaticGlobal('App-Key'), false);

// --- resolveSymbolIteratorEntry ---

// `Symbol.iterator` access via MemberExpression - parent context drives the entry shape.
// `obj[Symbol.iterator]` is a computed member; the helper detects it from the parent
runBoth('resolveSymbolIteratorEntry/computed access', 'obj[Symbol.iterator];', (adapter, prog, lbl) => {
  const member = adapter.pickPath(prog, 'MemberExpression', p => p.node.computed && p.node.property?.object?.name === 'Symbol');
  if (!member) return;
  const inner = member.node.property; // Symbol.iterator member-expr
  // call resolveSymbolIteratorEntry with the inner Symbol.iterator node + its parent
  check(lbl, resolveSymbolIteratorEntry(inner, member.node), 'get-iterator-method');
});
for (const [code, expected] of [
  ['obj[Symbol.iterator]()', 'get-iterator'],
  ['obj[Symbol.iterator](1)', 'get-iterator-method'],
  ['obj[Symbol.iterator]?.()', 'get-iterator-method'],
]) runBoth(`resolveSymbolIteratorEntry/${ code }`, code, (adapter, prog, lbl) => {
  const member = adapter.pickPath(prog, 'MemberExpression', p => p.node.computed);
  check(lbl, resolveSymbolIteratorEntry(member.node, member.parentPath.node), expected);
});

// --- walkTypeAnnotationGlobals: the Flow member/param slots of the child-key table ---

// Flow is a babel-only dialect (oxc parses TS-ESTree), so these run on the babel parser alone.
// the walk must reach a global named ONLY inside a Flow object-type member or a function-type
// rest slot: babel's natural traverse covers those positions end-to-end, so a gap here is latent
// until a caller relies on the shared walk instead - which entry-global and unplugin both do
for (const [label, code, pick, expected] of [
  ['object type member', 'function f(x: { m: Map<number> }) {}', ast => ast.program.body[0].params[0].typeAnnotation, ['Map']],
  [
    'object type indexer',
    'let o: { [k: string]: WeakMap<number> };',
    ast => ast.program.body[0].declarations[0].id.typeAnnotation,
    ['WeakMap'],
  ],
  [
    'object type call property',
    'let o: { (a: Set<number>): void };',
    ast => ast.program.body[0].declarations[0].id.typeAnnotation,
    ['Set'],
  ],
  [
    'function type rest param',
    'let h: (...args: Array<Set<number>>) => void;',
    ast => ast.program.body[0].declarations[0].id.typeAnnotation,
    ['Array', 'Set'],
  ],
  ['function type plain param', 'let h: (a: Set<number>) => void;', ast => ast.program.body[0].declarations[0].id.typeAnnotation, ['Set']],
  ['plain generic (control)', 'let h: Map<number>;', ast => ast.program.body[0].declarations[0].id.typeAnnotation, ['Map']],
]) {
  const found = [];
  walkTypeAnnotationGlobals(
    pick(babelParse(code, { sourceType: 'module', plugins: ['flow'] })),
    name => found.push(name),
    annotationWalkCtx(null),
  );
  checkDeep(`walkTypeAnnotationGlobals/flow ${ label }`, found.sort(), [...expected].sort());
}

// --- reassignment enumeration: the bound name comes from the BINDING, not from the caller ---

// pattern-LHS pairing (`[K] = ['of']`) needs the declarator's bound name. two sibling resolvers used
// to spell that recovery by hand over DISJOINT binding shapes - the adapter wrap (`.node`) and the
// raw parser binding (`.path` only) - so each was blind exactly where the other saw, and the
// enumeration only worked because every production caller happened to pass `name`. omit it here: the
// pattern value must still be enumerated, on both parsers
runBoth(
  'reachingReassignmentValueNode/pattern-LHS over a raw binding',
  "let K = 'at'; [K] = ['of']; Array[K]([1]);",
  (adapter, prog, lbl) => {
    const declarator = adapter.pickPath(prog, 'VariableDeclarator');
    const usage = adapter.pickPath(prog, 'MemberExpression');
    const binding = declarator.scope?.getBinding?.('K');
    if (!binding) throw new Error('no binding for K');
    check(lbl, reachingReassignmentValueNode({ binding, usagePath: usage })?.value, 'of');
  },
);
runBoth(
  'reassignmentValueEnumeration/pattern-LHS without a caller-supplied name',
  "let K = 'at'; [K] = ['of']; Array[K]([1]);",
  (adapter, prog, lbl) => {
    const declarator = adapter.pickPath(prog, 'VariableDeclarator');
    const usage = adapter.pickPath(prog, 'MemberExpression');
    const binding = declarator.scope?.getBinding?.('K');
    if (!binding) throw new Error('no binding for K');
    const { nodes } = reassignmentValueEnumeration({ binding, usagePath: usage });
    check(lbl, nodes.map(n => n?.value).join(','), 'of');
  },
);

// --- receiver/key side-effect split (the `meta.sideEffects` companion field) ---

// the two accessors partition ONE list at `meta.receiverEffectCount`. the closed domain of the
// split point is {recorded, absent}: an absent count means "the producer recorded no receiver-SE",
// so the receiver half must be empty and the key half must be the whole list. a bare
// `slice(0, undefined)` inverts the receiver half into the full list and double-runs every key-SE
// at a receiver-only swap, where the surviving computed `[key]` re-evaluates them itself
const seA = { type: 'CallExpression', tag: 'a' };
const seB = { type: 'CallExpression', tag: 'b' };
checkDeep('receiverSideEffectsOnly/recorded split', receiverSideEffectsOnly(1, [seA, seB]), [seA]);
checkDeep('keySideEffectsOnly/recorded split', keySideEffectsOnly(1, [seA, seB]), [seB]);
checkDeep('receiverSideEffectsOnly/zero split', receiverSideEffectsOnly(0, [seA, seB]), []);
checkDeep('keySideEffectsOnly/zero split', keySideEffectsOnly(0, [seA, seB]), [seA, seB]);
checkDeep('receiverSideEffectsOnly/absent split', receiverSideEffectsOnly(undefined, [seA, seB]), []);
checkDeep('keySideEffectsOnly/absent split', keySideEffectsOnly(undefined, [seA, seB]), [seA, seB]);
// an empty / absent list passes through untouched on both halves
check('receiverSideEffectsOnly/no effects', receiverSideEffectsOnly(undefined, null), null);
check('keySideEffectsOnly/no effects', keySideEffectsOnly(undefined, null), null);

// --- bindingSymbolKey: only `symbol/` leaves naming a real `Symbol.<key>` static fold ---

// the catalogue path shape alone does not decide it: `symbol/constructor` default-exports the
// Symbol constructor, `symbol/description` is a side-effect-only module and `symbol/index` is the
// whole namespace, so none of the three is a `Symbol.<key>` VALUE
for (const [source, expected] of [
  ['@core-js/pure/actual/symbol/iterator', 'Symbol.iterator'],
  ['@core-js/pure/actual/symbol/async-iterator', 'Symbol.asyncIterator'],
  ['core-js-pure/es/symbol/to-string-tag.js', 'Symbol.toStringTag'],
  // statics that are methods, not well-known symbols, still hold the named static as their value
  ['@core-js/pure/actual/symbol/for', 'Symbol.for'],
  ['@core-js/pure/actual/symbol/key-for', 'Symbol.keyFor'],
  ['@core-js/pure/actual/symbol/constructor', null],
  ['@core-js/pure/actual/symbol/description', null],
  ['@core-js/pure/actual/symbol/index', null],
  // A source binding always carries its package; a short registry entry is not a source.
  ['actual/symbol/async-iterator', null],
  ['actual/symbol/for', null],
  ['actual/symbol/key-for', null],
  // a coincidental third-party path is rejected by the package-prefix gate
  ['my-lib/symbol/iterator', null],
]) {
  check(`bindingSymbolKey/${ source }`, bindingSymbolKey({ node: { type: 'ImportDefaultSpecifier' }, importSource: source }), expected);
}
// the module default reaches the key through every import form the surface serves: the bare-CJS
// require declarator (the spelling the require import style leaves for a later pass) and the TS
// require-import alike; a named specifier and a pattern-bound require hold something else
const symbolSource = '@core-js/pure/actual/symbol/iterator';
for (const [label, binding, expected] of [
  ['require declarator', { node: { type: 'VariableDeclarator', id: { type: 'Identifier', name: 's' } }, importSource: symbolSource }, 'Symbol.iterator'],
  ['pattern-bound require', { node: { type: 'VariableDeclarator', id: { type: 'ObjectPattern' } }, importSource: symbolSource }, null],
  [
    'ts import-equals',
    { node: {
      type: 'TSImportEqualsDeclaration',
      id: { type: 'Identifier', name: 's' },
      moduleReference: { type: 'TSExternalModuleReference', expression: { type: 'StringLiteral', value: symbolSource } },
    } },
    'Symbol.iterator',
  ],
  ['named specifier', { node: { type: 'ImportSpecifier', imported: { name: 'foo' } }, importSource: symbolSource }, null],
]) {
  check(`bindingSymbolKey/${ label }`, bindingSymbolKey(binding), expected);
}
// every entry the statics table names is spelled kebab-case under `symbol/`; the allowlist is that
// table, so a new Symbol static becomes recognized by data, not by editing the regex
checkTruthy('SYMBOL_STATIC_KEYS covers iterator', SYMBOL_STATIC_KEYS.has('iterator'));
check('SYMBOL_STATIC_KEYS excludes constructor', SYMBOL_STATIC_KEYS.has('constructor'), false);
check('SYMBOL_STATIC_KEYS excludes description', SYMBOL_STATIC_KEYS.has('description'), false);

// --- isTypeAnnotationNodeType ---

check('isTypeAnnotationNodeType/TSNumberKeyword', isTypeAnnotationNodeType('TSNumberKeyword'), true);
check('isTypeAnnotationNodeType/TSStringKeyword', isTypeAnnotationNodeType('TSStringKeyword'), true);
check('isTypeAnnotationNodeType/TSTypeReference', isTypeAnnotationNodeType('TSTypeReference'), true);
check('isTypeAnnotationNodeType/Identifier (not type)', isTypeAnnotationNodeType('Identifier'), false);
check('isTypeAnnotationNodeType/CallExpression (not type)', isTypeAnnotationNodeType('CallExpression'), false);
// the heritage clause has three spellings across the dialects this stack parses, and a name in one
// is as much a type reference as in the others. the babel 7 spelling is the one that went missing,
// and its absence read as "an expression written inside an interface" - which erases the reference
check('isTypeAnnotationNodeType/TSInterfaceHeritage', isTypeAnnotationNodeType('TSInterfaceHeritage'), true);
check('isTypeAnnotationNodeType/TSClassImplements', isTypeAnnotationNodeType('TSClassImplements'), true);
check('isTypeAnnotationNodeType/TSExpressionWithTypeArguments', isTypeAnnotationNodeType('TSExpressionWithTypeArguments'), true);
// Flow spells the same two clauses its own way, and the census owes them the same answer
check('isTypeAnnotationNodeType/InterfaceExtends', isTypeAnnotationNodeType('InterfaceExtends'), true);
check('isTypeAnnotationNodeType/ClassImplements', isTypeAnnotationNodeType('ClassImplements'), true);

// --- walkTypeAnnotationGlobals ---

// A conditional's comparison types select its result without describing a value flowing
// through the annotation. Result arms still carry the usual global expectations.
for (const [label, annotation, expected] of [
  ['check operand', 'Number extends string ? string : boolean', []],
  ['extends operand', 'string extends Number ? string : boolean', []],
  ['nested generic operand', 'string extends Array<Number> ? string : boolean', []],
  ['signature operand', 'string extends ((value: Number) => Set<number>) ? string : boolean', []],
  ['query operand', 'string extends typeof Number ? string : boolean', []],
  ['qualified operand', 'string extends globalThis.Number ? string : boolean', []],
  ['true result', 'string extends string ? Number : boolean', ['Number']],
  ['false result', 'string extends boolean ? boolean : Number', ['Number']],
  ['signature result', 'string extends string ? ((value: Number) => Set<number>) : boolean', ['Number', 'Set']],
  ['nested result comparison', 'string extends string ? (Number extends string ? Map<string, number> : boolean) : boolean', ['Map']],
  ['captured check result', 'Set<number> extends infer Captured ? Captured : never', ['Set']],
  ['captured return result', '(() => Set<number>) extends (() => infer Captured) ? Captured : never', ['Set']],
  ['captured array result', 'Set<number> extends infer Captured ? Captured[] : never', ['Set']],
  ['captured function result', 'Set<number> extends infer Captured ? (() => Captured) : never', ['Set']],
  ['captured nested argument', 'Map<string, Set<number>> extends Map<string, infer Captured> ? Captured : never', ['Set']],
  ['different generic hosts', 'Map<string, Set<number>> extends Iterable<infer Captured> ? Captured : never', ['Map', 'Set']],
  ['unused different generic capture', 'Map<string, Set<number>> extends Iterable<infer Captured> ? string : never', []],
  [
    'deep captured input',
    `${ 'Array<'.repeat(33) }Set<number>${ '>'.repeat(33) } extends ${ 'Array<'.repeat(33) }infer Captured${ '>'.repeat(33) } ? Captured : never`,
    ['Set'],
  ],
  ['captured member by name', '{ a: Map<string, number>; b: Set<number> } extends { b: infer Captured } ? Captured : never', ['Set']],
  ['unused capture', 'Set<number> extends infer Captured ? string : boolean', []],
  ['unused return capture', '(() => Set<number>) extends (() => infer Captured) ? string : boolean', []],
  ['shadowed capture', 'Set<number> extends infer Captured ? (<Captured>() => Captured) : never', []],
  ['captured trailing tuple rest', '[number, Set<number>, Promise<number>] extends [unknown, ...infer Captured] ? Captured : never', ['Promise', 'Set']],
  ['captured leading tuple rest', '[Set<number>, Promise<number>, number] extends [...infer Captured, unknown] ? Captured : never', ['Promise', 'Set']],
  ['captured middle tuple rest', '[number, Set<number>, Promise<number>, number] extends [unknown, ...infer Captured, unknown] ? Captured : never', ['Promise', 'Set']],
  // Unordered arms and overloaded signatures preserve candidate obligations; they are not
  // a claim that the type resolver picked a particular assignability relation.
  ['unordered capture candidates', '(Set<number> | Promise<number>) extends (Promise<number> | infer Captured) ? Captured : never', ['Promise', 'Set']],
  ['overloaded call candidates', '{ (x: string): Map<string, number>; (x: number): Set<number> } extends { (...args: any[]): infer Captured } ? Captured : never', ['Map', 'Set']],
  [
    'overloaded method candidates',
    '{ m(x: string): Map<string, number>; m(x: number): Set<number> } extends { m(...args: any[]): infer Captured } ? Captured : never',
    ['Map', 'Set'],
  ],
]) {
  runBoth(`walkTypeAnnotationGlobals/conditional ${ label }`, `declare const value: ${ annotation };`, (adapter, prog, lbl) => {
    checkDeep(lbl, annotationGlobals(prog, 'TSConditionalType').sort(), [...expected].sort());
  });
}

// walks `Promise<number>` reference, calls onGlobal with 'Promise' once
runBoth('walkTypeAnnotationGlobals/Promise<number>', 'const x: Promise<number> = null!;', (adapter, prog, lbl) => {
  checkDeep(lbl, annotationGlobals(prog, 'TSTypeReference'), ['Promise']);
});

// nested type references: Map<string, Set<number>> walks both Map and Set. the outermost
// TSTypeReference (Map) is reached first, and its walk descends into the inner Set
runBoth('walkTypeAnnotationGlobals/nested generic', 'const x: Map<string, Set<number>> = null!;', (adapter, prog, lbl) => {
  const found = annotationGlobals(prog, 'TSTypeReference');
  checkTruthy(lbl, found.includes('Map') && found.includes('Set'), `expected Map+Set in [${ found.join(',') }]`);
});

// Non-reference annotation (primitive): no global emitted
runBoth('walkTypeAnnotationGlobals/primitive (no global)', 'const x: number = 1;', (adapter, prog, lbl) => {
  checkDeep(lbl, annotationGlobals(prog, 'TSNumberKeyword'), []);
});

// qualified `typeof` chain through an ALL-proxy root surfaces every link: each proxy member resolves
// back to a global (`globalThis.self.Map` references globalThis AND self AND Map)
runBoth(
  'walkTypeAnnotationGlobals/typeof all-proxy chain surfaces every link',
  'let x: typeof globalThis.self.Map;',
  (adapter, prog, lbl) => {
    const found = annotationGlobals(prog, 'TSTypeQuery');
    checkTruthy(
      lbl,
      found.includes('globalThis') && found.includes('self') && found.includes('Map'),
      `expected globalThis+self+Map, got [${ found.join(',') }]`,
    );
  },
);

// qualified `typeof` chain stops at the first NON-proxy segment: in `globalThis.Array.Map`, `Map` is a
// property of the non-proxy `Array`, NOT the global Map - intentionally more precise than babel-plugin's
// ReferencedIdentifier (which over-surfaces every segment). surfaces globalThis + Array, never Map
runBoth(
  'walkTypeAnnotationGlobals/typeof non-proxy mid-chain stops at non-proxy',
  '// @ts-expect-error the member read is the probe, and the right answer is a type without it\nlet x: typeof globalThis.Array.Map;',
  (adapter, prog, lbl) => {
    const found = annotationGlobals(prog, 'TSTypeQuery');
    checkTruthy(
      lbl,
      found.includes('globalThis') && found.includes('Array') && !found.includes('Map'),
      `expected [globalThis, Array] without Map, got [${ found.join(',') }]`,
    );
  },
);

// a plain qualified TSTypeReference rooted at a proxy-global names the real global TYPE: `globalThis.Set`
// is the global Set, so surface globalThis (the proxy root) AND Set (the member it qualifies), matching
// babel's es.set.* + es.global-this. same proxy-chain precision as the typeof cases, on a type annotation
runBoth('walkTypeAnnotationGlobals/qualified proxy-global root surfaces member', 'let x: globalThis.Set<number>;', (adapter, prog, lbl) => {
  const found = annotationGlobals(prog, 'TSTypeReference');
  checkTruthy(lbl, found.includes('globalThis') && found.includes('Set'), `expected globalThis+Set, got [${ found.join(',') }]`);
});

// a qualified TSTypeReference over a NON-proxy root is type-only: `NS.Foo` names a type inside the
// namespace NS, so neither NS nor Foo is a runtime global - stays silent (unlike a typeof query, whose
// root IS a runtime binding). guards the proxy-root gate against over-surfacing type-only namespaces
runBoth('walkTypeAnnotationGlobals/qualified type-only namespace stays silent', 'let x: NS.Foo;', (adapter, prog, lbl) => {
  checkDeep(lbl, annotationGlobals(prog, 'TSTypeReference'), []);
});

// the proxy-chain precision applies to a plain qualified TSTypeReference too: in `globalThis.Array.Map`
// the chain breaks at the non-proxy `Array`, so `Map` is its property type - surface globalThis + Array
// but never the global Map (same precision as the typeof variant, on a type annotation)
runBoth(
  'walkTypeAnnotationGlobals/qualified non-proxy mid-chain stops at non-proxy',
  '// @ts-expect-error a qualified type through a non-namespace is the shape under test\nlet x: globalThis.Array.Map<string, number>;',
  (adapter, prog, lbl) => {
    const found = annotationGlobals(prog, 'TSTypeReference');
    checkTruthy(
      lbl,
      found.includes('globalThis') && found.includes('Array') && !found.includes('Map'),
      `expected [globalThis, Array] without Map, got [${ found.join(',') }]`,
    );
  },
);

// a LOCAL binding named like a proxy global owns the qualified chain: `const self = {...}` makes
// `self.Reflect` a member of the user's object, so no segment of it is a global. the sink's own
// per-name filter cannot answer this - it is handed the promoted segment with no chain to judge.
// a module, where the local `self` shadows the window's rather than colliding with it
runBoth(
  'walkTypeAnnotationGlobals/shadowed proxy root surfaces nothing',
  'export {};\nconst self = { Reflect: 1 };\nlet x: self.Reflect;',
  (adapter, prog, lbl) => {
    checkDeep(lbl, annotationGlobals(prog, 'TSTypeReference'), []);
  },
);

// ... and the same shadow answers for a `typeof` query, whose root is a runtime binding: the
// promotion is off, so only the root reaches the sink (which drops it as bound)
runBoth(
  'walkTypeAnnotationGlobals/shadowed proxy root in typeof surfaces only the root',
  'export {};\nconst self = { Reflect: 1 };\nlet x: typeof self.Reflect;',
  (adapter, prog, lbl) => {
    checkDeep(lbl, annotationGlobals(prog, 'TSTypeQuery'), ['self']);
  },
);

// fn-type signature param: `(items: Set<number>) => void` keeps its params under babel's
// `parameters` key (oxc uses `params`). a global referenced ONLY in a fn-type param must
// surface on both parsers - babel-side regression guard for the `parameters` child key
runBoth('walkTypeAnnotationGlobals/fn-type param', 'let handler: (items: Set<number>) => void;', (adapter, prog, lbl) => {
  const found = annotationGlobals(prog, 'TSFunctionType');
  checkTruthy(lbl, found.includes('Set'), `expected Set in [${ found.join(',') }]`);
});

// method-signature param inside a type literal: walks members -> method signature -> its
// `parameters`. structurally distinct host from TSFunctionType, same babel `parameters` key
runBoth('walkTypeAnnotationGlobals/method-sig param', 'let o: { run(items: Set<number>): void };', (adapter, prog, lbl) => {
  const found = annotationGlobals(prog, 'TSTypeLiteral');
  checkTruthy(lbl, found.includes('Set'), `expected Set in [${ found.join(',') }]`);
});

// --- varInitDominatesUsage: usage-pure init-dominance gate, incl. outer-scope closure capture ---

// resolve the `M = <init>` declarator node + the `M.<method>` member use path from parsed source
function pickVarInit(adapter, prog, method) {
  const decl = adapter.pickPath(prog, 'VariableDeclarator', p => p.node.id?.name === 'M');
  const use = adapter.pickPath(prog, 'MemberExpression', p => p.node.property?.name === method);
  return { declaratorNode: decl?.node ?? null, usagePath: use };
}

// conditional `var` in an OUTER scope, read by a nested closure: holds the global only on the
// branch path, so it does NOT dominate - pure must bail
runBoth(
  'varInitDominatesUsage/conditional outer var in closure -> false',
  'function f(c){ if (c) var M = Object; return () => M.fromEntries(); }',
  (adapter, prog, lbl) => {
    const { declaratorNode, usagePath } = pickVarInit(adapter, prog, 'fromEntries');
    check(lbl, varInitDominatesUsage({ declaratorNode, usagePath }), false);
  },
);

// unconditional outer var read by a closure: ran before the closure can be invoked -> dominates
runBoth(
  'varInitDominatesUsage/unconditional outer var in closure -> true',
  'function f(){ var M = Object; return () => M.fromEntries(); }',
  (adapter, prog, lbl) => {
    const { declaratorNode, usagePath } = pickVarInit(adapter, prog, 'fromEntries');
    check(lbl, varInitDominatesUsage({ declaratorNode, usagePath }), true);
  },
);

// closure DEFINED before the outer var-init and invoked before it runs (`const g = () => M...; g();
// var M = Object`): the closure reads the hoisted-undefined value, so the init does NOT dominate -
// pure must bail (the native `undefined.fromEntries` would throw, and pure must not mask it)
runBoth(
  'varInitDominatesUsage/closure invoked before outer var-init -> false',
  'function f(){ const g = () => M.fromEntries(); g(); var M = Object; }',
  (adapter, prog, lbl) => {
    const { declaratorNode, usagePath } = pickVarInit(adapter, prog, 'fromEntries');
    check(lbl, varInitDominatesUsage({ declaratorNode, usagePath }), false);
  },
);

// in-scope unconditional declarator preceding the use -> dominates
runBoth(
  'varInitDominatesUsage/in-scope unconditional -> true',
  'function f(){ var M = Object; return M.fromEntries(); }',
  (adapter, prog, lbl) => {
    const { declaratorNode, usagePath } = pickVarInit(adapter, prog, 'fromEntries');
    check(lbl, varInitDominatesUsage({ declaratorNode, usagePath }), true);
  },
);

// in-scope conditional declarator, use OUTSIDE the branch -> does not dominate
runBoth(
  'varInitDominatesUsage/in-scope conditional, use outside branch -> false',
  'function f(c){ if (c) var M = Object; M.fromEntries(); }',
  (adapter, prog, lbl) => {
    const { declaratorNode, usagePath } = pickVarInit(adapter, prog, 'fromEntries');
    check(lbl, varInitDominatesUsage({ declaratorNode, usagePath }), false);
  },
);

// a LABELLED block whose body BREAKS OUT of it ends there: a declaration below the jump never runs,
// while a read after the label still does. a label is not a conditional host by TYPE - it only names
// a statement - so nothing in the branch table sees it, and without its own disjunct such a
// declarator reads as unconditional
runBoth(
  'varInitDominatesUsage/label body breaks out -> false',
  'function f(c){ lbl: { if (!c) break lbl; var M = Object; } M.fromEntries(); }',
  (adapter, prog, lbl) => {
    const { declaratorNode, usagePath } = pickVarInit(adapter, prog, 'fromEntries');
    check(lbl, varInitDominatesUsage({ declaratorNode, usagePath }), false);
  },
);

// ... and a break aimed at an OUTER label ends that outer body just the same
runBoth(
  'varInitDominatesUsage/break targets an outer label -> false',
  'function f(c){ outer: { inner: { if (!c) break outer; var M = Object; } } M.fromEntries(); }',
  (adapter, prog, lbl) => {
    const { declaratorNode, usagePath } = pickVarInit(adapter, prog, 'fromEntries');
    check(lbl, varInitDominatesUsage({ declaratorNode, usagePath }), false);
  },
);

// a labelled block nothing jumps out of is the function's own straight line -> dominates
runBoth(
  'varInitDominatesUsage/label without a break -> true',
  'function f(){ lbl: { var M = Object; } M.fromEntries(); }',
  (adapter, prog, lbl) => {
    const { declaratorNode, usagePath } = pickVarInit(adapter, prog, 'fromEntries');
    check(lbl, varInitDominatesUsage({ declaratorNode, usagePath }), true);
  },
);

// ... and a `break` inside it that targets a LOOP, not the label, leaves it straight-line
runBoth(
  'varInitDominatesUsage/label with a loop break -> true',
  'function f(){ lbl: { for (let i = 0; i < 1; i++) { break; } var M = Object; } M.fromEntries(); }',
  (adapter, prog, lbl) => {
    const { declaratorNode, usagePath } = pickVarInit(adapter, prog, 'fromEntries');
    check(lbl, varInitDominatesUsage({ declaratorNode, usagePath }), true);
  },
);

// in-scope conditional declarator, use INSIDE the same branch -> dominates
runBoth(
  'varInitDominatesUsage/in-scope conditional, use inside branch -> true',
  'function f(c){ if (c) { var M = Object; M.fromEntries(); } }',
  (adapter, prog, lbl) => {
    const { declaratorNode, usagePath } = pickVarInit(adapter, prog, 'fromEntries');
    check(lbl, varInitDominatesUsage({ declaratorNode, usagePath }), true);
  },
);

// --- reassignmentDominatesUsage: usage-global reassignment-bail gate, incl. for-x head writes ---

// the reassignment site node(s) + the `M.foo()` member use path
function pickReassignUse(adapter, prog, reassignType) {
  const node = reassignType === 'AssignmentExpression'
    ? adapter.pickPath(prog, 'AssignmentExpression', p => p.node.left?.name === 'M')?.node
    : adapter.pickPath(prog, reassignType)?.node;
  const use = adapter.pickPath(prog, 'MemberExpression', p => p.node.property?.name === 'foo');
  return { reassignmentNodes: node ? [node] : [], usagePath: use };
}

// for-of head writes M only when the iterable yields, so it does NOT dominate a use after the loop
runBoth(
  'reassignmentDominatesUsage/for-of head, use after loop -> false',
  'function f(arr){ var M = Map; for (M of arr) {} M.foo(); }',
  (adapter, prog, lbl) => {
    const { reassignmentNodes, usagePath } = pickReassignUse(adapter, prog, 'ForOfStatement');
    check(lbl, reassignmentDominatesUsage({ reassignmentNodes, usagePath }), false);
  },
);

// for-in head: same conditional-write reasoning as for-of
runBoth(
  'reassignmentDominatesUsage/for-in head, use after loop -> false',
  'function f(o){ var M = Map; for (M in o) {} M.foo(); }',
  (adapter, prog, lbl) => {
    const { reassignmentNodes, usagePath } = pickReassignUse(adapter, prog, 'ForInStatement');
    check(lbl, reassignmentDominatesUsage({ reassignmentNodes, usagePath }), false);
  },
);

// unconditional straight-line reassignment before the use -> dominates
runBoth(
  'reassignmentDominatesUsage/unconditional reassign -> true',
  'function f(){ var M = Map; M = Set; M.foo(); }',
  (adapter, prog, lbl) => {
    const { reassignmentNodes, usagePath } = pickReassignUse(adapter, prog, 'AssignmentExpression');
    check(lbl, reassignmentDominatesUsage({ reassignmentNodes, usagePath }), true);
  },
);

// conditional reassignment under an if -> does not dominate
runBoth(
  'reassignmentDominatesUsage/conditional reassign -> false',
  'function f(c){ var M = Map; if (c) M = Set; M.foo(); }',
  (adapter, prog, lbl) => {
    const { reassignmentNodes, usagePath } = pickReassignUse(adapter, prog, 'AssignmentExpression');
    check(lbl, reassignmentDominatesUsage({ reassignmentNodes, usagePath }), false);
  },
);

// a for-loop UPDATE-clause reassignment is textually before the body use but runs AFTER it each
// iteration (and on the back-edge), so iteration 1's body read sees the init - it does NOT dominate.
// pins the loop-back-edge guard directly (a fixture's union recovery could mask a regressed predicate)
runBoth(
  'reassignmentDominatesUsage/for-update clause, use in body -> false',
  'function f(c){ var M = Map; for (var i = 0; c; M = Set) { M.foo(); } }',
  (adapter, prog, lbl) => {
    const { reassignmentNodes, usagePath } = pickReassignUse(adapter, prog, 'AssignmentExpression');
    check(lbl, reassignmentDominatesUsage({ reassignmentNodes, usagePath }), false);
  },
);

// a logical-assignment writes M only on the short-circuit path, so the init stays live on the other
// (every-path-here) branch - the conditional write does NOT dominate. enumerate the WHOLE operator set
// element-by-element: a regression dropping one of the trio from the recognized set would silently
// re-dominate that operator while the others still pass
for (const op of ['||=', '&&=', '??=']) {
  runBoth(
    `reassignmentDominatesUsage/logical-assign ${ op } reassign -> false`,
    `function f(){ var M = Map; M ${ op } Set; M.foo(); }`,
    (adapter, prog, lbl) => {
      const { reassignmentNodes, usagePath } = pickReassignUse(adapter, prog, 'AssignmentExpression');
      check(lbl, reassignmentDominatesUsage({ reassignmentNodes, usagePath }), false);
    },
  );
}

// --- bareAssignmentPatternLeafPath: the write-position policy split both emitters consult ---
// an ASSIGNMENT-position bare pattern leaf writes the global name (usage-global injects the
// slot's polyfill, usage-pure treats it as a write target); a BINDING pattern never matches -
// its host is a declarator / param / catch, not an assignment or for-x head
// shorthand properties surface the name twice (key + value nodes); the WRITE lives on the
// VALUE, so skip non-computed key positions - the same filter the real visitors apply
function namedIdentPath(adapter, prog, name) {
  return adapter.collectPaths(prog, 'Identifier', p => p.node.name === name
    && (!((p.parentPath?.node?.type === 'Property' || p.parentPath?.node?.type === 'ObjectProperty')
      && p.parentPath.node.key === p.node && !p.parentPath.node.computed) || p.parentPath.node.value === p.node))[0];
}
for (const [id, src, expected] of [
  ['array element', '[Promise] = arr;', true],
  ['object shorthand', '({ Promise } = obj);', true],
  ['object renamed value', '({ p: Promise } = obj);', true],
  ['rest element', '[...Promise] = arr;', true],
  ['pattern default', '[Promise = shim] = arr;', true],
  ['nested element', '[[Promise]] = deep;', true],
  // the climb ends on the TREE, not on a hop budget: 36 levels used to answer a silent `false`,
  // indistinguishable from "not a write position", and usage-global lost the slot's rescue there
  ['nesting past the retired hop budget', `${ '['.repeat(36) }Promise${ ']'.repeat(36) } = deep;`, true],
  ['for-of pattern head', 'for ([Promise] of xs);', true],
  ['flat LHS is not a pattern leaf', 'Promise = shim;', false],
  ['declaration pattern', 'const [Promise] = arr;', false],
  ['param pattern', 'function f([Promise]) { return Promise; }', false],
  ['catch pattern', 'try { g(); } catch ({ Promise }) { h(Promise); }', false],
  ['for-of declaration pattern', 'for (const [Promise] of xs) use(Promise);', false],
  ['object literal value is a read', 'use({ p: Promise });', false],
]) {
  runBoth(`bareAssignmentPatternLeafPath/${ id } ${ expected ? 'matches' : 'silent' }`, src, (adapter, prog, lbl) => {
    const path = namedIdentPath(adapter, prog, 'Promise');
    check(lbl, bareAssignmentPatternLeafPath(path), expected);
  });
}

// SHALLOW: a reassignment in an OUTER scope (the use sits in a nested closure) does NOT dominate via
// this gate, even though it unconditionally precedes the closure definition. bailing the usage-global
// init-FOLLOW on it would drop the primary key and under-inject; the dead init across a closure is
// instead pruned by preferring the reaching value in resolveKey (the climbing variant is exercised by
// the varInitDominatesUsage closure tests above)
runBoth(
  'reassignmentDominatesUsage/cross-closure reassign stays shallow -> false',
  'function f(){ var M = Map; M = Set; return () => M.foo(); }',
  (adapter, prog, lbl) => {
    const { reassignmentNodes, usagePath } = pickReassignUse(adapter, prog, 'AssignmentExpression');
    check(lbl, reassignmentDominatesUsage({ reassignmentNodes, usagePath }), false);
  },
);

// A write below a nested function is deliberately outside the owner's parent index. Many distinct
// excluded writes must not each rebuild that index. Count raw walks instead of machine-dependent
// elapsed time, then attach a fresh write to verify that a real cache miss still refreshes it.
{
  const nested = Array.from({ length: 32 }, (unused, index) => `function inner${ index }() { for (; flag;) { M = Set; } }`).join('\n');
  runBoth(
    'reassignmentDominatesUsage/excluded writes do not repeatedly rebuild the owner',
    `function outer() { var M = Map; ${ nested } M.foo(); }`,
    (adapter, prog, lbl) => {
      const owner = adapter.pickPath(prog, 'FunctionDeclaration', p => p.node.id?.name === 'outer').node;
      const writes = adapter.collectPaths(prog, 'AssignmentExpression').map(p => p.node);
      const usagePath = adapter.pickPath(prog, 'MemberExpression', p => p.node.object?.name === 'M');
      let walks = 0;
      Object.defineProperty(owner, 'indexWalkProbe', {
        configurable: true,
        enumerable: true,
        get() { walks++; return null; },
      });
      check(`${ lbl } nested writes stay deferred`, reassignmentDominatesUsage({ reassignmentNodes: writes, usagePath }), false);
      check(`${ lbl } bounded owner walks`, walks <= 2, true);
      delete owner.indexWalkProbe;

      // A clone has a fresh identity, as in an emitter rewrite. Its new, unconditional position
      // dominates the use even though the original write remains inside a nested loop.
      const clone = { ...writes[0] };
      owner.body.body.splice(1, 0, { type: 'ExpressionStatement', expression: clone, start: clone.start, end: clone.end });
      check(`${ lbl } attached clone refreshes the index`, reassignmentDominatesUsage({ reassignmentNodes: [clone], usagePath }), true);
    },
  );
}

// X11: reassignmentDominatesUsage must stay SUB-CUBIC on a heavily-reassigned alias. without memoizing
// collectVarGuardsToDeclarator, every (use, write) pair re-walked the whole owner subtree -> O(U*R*N).
// count owner walks (O(1)), IfStatement guard reads (O(N)), and (use, write) pair checks (O(U*R))
// across two sizes instead of wall time, plus a positive unconditional write control so an early exit
// cannot pass vacuously
{
  const ifReadsBySize = new Map();
  for (const size of [64, 128]) {
    let body = 'var M = Map;';
    for (let i = 0; i < size; i++) body += ` if (c${ i }) { M = G${ i }; }`;
    for (let i = 0; i < size; i++) body += ' M.foo();';
    runBoth(`reassignmentDominatesUsage/heavy alias stays sub-cubic/${ size }`, `function f() {${ body } }`, (adapter, prog, lbl) => {
      const owner = adapter.pickPath(prog, 'FunctionDeclaration', p => p.node.id?.name === 'f').node;
      const reassignmentNodes = adapter.collectPaths(prog, 'AssignmentExpression', p => p.node.left?.name === 'M')
        .map(p => p.node);
      const uses = adapter.collectPaths(prog, 'MemberExpression', p => p.node.property?.name === 'foo');
      check(`${ lbl } collected all writes`, reassignmentNodes.length, size);
      check(`${ lbl } collected all uses`, uses.length, size);
      let ownerWalks = 0;
      Object.defineProperty(owner, 'indexWalkProbe', {
        configurable: true,
        enumerable: true,
        get() { ownerWalks++; return null; },
      });
      let ifReads = 0;
      for (const { node } of adapter.collectPaths(prog, 'IfStatement')) {
        const { type } = node;
        Object.defineProperty(node, 'type', {
          configurable: true,
          enumerable: true,
          get() { ifReads++; return type; },
        });
      }
      let pairChecks = 0;
      let anyDominates = false;
      for (const usagePath of uses) {
        if (reassignmentDominatesUsage({
          reassignmentNodes,
          usagePath,
          isLive() {
            pairChecks++;
            return true;
          },
        })) anyDominates = true;
      }
      delete owner.indexWalkProbe;
      check(`${ lbl } (all conditional -> none dominates)`, anyDominates, false);
      check(`${ lbl } (owner indexed once)`, ownerWalks, 1);
      check(`${ lbl } (all use x write pairs checked quadratically)`, pairChecks, size ** 2);
      checkTruthy(`${ lbl } (guards read: ${ ifReads })`, ifReads >= size);
      if (size === 64) ifReadsBySize.set(adapter.name, ifReads);
      else {
        const base = ifReadsBySize.get(adapter.name);
        checkTruthy(`${ lbl } (doubling guard reads stays linear: ${ base } -> ${ ifReads })`, ifReads <= base * 2.5);
      }
      // Positive control at scale: an unconditional write ahead of the uses dominates the read.
      const unconditional = { ...reassignmentNodes[0] };
      owner.body.body.splice(1, 0, {
        type: 'ExpressionStatement',
        expression: unconditional,
        start: unconditional.start,
        end: unconditional.end,
      });
      check(
        `${ lbl } (unconditional write dominates)`,
        reassignmentDominatesUsage({ reassignmentNodes: [...reassignmentNodes, unconditional], usagePath: uses.at(-1) }),
        true,
      );
    });
  }
}

// --- noReassignmentReachesUsage: usage-pure substitute gate (mirror direction) ---

// a for-of head write before the use can run before the read -> init not provably live -> bail
runBoth(
  'noReassignmentReachesUsage/for-of head before use -> false',
  'function f(arr){ var M = Map; for (M of arr) {} M.foo(); }',
  (adapter, prog, lbl) => {
    const { reassignmentNodes, usagePath } = pickReassignUse(adapter, prog, 'ForOfStatement');
    check(lbl, noReassignmentReachesUsage({ reassignmentNodes, usagePath }), false);
  },
);

// reassignment strictly AFTER the use can't change the read value -> init reaches unmodified
runBoth('noReassignmentReachesUsage/reassign after use -> true', 'function f(){ var M = Map; M.foo(); M = Set; }', (adapter, prog, lbl) => {
  const { reassignmentNodes, usagePath } = pickReassignUse(adapter, prog, 'AssignmentExpression');
  check(lbl, noReassignmentReachesUsage({ reassignmentNodes, usagePath }), true);
});

// A path removed after the binding lookup cannot prove the initializer still reaches the read.
runBoth(
  'noReassignmentReachesUsage/empty write path supplies no order proof',
  'let rows = []; rows.at(0); rows = other;',
  (adapter, prog, lbl) => {
    const usagePath = adapter.pickPath(prog, 'MemberExpression', path => path.node.property.name === 'at');
    const write = adapter.pickPath(prog, 'AssignmentExpression').node;
    for (const reassignmentNodes of [[null], [write, null], [null, write]]) {
      check(lbl, noReassignmentReachesUsage({ reassignmentNodes, usagePath }), false);
    }
    check(`${ lbl } known later write`, noReassignmentReachesUsage({ reassignmentNodes: [write], usagePath }), true);
  },
);

// --- returnedReceiverHasEffects: an inlined call's returned expr carries droppable side effects ---
// (the receiver value the caller resolves is excluded; only writes / SE-prefixes around it count)

// a chain-assignment return wraps the receiver in a binding write - observable, must be preserved
runBoth('returnedReceiverHasEffects/assignment -> true', 'a = Array;', (adapter, prog, lbl) => {
  check(lbl, returnedReceiverHasEffects(adapter.pickPath(prog, 'AssignmentExpression')?.node), true);
});

// an update expression (`a++`) writes its operand - observable
runBoth('returnedReceiverHasEffects/update -> true', 'a++;', (adapter, prog, lbl) => {
  check(lbl, returnedReceiverHasEffects(adapter.pickPath(prog, 'UpdateExpression')?.node), true);
});

// a sequence whose leading element has a side effect - observable
runBoth('returnedReceiverHasEffects/SE-prefixed sequence -> true', 'fn(), Array;', (adapter, prog, lbl) => {
  check(lbl, returnedReceiverHasEffects(adapter.pickPath(prog, 'SequenceExpression')?.node), true);
});

// a sequence with no side-effecting leading element (`0, Array`) bottoms out on the bare receiver
runBoth('returnedReceiverHasEffects/SE-free sequence -> false', '0, Array;', (adapter, prog, lbl) => {
  check(lbl, returnedReceiverHasEffects(adapter.pickPath(prog, 'SequenceExpression')?.node), false);
});

// a bare Identifier receiver has no own effect
runBoth('returnedReceiverHasEffects/bare identifier -> false', 'Array;', (adapter, prog, lbl) => {
  check(lbl, returnedReceiverHasEffects(adapter.pickPath(prog, 'Identifier')?.node), false);
});

// a proxy-global member receiver (`globalThis.Array`) is a read - no own effect
runBoth('returnedReceiverHasEffects/member receiver -> false', 'globalThis.Array;', (adapter, prog, lbl) => {
  check(lbl, returnedReceiverHasEffects(adapter.pickPath(prog, 'MemberExpression')?.node), false);
});

// --- hoistedDeclarationInScope: sloppy-mode Annex-B block-function shadow ---

// pick the bare `Map` reference (the `var x = Map` init), not the block function's own id
function pickMapInit(adapter, prog) {
  return adapter.pickPath(prog, 'Identifier', p => p.node.name === 'Map'
    && p.parentPath?.node?.type === 'VariableDeclarator' && p.parentPath.node.init === p.node);
}

// sloppy script: a block-nested `function Map(){}` is function-scope-hoisted (Annex-B), so the
// outer `Map` resolves to the local function - the presence check must surface that shadow
runBoth('hoistedDeclarationInScope/sloppy block-function shadow', '{ function Map() {} } var x = Map;', (adapter, prog, lbl) => {
  checkTruthy(lbl, !!hoistedDeclarationInScope(null, pickMapInit(adapter, prog), 'Map'));
}, undefined, 'script');

// module (always strict): the same block function is block-scoped, so the outer `Map` IS the
// global - reporting a shadow here would suppress a legitimate polyfill (usage-global miss)
runBoth('hoistedDeclarationInScope/strict module no shadow', '{ function Map() {} } var x = Map;', (adapter, prog, lbl) => {
  check(lbl, !!hoistedDeclarationInScope(null, pickMapInit(adapter, prog), 'Map'), false);
});

// script with `"use strict"`: the directive restores block-scoping for the function, so the
// outer `Map` is the global again - no shadow
runBoth('hoistedDeclarationInScope/use-strict script no shadow', '"use strict"; { function Map() {} } var x = Map;', (adapter, prog, lbl) => {
  check(lbl, !!hoistedDeclarationInScope(null, pickMapInit(adapter, prog), 'Map'), false);
}, undefined, 'script');

// a function-SCOPED `function Map(){}` (direct child of an inner function) does NOT hoist to the
// outer scope, so an outer `Map` is still the global - the collector stops at the function boundary
runBoth('hoistedDeclarationInScope/inner-function decl does not leak out', 'function f() { function Map() {} } var x = Map;', (adapter, prog, lbl) => {
  check(lbl, !!hoistedDeclarationInScope(null, pickMapInit(adapter, prog), 'Map'), false);
}, undefined, 'script');

// Annex-B hoisting reaches through arbitrarily nested blocks to the function/program var scope
runBoth('hoistedDeclarationInScope/deeply nested block-function shadow', '{ { function Map() {} } } var x = Map;', (adapter, prog, lbl) => {
  checkTruthy(lbl, !!hoistedDeclarationInScope(null, pickMapInit(adapter, prog), 'Map'));
}, undefined, 'script');

// --- statement-host type-set lattice (canonical single source of truth, built by ADDITION) ---
check('RUNTIME_BLOCK_TYPES members (the atom)', [...RUNTIME_BLOCK_TYPES].sort().join(','), 'BlockStatement,StaticBlock');
// brace = runtime blocks + the TS namespace body
check(
  'BRACE_STATEMENT_HOST_TYPES = runtime blocks + TSModuleBlock',
  [...BRACE_STATEMENT_HOST_TYPES].sort().join(','),
  'BlockStatement,StaticBlock,TSModuleBlock',
);
// host = brace blocks + the unbraced Program
check(
  'STATEMENT_LIST_HOST_TYPES = brace + Program',
  [...STATEMENT_LIST_HOST_TYPES].sort().join(','),
  'BlockStatement,Program,StaticBlock,TSModuleBlock',
);
// source-order = runtime blocks + Program (the TS namespace body is excluded by intent)
check(
  'SOURCE_ORDER_STATEMENT_HOST_TYPES = runtime blocks + Program',
  [...SOURCE_ORDER_STATEMENT_HOST_TYPES].sort().join(','),
  'BlockStatement,Program,StaticBlock',
);
// lexical-scope hosts carry the TS namespace body too, so consumers compose the set instead of
// re-adding `TSModuleBlock` by hand next to it
checkTruthy('LET_SCOPE_HOST_TYPES carries TSModuleBlock', LET_SCOPE_HOST_TYPES.has('TSModuleBlock'));
// the same subsumption on the type-walk side: both node types a hand-written walk clause used to
// re-add are members of the type-only catalogue, so the catalogue answers first
checkTruthy('isTypeAnnotationNodeType/TSInterfaceBody', isTypeAnnotationNodeType('TSInterfaceBody'));
checkTruthy('isTypeAnnotationNodeType/TSTypeParameter', isTypeAnnotationNodeType('TSTypeParameter'));

// resolveKey: a computed key whose prefix carries a side effect resolves to its tail by default
// (member-access captures the effect separately), but a caller WITHOUT an effects channel passes
// bailOnSideEffectKey to leave it unresolved - so the destructure is skipped rather than dropping
// the effect (babel) or feeding the text composer an unplaceable needle (unplugin). minimal
// resolveKey-adapter: only the string-literal contract is exercised here (both parser shapes)
const keyAdapter = {
  isStringLiteral(n) { return n.type === 'StringLiteral' || (n.type === 'Literal' && typeof n.value === 'string'); },
  getStringValue(n) { return n.value; },
  method: 'usage-pure',
};
runBoth('resolveKey/side-effecting computed key', '({ [(eff(), "from")]: x } = Array);', (adapter, prog, lbl) => {
  const seq = adapter.pickPath(prog, 'SequenceExpression').node;
  check(`${ lbl }/default peels tail`, resolveKey({ node: seq, computed: true, adapter: keyAdapter }), 'from');
  check(`${ lbl }/bailOnSideEffectKey returns null`, resolveKey({ node: seq, computed: true, adapter: keyAdapter, bailOnSideEffectKey: true }), null);
});

// a side-effect-FREE sequence key is droppable, so the flag does NOT bail it
runBoth('resolveKey/side-effect-free sequence key not bailed', '({ [(0, "from")]: x } = Array);', (adapter, prog, lbl) => {
  const seq = adapter.pickPath(prog, 'SequenceExpression').node;
  check(`${ lbl }/keeps tail under flag`, resolveKey({ node: seq, computed: true, adapter: keyAdapter, bailOnSideEffectKey: true }), 'from');
});

// --- tagSymbolSourcedPropMeta / computedPropKeyHostsMachinery (symbol-key provenance) ---

// a folded 'Symbol.X' key is tagged symbolSourced ONLY when the source is a real well-known-
// symbol reference; string spellings (literal / template / `+`-concat) stay untagged so
// symbol-routed consumers leave them as plain property reads
const provenanceAdapter = {
  isStringLiteral(n) { return n.type === 'StringLiteral' || (n.type === 'Literal' && typeof n.value === 'string'); },
  getStringValue(n) { return n.value; },
  hasBinding({ scope, name }) { return !!scope?.getBinding?.(name); },
  method: 'usage-pure',
};
// babel exposes destructure props as ObjectProperty, oxc as Property
function pickProp(adapter, prog) {
  return adapter.pickPath(prog, 'ObjectProperty') ?? adapter.pickPath(prog, 'Property');
}
const PROVENANCE_CASES = [
  ['real symbol ref', 'const { [Symbol.iterator]: it } = arr;', true],
  ['SE-prefixed real symbol ref', 'const { [(eff(), Symbol.iterator)]: it } = arr;', true],
  ['string literal spelling', "const { ['Symbol.iterator']: it } = arr;", false],
  ['template spelling', 'const { [`Symbol.iterator`]: it } = arr;', false],
  ['concat spelling', "const { ['Symbol.' + 'iterator']: it } = arr;", false],
];
for (const [name, code, expected] of PROVENANCE_CASES) {
  runBoth(`tagSymbolSourcedMeta/${ name }`, code, (adapter, prog, lbl) => {
    const prop = pickProp(adapter, prog);
    const meta = tagSymbolSourcedMeta({
      meta: { kind: 'property', object: null, key: 'Symbol.iterator', placement: null },
      keyNode: prop.node.key,
      computed: prop.node.computed,
      scope: prop.scope,
      adapter: provenanceAdapter,
      path: prop,
    });
    check(lbl, !!meta.symbolSourced, expected);
    // the consumer-side predicate mirrors the tag: provenance + the iterator key
    check(`${ lbl }/consumer predicate`, isSourcedSymbolIteratorMeta(meta), expected);
  });
}

// machinery gate: real symbol / resolvable fold (incl. through an SE prefix) restructure a
// catch pattern; a string spelling of a symbol or an unresolvable fold hosts nothing and the
// pattern stays verbatim (key evaluation, incl. its SE, runs in place exactly once)
const MACHINERY_CASES = [
  ['real symbol ref', 'const { [Symbol.iterator]: it } = arr;', () => null, true],
  ['string spelling of a symbol', "const { ['Symbol.iterator']: it } = arr;", () => null, false],
  ['SE-prefixed resolvable key', "const { [(eff(), 'at')]: it } = arr;", () => ({ kind: 'instance' }), true],
  ['SE-prefixed unresolvable key', "const { [(eff(), 'zzz')]: it } = arr;", () => null, false],
  ['resolvable fold', "const { ['a' + 't']: it } = arr;", () => ({ kind: 'instance' }), true],
  ['unresolvable fold', "const { ['some.key']: it } = arr;", () => null, false],
  ['non-computed key', 'const { at: it } = arr;', () => ({ kind: 'instance' }), false],
];
for (const [name, code, resolvePure, expected] of MACHINERY_CASES) {
  runBoth(`computedPropKeyHostsMachinery/${ name }`, code, (adapter, prog, lbl) => {
    const prop = pickProp(adapter, prog);
    check(lbl, computedPropKeyHostsMachinery({
      propNode: prop.node,
      scope: prop.scope,
      adapter: provenanceAdapter,
      path: prop,
      resolvePure,
    }), expected);
  });
}

// --- collectMemberUnionCandidates (usage-global reachable-key union) ---

// an UNRESOLVED receiver still unions its reachable keys as typeless prototype metas; a static
// receiver keeps static-placement extras; no reassignment yields no extras. cross-parser so the
// binding-violation enumeration agrees between babel and estree scopes
const unionAdapter = {
  ...provenanceAdapter,
  method: 'usage-global',
  getBinding({ scope, name }) { return scope?.getBinding?.(name); },
  hasBinding({ scope, name }) { return !!scope?.getBinding?.(name); },
};
for (const [source, expected] of [
  ['for (const ctor of [Array]) { ctor.from; }', ['Array']],
  ['for (const ctor of [Array, Array]) { ctor.from; }', ['Array']],
  ['for (const ctor of [Array]) { const Array = {}; ctor.from; }', ['Array']],
  ['function f(Array) { for (const ctor of [Array]) { ctor.from; } }', []],
  ['for (const ctor in [Array]) { ctor.from; }', []],
  ['for (const ctor of values) { ctor.from; }', []],
  ['for (const ctor of [{ from: custom }]) { ctor.from; }', []],
  // a PATTERN head pairs each element as a declarator pairs its init: an inline literal, and a
  // CALL element through the call canon - a factory, a parameter-filled slot, the assignment head
  ['for (const { a: ctor } of [{ a: Array }]) { ctor.from; }', ['Array']],
  ['const f = () => ({ a: Array }); for (const { a: ctor } of [f()]) { ctor.from; }', ['Array']],
  ['const f = x => ({ a: x }); for (const { a: ctor } of [f(Array)]) { ctor.from; }', ['Array']],
  ['const f = () => ({ a: Array }); let ctor; for ({ a: ctor } of [f()]) { ctor.from; }', ['Array']],
  ['const f = () => ({ a: Array }); for (const { a: ctor } of [f(), { a: Map }]) { ctor.from; }', ['Array', 'Map']],
]) runBoth(`alias guard candidates from a for-of head/${ source }`, source, (adapter, prog, lbl) => {
  const read = adapter.pickPath(prog, 'MemberExpression', p => p.node.object?.name === 'ctor');
  const getBinding = wrapScopeBindingLookup((scope, name) => scope.getBinding(name));
  const bindingAdapter = { ...unionAdapter, getBinding, hasBinding: ({ scope, name, path }) => !!getBinding({ scope, name, path }) };
  checkDeep(lbl, aliasWriteCtorNames({ name: 'ctor', scope: read.scope, path: read, adapter: bindingAdapter }), expected);
});
// ... and a DECLARATOR pattern pairs its init the same way at every level: a level whose value is a
// selection pairs each arm, one that is a call pairs what the call canon yields - a parameter-filled
// slot, every literal disagreeing returns spell - each value resolving where it is spelled, so a
// callee's local namesake is not the global
for (const [source, expected] of [
  ['const { a: ctor } = flag ? { a: Array } : { a: Map }; ctor.from;', ['Array', 'Map']],
  ['const { k: { a: ctor } } = { k: flag ? { a: Array } : { a: Map } }; ctor.from;', ['Array', 'Map']],
  ['const f = () => ({ a: Array }); const { k: { a: ctor } } = { k: f() }; ctor.from;', ['Array']],
  ['const f = x => ({ a: x }); const { k: { a: ctor } } = { k: f(Array) }; ctor.from;', ['Array']],
  ['function f() { if (flag) return { a: Array }; return { a: Map }; } const { k: { a: ctor } } = { k: f() }; ctor.from;', ['Array', 'Map']],
  ['const f = () => ({ k: flag ? { a: Array } : { a: Map } }); const { k: { a: ctor } } = f(); ctor.from;', ['Array', 'Map']],
  ['function f() { const Array = {}; return { a: Array }; } const { k: { a: ctor } } = { k: f() }; ctor.from;', []],
  ['{ const Array = {}; var f = () => ({ a: Array }); } const { k: { a: ctor } } = { k: f() }; ctor.from;', []],
]) runBoth(`alias guard candidates from a declarator pattern/${ source }`, source, (adapter, prog, lbl) => {
  const read = adapter.pickPath(prog, 'MemberExpression', p => p.node.object?.name === 'ctor');
  const getBinding = wrapScopeBindingLookup((scope, name) => scope.getBinding(name));
  const bindingAdapter = { ...unionAdapter, getBinding, hasBinding: ({ scope, name, path }) => !!getBinding({ scope, name, path }) };
  checkDeep(lbl, aliasWriteCtorNames({ name: 'ctor', scope: read.scope, path: read, adapter: bindingAdapter }).toSorted(), expected);
});
function unionExtras(adapter, prog, receiverIsStatic) {
  const member = adapter.pickPath(prog, 'MemberExpression', p => p.node.computed);
  return collectMemberUnionCandidates({
    objectNode: member.node.object,
    computedKeyNode: member.node.property,
    primaryObject: receiverIsStatic ? 'Array' : null,
    primaryKey: 'at',
    scope: member.scope,
    adapter: unionAdapter,
    path: member,
  });
}
runBoth(
  'collectMemberUnionCandidates/unresolved receiver unions reachable key',
  'let k = "at"; if (c) k = "flat"; const arr = [1]; arr[k];',
  (adapter, prog, lbl) => {
    const extras = unionExtras(adapter, prog, false);
    checkDeep(lbl, extras, [{ kind: 'property', object: null, key: 'flat', placement: 'prototype', receiverHint: null }]);
  },
);
runBoth(
  'collectMemberUnionCandidates/static receiver keeps static extras',
  'let k = "at"; if (c) k = "flat"; Array[k];',
  (adapter, prog, lbl) => {
    const extras = unionExtras(adapter, prog, true);
    checkDeep(lbl, extras, [{ kind: 'property', object: 'Array', key: 'flat', placement: 'static', receiverHint: 'function' }]);
  },
);
runBoth(
  'collectMemberUnionCandidates/no reassignment yields no extras',
  'const k = "at"; const arr = [1]; arr[k];',
  (adapter, prog, lbl) => {
    checkDeep(lbl, unionExtras(adapter, prog, false), []);
  },
);
// a PATTERN-bound alias reaches the union through its slot's values, each branching value
// unfolded to its arms: the object-slot, array-slot and nested spellings of one union enumerate
// alike (`m` is unbound and resolves to nothing; `Array` and `Map` are the arms)
for (const [source, expected] of [
  ['const { a: A } = { a: c ? Array : Map }; A.from;', ['Array', 'Map']],
  ['const { a: A } = { a: m || Array }; A.from;', ['Array']],
  ['const { a: A = Map } = { a: Array }; A.from;', ['Map', 'Array']],
  ['const { n: { a: A } } = { n: { a: c ? Array : Map } }; A.from;', ['Array', 'Map']],
  ['const [A] = [c ? Array : Map]; A.from;', ['Array', 'Map']],
  ['const { a: A } = { a: Array }; A.from;', ['Array']],
  // ... and an init that is a CALL pairs through the call canon's returned literal: a factory, the
  // array twin, a parameter-filled slot, a nested slot, an IIFE, a branching slot, and disagreeing
  // free returns as a union (a method of a literal needs the binding node types this adapter
  // withholds; the fixture pair holds that shape)
  ['const f = () => ({ a: Array }); const { a: A } = f(); A.from;', ['Array']],
  ['const f = () => [Array]; const [A] = f(); A.from;', ['Array']],
  ['const f = x => ({ a: x }); const { a: A } = f(Array); A.from;', ['Array']],
  ['const f = x => ({ a: Array, b: x }); const { b: A } = f(Map); A.from;', ['Map']],
  ['const f = () => ({ n: { a: Array } }); const { n: { a: A } } = f(); A.from;', ['Array']],
  ['const { a: A } = (() => ({ a: Array }))(); A.from;', ['Array']],
  ['const f = () => ({ a: c ? Array : Map }); const { a: A } = f(); A.from;', ['Array', 'Map']],
  ['function f() { if (c) return { a: Map }; return { a: Array }; } const { a: A } = f(); A.from;', ['Array', 'Map']],
  // ... and the pattern ASSIGNMENT forms of the same pairing, reached through the reassignment
  // enumeration's call sites
  ['const f = () => ({ a: Array }); let A; ({ a: A } = f()); A.from;', ['Array']],
  ['const f = () => [Array]; let A; [A] = f(); A.from;', ['Array']],
  ['const f = x => ({ a: x }); let A; ({ a: A } = f(Map)); A.from;', ['Map']],
  ['const f = () => ({ a: Array }); const g = () => ({ a: Map }); let A; ({ a: A } = flag ? f() : g()); A.from;', ['Array', 'Map']],
  // ... and a CHAIN (a callee returning another call) unions on through to the literal, and an
  // OPTIONAL call pairs like a plain one on both parsers - the union reads through the chain marker
  ['const f = () => ({ a: Array }); const g = () => f(); const { a: A } = g(); A.from;', ['Array']],
  ['const f = () => ({ a: Array }); const { a: A } = f?.(); A.from;', ['Array']],
]) runBoth(`collectMemberUnionCandidates/pattern-bound alias slot union ${ source }`, source, (adapter, prog, lbl) => {
  const read = adapter.pickPath(prog, 'MemberExpression', p => p.node.object?.name === 'A');
  const extras = collectMemberUnionCandidates({
    objectNode: read.node.object,
    computedKeyNode: null,
    primaryObject: null,
    primaryKey: 'from',
    scope: read.scope,
    adapter: unionAdapter,
    path: read,
  });
  checkDeep(lbl, extras.map(m => [m.object, m.key, m.placement]), expected.map(object => [object, 'from', 'static']));
});
// the ONE value an invocation stands for: a literal return in both flavors, whatever spelling the
// value walks follow - an optional call to a proven callee (the ESTree chain marker peeled like a
// paren), a tag, a `new` over a constructible callee, an `await` of a non-thenable. a returned CALL
// unions on in usage-global and is declined by pure, where not every route steps the chain; a `new`
// over an arrow throws and an awaited thenable resolves through its `then`, so both yield nothing
for (const [name, source, pure, global] of [
  ['literal return', 'const f = () => [Array]; f();', 'ArrayExpression', 'ArrayExpression'],
  ['returned call', 'const f = () => [Array]; const g = () => f(); g();', null, 'CallExpression'],
  ['optional call', 'const f = () => [Array]; f?.();', 'ArrayExpression', 'ArrayExpression'],
  ['tagged call', 'const f = () => [Array]; f`x`;', 'ArrayExpression', 'ArrayExpression'],
  ['constructor call', 'function F() { return [Array]; } new F();', 'ArrayExpression', 'ArrayExpression'],
  ['arrow constructed', 'const F = () => [Array]; new F();', null, null],
  ['awaited call', 'const f = () => [Array]; await f();', 'ArrayExpression', 'ArrayExpression'],
  ['awaited thenable', 'const f = () => ({ then() {}, k: Array }); await f();', null, null],
  ['awaited spread', 'const f = () => ({ ...o, k: Array }); await f();', null, null],
]) {
  runBoth(`callYieldedLiteral/${ name }`, source, (adapter, prog, lbl) => {
    const statements = adapter.collectPaths(prog, 'ExpressionStatement');
    const call = unwrapRuntimeExpr(statements.at(-1).node.expression);
    for (const [method, expected] of [['usage-pure', pure], ['usage-global', global]]) {
      const answer = callYieldedLiteral({
        node: call,
        readNode: call,
        seen: new Set(),
        ctx: { scope: statements.at(-1).scope, adapter: { ...unionAdapter, method }, path: statements.at(-1) },
      });
      check(`${ lbl } ${ method }`, answer?.literal?.type ?? null, expected);
    }
  });
}
// the reassignment enumeration's `complete` is an INCOMPLETENESS verdict: a pattern write pairing
// the alias past a spread reads only the statics after it (open), an exact pairing before the
// spread is closed, and a deeply nested branching write unfolds to every arm with no step budget
// truncating the set - the open arm at the bottom stays enumerable
function enumerate(adapter, prog, name) {
  const declarator = adapter.pickPath(prog, 'VariableDeclarator', p => p.node.id?.name === name);
  const usage = adapter.pickPath(prog, 'MemberExpression', p => p.node.object?.name === name);
  const binding = declarator.scope?.getBinding?.(name);
  if (!binding) throw new Error(`no binding for ${ name }`);
  const { nodes, complete } = reassignmentValueEnumeration({
    binding,
    usagePath: usage,
    name,
    ctx: { scope: usage.scope, adapter: unionAdapter, path: usage },
  });
  return { names: nodes.map(node => node.name), complete };
}
for (const [source, names, complete] of [
  ['let O = Object; if (c) [, O] = [...xs, Object]; O.entries;', ['Object'], false],
  ['let O = Object; if (c) ({ "1": O } = [...xs, Object]); O.entries;', ['Object'], false],
  ['let O = Object; if (c) [O] = [Map, ...xs]; O.entries;', ['Map'], true],
  ['let O = Object; if (c) ({ "0": O } = [Map, ...xs]); O.entries;', ['Map'], true],
  ['let O = Object; if (c) O = d ? Map : Object; O.entries;', ['Map', 'Object'], true],
  ['let O; ({ K: O } = c ? { K: Map } : { K: Object }); O.entries;', ['Map', 'Object'], true],
  ['let O; [O] = c ? [Map] : [Object]; O.entries;', ['Map', 'Object'], true],
  ['let O; [O] = c ? [Map] : unknown(); O.entries;', ['Map'], false],
  ['let O; ({ K: O } = c ? { K: Map } : unknown()); O.entries;', ['Map'], false],
  ['let O; ({ K: O } = c ? { K: Map } : {}); O.entries;', ['Map'], false],
  ['let O; [, O] = c ? [...xs, Map] : [0, Object]; O.entries;', ['Map', 'Object'], false],
  ['let O; ({ K: O } = c ? (x = { K: Map }) : { K: Object }); O.entries;', ['Map', 'Object'], true],
  ['let O; ({ nested: { K: O } } = c ? { nested: { K: Map } } : { nested: { K: Object } }); O.entries;', ['Map', 'Object'], true],
]) runBoth(`reassignmentValueEnumeration/completeness ${ source }`, source, (adapter, prog, lbl) => {
  checkDeep(lbl, enumerate(adapter, prog, 'O'), { names, complete });
});
{
  let chain = 'maybe';
  for (let i = 0; i < 40; i++) chain = `(c${ i } ? ${ chain } : Object)`;
  runBoth(
    'reassignmentValueEnumeration/deep branching write unfolds every arm',
    `let O = Object; O = ${ chain }; O.entries;`,
    (adapter, prog, lbl) => {
      const { names, complete } = enumerate(adapter, prog, 'O');
      checkDeep(
        lbl,
        { first: names[0], arms: names.length, objects: names.filter(n => n === 'Object').length, complete },
        { first: 'maybe', arms: 41, objects: 40, complete: true },
      );
    },
  );
}
// a write the next unconditional one overwrites before the read installs nothing it sees: the union
// drops it in either method, whose identity guards and imports read the same set
for (const method of ['usage-pure', 'usage-global']) {
  runBoth(
    `reassignmentValueEnumeration/superseded write ${ method }`,
    'let C = Iterator; C = Object; C = Map; const read = () => C.groupBy; C = Set;',
    (adapter, prog, lbl) => {
      const declarator = adapter.pickPath(prog, 'VariableDeclarator', p => p.node.id?.name === 'C');
      const usage = adapter.pickPath(prog, 'MemberExpression', p => p.node.object?.name === 'C');
      const { nodes } = reassignmentValueEnumeration({
        binding: declarator.scope.getBinding('C'),
        usagePath: usage,
        name: 'C',
        ctx: { scope: usage.scope, adapter: { ...unionAdapter, method }, path: usage },
      });
      checkDeep(lbl, nodes.map(node => node.name), ['Map', 'Set']);
    },
  );
}
// the prototype-navigated producer forces prototype placement: a reachable ctor value read
// through `.prototype` dispatches the key as ITS prototype method, never as a static
runBoth(
  'collectMemberUnionCandidates/placement override types the reachable ctor as prototype',
  'let C = Array; if (c) C = String; C.prototype.includes;',
  (adapter, prog, lbl) => {
    const proto = adapter.pickPath(prog, 'MemberExpression', p => p.node.property?.name === 'prototype');
    const extras = collectMemberUnionCandidates({
      objectNode: proto.node.object,
      computedKeyNode: null,
      primaryObject: null,
      primaryKey: 'includes',
      placement: 'prototype',
      scope: proto.scope,
      adapter: unionAdapter,
      path: proto,
    });
    checkDeep(lbl, extras, [{ kind: 'property', object: 'String', key: 'includes', placement: 'prototype', receiverHint: null }]);
  },
);

// --- the `extends` base as a union receiver (helpers/class-walk) ---

// `super.<static>` in a static method reads the base's static surface, so an AMBIGUOUS base owes
// the same reachable union a member read off the same slot owes - and how the base is SPELLED is
// no part of that question. an Identifier-only admission enumerated nothing for a hop, and a base
// naming no value at all built no meta to hang the enumeration on.
// the binding view is the plugin-shaped one the value walks consult: the declarator NODE, its own
// scope and its writes - a raw parser binding answers none of those and every alias hop bails
const superBaseAdapter = {
  method: 'usage-global',
  isStringLiteral(node) { return node.type === 'StringLiteral' || (node.type === 'Literal' && typeof node.value === 'string'); },
  getStringValue(node) { return node.value; },
  hasBinding({ scope, name }) { return !!scope?.getBinding?.(name); },
  isMutatedStatic() { return false; },
  getBinding({ scope, name }) {
    const binding = scope?.getBinding?.(name);
    return binding ? {
      node: binding.path?.node ?? null,
      kind: binding.kind,
      name,
      constantViolations: binding.constantViolations ?? [],
      scope: binding.path?.scope ?? scope,
      declarationPath: binding.path ?? null,
      path: binding.path ?? null,
    } : null;
  },
  // a build backing every definition it is asked about: a selection decides by its operand's own
  // definition alone
  served() { return { substituted: false }; },
};
function superStaticMeta(adapter, prog, method = 'usage-global') {
  const { resolveStaticInheritedMember } = createClassHelpers({
    t: adapter.name === 'babel' ? babelTypes : estreeTypes,
    adapter: { ...superBaseAdapter, method },
    resolveKey,
    attachUnionExtras: attachMemberUnionExtras,
    containerReceiverName: staticContainerReceiverName,
  });
  const read = adapter.pickPath(prog, 'MemberExpression', p => p.node.object?.type === 'Super');
  return resolveStaticInheritedMember(read);
}
// The heritage alone already pulls in WeakMap modules in global mode. Check the receiver
// at the super site itself so an instance-only key cannot masquerade as a static lookup.
for (const [member, source, expected] of [
  ['static prototype-only', 'class A extends WeakMap { static read(k) { return super.getOrInsert(k, 1); } }', ['WeakMap', 'static']],
  ['instance prototype-only', 'class A extends WeakMap { read(k) { return super.getOrInsert(k, 1); } }', null],
  ['static inherited', 'class A extends Array { static read(xs) { return super.from(xs); } }', ['Array', 'static']],
]) runBoth(`resolveStaticInheritedMember/distinguishes ${ member }`, source, (adapter, prog, lbl) => {
  const meta = superStaticMeta(adapter, prog);
  checkDeep(lbl, meta && [meta.object, meta.placement], expected);
});
function staticExtra(object) {
  return { kind: 'property', object, key: 'from', placement: 'static', receiverHint: 'function', inheritedStatic: true };
}
// one class shape throughout, so a row differs only in how its base is spelled
function staticRead(base) {
  return `class X extends ${ base } { static go() { return super.from("ab"); } }`;
}
const AMBIGUOUS_SLOT = 'let N = { Base: Boolean }; if (c) N = { Base: Array }; ';
const AMBIGUOUS_ALIAS = 'let B = Boolean; if (c) B = Array; ';
const REACHES_ARRAY = [staticExtra('Array')];
const REACHES_BOTH = [staticExtra('Boolean'), staticExtra('Array')];
const SUPER_BASE_SPELLINGS = [
  ['bare reassigned alias', AMBIGUOUS_ALIAS + staticRead('B'), REACHES_ARRAY],
  // a branching INIT decides nothing either, so no arm is the primary and BOTH enumerate
  ['bare branching init', `let B = c ? Boolean : Array; ${ staticRead('B') }`, [staticExtra('Boolean'), staticExtra('Array')]],
  ['container hop', AMBIGUOUS_SLOT + staticRead('N.Base'), REACHES_ARRAY],
  ['nested container hop', `${ AMBIGUOUS_SLOT }const NN = { inner: N }; ${ staticRead('NN.inner.Base') }`, REACHES_ARRAY],
  ['alias of the container', `${ AMBIGUOUS_SLOT }const M = N; ${ staticRead('M.Base') }`, REACHES_ARRAY],
  ['optional hop', AMBIGUOUS_SLOT + staticRead('N?.Base'), REACHES_ARRAY],
  [
    'class-static slot',
    `class S0 { static Base = Boolean; } class S1 { static Base = Array; } let S = S0; if (c) S = S1; ${ staticRead('S.Base') }`,
    REACHES_ARRAY,
  ],
  ['iife over the alias', AMBIGUOUS_ALIAS + staticRead('(() => B)()'), REACHES_ARRAY],
  // ... and the branching spellings of the same reachability: what the arms are is one question
  // (the fallback-branch canon), and a hop spelling must answer it exactly as the bare alias does
  ['branching slot', `const N = { Base: c ? Boolean : Array }; ${ staticRead('N.Base') }`, REACHES_BOTH],
  ['branching container', `const N = c ? { Base: Boolean } : { Base: Array }; ${ staticRead('N.Base') }`, REACHES_BOTH],
  [
    'branching container alias',
    `const NL = { Base: Boolean }; const NR = { Base: Array }; const N = c ? NL : NR; ${ staticRead('N.Base') }`,
    REACHES_BOTH,
  ],
  ['branching array element', `const N = [c ? Boolean : Array]; ${ staticRead('N[0]') }`, REACHES_BOTH],
  ['branching nested slot', `const N = { inner: { Base: c ? Boolean : Array } }; ${ staticRead('N.inner.Base') }`, REACHES_BOTH],
  ['logical-defaulted slot', `const N = { Base: globalThis.Boolean ?? Array }; ${ staticRead('N.Base') }`, REACHES_BOTH],
  // ... while a `??` its served left DECIDES (a global never nullish) reaches that left alone - the dead
  // right is no arm (`deadFallbackRight`), and enumerating it injected a static nothing reads - and so does
  // a bare name, which an engine lacking the global throws on before the right could run
  ['decided logical-defaulted slot', `const N = { Base: Map ?? Array }; ${ staticRead('N.Base') }`, [staticExtra('Map')]],
  ['bare logical-defaulted slot', `const N = { Base: Boolean ?? Array }; ${ staticRead('N.Base') }`, [staticExtra('Boolean')]],
];
for (const [name, code, extras] of SUPER_BASE_SPELLINGS) {
  runBoth(`resolveStaticInheritedMember/union survives the ${ name }`, code, (adapter, prog, lbl) => {
    checkDeep(lbl, superStaticMeta(adapter, prog)?.extraCandidates ?? null, extras);
  });
  // pure substitutes a base it can PROVE and never enumerates: the choke is usage-global-only, so
  // the carrier these spellings ride is dropped again and the read stays native
  runBoth(`resolveStaticInheritedMember/pure keeps the ${ name } native`, code, (adapter, prog, lbl) => {
    check(lbl, superStaticMeta(adapter, prog, 'usage-pure')?.object ?? null, null);
  });
}
// the boundaries: an unambiguous base names its own constructor and enumerates nothing beside it,
// a base no walk can name builds no carrier at all, and a USER class among the arms is no global -
// only the global arm becomes a candidate, and a candidate whose constructor has no such static
// resolves to no module (the fixtures record the empty import set that follows)
const SUPER_BASE_BOUNDARIES = [
  ['unambiguous hop base', `const N = { Base: Array }; ${ staticRead('N.Base') }`, 'Array', null],
  ['unambiguous bare base', `const B = Array; ${ staticRead('B') }`, 'Array', null],
  ['parameter base', `function h(P) { ${ staticRead('P') } return X; }`, null, null],
  ['opaque call base', staticRead('mk()'), null, null],
  [
    'user class among the arms',
    `class L {} let N = { Base: L }; if (c) N = { Base: Boolean }; ${ staticRead('N.Base') }`,
    null,
    [staticExtra('Boolean')],
  ],
  // the arms are answered by the canonical branch enumeration, so a value naming no global -
  // a user class, a local, a literal - contributes nothing here either
  ['branching arms naming no global', `class L {} class R {} const N = { Base: c ? L : R }; ${ staticRead('N.Base') }`, null, null],
  ['branching arms with one user class', `class L {} const N = { Base: c ? L : Array }; ${ staticRead('N.Base') }`, null, REACHES_ARRAY],
  ['branching arms that are not constructors', `const N = { Base: c ? 1 : "s" }; ${ staticRead('N.Base') }`, null, null],
  ['branching arm that is a bare local', `const N = { Base: (c && Boolean) || Array }; ${ staticRead('N.Base') }`, null, REACHES_BOTH],
];
for (const [name, code, object, extras] of SUPER_BASE_BOUNDARIES) {
  runBoth(`resolveStaticInheritedMember/${ name }`, code, (adapter, prog, lbl) => {
    const meta = superStaticMeta(adapter, prog);
    check(`${ lbl }/object`, meta?.object ?? null, object);
    checkDeep(`${ lbl }/extras`, meta?.extraCandidates ?? null, extras);
  });
}

// Inheritance uses the same finite analysis budget as aliases, including cyclic inputs.
for (const [depth, expected] of [[3, 'Array'], [64, 'Array'], [65, null]]) {
  const code = Array.from({ length: depth }, (_, index) => `class C${ index } extends ${ index ? `C${ index - 1 }` : 'Array' } {
    ${ index === depth - 1 ? 'static read() { return super.from([]); }' : '' }
  }`).join('\n');
  runBoth(`resolveStaticInheritedMember/depth ${ depth }`, code, (adapter, prog, lbl) => {
    check(lbl, superStaticMeta(adapter, prog, 'usage-pure')?.object ?? null, expected);
  });
}
runBoth('resolveStaticInheritedMember/cyclic class', 'class C extends C { static read() { return super.from([]); } }', (adapter, prog, lbl) => {
  check(lbl, superStaticMeta(adapter, prog, 'usage-pure'), null);
});

// the destructure twin anchors at the ObjectProperty: the declarator host supplies the receiver
// alias, the prop key supplies the key alias; a non-global method or a fallback meta yields none
function destructureExtras(adapter, prog, meta, method = 'usage-global') {
  const prop = pickProp(adapter, prog);
  // the funnel runs in two phases so the meta's instance-free verdict reaches the PRIMARY dispatch
  // (`prepare` stamps it, `collect` enumerates) - the production caller orders them the same way
  return collectDestructureUnionCandidates(prepareDestructureUnion({
    meta,
    keyNode: prop.node.key,
    computed: prop.node.computed,
    scope: prop.scope,
    adapter: { ...unionAdapter, method },
    path: prop,
  }));
}
runBoth(
  'collectDestructureUnionCandidates/reassigned key on unresolved receiver',
  'let k = "at"; if (c) k = "flat"; const arr = [1]; const { [k]: v } = arr;',
  (adapter, prog, lbl) => {
    checkDeep(
      lbl,
      destructureExtras(adapter, prog, { kind: 'property', object: null, key: 'at', placement: null }),
      [{ kind: 'property', object: null, key: 'flat', placement: 'prototype', receiverHint: null }],
    );
  },
);
runBoth(
  'collectDestructureUnionCandidates/receiver alias reaching a constructor',
  'var M = [1]; if (c) M = Iterator; const { from } = M;',
  (adapter, prog, lbl) => {
    checkDeep(
      lbl,
      destructureExtras(adapter, prog, { kind: 'property', object: null, key: 'from', placement: null }),
      [{ kind: 'property', object: 'Iterator', key: 'from', placement: 'static', receiverHint: 'function' }],
    );
  },
);
runBoth(
  'collectDestructureUnionCandidates/usage-pure yields none',
  'let k = "at"; if (c) k = "flat"; const arr = [1]; const { [k]: v } = arr;',
  (adapter, prog, lbl) => {
    checkDeep(lbl, destructureExtras(adapter, prog, { kind: 'property', object: null, key: 'at', placement: null }, 'usage-pure'), []);
  },
);
// a param-default host supplies the receiver alias like a declarator init does
runBoth(
  'collectDestructureUnionCandidates/param-default host supplies the receiver alias',
  'var M = [1]; if (c) M = Iterator; function f({ from } = M) { return from; }',
  (adapter, prog, lbl) => {
    checkDeep(
      lbl,
      destructureExtras(adapter, prog, { kind: 'property', object: null, key: 'from', placement: null }),
      [{ kind: 'property', object: 'Iterator', key: 'from', placement: 'static', receiverHint: 'function' }],
    );
  },
);

// the array-wrapper peel COLLECTS the sequence prefixes of every CONSUMED wrapper level
// (source order) - the flatten discards those levels, so both emitters re-emit effects from
// this list; a bail keeps the original init and commits nothing
runBoth(
  'peelArrayWrapperPair/collects consumed wrapper-level SE prefixes in order',
  'const [[{ x }]] = (o(), [(m(), [(i(), globalThis)])]);',
  (adapter, prog, lbl) => {
    const decl = adapter.pickPath(prog, 'VariableDeclarator');
    const { init, peeledPrefixes } = peelArrayWrapperPair({ pattern: decl.node.id, init: decl.node.init });
    const names = peeledPrefixes.map(e => e.callee?.name);
    checkDeep(lbl, names, ['o', 'm']);
    // babel strips the paren node, oxc keeps it around the leaf's sequence - both carry the prefix
    check(`${ lbl } leaf keeps its own prefix`, /^(?:Parenthesized|Sequence)Expression$/.test(init?.type), true);
  },
);
// a pattern hop names a MISSING-ABLE ctor when the pure flavor ships that ctor as an entry of its own:
// a sentinel or a raw residual read under such a hop would read the native ctor off the realm. an
// always-present hop, a proxy-global name and a computed key never do
runBoth(
  'hopNamesMissingAbleCtor/asks the pure entry of a hop that spells a slot',
  'const { Map: { groupBy }, Iterator: { from }, Object: { keys }, globalThis: { self }, [k]: { at }, ["Map"]: { has } } = globalThis;',
  (adapter, prog, lbl) => {
    const decl = adapter.pickPath(prog, 'VariableDeclarator');
    function resolve(name) {
      return name === 'Map' || name === 'Iterator' ? { entry: `actual/${ name.toLowerCase() }/constructor` } : null;
    }
    const verdicts = decl.node.id.properties.map(hop => hopNamesMissingAbleCtor(hop, resolve));
    checkDeep(lbl, verdicts, [true, true, false, false, false, true]);
  },
);
// the OBJECT level of the same peel: a sole-key hop pairs with the slot it names - a GETTER too,
// where its body is one pure return. what the literal still OWES does not keep the claim native: an
// effect-bearing sibling (and a spread ahead of the key) pairs and leaves the literal ALIVE, the way
// a spread-bearing array wrapper does. what keeps the level whole is what makes the KEY unsure or the
// read itself an effect: a spread that could override it, an unnameable key that could BE it at
// runtime, a getter body that runs an effect, and a paired value whose own `?.` belongs to the probe
// channel
runBoth(
  'peelArrayWrapperPair/object hop pairs the slot its sole key names',
  'const { w: { Map: m } } = { z: 1, w: globalThis };',
  (adapter, prog, lbl) => {
    const decl = adapter.pickPath(prog, 'VariableDeclarator');
    const { pattern, init } = peelArrayWrapperPair({ pattern: decl.node.id, init: decl.node.init });
    check(lbl, init?.type === 'Identifier' && init.name === 'globalThis', true);
    check(`${ lbl } pattern descends`, pattern?.properties?.[0]?.key?.name, 'Map');
  },
);
runBoth(
  'peelArrayWrapperPair/object hop keeps the level whole on every hazard',
  `const a = { w: globalThis, z: eff() };
   const b = { w: globalThis, ...extra };
   const c = { Q: globalThis, [k]: other };
   const d = { get w() { eff(); return globalThis; } };
   const e = { w: globalThis.window?.Array };`,
  (adapter, prog, lbl) => {
    const peeled = adapter.collectPaths(prog, 'VariableDeclarator').map(decl => {
      const pattern = { type: 'ObjectPattern', properties: [{
        type: 'ObjectProperty',
        key: { type: 'Identifier', name: decl.node.init.properties[0].key?.name ?? 'w' },
        computed: false,
        value: { type: 'ObjectPattern', properties: [] },
      }] };
      return peelArrayWrapperPair({ pattern, init: decl.node.init });
    });
    // the sibling effect pairs and keeps its literal alive; every other hazard leaves the level whole
    checkDeep(
      lbl,
      peeled.map((result, at) => result.init === adapter
        .collectPaths(prog, 'VariableDeclarator')[at].node.init),
      [false, true, true, true, true],
    );
    check(`${ lbl } sibling effect keeps the literal alive`, peeled[0].wrapperSurvives, true);
  },
);
runBoth('peelArrayWrapperPair/bail commits no prefixes', 'const [{ y }] = (o(), notAnArray);', (adapter, prog, lbl) => {
  const decl = adapter.pickPath(prog, 'VariableDeclarator');
  const { init, peeledPrefixes } = peelArrayWrapperPair({ pattern: decl.node.id, init: decl.node.init });
  checkDeep(lbl, peeledPrefixes, []);
  check(`${ lbl } init unchanged`, init, decl.node.init);
});
// an SE-bearing element the pattern does not bind keeps the level whole by default (its effect would
// vanish with the consumed wrapper); a host that lifts statements takes it HARVESTED instead -
// innermost level first, the order native runs them after the element - and a pure extra is never
// harvested. a SPREAD is never harvested either (no statement re-emits an iteration): a lifting host
// consumes the level and keeps its ARRAY alive instead, any other host bails
runBoth(
  'peelArrayWrapperPair/trailing effect bails unless the host lifts',
  'const [[{ x }]] = [[(i(), globalThis), a(), 7], b()];',
  (adapter, prog, lbl) => {
    const decl = adapter.pickPath(prog, 'VariableDeclarator');
    const kept = peelArrayWrapperPair({ pattern: decl.node.id, init: decl.node.init });
    check(`${ lbl } keeps the init`, kept.init, decl.node.init);
    checkDeep(`${ lbl } harvests nothing`, kept.trailingEffects, []);
    const lifted = peelArrayWrapperPair({ pattern: decl.node.id, init: decl.node.init, liftTrailing: true });
    check(`${ lbl } reaches the leaf`, /^(?:Parenthesized|Sequence)Expression$/.test(lifted.init?.type), true);
    checkDeep(`${ lbl } innermost first`, lifted.trailingEffects.map(e => e.callee?.name), ['a', 'b']);
    check(`${ lbl } two levels consumed`, lifted.consumedLevels.length, 2);
  },
);
runBoth(
  'peelArrayWrapperPair/spread extra keeps the wrapper alive for a lifting host, bails otherwise',
  'const [{ x }] = [(e(), globalThis), a(), ...rest];',
  (adapter, prog, lbl) => {
    const decl = adapter.pickPath(prog, 'VariableDeclarator');
    const kept = peelArrayWrapperPair({ pattern: decl.node.id, init: decl.node.init });
    check(`${ lbl } keeps the init`, kept.init, decl.node.init);
    check(`${ lbl } no survivor flagged`, kept.wrapperSurvives, false);
    const lifted = peelArrayWrapperPair({ pattern: decl.node.id, init: decl.node.init, liftTrailing: true });
    check(`${ lbl } reaches the leaf`, /^(?:Parenthesized|Sequence)Expression$/.test(lifted.init?.type), true);
    check(`${ lbl } wrapper survives`, lifted.wrapperSurvives, true);
    checkDeep(`${ lbl } harvests nothing off that level`, lifted.trailingEffects, []);
  },
);
// a level reached through a const ALIAS lives in the alias's own declaration: its extras run there
// and are never harvested, while an INLINE level above it still is
runBoth(
  'peelArrayWrapperPair/aliased level harvests nothing, the inline level above it does',
  'const w = [globalThis, a()]; const [[{ x }]] = [w, b()];',
  (adapter, prog, lbl) => {
    const decl = adapter.pickPath(prog, 'VariableDeclarator', p => p.node.id.type === 'ArrayPattern');
    const { init, trailingEffects } = peelArrayWrapperPair({
      pattern: decl.node.id,
      init: decl.node.init,
      scope: decl.scope,
      adapter: unionAdapter,
      path: decl,
      liftTrailing: true,
    });
    check(`${ lbl } reaches the aliased element`, init?.type === 'Identifier' && init.name === 'globalThis', true);
    checkDeep(`${ lbl } inline extra only`, trailingEffects.map(e => e.callee?.name), ['b']);
  },
);
// a PATTERN-bound wrapper alias derefs through its slot's unique pairing, like the plain-const
// spelling - the walk lands on the aliased literal's element
runBoth(
  'peelArrayWrapperPair/pattern-bound alias derefs its unique slot',
  'const [wrapper] = [[globalThis]]; const [{ x }] = wrapper;',
  (adapter, prog, lbl) => {
    const decl = adapter.pickPath(prog, 'VariableDeclarator', p => p.node.id?.elements?.[0]?.type === 'ObjectPattern');
    const { pattern, init } = peelArrayWrapperPair({
      pattern: decl.node.id,
      init: decl.node.init,
      scope: decl.scope,
      adapter: unionAdapter,
      path: decl,
    });
    check(lbl, init?.name, 'globalThis');
    check(`${ lbl } pattern peeled`, pattern?.type, 'ObjectPattern');
  },
);
// ... but a spread at the alias's own declarator makes the slot's union INCOMPLETE - the lone
// enumerable candidate is not what the runtime may hand the slot, so the pure-precision walk
// declines and the pair stays whole
runBoth(
  'peelArrayWrapperPair/spread-shifted alias slot declines',
  'const xs = []; const [wrapper] = [...xs, [globalThis]]; const [{ x }] = wrapper;',
  (adapter, prog, lbl) => {
    const decl = adapter.pickPath(prog, 'VariableDeclarator', p => p.node.id?.elements?.[0]?.type === 'ObjectPattern');
    const { pattern, init } = peelArrayWrapperPair({
      pattern: decl.node.id,
      init: decl.node.init,
      scope: decl.scope,
      adapter: unionAdapter,
      path: decl,
    });
    check(lbl, init, decl.node.init);
    check(`${ lbl } pattern unchanged`, pattern, decl.node.id);
  },
);
// ... and so does a slot whose union is a LONE DEFAULT: the pairing is an over-approximation (a
// pair the enumerator cannot read - here the object spread - contributes nothing), so the default
// is not certain to fire and pure precision must not read it as the value
runBoth(
  'peelArrayWrapperPair/lone-default alias slot declines',
  'const { wrapper = [globalThis] } = { ...src }; const [{ x }] = wrapper;',
  (adapter, prog, lbl) => {
    const decl = adapter.pickPath(prog, 'VariableDeclarator', p => p.node.id?.elements?.[0]?.type === 'ObjectPattern');
    const { pattern, init } = peelArrayWrapperPair({
      pattern: decl.node.id,
      init: decl.node.init,
      scope: decl.scope,
      adapter: unionAdapter,
      path: decl,
    });
    check(lbl, init, decl.node.init);
    check(`${ lbl } pattern unchanged`, pattern, decl.node.id);
  },
);
// the WRAPPED spellings of the alias's init hand the same runtime value: a paren (an oxc NODE)
// and a sequence tail follow like the bare literal - judging the raw spelling split the parsers
runBoth(
  'peelArrayWrapperPair/paren-wrapped alias init derefs like the bare one',
  'const [wrapper] = ([[globalThis]]); const [{ x }] = wrapper;',
  (adapter, prog, lbl) => {
    const decl = adapter.pickPath(prog, 'VariableDeclarator', p => p.node.id?.elements?.[0]?.type === 'ObjectPattern');
    const { init } = peelArrayWrapperPair({
      pattern: decl.node.id,
      init: decl.node.init,
      scope: decl.scope,
      adapter: unionAdapter,
      path: decl,
    });
    check(lbl, init?.name, 'globalThis');
  },
);
// the wrap can sit on the slot VALUE itself: the pairing hands the element as written, and the
// deref judges it effective before descending (`[([globalThis])]` holds an array, not a paren)
runBoth(
  'peelArrayWrapperPair/paren-wrapped slot element derefs like the bare one',
  'const [wrapper] = [([globalThis])]; const [{ x }] = wrapper;',
  (adapter, prog, lbl) => {
    const decl = adapter.pickPath(prog, 'VariableDeclarator', p => p.node.id?.elements?.[0]?.type === 'ObjectPattern');
    const { init } = peelArrayWrapperPair({
      pattern: decl.node.id,
      init: decl.node.init,
      scope: decl.scope,
      adapter: unionAdapter,
      path: decl,
    });
    check(lbl, init?.name, 'globalThis');
  },
);
runBoth(
  'peelArrayWrapperPair/sequence-tail alias init derefs to its value',
  'let e = 0; const [wrapper] = (e++, [[globalThis]]); const [{ x }] = wrapper;',
  (adapter, prog, lbl) => {
    const decl = adapter.pickPath(prog, 'VariableDeclarator', p => p.node.id?.elements?.[0]?.type === 'ObjectPattern');
    const { init } = peelArrayWrapperPair({
      pattern: decl.node.id,
      init: decl.node.init,
      scope: decl.scope,
      adapter: unionAdapter,
      path: decl,
    });
    check(lbl, init?.name, 'globalThis');
  },
);
// ... and the completeness gate reads the SAME normalized value: a spread reached through a
// SECOND alias hop (or hidden by a paren) still declines - values enumerated through the follow
// with completeness judged on the raw spelling would read the lone candidate as certain
runBoth(
  'peelArrayWrapperPair/spread through a second alias declines',
  'const xs = []; const src = [...xs, [globalThis]]; const [wrapper] = src; const [{ x }] = wrapper;',
  (adapter, prog, lbl) => {
    const decl = adapter.pickPath(prog, 'VariableDeclarator', p => p.node.id?.elements?.[0]?.type === 'ObjectPattern');
    const { pattern, init } = peelArrayWrapperPair({
      pattern: decl.node.id,
      init: decl.node.init,
      scope: decl.scope,
      adapter: unionAdapter,
      path: decl,
    });
    check(lbl, init, decl.node.init);
    check(`${ lbl } pattern unchanged`, pattern, decl.node.id);
  },
);
// a cycle spelled ACROSS two pattern declarators re-enters the follow through the slot pairing
// without spinning any single loop - only the threaded depth budget stops it, and this row is
// the termination proof (a regression hangs the suite instead of failing an assert)
runBoth(
  'peelArrayWrapperPair/cross-pattern declarator cycle terminates',
  'const [a] = b; const [b] = a; const [{ x }] = a;',
  (adapter, prog, lbl) => {
    const decl = adapter.pickPath(prog, 'VariableDeclarator', p => p.node.id?.elements?.[0]?.type === 'ObjectPattern');
    const { init } = peelArrayWrapperPair({
      pattern: decl.node.id,
      init: decl.node.init,
      scope: decl.scope,
      adapter: unionAdapter,
      path: decl,
    });
    check(lbl, init, decl.node.init);
  },
);

runBoth(
  'destructure init meta resolves this-in-static through the adapter hook',
  'class C extends Array { static m() { const { from } = this; return from; } }',
  (adapter, prog, lbl) => {
    const prop = adapter.pickPath(prog, 'Property') ?? adapter.pickPath(prog, 'ObjectProperty');
    const meta = buildDestructuringInitMeta({
      initNode: prop.parentPath.parent.init ?? { type: 'ThisExpression' },
      key: 'from',
      scope: prop.scope,
      path: prop,
      adapter: {
        ...adapter,
        resolveClassStaticHost: () => ({ kind: 'property', object: 'Array', key: 'from', placement: 'static', inheritedStatic: true }),
      },
    });
    check(lbl, meta?.object, 'Array');
    check(`${ lbl } placement`, meta?.placement, 'static');
  },
);
runBoth(
  'destructure init meta keeps this untyped without the hook',
  'class C extends Array { static m() { const { from } = this; return from; } }',
  (adapter, prog, lbl) => {
    const prop = adapter.pickPath(prog, 'Property') ?? adapter.pickPath(prog, 'ObjectProperty');
    const meta = buildDestructuringInitMeta({
      initNode: { type: 'ThisExpression' },
      key: 'from',
      scope: prop.scope,
      path: prop,
      adapter: { ...adapter, isStringLiteral: () => false },
    });
    check(lbl, meta?.object, null);
  },
);

runBoth(
  'proxyGlobalMemberCtorPureSwap/harvests buried key SE with the pure-ctor leaf',
  'let e = 0; const r = globalThis.self[(e++, "Map")];',
  (adapter, prog, lbl) => {
    const member = adapter.pickPath(prog, 'MemberExpression');
    const swap = proxyGlobalMemberCtorPureSwap({
      receiver: member.node,
      aliasCtx: { scope: member.scope, adapter: { ...adapter, getBinding: () => null }, path: member },
      resolvePure: g => g.name === 'Map' ? { entry: 'actual/map/constructor', hintName: 'Map', kind: 'global' } : null,
    });
    check(lbl, swap?.pure?.entry, 'actual/map/constructor');
    checkDeep(`${ lbl } se`, swap?.se.map(n => n.type), ['UpdateExpression']);
  },
);
runBoth(
  'proxyGlobalMemberCtorPureSwap/keeps the SE-bearing chain-root call in the rescue plan',
  'let n = 0; const r = (() => (n++, globalThis))().Map;',
  (adapter, prog, lbl) => {
    const member = adapter.pickPath(prog, 'MemberExpression');
    const swap = proxyGlobalMemberCtorPureSwap({
      receiver: member.node,
      aliasCtx: { scope: member.scope, adapter: { ...adapter, getBinding: () => null }, path: member },
      resolvePure: g => g.name === 'Map' ? { entry: 'actual/map/constructor', hintName: 'Map', kind: 'global' } : null,
    });
    check(lbl, swap?.pure?.entry, 'actual/map/constructor');
    checkDeep(`${ lbl } se`, swap?.se.map(node => node.type), ['CallExpression']);
  },
);
runBoth('proxyGlobalMemberCtorPureSwap/non-pure leaf resolves nothing', 'const r = globalThis.self.Math;', (adapter, prog, lbl) => {
  const member = adapter.pickPath(prog, 'MemberExpression');
  const swap = proxyGlobalMemberCtorPureSwap({
    receiver: member.node,
    aliasCtx: { scope: member.scope, adapter: { ...adapter, getBinding: () => null }, path: member },
    resolvePure: () => null,
  });
  check(lbl, swap, null);
});

// WHERE a kept-spelled realm run lands, and the THREE answers its callers have to tell apart: a
// node when the swap spells the run, `false` when the guard-lowering collapse owns it instead, and
// `null` when the run carries no backed span at all. Reading the second as the third is what froze
// a native `self` read inside a guarded claim's test, in exactly the realms the ponyfill serves
function landStoredRun(adapter, prog, pure = null) {
  const path = adapter.pickPath(prog, 'AssignmentExpression');
  const PURE = pure ?? {
    self: { entry: 'actual/self', hintName: 'self', kind: 'global' },
    globalThis: { entry: 'actual/global-this', hintName: 'globalThis', kind: 'global' },
  };
  const landed = landRunOnDeepestBackedSpan({
    navNode: path.node,
    ctx: { scope: path.scope, adapter: { ...adapter, getBinding: () => null }, path },
    resolvePure: global => PURE[global.name] ?? null,
    mintPure: minting => ({ type: 'Identifier', name: `_${ minting.hintName }` }),
  });
  // the swap mutates in place, so the minted binding is looked for in the tree it landed in -
  // and so is the probe hop, whose survival is the second half of the landing's verdict. a `?.`
  // left over the LANDED binding is the third: the landing is what made it dead text
  let minted = false;
  let probeHops = 0;
  let optionalOverTheLanding = false;
  (function walk(node) {
    if (!node || typeof node !== 'object') return;
    if (node.type === 'Identifier' && node.name.startsWith('_')) minted = true;
    if (node.type === 'MemberExpression' || node.type === 'OptionalMemberExpression') {
      if (node.property?.name === 'window') probeHops += 1;
      if (node.optional && node.object?.type === 'Identifier' && node.object.name.startsWith('_')) {
        optionalOverTheLanding = true;
      }
    }
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) value.forEach(walk);
      else if (value && typeof value === 'object' && typeof value.type === 'string') walk(value);
    }
  })(path.node);
  return {
    verdict: landed === null ? 'null' : landed === false ? 'collapse' : 'node',
    minted,
    keptProbe: probeHops > 0,
    probeHops,
    optionalOverTheLanding,
  };
}

runBoth(
  'landRunOnDeepestBackedSpan/a probe above the span swaps the span in place',
  'let w; w = globalThis.self.window?.Array;',
  (adapter, prog, lbl) => {
    const landed = landStoredRun(adapter, prog);
    check(lbl, landed.verdict, 'node');
    check(`${ lbl } minted`, landed.minted, true);
  },
);
runBoth(
  'landRunOnDeepestBackedSpan/the source `?.` over a probe keeps its slot above the landing',
  'let w; w = globalThis.self.window?.Array;',
  (adapter, prog, lbl) => {
    check(lbl, landStoredRun(adapter, prog).keptProbe, true);
  },
);
// ... and the other half of the same rule: a probe nothing branches on, with a member READING
// THROUGH it, is not a value the source reads - the read-through fold owns it here exactly as it
// owns it under a plain claim, so the landing may not leave it standing
runBoth(
  'landRunOnDeepestBackedSpan/a read-through probe above the landing folds onto it',
  'let w; w = globalThis.self.window.Number;',
  (adapter, prog, lbl) => {
    const landed = landStoredRun(adapter, prog);
    check(lbl, landed.verdict, 'node');
    check(`${ lbl } minted`, landed.minted, true);
    check(`${ lbl } folded`, landed.keptProbe, false);
  },
);
runBoth(
  'landRunOnDeepestBackedSpan/a TERMINAL probe keeps its slot over the landing',
  'let w; w = globalThis.self.window;',
  (adapter, prog, lbl) => {
    const landed = landStoredRun(adapter, prog);
    check(lbl, landed.verdict, 'node');
    check(`${ lbl } kept`, landed.keptProbe, true);
  },
);
runBoth(
  'landRunOnDeepestBackedSpan/a probe INSIDE the span hands the run to the collapse',
  'let w; w = globalThis.window?.self.Number;',
  (adapter, prog, lbl) => {
    const landed = landStoredRun(adapter, prog);
    check(lbl, landed.verdict, 'collapse');
    check(`${ lbl } spells nothing itself`, landed.minted, false);
  },
);
// the run's own ROOT is a span like any other: a backed name spelled BARE is the deepest thing pure
// can back, so the landing reaches it and every rule it carries reaches the run - read as "no span
// exists", one source got two landings, and the fold moved with a `?.` standing over the CLAIM
runBoth(
  'landRunOnDeepestBackedSpan/the run lands its bare ROOT when nothing above it is backed',
  'let w; w = globalThis.window?.Array;',
  (adapter, prog, lbl) => {
    const landed = landStoredRun(adapter, prog);
    check(lbl, landed.verdict, 'node');
    check(`${ lbl } minted`, landed.minted, true);
    check(`${ lbl } the source branch keeps the probe`, landed.keptProbe, true);
  },
);
runBoth(
  'landRunOnDeepestBackedSpan/a read-through probe over a bare ROOT folds onto it',
  'let w; w = self.window.Number;',
  (adapter, prog, lbl) => {
    const landed = landStoredRun(adapter, prog);
    check(lbl, landed.verdict, 'node');
    check(`${ lbl } folded`, landed.keptProbe, false);
  },
);
runBoth(
  'landRunOnDeepestBackedSpan/the `?.` the ROOT landing makes vestigial drops with it',
  'let w; w = self?.window;',
  (adapter, prog, lbl) => {
    const landed = landStoredRun(adapter, prog);
    check(lbl, landed.verdict, 'node');
    check(`${ lbl } the terminal probe stands`, landed.keptProbe, true);
    check(`${ lbl } no optional over the landing`, landed.optionalOverTheLanding, false);
  },
);
// ... and the same boundary drawn by a `?.` ABOVE the landing: the value it OBSERVES is the
// environment probe just as a terminal realm hop is, so the run under it keeps every slot it spells.
// folded only up to the `?.`, the run came out one hop shorter than the source wrote it and answered
// `undefined` where the read it stands for throws
runBoth(
  'landRunOnDeepestBackedSpan/an observing `?.` keeps every hop under it',
  'let w; w = globalThis.window.window?.Array;',
  (adapter, prog, lbl) => {
    const landed = landStoredRun(adapter, prog);
    check(lbl, landed.verdict, 'node');
    check(`${ lbl } both hops stand`, landed.probeHops, 2);
  },
);
runBoth(
  'landRunOnDeepestBackedSpan/... however deep the run runs',
  'let w; w = globalThis.window.window.window?.Array;',
  (adapter, prog, lbl) => {
    check(lbl, landStoredRun(adapter, prog).probeHops, 3);
  },
);
// NEGATIVE: with no `?.` observing it, a PLAIN member reads THROUGH the same hops and the
// read-through fold owns them - the rule above moves no boundary that one already draws
runBoth(
  'landRunOnDeepestBackedSpan/a plain reader over the same hops still folds them',
  'let w; w = globalThis.window.window.Array;',
  (adapter, prog, lbl) => {
    const landed = landStoredRun(adapter, prog);
    check(lbl, landed.verdict, 'node');
    check(`${ lbl } folded`, landed.probeHops, 0);
  },
);

// ... and the boundary of that fold: a run whose own TERMINAL is a realm hop THIS BUILD leaves raw
// is the environment probe the source reads, so every slot it spells stays - what the hop's name
// says about core-js having an entry for it answers a different question
runBoth(
  'landRunOnDeepestBackedSpan/a terminal hop this build leaves raw keeps the run whole',
  'let w; w = globalThis.window.self;',
  (adapter, prog, lbl) => {
    const landed = landStoredRun(adapter, prog, { globalThis: { entry: 'actual/global-this', hintName: 'globalThis', kind: 'global' } });
    check(lbl, landed.verdict, 'node');
    check(`${ lbl } keeps the read-through probe`, landed.keptProbe, true);
  },
);
// ... and the run whose own TERMINAL is that probe: it IS the value the source reads, so every slot
// it spells stays over the landing rather than one of them riding the ponyfill
runBoth(
  'landRunOnDeepestBackedSpan/a run TERMINATING in the probe keeps every slot it spells',
  'let w; w = self.window.window;',
  (adapter, prog, lbl) => {
    const landed = landStoredRun(adapter, prog);
    check(lbl, landed.verdict, 'node');
    check(`${ lbl } keeps both hops`, landed.probeHops, 2);
  },
);
runBoth(
  'landRunOnDeepestBackedSpan/no backed span and no spellable root leaves the run alone',
  'let w; w = window.window?.Array;',
  (adapter, prog, lbl) => {
    const landed = landStoredRun(adapter, prog);
    check(lbl, landed.verdict, 'null');
    check(`${ lbl } spells nothing itself`, landed.minted, false);
  },
);
runBoth(
  'landRunOnDeepestBackedSpan/a DEAD `?.` inside the span still swaps in place',
  'let w; w = globalThis?.self.window?.Array;',
  (adapter, prog, lbl) => {
    const landed = landStoredRun(adapter, prog);
    check(lbl, landed.verdict, 'node');
    check(`${ lbl } minted`, landed.minted, true);
  },
);
runBoth(
  'landRunOnDeepestBackedSpan/a `?.` over a STORED probe inside the span still collapses',
  'let w, d; w = (d = globalThis.window)?.self.Number;',
  (adapter, prog, lbl) => {
    const landed = landStoredRun(adapter, prog);
    check(lbl, landed.verdict, 'collapse');
    check(`${ lbl } spells nothing itself`, landed.minted, false);
  },
);

// the `delete` fold's BASE. the operator names a slot rather than reading a value, so the run's own
// ROOT binding answers - and where this build can spell no root, the deepest span pure can back
// does, because what the root spells gates nothing above it. read as "no landing exists" instead,
// the run stood down and left a native realm read standing in pure output
function deleteFoldLanding(adapter, prog, rootName, pure) {
  const path = adapter.pickPath(prog, 'AssignmentExpression');
  return proxyRunLandingPure({
    navNode: path.node.right,
    ctx: { scope: path.scope, adapter: { ...adapter, getBinding: () => null }, path },
    resolvePure: global => pure[global.name] ?? null,
    rootName,
    deleteFold: true,
  })?.hintName ?? null;
}

const SELF_PURE = { entry: 'actual/self', hintName: 'self', kind: 'global' };
const GLOBAL_THIS_PURE = { entry: 'actual/global-this', hintName: 'globalThis', kind: 'global' };

runBoth(
  'proxyRunLandingPure/a delete fold keeps the ROOT binding over every hop above it',
  'let w; w = globalThis.self.window;',
  (adapter, prog, lbl) => {
    check(lbl, deleteFoldLanding(adapter, prog, 'globalThis', { self: SELF_PURE, globalThis: GLOBAL_THIS_PURE }), 'globalThis');
  },
);
runBoth(
  'proxyRunLandingPure/a delete fold on an UNSPELLABLE root rides the deepest backed span',
  'let w; w = window.self;',
  (adapter, prog, lbl) => {
    check(lbl, deleteFoldLanding(adapter, prog, 'window', { self: SELF_PURE }), 'self');
  },
);
runBoth(
  'proxyRunLandingPure/a delete fold with neither a root nor a backed span lands nothing',
  'let w; w = window.window;',
  (adapter, prog, lbl) => {
    check(lbl, deleteFoldLanding(adapter, prog, 'window', { self: SELF_PURE, globalThis: GLOBAL_THIS_PURE }), null);
  },
);

// WHICH name a realm hop has is the name canon's question and never the fold's: the dotted key, the
// string-literal computed key and one BOUND to a constant string all name the same slot, so a fold
// gating on the node's own SHAPE answered for one spelling and left the other two standing in a run
// their dotted twin folds whole - one hop with two names, which is the one thing the proxy alias
// may never have. an EFFECT-bearing key is the real boundary: it names the slot too, but the fold
// would take its effects with it and this verdict carries no slot to replay them in
// the scope surface these two ask for is the one every emitter hands the provider - a key BOUND to a
// constant string is reached through it, and a ctx without it answers the node-only half
function realmScopeAdapter(adapter) {
  return {
    ...adapter,
    method: 'usage-pure',
    isStringLiteral(node) { return node.type === 'StringLiteral' || (node.type === 'Literal' && typeof node.value === 'string'); },
    getStringValue(node) { return node.value; },
    hasBinding({ scope, name }) { return !!scope?.getBinding?.(name); },
    getBinding({ scope, name }) { return scope?.getBinding?.(name) ?? null; },
    isMutatedStatic() { return false; },
  };
}

function realmPure(global) {
  return global.name === 'self' ? SELF_PURE : global.name === 'globalThis' ? GLOBAL_THIS_PURE : null;
}

function hopFolds(adapter, prog) {
  const path = adapter.pickPath(prog, 'AssignmentExpression');
  return foldableRealmHop(path.node.right, {
    adapter: realmScopeAdapter(adapter),
    resolvePure: global => global.name === 'self' ? SELF_PURE : null,
    scope: path.scope,
    path,
  });
}

runBoth(
  'foldableRealmHop/a dotted unbacked hop folds',
  'let w; w = globalThis.self.window;',
  (adapter, prog, lbl) => check(lbl, hopFolds(adapter, prog), true),
);
runBoth(
  'foldableRealmHop/a STRING-LITERAL key names the same hop',
  "let w; w = globalThis.self['window'];",
  (adapter, prog, lbl) => check(lbl, hopFolds(adapter, prog), true),
);
runBoth(
  'foldableRealmHop/a key BOUND to a constant string names it too',
  "const k = 'window'; let w; w = globalThis.self[k];",
  (adapter, prog, lbl) => check(lbl, hopFolds(adapter, prog), true),
);
runBoth(
  'foldableRealmHop/an EFFECT-bearing key is a hop no fold may take',
  "let c = 0, w; w = globalThis.self[(c++, 'window')];",
  (adapter, prog, lbl) => check(lbl, hopFolds(adapter, prog), false),
);
runBoth(
  'foldableRealmHop/a BACKED hop is not this fold\'s either',
  'let w; w = globalThis.window.self;',
  (adapter, prog, lbl) => check(lbl, hopFolds(adapter, prog), false),
);

// the claimless CALL-rooted plan reads the same canon for the hops it walks and for the run's own
// TERMINAL: read off the node alone a computed key named nothing, the plan declined the whole shape,
// and the fallback claim then stopped mid-run - a raw realm hop left standing off the ponyfill
// the anchor is the MEMBER path a binding's claim stands on, never the consumer above it: the plan
// climbs from that path to the run's end and asks the STORE question there, so handing it the
// assignment instead measured the plan at an anchor no binding uses
function callRootedVerdict(adapter, prog, { deleteFold = false, loweredGuardTest = false, end = 'customQ' } = {}) {
  const path = adapter.pickPath(prog, 'MemberExpression', p => p.node.property?.name === end);
  return planClaimlessCallRootedNav({
    deleteFold,
    loweredGuardTest,
    scope: path.scope,
    adapter: realmScopeAdapter(adapter),
    path,
    resolvePure: realmPure,
  })?.verdict ?? null;
}

const CALL_ROOT = 'const dh = () => globalThis;';
runBoth(
  'planClaimlessCallRootedNav/a dotted hop run folds whole',
  `${ CALL_ROOT } const r = dh().self.window.customQ;`,
  (adapter, prog, lbl) => check(lbl, callRootedVerdict(adapter, prog), 'fold-whole'),
);
runBoth(
  'planClaimlessCallRootedNav/a STRING-LITERAL hop key folds with it',
  `${ CALL_ROOT } const r = dh().self['window'].customQ;`,
  (adapter, prog, lbl) => check(lbl, callRootedVerdict(adapter, prog), 'fold-whole'),
);
runBoth(
  'planClaimlessCallRootedNav/a key BOUND to a constant string folds with it',
  `const k = 'window'; ${ CALL_ROOT } const r = dh().self[k].customQ;`,
  (adapter, prog, lbl) => check(lbl, callRootedVerdict(adapter, prog), 'fold-whole'),
);
runBoth(
  'planClaimlessCallRootedNav/an EFFECT-bearing hop key declines the shape',
  `let c = 0; ${ CALL_ROOT } const r = dh().self[(c++, 'window')].customQ;`,
  (adapter, prog, lbl) => check(lbl, callRootedVerdict(adapter, prog), null),
);
runBoth(
  'planClaimlessCallRootedNav/a BOUND-key TERMINAL hop is the value the source reads',
  `const k = 'window'; ${ CALL_ROOT } let w; w = dh().self[k];`,
  (adapter, prog, lbl) => check(lbl, callRootedVerdict(adapter, prog, { end: 'k' }), 'kept-value'),
);
// ... and the `delete` fold is handed the member ENDING the run like every other consumer: walked to
// the chain TOP instead it carries plain members the plan declines outright, and the run then fell
// back to a hop claim that stopped mid-run
runBoth(
  'planClaimlessCallRootedNav/the delete fold reaches past a PLAIN tail',
  `${ CALL_ROOT } const r = dh().self.window.a.customQ;`,
  (adapter, prog, lbl) => check(lbl, callRootedVerdict(adapter, prog, { deleteFold: true, end: 'a' }), 'fold-whole'),
);
runBoth(
  'planClaimlessCallRootedNav/... and declines the chain TOP, which is not that member',
  `${ CALL_ROOT } const r = dh().self.window.a.customQ;`,
  (adapter, prog, lbl) => check(lbl, callRootedVerdict(adapter, prog, { deleteFold: true }), null),
);
// the guard that decides whether the delete HAPPENS spans the whole deleted RUN, so it is asked at
// the chain END: read off the anchored member alone, a `?.` on the tail ABOVE it went unseen and
// the fold then performed a delete on exactly the branch the source short-circuits past
runBoth(
  'planClaimlessCallRootedNav/the delete-deciding guard is asked at the chain END',
  `${ CALL_ROOT } delete dh().self.window?.a.customQ;`,
  (adapter, prog, lbl) => check(lbl, callRootedVerdict(adapter, prog, { deleteFold: true, end: 'window' }), 'stand-down'),
);
// an already-LOWERED guard test carries no `?.` for these rules to reach - the branch it spells was
// the source's own, consumed by the test - so only a run landing on its own ROOT has nothing left
// above that landing for the test to read, and there the fold spells the identifier twin's bytes
runBoth(
  'planClaimlessCallRootedNav/inside a lowered guard test a BACKED landing stands down',
  `${ CALL_ROOT } const r = dh().self.window.customQ;`,
  (adapter, prog, lbl) => check(lbl, callRootedVerdict(adapter, prog, { loweredGuardTest: true }), 'stand-down'),
);
runBoth(
  'planClaimlessCallRootedNav/... and a ROOT landing folds there like its identifier twin',
  `${ CALL_ROOT } const r = dh().window.customQ;`,
  (adapter, prog, lbl) => check(lbl, callRootedVerdict(adapter, prog, { loweredGuardTest: true }), 'fold-whole'),
);

// the run's own END is the PLAN's to find, climbed from the anchor it is handed: a claim fires one
// hop short of that end whenever navigation continues above, and the climb spelled out at each
// binding instead asked the hop through a canon of its own, stopping a hop apart. the three anchors
// of one run answer alike, and the chain TOP - which is not that member - still declines
runBoth(
  'planClaimlessCallRootedNav/the plan climbs to the run END from a claim one hop short',
  `${ CALL_ROOT } const r = dh().self.window.customQ;`,
  (adapter, prog, lbl) => check(lbl, callRootedVerdict(adapter, prog, { end: 'self' }), 'fold-whole'),
);
runBoth(
  'planClaimlessCallRootedNav/... and stops where the realm run itself stops',
  `${ CALL_ROOT } const r = dh().self.window.a.customQ;`,
  (adapter, prog, lbl) => check(lbl, callRootedVerdict(adapter, prog, { end: 'self' }), 'fold-whole'),
);
runBoth(
  'planClaimlessCallRootedNav/... reaching the same verdict from the run END itself',
  `${ CALL_ROOT } const r = dh().self.window.a.customQ;`,
  (adapter, prog, lbl) => check(lbl, callRootedVerdict(adapter, prog, { end: 'a' }), 'fold-whole'),
);

// the exported fallback-branch walker: the member / `in` producers enumerate a BRANCHING
// static receiver through the same walk the destructure form uses - lock the flattened
// per-branch metas (nested conditionals flatten; a shadowed branch drops)
runBoth(
  'flattenFallbackBranches/nested conditional flattens static branches',
  'const r = (c ? Array : (d ? Iterator : Map)).from;',
  (adapter, prog, lbl) => {
    const cond = adapter.pickPath(prog, 'ConditionalExpression', p => p.parentPath?.node?.type !== 'ConditionalExpression');
    const metas = flattenFallbackBranches({ node: cond.node, key: 'from', scope: cond.scope, adapter: unionAdapter, path: cond });
    checkDeep(lbl, metas.map(m => ({ object: m.object, placement: m.placement })), [
      { object: 'Array', placement: 'static' },
      { object: 'Iterator', placement: 'static' },
      { object: 'Map', placement: 'static' },
    ]);
  },
);

// A constructor arm cannot suppress an instance-only key on the other receiver.
for (const source of ['flag ? Array : user', 'flag ? user : Array', 'user || Array', 'user ?? Array', 'user && Array']) {
  runBoth(`destructure instance selection/${ source }`, `const value = ${ source };`, (adapter, prog, lbl) => {
    const decl = adapter.pickPath(prog, 'VariableDeclarator');
    const meta = buildDestructuringInitMeta({
      initNode: decl.node.init,
      key: 'at',
      scope: decl.scope,
      adapter: unionAdapter,
      path: decl,
    });
    check(`${ lbl } object`, meta?.object, null);
    check(`${ lbl } fallback`, !!meta?.fromFallback, false);
  });
}

// A key that names an instance method too: the instance answer off a `||` / `??` left - a constructor
// lacking that static, or a user global - yields to a right whose constructor owns the key as a static.
// A key the right owns no static of stays with the left.
for (const [source, key, object, fromFallback] of [
  ['globalThis.WeakRef || Iterator', 'concat', 'Iterator', true],
  ['globalThis.FinalizationRegistry ?? Object', 'entries', 'Object', true],
  ['Stub || Symbol', 'split', 'Symbol', true],
  ['Stub ?? Object', 'includes', 'Stub', false],
]) {
  runBoth(`destructure instance-named static selection/${ source } ${ key }`, `const value = ${ source };`, (adapter, prog, lbl) => {
    const decl = adapter.pickPath(prog, 'VariableDeclarator');
    const meta = buildDestructuringInitMeta({
      initNode: decl.node.init,
      key,
      scope: decl.scope,
      adapter: unionAdapter,
      path: decl,
    });
    check(`${ lbl } object`, meta?.object, object);
    check(`${ lbl } fallback`, !!meta?.fromFallback, fromFallback);
  });
}

// Global destructures need the unresolved receiver arm as well as named static owners.
for (const [source, objects] of [
  ['flag ? Array : user', ['Array', null]],
  ['flag ? user : Array', [null, 'Array']],
  ['user || Array', [null, 'Array']],
  ['user ?? Array', [null, 'Array']],
  ['flag ? Array : (other ? Iterator : user)', ['Array', 'Iterator', null]],
  ['flag ? Array : Iterator', ['Array', 'Iterator']],
]) {
  runBoth(`flattenFallbackBranches/instance arm ${ source }`, `const value = ${ source };`, (adapter, prog, lbl) => {
    const decl = adapter.pickPath(prog, 'VariableDeclarator');
    for (const includeUnresolved of [false, true]) {
      const metas = flattenFallbackBranches({
        node: decl.node.init,
        key: 'at',
        scope: decl.scope,
        adapter: unionAdapter,
        path: decl,
        includeUnresolved,
      });
      checkDeep(
        `${ lbl }/${ includeUnresolved }`,
        metas.map(meta => meta.object),
        includeUnresolved ? objects : objects.filter(object => object !== null),
      );
    }
  });
}

runBoth(
  'flattenFallbackBranches/null alias adds no instance receiver',
  'const empty = null; const value = flag ? empty : Object;',
  (adapter, prog, lbl) => {
    const decl = adapter.pickPath(prog, 'VariableDeclarator', p => p.node.id.name === 'value');
    const metas = flattenFallbackBranches({
      node: decl.node.init,
      key: 'entries',
      scope: decl.scope,
      adapter: unionAdapter,
      path: decl,
      followAliasLeaves: true,
      includeUnresolved: true,
    });
    checkDeep(lbl, metas.map(meta => meta.object), ['Object']);
  },
);

// Logical assignment retains a left value or installs the right value. Usage-global needs
// the union without changing the expression; usage-pure keeps its existing residual boundary.
for (const op of ['??=', '||=', '&&=']) {
  runBoth(
    `flattenFallbackBranches/logical method boundary ${ op }`,
    `let a = null; const result = a ${ op } Array;`,
    (adapter, prog, lbl) => {
      const assignment = adapter.pickPath(prog, 'AssignmentExpression');
      for (const method of ['usage-global', 'usage-pure']) {
        const metas = flattenFallbackBranches({
          node: assignment.node,
          key: 'of',
          scope: assignment.scope,
          path: assignment,
          adapter: { ...unionAdapter, method },
        });
        checkDeep(`${ lbl }/${ method }`, metas.map(meta => meta.object), method === 'usage-global' ? ['Array'] : []);
        check(`${ lbl }/${ method } keeps source operator`, assignment.node.operator, op);
      }
    },
  );
  for (const receiver of [`a ${ op } Array`, `(a ${ op } globalThis).Array`]) {
    runBoth(
      `collectMemberUnionCandidates/logical receiver ${ receiver }`,
      `let a = null; const result = ${ receiver };`,
      (adapter, prog, lbl) => {
        const decl = adapter.pickPath(prog, 'VariableDeclarator', p => p.node.id.name === 'result');
        const args = {
          objectNode: decl.node.init,
          primaryObject: null,
          primaryKey: 'of',
          scope: decl.scope,
          path: decl,
          adapter: unionAdapter,
        };
        checkDeep(lbl, collectMemberUnionCandidates(args).map(m => [m.object, m.key, m.placement]), [['Array', 'of', 'static']]);
        checkDeep(`${ lbl }/pure residual`, collectMemberUnionCandidates({ ...args, adapter: { ...unionAdapter, method: 'usage-pure' } }), []);
      },
    );
  }
  runBoth(
    `collectDestructureUnionCandidates/effect-bearing array slot ${ op }`,
    `let a = null; const [{ of }] = [(a ${ op } (effect(), globalThis)).Array];`,
    (adapter, prog, lbl) => {
      checkDeep(
        lbl,
        destructureExtras(adapter, prog, { kind: 'property', object: null, key: 'of', placement: null })
          .map(m => [m.object, m.key, m.placement]),
        [['Array', 'of', 'static']],
      );
    },
  );
}

// the `in`-branch and prototype-branch ATTACH sites are exercised through the fixture pipeline
// (real emitter adapters): their PRIMARY key resolution needs the full binding-wrapper contract
// (reaching-value walk) a minimal test adapter cannot supply, so a unit here would only fake it.
// the enumeration primitive itself is unit-locked above; the attach wiring is locked by the
// union fixtures' import-sets

// --- ownChainOptionalCount (the provider-decided optional-access flag) ---

// the symbol-iterator droppedSe routing reads `ownChainOptionalCount > 0` computed ONCE at
// detection instead of per-emitter probes: babel's node TYPES promote the whole chain while
// estree flags only the introducing hop, so any emitter-local re-derivation diverges on a
// mid-chain `?.`. SEALING wrappers (parens - a NODE in estree, `extra.parenthesized` in babel -
// plus casts and sequences) terminate the chain: a sealed `?.` is not live for this access and
// must classify NON-optional (the emitters' flat route is the one preserving its hop SE);
// the postfix `!` continues the chain in both grammars
for (const [variant, code, expected, parserPlugins] of [
  ['non-optional multi-hop', 'globalThis[k1].window[key];', 0],
  ['optional on the access itself', 'globalThis[k1]?.[key];', 1],
  ['optional one hop below', 'globalThis[k1]?.window[key];', 1],
  ['optional two hops below', 'globalThis?.[k1].window[key];', 1],
  ['optional three hops below', 'globalThis?.[k1].window.self[key];', 1],
  ['two optional hops', 'globalThis?.[k1]?.window[key];', 2],
  ['optional call hop', 'globalThis[k1]?.().window[key];', 1],
  ['paren-terminated optional seals', '(globalThis?.[k1]).window[key];', 0],
  ['sequence-buried optional seals', '(eff(), globalThis?.[k1]).window[key];', 0],
  ['cast-sealed optional', '(globalThis?.[k1] as any).window[key];', 0, ['typescript']],
  ['non-null postfix continues the chain', 'globalThis?.[k1]!.window[key];', 1, ['typescript']],
  // a `?.` inside a computed KEY belongs to the key's own chain, not the receiver's
  ['optional inside a computed key does not count', 'globalThis[k1?.x].window[key];', 0],
  // an outer live `?.` over a paren-sealed inner chain: only the outer one is live
  ['live outer over sealed inner', '(globalThis?.[k1])?.window[key];', 1],
]) {
  runBoth(`ownChainOptionalCount/${ variant }`, code, (adapter, prog, lbl) => {
    // babel promotes every member of an optional chain to OptionalMemberExpression - pick both types
    function isKeyAccess(p) {
      return p.node.property?.name === 'key';
    }
    const top = adapter.pickPath(prog, 'MemberExpression', isKeyAccess)
      ?? adapter.pickPath(prog, 'OptionalMemberExpression', isKeyAccess);
    check(lbl, ownChainOptionalCount(top.node), expected);
  }, parserPlugins);
}
// the sealed value asked about ITSELF, not through a read above it: a caller holding the callee of
// `(nav?.hop)(1)` holds the parenthesized node in the estree spelling and the flagged inner node in
// babel's. the value short-circuits either way, and answering 0 for the node spelling told the
// invoke gate the call was part of the chain - it folded the call into the guard's alternate, so a
// nullish root returned undefined where the source calls undefined and throws
runBoth('ownChainOptionalCount/the sealed value itself, as a callee', '(globalThis?.[k1])(1);', (adapter, prog, lbl) => {
  const call = adapter.pickPath(prog, 'CallExpression', () => true);
  check(lbl, ownChainOptionalCount(call.node.callee), 1);
});

// --- chainReadsThroughSeal (does a PLAIN read observe a sealed, short-circuitable value?) ---

// every render that folds chain steps into a guarded alternate, re-hangs a `?.` above one, or
// erases a claim asks this: a seal whose consumer read is PLAIN turns the source's short-circuit
// into a throw, so the guard may not answer `void 0` there. an OPTIONAL consumer performs no such
// read, and a seal over an always-defined value (the parens grouping an assignment) reads nothing
// that can throw. both parser spellings of the seal - the estree node and babel's flag - count
function sealReadPure(name) {
  return name === 'globalThis' || name === 'self'
    ? { entry: `actual/${ name === 'self' ? 'self' : 'global-this' }`, hintName: name, kind: 'global' } : null;
}
for (const [variant, code, expected, parserPlugins, rejected] of [
  ['seal below a plain read', '(globalThis.window?.self).self.box;', true],
  ['seal directly below the read', '(globalThis.window?.self).box;', true],
  ['seal below an OPTIONAL read', '(globalThis.window?.self)?.box;', false],
  ['seal over an always-defined value', '(q = globalThis).window?.self.box;', false],
  ['no seal at all', 'globalThis.window?.self.box;', false],
  ['cast-sealed plain read', '(globalThis.window?.self as any).self.box;', true, ['typescript']],
  [
    'bare non-null keeps the chain open',
    'globalThis.window?.self!.box;',
    false,
    ['typescript'],
    'a realm member the lib does not declare stands for any global the user adds',
  ],
  // the write hands its value on, so the seal observes exactly what the nav produced - the value
  // question reads THROUGH the assignment. the routing verdict deliberately does not: flipping it
  // globally strands a raw root in a guard memo, so the through-write reading is opt-in
  ['chain-assign under the `?.`', '((q = globalThis.window)?.self).self.box;', true],
]) {
  runBoth(`chainReadsThroughSeal/${ variant }`, `${ expectError(rejected) }let q; ${ code }`, (adapter, prog, lbl) => {
    function isBoxRead(p) {
      return p.node.property?.name === 'box';
    }
    const top = adapter.pickPath(prog, 'MemberExpression', isBoxRead)
      ?? adapter.pickPath(prog, 'OptionalMemberExpression', isBoxRead);
    check(lbl, chainReadsThroughSeal(top.node, ({ name }) => sealReadPure(name), { scope: top.scope, adapter, path: top }), expected);
  }, parserPlugins);
}

// contrast: the ROOT-finding walk aggregates across sealed boundaries by design - consumers
// keying emit ROUTES on it would over-report (the reason the flag uses the own-chain walk)
runBoth('descendToChainRoot/optionalCount aggregates across a paren seal', '(globalThis?.[k1]).window[key];', (adapter, prog, lbl) => {
  const top = adapter.pickPath(prog, 'MemberExpression', p => p.node.property?.name === 'key');
  check(lbl, descendToChainRoot(top.node).optionalCount, 1);
});

// --- mutationGuardKeepingHop (does a MUTATING consumer keep the `?.` over the environment probe?) ---

// the value canon's accepted answer for a probe is `undefined` where the source throws - a price
// only a READ can take. a write slot, an update and a `delete` PERFORM the act the nav leads to, so
// the branch the source wrote over the probe decides whether it lands, whatever spells the run
// below that probe. the rows below run the whole write-host enumeration against the same shape and
// pin the boundary with the negatives: a probe the value canon already calls absent-able, a probe
// read off ANOTHER probe (absent there, the read throws before the `?.` runs) and a hop naming no
// realm at all
function mutationHopPure(name) {
  return name === 'globalThis' || name === 'self'
    ? { entry: `actual/${ name === 'self' ? 'self' : 'global-this' }`, hintName: name, kind: 'global' } : null;
}
for (const [variant, code, expected] of [
  ['write slot keeps it', 'function w(v) { (globalThis.self.window?.self).Box = v; }', true],
  ['effectful hop keys keep it', 'function w(v) { (globalThis[(effect(), "self")][(effect(), "window")]?.Object).Box = v; }', true],
  ['delete keeps it', 'const d = () => delete (globalThis.self.window?.self).Box;', true],
  ['delete without the seal keeps it', 'const d = () => delete globalThis.self.window?.self.Box;', true],
  ['update slot keeps it', 'function u() { (globalThis.self.window?.self).Box++; }', true],
  ['destructuring slot keeps it', 'function p(a) { [(globalThis.self.window?.self).Box] = a; }', true],
  ['for-of head keeps it', 'function f(a) { for ((globalThis.self.window?.self).Box of a); }', true],
  ['a store between the run and the delete keeps it', 'let s; const d = () => delete (s = globalThis.self?.window?.self).Box;', true],
  // NEGATIVE: nothing is written, so the collapse answers a VALUE and the accepted price applies
  ['a plain read takes the accepted price', 'const r = (globalThis.self.window?.self).Box;', false],
  // NEGATIVE: the value canon already sees this branch - the ordinary channels build the guard
  ['a probe off the bare root is the value canon\'s own', 'function w(v) { (globalThis.window?.self).Box = v; }', false],
  // NEGATIVE: the base under the probe is absent-able itself, so the read THROWS rather than
  // answering undefined and the `?.` above it is dead by throw
  ['a probe read off another probe is dead by throw', 'function w(v) { (globalThis.window.window?.self).Box = v; }', false],
  // NEGATIVE: a hop naming no realm holds the user's own object - no environment probe here
  ['a non-realm hop below the probe is no realm span', 'function w(v) { (globalThis.foo.window?.self).Box = v; }', false],
  [
    'a stored user value below the probe is no realm span',
    'function w(v) { let held; ((held = globalThis.foo).self.window?.self).Box = v; }',
    false,
  ],
]) {
  runBoth(`mutationGuardKeepingHop/${ variant }`, code, (adapter, prog, lbl) => {
    // the `?.` hop is the claim's own path, which is what both emitters hand in; the two parsers
    // spell it as different node TYPES and agree only on the flag
    const [hop] = [
      ...adapter.collectPaths(prog, 'MemberExpression', p => p.node.optional),
      ...adapter.collectPaths(prog, 'OptionalMemberExpression', p => p.node.optional),
    ];
    check(
      lbl,
      !!mutationGuardKeepingHop(
        hop.node,
        ({ name }) => mutationHopPure(name),
        { scope: hop.scope, adapter, path: hop },
      ),
      expected,
    );
  });
}

// --- receiver re-reference classification (side-effect-key destructure plan) ---
// cross-parser: babel spells an object getter as ObjectMethod(kind get), estree as Property(kind get) -
// both must classify identically. an accessor re-fires on READ, so a literal bearing one is NOT safe to
// reference twice even though `mayHaveSideEffects` proves its CREATION pure - re-emitting the literal beside
// the residual would double-evaluate the getter. a side-effect-free MEMBER / BRANCHING receiver is
// memoize-only for the same reason (a second read re-fires the getter / re-selects the branch)
function receiverInit(adapter, prog) {
  return adapter.pickPath(prog, 'VariableDeclarator').node.init;
}
for (const [predicate, name, rows] of [
  [isReReferenceableReceiver, 'isReReferenceableReceiver', [
    ['identifier', 'const x = holder;', true],
    ['this', 'const x = this;', true],
    ['plain object', 'const x = { a: 1 };', true],
    ['object with identifier values', 'const x = { a: b };', true],
    ['plain array', 'const x = [1, 2];', true],
    ['method is not an accessor', 'const x = { m() {} };', true],
    ['constant template', 'const x = `abc`;', true],
    ['getter object', 'const x = { get z() { return 1; } };', false],
    ['setter object', 'const x = { set z(v) {} };', false],
    ['getter nested in an array', 'const x = [{ get z() { return 1; } }];', false],
    ['getter nested in an object', 'const x = { a: { get z() { return 1; } } };', false],
    ['call receiver', 'const x = make();', false],
    ['spread literal', 'const x = [...a];', false],
    // eslint-disable-next-line no-template-curly-in-string -- source string under test IS an interpolated template
    ['interpolated template', 'const x = `a${ y }`;', false],
  ]],
  [isSeFreeBranchingReceiver, 'isSeFreeBranchingReceiver', [
    ['pure ternary', 'const x = c ? [7] : [];', true],
    ['pure logical or', 'const x = a || b;', true],
    ['nullish', 'const x = a ?? b;', true],
    ['effectful ternary', 'const x = c ? f() : [];', false],
    ['effectful logical', 'const x = a || f();', false],
    ['non-branching literal', 'const x = [1, 2];', false],
    ['member is not branching', 'const x = holder.p;', false],
  ]],
  [isSeFreeMemberReceiver, 'isSeFreeMemberReceiver', [
    ['pure member', 'const x = holder.p;', true],
    ['effectful member object', 'const x = make().p;', false],
    ['non-member literal', 'const x = [1];', false],
  ]],
  [isConstantLiteralReceiver, 'isConstantLiteralReceiver', [
    ['constant array', 'const x = [1, 2, 3];', true],
    ['constant nested object', 'const x = { a: 1, b: { c: "s" } };', true],
    ['object with identifier bails', 'const x = { a: b };', false],
    ['getter object bails', 'const x = { get z() { return 1; } };', false],
    ['primitive is not extensible', 'const x = 5;', false],
  ]],
]) {
  for (const [variant, code, expected] of rows) {
    runBoth(`${ name }/${ variant }`, code, (adapter, prog, lbl) => check(lbl, predicate(receiverInit(adapter, prog)), expected));
  }
}

// --- isForXWriteTarget: transparent-wrapper matching ---
// a for-of head member write aliases same-slot body reads, so neither may polyfill. TS casts
// survive both parsers and parens survive the oxc parse - a wrapper on the read receiver or
// on the head object must not break the slot match. the babel leg parses paren forms flat
// (parens stripped at parse), so it asserts the bare shape while the oxc leg carries the node
function pickCalleeMember(adapter, prog) {
  // babel promotes optional reads to OptionalMemberExpression/OptionalCallExpression node
  // TYPES; estree keeps plain types with optional flags - probe both spellings
  for (const type of ['MemberExpression', 'OptionalMemberExpression']) {
    const found = adapter.pickPath(prog, type, p => {
      const parentType = p.parentPath?.node?.type;
      return parentType === 'CallExpression' || parentType === 'OptionalCallExpression';
    });
    if (found) return found;
  }
  return null;
}
for (const [variant, code, expected] of [
  ['bare control', 'for (o.at of fns) { o.at(0); }', true],
  ['cast-wrapped body read', 'for (o.at of fns) { (o as any).at(0); }', true],
  ['paren-wrapped body read', 'for (o.at of fns) { (o).at(0); }', true],
  ['cast-wrapped head object', 'for ((o as any).includes of fns) { o.includes(1); }', true],
  ['paren-wrapped head target', 'for ((o.flat) of fns) { o.flat(); }', true],
  // optionality reads the SAME slot: babel spells the read OptionalMemberExpression while
  // estree keeps MemberExpression under a ChainExpression - both must match the write
  ['optional body read', 'for (o.at of fns) { o?.at(0); }', true],
  ['deep optional chain read', 'for (o.x.at of fns) { o?.x?.at(0); }', true],
  ['bracket key with cast-wrapped head', "for ((o as any)['at'] of fns) { o.at(0); }", true],
  ['different receiver same key', 'for (a.map of fns) { b.map(f); }', false],
  ['optional read of a different receiver', 'for (a.flat of fns) { b?.flat(); }', false],
  ['optional call of the written member', 'for (o.at of fns) { o.at?.(0); }', true],
  ['labeled loop cast head', 'outer: for ((o as any).at of fns) { o.at(0); }', true],
  // pattern-nested write targets exercise the pattern branches of the write collection
  // (array element / default left / property value), each with its own wrapper peel
  ['array-pattern cast target', 'for ([(o as any).at] of fns) { o.at(0); }', true],
  ['array-pattern default target', 'for ([o.at = dflt] of fns) { o.at(0); }', true],
  ['object-pattern paren value target', 'for ({ x: (o.at) } of fns) { o.at(0); }', true],
  ['for-await cast head', 'async function f(gen) { for await ((o as any).at of gen) { o.at(0); } }', true],
  ['bracket key + optional read combo', "for (o['at'] of fns) { o?.['at'](0); }", true],
  // dynamic computed keys have no static name - structural compare pairs same-name key
  // reads with the write and rejects a different key variable
  ['dynamic computed key optional read', 'for (o[k] of fns) { o?.[k](0); }', true],
  ['dynamic computed key different var', 'for (o[k] of fns) { o[j]?.(0); }', false],
]) {
  runBoth(`isForXWriteTarget/${ variant }`, code, (adapter, prog, lbl) => {
    check(lbl, isForXWriteTarget(pickCalleeMember(adapter, prog)), expected);
  }, ['typescript']);
}
// the wrapped head member itself stays a write target through the identity route
runBoth(
  'isForXWriteTarget/cast-wrapped head target itself',
  'for ((o as any).values of fns) { use(o); }',
  (adapter, prog, lbl) => {
    const head = adapter.pickPath(prog, 'MemberExpression', () => true);
    checkTruthy(lbl, isForXWriteTarget(head));
  },
  ['typescript'],
);

// --- destructurePatternHostPath / destructureAssignmentValueIsCaptured ---

// a destructuring ASSIGNMENT yields its right side, so a receiver rewritten into a synth mirror
// literal changes what a consumer of that value captures. the predicate answers per LEAF, off the
// node its own pattern chain climbs out into - a declarator, parameter or catch host never captures
// an assignment value and answers false whatever its shape
const CAPTURED_VALUE_CASES = [
  ['declarator captures', 'const host = ({ assign: a } = shim || Object);', 'AssignmentExpression', true],
  ['assignment captures', 'host = ({ assign: a } = shim || Object);', 'AssignmentExpression', true],
  ['return captures', 'function f() { return ({ assign: a } = Object); }', 'AssignmentExpression', true],
  ['call argument captures', 'use(({ assign: a } = Object));', 'AssignmentExpression', true],
  ['nested pattern still captures', 'const host = ({ inner: { assign: a } } = src);', 'AssignmentExpression', true],
  ['array-wrapped pattern still captures', 'const host = ([{ assign: a }] = src);', 'AssignmentExpression', true],
  ['statement position discards', '({ assign: a } = Object);', 'AssignmentExpression', false],
  ['parenthesized statement discards', '(({ assign: a } = Object));', 'AssignmentExpression', false],
  ['declarator host is not an assignment', 'const { assign: a } = Object;', 'VariableDeclarator', false],
  ['parameter host is not an assignment', 'function f({ assign: a }) { return a; }', 'FunctionDeclaration', false],
  ['catch host is not an assignment', 'try { risky(); } catch ({ assign: a }) { use(a); }', 'CatchClause', false],
];
for (const [variant, code, hostType, expected] of CAPTURED_VALUE_CASES) {
  runBoth(`destructureAssignmentValueIsCaptured/${ variant }`, code, (adapter, prog, lbl) => {
    const leaf = pickProp(adapter, prog);
    check(`${ lbl }/host`, destructurePatternHostPath(leaf)?.node?.type, hostType);
    check(lbl, destructureAssignmentValueIsCaptured(leaf), expected);
  });
}

// --- catchPropRewriteObservable ---

// whether a catch-hosted prop earns its `_ref`-bound rewrite is a PER-PROP question: the body reads
// the binding, the prop reads through the receiver itself, or a rest sibling makes the residual
// exclusion-bearing. a sibling that forced the pattern's relocation says nothing about this prop
function walkNodes(root, visit, parent = null) {
  if (!root || typeof root.type !== 'string') return;
  visit(root, parent);
  for (const value of Object.values(root)) {
    if (Array.isArray(value)) for (const child of value) walkNodes(child, visit, root);
    else if (value && typeof value.type === 'string') walkNodes(value, visit, root);
  }
}
const CATCH_PROP_CASES = [
  ['body reads the binding', 'try { r(); } catch ({ at }) { use(at); }', 'at', true],
  ['body never reads it', 'try { r(); } catch ({ at }) { use(other); }', 'at', false],
  ['machinery sibling does not make it observable', 'try { r(); } catch ({ [Symbol.iterator]: it, at }) { use(it); }', 'at', false],
  ['sibling default observes the binding', 'try { r(); } catch ({ at, x = see(at) }) {}', 'at', true],
  ['sibling key observes the binding', 'try { r(); } catch ({ at, [use(at)]: x }) {}', 'at', true],
  ['rest sibling makes it observable', 'try { r(); } catch ({ at, ...rest }) { use(rest); }', 'at', true],
  ['own default makes it observable', 'try { r(); } catch ({ at = 1 }) { use(other); }', 'at', true],
  ['a member tail is not a read', 'try { r(); } catch ({ at }) { use(host.at); }', 'at', false],
  ['a shadowing function id is not a read', 'try { r(); } catch ({ at }) { use(function at() {}); }', 'at', false],
  ['an object key is not a read', 'try { r(); } catch ({ at }) { use({ at: 1 }); }', 'at', false],
];
for (const [variant, code, localName, expected] of CATCH_PROP_CASES) {
  runBoth(`catchPropRewriteObservable/${ variant }`, code, (adapter, prog, lbl) => {
    const clause = adapter.pickPath(prog, 'CatchClause', () => true);
    const propNode = clause.node.param.properties.find(p => p.value?.name === localName
      || p.value?.left?.name === localName);
    check(lbl, catchPropRewriteObservable({
      propNode,
      patternNode: clause.node.param,
      bodyNode: clause.node.body,
      localName,
      walkNode: walkNodes,
    }), expected);
  });
}

// --- asSymbolRef: the polyfillHint side-channel outranks the capitalisation probe ---

// the capitalisation probe bounds the const-alias walk for USER names. a binding the plugin minted
// in place carries its original global in `polyfillHint` and is NOT capitalised, so gating the hint
// behind the convention makes the plugin fail to recognise its own rewrite
// both detect-usage adapters attach the hint to the binding record they hand back, which is the
// spelling the binding walk reads; the hook is the resolve-node-type adapter's spelling
function hintAdapter(hints) {
  return {
    ...minimalAdapter,
    method: 'usage-pure',
    getBinding({ scope, name }) {
      const binding = scope?.getBinding?.(name);
      return binding && hints[name] ? { ...binding, polyfillHint: hints[name] } : binding;
    },
  };
}
const SYMBOL_REF_CASES = [
  ['minted lowercase alias with a Symbol hint', 'const _Symbol = 1; use(_Symbol.iterator);', { _Symbol: 'Symbol' }, true],
  ['minted alias hinted at another global', 'const _Symbol = 1; use(_Symbol.iterator);', { _Symbol: 'Map' }, false],
  ['uncapitalised alias with no hint', 'const sym = 1; use(sym.iterator);', {}, false],
  ['capitalised alias with no hint stays on the walk', 'const Sym = 1; use(Sym.iterator);', {}, false],
];
for (const [variant, code, hints, expected] of SYMBOL_REF_CASES) {
  runBoth(`asSymbolRef/${ variant }`, code, (adapter, prog, lbl) => {
    const member = adapter.pickPath(prog, 'MemberExpression', p => p.node.object?.type === 'Identifier');
    check(lbl, !!asSymbolRef({
      node: member.node.object,
      scope: member.scope,
      adapter: hintAdapter(hints),
      path: member,
    }), expected);
  });
}

// --- probeRenderedReceiver: our probe render in RECEIVER position survives a re-parse ---

// a second pass's receiver swap over `(held.X, _Ponyfill).member` would eat the throw probe the
// first pass kept; the recognition is the polyfillHint tail - the same side-channel the claim
// twin (claimAlreadyRendered) reads - so a re-parsed probe still declines the swap, and a plain
// user sequence keeps its ordinary route
const PROBE_RECEIVER_CASES = [
  ['probe sequence with a hinted tail', 'const _Promise = 1; use((held.Promise, _Promise).noSuchStatic);', { _Promise: 'Promise' }, true],
  ['sequence with an unhinted tail', 'const plain = 1; use((held.Promise, plain).noSuchStatic);', {}, false],
  ['plain member receiver', 'const _Promise = 1; use(_Promise.noSuchStatic);', { _Promise: 'Promise' }, false],
  ['paren-wrapped probe sequence', 'const _Promise = 1; use(((held.Promise, _Promise)).noSuchStatic);', { _Promise: 'Promise' }, true],
];
for (const [variant, code, hints, expected] of PROBE_RECEIVER_CASES) {
  runBoth(`probeRenderedReceiver/${ variant }`, `const held = globalThis.window; ${ code }`, (adapter, prog, lbl) => {
    const member = adapter.pickPath(prog, 'MemberExpression', p => p.node.property?.name === 'noSuchStatic');
    check(lbl, probeRenderedReceiver(member.node.object, {
      scope: member.scope,
      adapter: hintAdapter(hints),
      path: member,
    }), expected);
  });
}

// --- bindingInvisibleFromUseRegion: the parameter list ---

// a parameter list is its own lexical region. both scope trackers hoist body declarations onto the
// function scope, so without this rule `function f(x = Map) { var Map = 1 }` reads the body binding
// where the language reads the OUTER one. the declaration is located STRUCTURALLY, not through a
// tracker - the rule is what is under test, not either tracker's view of it
const DECLARATION_ID_PARENTS = new Set(['VariableDeclarator', 'FunctionDeclaration', 'ClassDeclaration']);
const PARAM_FRAME_CASES = [
  ['default of a function declaration', 'function f(x = Map) { var Map = 1; }', true],
  ['default of an arrow', 'const f = (x = Map) => { let Map = 1; };', true],
  ['default of a method', 'const o = { m(x = Map) { const Map = 1; } };', true],
  ['second parameter default', 'function f(a, x = Map) { class Map {} }', true],
  ['destructured parameter default', 'function f({ y } = Map) { function Map() {} }', true],
  ['body declaration is nested in a block', 'function f(x = Map) { { var Map = 1; } }', true],
  ['a use in the BODY is not in the frame', 'function g(a) { var Map = 1; return Map; }', false],
  ['an outer declaration is not the body', 'var Map = 1; function f(x = Map) { }', false],
  // a closure written in the list runs in the list's environment: it reads past the body as well
  ['a closure in a default', 'function f(x = () => Map) { let Map = 1; }', true],
  ['a closure in a default, body var', 'function f(x = () => Map) { var Map = 1; }', true],
];
for (const [variant, code, invisible] of PARAM_FRAME_CASES) {
  runBoth(`parameterFrame/${ variant }`, code, (adapter, prog, lbl) => {
    const named = adapter.collectPaths(prog, 'Identifier', p => p.node.name === 'Map');
    const declId = named.find(p => DECLARATION_ID_PARENTS.has(p.parentPath?.node?.type)
      && p.parentPath.node.id === p.node);
    const use = named.find(p => p !== declId && p.parentPath?.node?.type !== 'VariableDeclarator');
    check(lbl, bindingInvisibleFromUseRegion(declId?.parentPath ?? null, use), invisible);
  });
}

// --- bindingInvisibleFromUseRegion: the parameter decorator ---

// a parameter decorator is evaluated where the CLASS is defined, so nothing the decorated function
// declares - parameters included - shadows a name it reads. only the parameter-property arm of this
// fact had a carve-out; the ordinary parameter and the body are the same rule.
const PARAM_DECORATOR_CASES = [
  ['decorator over a parameter of that name', 'class C { constructor(@dec(Map) Map) {} }', true],
  ['decorator over a parameter, body declares it', 'class C { constructor(@dec(Map) x) { let Map = 1; } }', true],
  ['decorator on a method, not a parameter', 'class C { @dec(Map) m() { let Map = 1; } }', false],
  ['decorator on a class', 'function f(Map) { @dec(Map) class C { } }', false],
  ['a parameter DEFAULT is not a decorator', 'class C { constructor(x = Map) { let Map = 1; } }', true],
  // the carve-out is about what the DECORATED function declares. a binding written inside the
  // decorator sits in the same subtree as the use and covers it - reporting it invisible makes
  // usage-pure rewrite the user's own name
  ['decorator argument declares the name itself', 'class C { constructor(@dec((Map) => f(Map)) x) {} }', false],
];
for (const [variant, code, invisible] of PARAM_DECORATOR_CASES) {
  runBoth(`parameterDecorator/${ variant }`, code, (adapter, prog, label) => {
    // the READ, located structurally: the decorator call's argument, or a parameter default's right.
    // a positional pick would land on the same-named PARAMETER instead
    const [use] = adapter.collectPaths(prog, 'Identifier', p => p.node.name === 'Map'
      && (p.parentPath?.node?.arguments?.includes(p.node) || p.parentPath?.node?.right === p.node));
    const [decl] = adapter.collectPaths(prog, 'Identifier', p => p.node.name === 'Map'
      && p.parentPath?.node?.type === 'VariableDeclarator' && p.parentPath.node.id === p.node);
    // in the first row the same-named PARAMETER is the declaration
    const [param] = adapter.collectPaths(prog, 'Identifier', p => p.node.name === 'Map'
      && p.parentPath?.node?.params?.includes(p.node));
    const bindingPath = decl?.parentPath ?? param ?? null;
    checkTruthy(`${ label }/found declaration`, !!bindingPath);
    checkTruthy(`${ label }/found use`, !!use);
    check(label, bindingInvisibleFromUseRegion(bindingPath, use), invisible);
  }, ['decorators-legacy']);
}

// the var gate has to answer the decorator question too, and `var` is where the two gates could
// drift: it is not a REGION case, so the first gate ignores it, while a body `var` genuinely does
// not reach a decorator - TypeScript emits the decorator expression outside the class. only the
// decorated function's OWN frame is exempt.
// the read is nested in a CLOSURE inside the decorator: read directly in the decorator argument
// the parameter-list carve-out already answers, because the parameter is then the climb's own child
const DECORATOR_VAR_CASES = [
  ['the decorated function body', 'class C { constructor(@dec(() => f(Map)) x) { var Map = 1; } }', false],
  ['a frame further out', 'function g() { var Map = 1; class C { constructor(@dec(() => f(Map)) x) {} } }', true],
  ['read directly in the decorator argument', 'class C { constructor(@dec(Map) x) { var Map = 1; } }', false],
];
for (const [variant, code, covered] of DECORATOR_VAR_CASES) {
  runBoth(`decoratorVarFrame/${ variant }`, code, (adapter, prog, label) => {
    const [use] = adapter.collectPaths(prog, 'Identifier', p => p.node.name === 'Map'
      && p.parentPath?.node?.arguments?.includes(p.node));
    check(label, !!hoistedDeclarationInScope(null, use, 'Map'), covered);
    // the same climb feeds the two RESOLVER-side readers; asked here directly rather than through the
    // emitted helper, which cannot tell them apart
    check(`${ label } declarator`, !!hoistedDeclarationInScope(null, use, 'Map')?.declarator, covered);
    check(`${ label } synth twin`, !!synthHoistedBinding(use, 'Map'), covered);
    check(`${ label } var owner`, !!findVarOwnerDeclaring(use, 'Map'), covered);
  }, ['decorators-legacy']);
}

// --- bindingInvisibleFromUseRegion: the statement-head region ---

// the third region of the same rule: a statement HEAD is outside the statement's BODY, so a body
// `let` does not cover a use in the head. `var` is the boundary - it hoists to the function scope
// and covers the head, which is why the region is asked about the DECLARATION's position rather
// than about the loop form
const STATEMENT_HEAD_CASES = [
  ['for-init', 'for (let i = Map; false;) { let Map = 1; }', true, true],
  ['for-test', 'for (let i = 0; i < Map;) { let Map = 1; }', true, true],
  ['for-update', 'for (let i = 0; false; Map) { let Map = 1; }', true, true],
  ['for-of right', 'for (const x of Map) { let Map = 1; }', true, true],
  ['for-in right', 'for (const k in Map) { let Map = 1; }', true, true],
  ['while test', 'while (Map) { let Map = 1; }', true, true],
  ['do-while test', 'do { let Map = 1; } while (Map);', true, true],
  ['if test', 'if (Map) { let Map = 1; }', true, true],
  ['if test, declaration in the alternate', 'if (Map) { x(); } else { let Map = 1; }', true, true],
  ['a use in the BODY is not a head', 'for (let i = 0; false;) { let Map = 1; y(Map); }', false, false],
  ['an outer declaration is not the body', 'let Map = 1; for (let i = Map; false;) { }', true, false],
  ['a body declaration nested in a block', 'while (Map) { { let Map = 1; } }', true, true],
  // A declaration can sit inside several statement bodies. A non-matching inner head must not
  // stop the search before the outer match, and a use in every body must remain visible.
  ['outer of two heads', 'while (Map) { for (;;) { let Map = 1; } }', true, true],
  ['inner of two heads', 'while (ok) { for (; Map;) { let Map = 1; } }', true, true],
  ['body of two statements', 'while (ok) { for (;;) { let Map = 1; y(Map); } }', false, false],
  ['no enclosing statement', 'const f = () => Map; let Map = 1;', false, false],
];
for (const [variant, code, , invisible] of STATEMENT_HEAD_CASES) {
  runBoth(`statementHead/${ variant }`, code, (adapter, prog, lbl) => {
    const named = adapter.collectPaths(prog, 'Identifier', p => p.node.name === 'Map');
    const declId = named.find(p => DECLARATION_ID_PARENTS.has(p.parentPath?.node?.type)
      && p.parentPath.node.id === p.node);
    const use = named.find(p => p !== declId && p.parentPath?.node?.id !== p.node);
    check(lbl, bindingInvisibleFromUseRegion(declId?.parentPath ?? null, use), invisible);
  });
}

// --- bindingInvisibleFromUseRegion: the catch-parameter region ---

// the fourth region: a catch parameter is evaluated outside the clause's body block, so what that block
// binds in itself does not cover a use in the parameter. `var` and a sloppy block function hoist past
// the block and do; a use in a closure written in the parameter is in the region as well - the closure
// captures the parameter's environment, which the block never joins - as for a function's parameter list
const CATCH_PARAM_CASES = [
  ['let in the body', 'try {} catch ({ x = Map }) { let Map = 1; }', true],
  ['const in the body', 'try {} catch ({ x = Map }) { const Map = 1; }', true],
  ['class in the body', 'try {} catch ({ x = Map }) { class Map {} }', true],
  ['strict function in the body', 'try {} catch ({ x = Map }) { function Map() {} }', true],
  ['sloppy function in the body', 'try {} catch ({ x = Map }) { function Map() {} }', false, 'script'],
  ['var in the body', 'try {} catch ({ x = Map }) { var Map = 1; }', false],
  ['body declaration nested in a block', 'try {} catch ({ x = Map }) { { let Map = 1; } }', true],
  ['a use in the BODY is not in the parameter', 'try {} catch (e) { let Map = 1; y(Map); }', false],
  ['an outer declaration is not the body', 'let Map = 1; try {} catch ({ x = Map }) {}', false],
  ['a closure in the parameter', 'try {} catch ({ x = () => Map }) { let Map = 1; }', true],
  ['a closure in the parameter, body var', 'try {} catch ({ x = () => Map }) { var Map = 1; }', false],
];
for (const [variant, code, invisible, sourceType] of CATCH_PARAM_CASES) {
  runBoth(`catchParameter/${ variant }`, code, (adapter, prog, lbl) => {
    const named = adapter.collectPaths(prog, 'Identifier', p => p.node.name === 'Map');
    const declId = named.find(p => DECLARATION_ID_PARENTS.has(p.parentPath?.node?.type)
      && p.parentPath.node.id === p.node);
    const use = named.find(p => p !== declId && p.parentPath?.node?.id !== p.node);
    check(lbl, bindingInvisibleFromUseRegion(declId?.parentPath ?? null, use), invisible);
  }, undefined, sourceType);
}

// --- wrapScopeBindingLookup: what the trackers hand back wrongly around nested declarations ---

// the declaration the wrapped lookup answers for `name` read at the member keyed `key`, by node type
function wrappedDeclarationType(adapter, prog, name, key) {
  const use = adapter.pickPath(prog, 'MemberExpression', p => p.node.property?.name === key);
  const binding = wrapScopeBindingLookup((scope, n) => scope.getBinding(n))({ scope: use.scope, name, path: use.get('object') });
  return (binding?.path?.node ?? binding?.node)?.type ?? null;
}

// a name a catch parameter declares is that parameter's binding in its own later defaults - babel's
// lookup from the parameter pattern skips the clause's bindings - while a body lexical is no parameter
// name and stays out (the region above)
for (const [variant, code, expected] of [
  ['object pattern', 'try {} catch ({ Map, x = Map.from(y) }) {}', 'CatchClause'],
  ['array pattern', 'try {} catch ([Map, x = Map.from(y)]) {}', 'CatchClause'],
  ['nested pattern', 'try {} catch ({ o: { Map }, x = Map.from(y) }) {}', 'CatchClause'],
  ['a body lexical is no parameter name', 'try {} catch ({ x = Map.from(y) }) { let Map = 1; }', null],
]) runBoth(`catchParameterNames/${ variant }`, code, (adapter, prog, lbl) => {
  check(lbl, wrappedDeclarationType(adapter, prog, 'Map', 'from'), expected);
});

// an enum or a namespace a block or a function declares shadows the binding further out there, which
// neither tracker registers it over; a read outside that scope keeps the outer binding
for (const [variant, code, expected] of [
  ['enum in a block', 'const M = Map; { enum M { groupBy = 1 } M.groupBy; }', null],
  ['enum in a function', 'const M = Map; function f() { enum M { groupBy = 1 } return M.groupBy; }', null],
  [
    'namespace in a block',
    '// @ts-expect-error a namespace below the top level is the shape under test\n'
    + 'const M = Map; { namespace M { export const groupBy = 1; } M.groupBy; }',
    null,
  ],
  ['a read outside the block', 'const M = Map; { enum M { A = 1 } } M.groupBy;', 'VariableDeclarator'],
]) runBoth(`nestedTSRuntimeShadow/${ variant }`, code, (adapter, prog, lbl) => {
  check(lbl, wrappedDeclarationType(adapter, prog, 'M', 'groupBy'), expected);
});
// ... the census gate the emitters open that question with: only a declaration below the top level counts
for (const [variant, code, expected] of [
  ['top-level enum', 'enum E { A }', false],
  ['exported top-level enum', 'export enum E { A }', false],
  ['enum in a block', '{ enum E { A } }', true],
  ['namespace in a namespace', 'namespace O { namespace N { export const a = 1; } }', true],
]) runBoth(`nestedTSRuntimeDeclarationsReducer/${ variant }`, code, (adapter, prog, lbl) => {
  check(lbl, collectFileCensus(prog.node, [nestedTSRuntimeDeclarationsReducer()]).nestedTSRuntimeDeclarations, expected);
});

// a `var` a loop, a block, a catch body or a switch declares is its function's binding: the lookup
// answers it there with the function's scope and the writes outside the nested scope, a closure's
// included - one tracker registers it in the nested scope, missing them
for (const [variant, code] of [
  ['loop body', 'function f(c) { while (c) { var s = 1; s.at(0); } function w() { s = 2; } }'],
  ['block', 'function f() { { var s = 1; s.at(0); } function w() { s = 2; } }'],
  ['catch body', 'function f() { try {} catch { var s = 1; s.at(0); } function w() { s = 2; } }'],
  ['switch case', 'function f(c) { switch (c) { case 1: var s = 1; s.at(0); } function w() { s = 2; } }'],
  ['loop head', 'function f(c) { for (var s = 1; c; ) { s.at(0); } function w() { s = 2; } }'],
  ['function top level', 'function f() { var s = 1; s.at(0); function w() { s = 2; } }'],
]) runBoth(`nestedScopeVar/${ variant }`, code, (adapter, prog, lbl) => {
  const use = adapter.pickPath(prog, 'MemberExpression', p => p.node.property?.name === 'at');
  const binding = wrapScopeBindingLookup((scope, n) => scope.getBinding(n))({ scope: use.scope, name: 's', path: use.get('object') });
  const closure = adapter.pickPath(prog, 'FunctionDeclaration', p => p.node.id?.name === 'w').node;
  check(`${ lbl }/scope`, (binding?.scope?.block ?? binding?.scope?.path?.node)?.type, 'FunctionDeclaration');
  check(`${ lbl }/closure write`, (binding?.constantViolations ?? []).some(v => (v.node ?? v).start > closure.start), true);
});

// --- type space vs value space for the same name ---
// a type-only import is elided by tsc, so the VALUE of that name is the global and must still be
// polyfilled - but in a TYPE position the same import IS the shadow. the walker reports which host
// a name came from so the two questions stay apart
function annotationHosts(prog, type) {
  const node = findTypeNode(prog.node ?? prog, type);
  if (!node) throw new Error(`no ${ type } node found`);
  const found = [];
  walkTypeAnnotationGlobals(node, (name, hostType) => found.push(`${ name }@${ hostType }`), annotationWalkCtx(prog));
  return found;
}

runBoth('walkTypeAnnotationGlobals/reports a plain type reference host', 'let x: Set<number>;', (adapter, prog, lbl) => {
  checkDeep(lbl, annotationHosts(prog, 'TSTypeReference'), ['Set@TSTypeReference']);
});

runBoth('walkTypeAnnotationGlobals/reports a typeof query host apart', 'let x: typeof Set;', (adapter, prog, lbl) => {
  checkDeep(lbl, annotationHosts(prog, 'TSTypeQuery'), ['Set@TSTypeQuery']);
});

{
  // the predicate reads the binding through the adapter view, so a stub adapter states the case
  // exactly: one name, one import kind, one host
  function adapterFor(importKind) {
    return { getBinding: () => ({ importKind }) };
  }
  function ask(importKind, hostType) {
    return typeOnlyImportShadows({
      adapter: adapterFor(importKind),
      scope: null,
      name: 'Set',
      path: null,
      hostType,
    });
  }
  check('typeOnlyImportShadows/type import shadows a type reference', ask('type', 'TSTypeReference'), true);
  check('typeOnlyImportShadows/flow typeof import shadows too', ask('typeof', 'TSTypeReference'), true);
  check('typeOnlyImportShadows/value import does not shadow', ask('value', 'TSTypeReference'), false);
  check('typeOnlyImportShadows/no import kind does not shadow', ask(null, 'TSTypeReference'), false);
  // `typeof X` names the runtime binding the import never provides - the global stays exposed
  check('typeOnlyImportShadows/typeof query is value space', ask('type', 'TSTypeQuery'), false);
  // a binding-less name view must not read as a shadow either
  check('typeOnlyImportShadows/no binding at all', typeOnlyImportShadows({
    adapter: { getBinding: () => null },
    scope: null,
    name: 'Set',
    path: null,
    hostType: 'TSTypeReference',
  }), false);
}

// --- mutatedStaticLandingVerdict: three-valued, because its consumers owe `unknown` opposite defaults ---

// the walk climbs from an optional proxy hop to the static it lands on and reports whether THAT static
// is one the file replaced. a key it cannot name is no landing verdict at all: read as "no mutated
// landing" it told the deopt to drop a guard over a value that can be undefined, and told the
// render-anchor arm to keep its own path - the same bit standing for two opposite defaults
{
  const landingAdapter = {
    isStringLiteral(node) { return node.type === 'StringLiteral' || (node.type === 'Literal' && typeof node.value === 'string'); },
    getStringValue(node) { return node.value; },
    hasBinding({ scope, name }) { return !!scope?.getBinding?.(name); },
    getBinding({ scope, name }) { return scope?.getBinding?.(name) ?? null; },
  };
  // the walk anchors at the hop whose key names the global, and climbs to the static above it
  function landingVerdict(adapter, prog, mutated) {
    const hop = adapter.pickPath(prog, 'MemberExpression', p => p.node.object?.type === 'Identifier'
      && p.node.object.name === 'g');
    return mutatedStaticLandingVerdict({
      path: hop,
      scope: hop.scope,
      adapter: landingAdapter,
      mutatedSet: new Set(mutated),
    });
  }
  runBoth(
    'mutatedStaticLandingVerdict/replaced landing answers yes',
    'const g = globalThis;\nexport const r = g.Array.of(1);',
    (adapter, prog, lbl) => {
      check(lbl, landingVerdict(adapter, prog, ['Array.of']), 'yes');
    },
  );
  runBoth(
    'mutatedStaticLandingVerdict/untouched landing answers no',
    'const g = globalThis;\nexport const r = g.Array.of(1);',
    (adapter, prog, lbl) => {
      check(lbl, landingVerdict(adapter, prog, ['Array.from']), 'no');
    },
  );
  // an unnameable key is the case the boolean could not express: the landing may or may not be the
  // replaced one, and every consumer has to hear that rather than a verdict
  runBoth(
    'mutatedStaticLandingVerdict/unnameable landing key answers unknown',
    'const g = globalThis;\nconst k = String(Math.random());\nexport const r = g.Array[k](1);',
    (adapter, prog, lbl) => {
      check(lbl, landingVerdict(adapter, prog, ['Array.of']), 'unknown');
    },
  );
  // ... and a file that replaced nothing answers before any walk happens
  runBoth(
    'mutatedStaticLandingVerdict/no mutation at all answers no',
    'const g = globalThis;\nconst k = String(Math.random());\nexport const r = g.Array[k](1);',
    (adapter, prog, lbl) => {
      check(lbl, landingVerdict(adapter, prog, []), 'no');
    },
  );
}

// --- checkTypeAnnotations: the class / function annotation slots, descended by the walk's own table ---

// the helper opens the walk on a node that is not itself an annotation; every slot such a node
// carries is a child key the walk descends, so the peels a parameter list needs - a parameter
// PROPERTY wrapping the annotated binding, a defaulted parameter carrying it on the pattern's left -
// are table entries, not a loop beside the walk. these rows are what keeps them there
{
  function slotGlobals(adapter, prog, type) {
    const host = adapter.pickPath(prog, type);
    if (!host) throw new Error(`no ${ type } node found`);
    const found = [];
    checkTypeAnnotations(host.node, name => found.push(name), annotationWalkCtx(prog));
    return [...new Set(found)].sort();
  }
  // babel spells a class method `ClassMethod`, oxc `MethodDefinition` over a FunctionExpression -
  // the annotated parameter list is the same node either way
  runBoth(
    'checkTypeAnnotations/parameter property',
    '// @ts-expect-error a generic named without its type arguments is the shape under test\n'
    + 'class C { constructor(public m: Map<number>) {} }',
    (adapter, prog, lbl) => {
      checkDeep(lbl, slotGlobals(adapter, prog, adapter.name === 'babel' ? 'ClassMethod' : 'FunctionExpression'), ['Map']);
    },
  );
  runBoth('checkTypeAnnotations/defaulted parameter', 'declare function f(x: Set<number>): void;', (adapter, prog, lbl) => {
    checkDeep(lbl, slotGlobals(adapter, prog, 'TSDeclareFunction'), ['Set']);
  });
  runBoth(
    'checkTypeAnnotations/return type and type parameters',
    '// @ts-expect-error the global namespace named as a type is the shape under test\ndeclare function h<T extends Promise<number>>(): Reflect;',
    (adapter, prog, lbl) => {
      checkDeep(lbl, slotGlobals(adapter, prog, 'TSDeclareFunction'), ['Promise', 'Reflect']);
    },
  );
}

// --- the annotation lane's shadow question: a type parameter in scope, an infer in its branch ---
{
  function slotGlobals(adapter, prog, type) {
    const host = adapter.pickPath(prog, type);
    if (!host) throw new Error(`no ${ type } node found`);
    const found = [];
    checkTypeAnnotations(host.node, name => found.push(name), annotationWalkCtx(prog));
    return [...new Set(found)].sort();
  }
  // An unresolved inferred input reaches the sink's scope filter like a result reference.
  // The inferred name itself is suppressed by the walk; its pattern's container stays erased.
  runBoth(
    'walkTypeAnnotationGlobals/an infer covers the true branch',
    'type U<T> = T extends Array<infer Set> ? Set : never;',
    (adapter, prog, lbl) => {
      checkDeep(lbl, slotGlobals(adapter, prog, 'TSTypeAliasDeclaration'), ['T']);
    },
  );
  runBoth(
    'walkTypeAnnotationGlobals/the false branch reads the global',
    'type U<T> = T extends Array<infer Set> ? 1 : Set<T>;',
    (adapter, prog, lbl) => {
      checkDeep(lbl, slotGlobals(adapter, prog, 'TSTypeAliasDeclaration'), ['Set', 'T']);
    },
  );
  runBoth('annotationNameIsGlobal/a type parameter of the host shadows', 'interface Box<Set> { v: Set }', (adapter, prog, lbl) => {
    const host = adapter.pickPath(prog, 'TSInterfaceDeclaration');
    check(lbl, annotationNameIsGlobal({ ...annotationWalkCtx(prog), path: host, name: 'Set', hostType: 'TSTypeReference' }), false);
  });
  runBoth(
    'annotationNameIsGlobal/an enclosing class parameter shadows the method annotation',
    'class C<WeakMap> { m(v: WeakMap): void {} }',
    (adapter, prog, lbl) => {
      const method = adapter.pickPath(prog, adapter.name === 'babel' ? 'ClassMethod' : 'FunctionExpression');
      check(lbl, annotationNameIsGlobal({ ...annotationWalkCtx(prog), path: method, name: 'WeakMap', hostType: 'TSTypeReference' }), false);
    },
  );
  runBoth(
    'annotationNameIsGlobal/no parameter, the global',
    '// @ts-expect-error the global namespace named as a type is the shape under test\ninterface Plain { v: Reflect }',
    (adapter, prog, lbl) => {
      const host = adapter.pickPath(prog, 'TSInterfaceDeclaration');
      check(lbl, annotationNameIsGlobal({ ...annotationWalkCtx(prog), path: host, name: 'Reflect', hostType: 'TSTypeReference' }), true);
    },
  );
}

// the positional element slot pairs a reading claim beside a SPREAD (the wrapper survives whole
// there), and never a computed key carrying an EFFECT: the rename drops the pattern that spells
// the key, and with it the effect the source runs
runBoth(
  'resolvePositionalElementSlot/spread-bearing init takes the plain leaf',
  'const [{ y: { at: v } }] = [{ y: arr }, ...rest];',
  (adapter, prog, lbl) => {
    const leaf = adapter.pickPath(prog, 'Property', p => p.node.key?.name === 'at')
      ?? adapter.pickPath(prog, 'ObjectProperty', p => p.node.key?.name === 'at');
    const slot = resolvePositionalElementSlot(leaf);
    check(lbl, slot?.declarator?.node?.type, 'VariableDeclarator');
    checkDeep(`${ lbl } keys`, slot?.keys, ['y']);
  },
);
runBoth(
  'resolvePositionalElementSlot/effectful computed key declines even when sole',
  'const [{ [(k(), "at")]: v }] = [arr, ...rest];',
  (adapter, prog, lbl) => {
    const leaf = adapter.pickPath(prog, 'Property', p => p.node.computed)
      ?? adapter.pickPath(prog, 'ObjectProperty', p => p.node.computed);
    check(lbl, resolvePositionalElementSlot(leaf), null);
  },
);

for (const [init, paired] of [['[receiver]', true], ['[...[...[receiver]]]', true], ['[...unknown, receiver]', false]]) {
  runBoth(
    'resolvePositionalElementSlot/wrapped rest carrier',
    `const [{ y: { at: method }, ...rest }] = ${ init };`,
    (parser, program, label) => {
      const leaf = parser.pickPath(program, parser.name === 'babel' ? 'ObjectProperty' : 'Property', p => p.node.key?.name === 'at');
      const slot = resolvePositionalElementSlot(leaf);
      check(label, !!slot?.declarator, paired);
      if (paired) check(`${ label } keeps the exclusion hop`, slot.hopProp.node.key.name, 'y');
    },
  );
}

// --- the escaping-constructor census over the slots a source can leave ABSENT ---

function censusNames(programNode) {
  const { escapedCtorNames } = collectFileCensus(programNode, [escapedCtorReferencesReducer()]);
  return escapedCtorNames.has('Map', true);
}

// an array literal's element slot can be a HOLE, and a hole redefines nothing: the container is
// handed out whole only where a SPREAD may have filled the slot the read names
runBoth(
  'escaped-ctor census/an array hole is no spread',
  'const NS = [, Map];\nsink(NS[9]);',
  (adapter, prog, lbl) => check(lbl, censusNames(prog.node), false),
);
runBoth(
  'escaped-ctor census/a spread hands the container out whole',
  'const NS = [...s, Map];\nsink(NS[9]);',
  (adapter, prog, lbl) => check(lbl, censusNames(prog.node), true),
);

// a class DECLARATION can bind no name at all - `export default class {}` - and a container nothing
// names is reachable through no chain the census can follow. the export hands the class itself out,
// which exposes its own static either way; the read through an unrelated object adds no family
runBoth(
  'escaped-ctor census/a nameless class declaration exposes its static through its export',
  'const x = {};\nexport default class { static Base = Map; }',
  (adapter, prog, lbl) => check(lbl, censusNames(prog.node), true),
);
runBoth(
  'escaped-ctor census/an unexported anonymous class binds no container name',
  'const x = {};\n(class { static Base = Map; });\nsink(x.Base);',
  (adapter, prog, lbl) => check(lbl, censusNames(prog.node), false),
);
runBoth(
  'escaped-ctor census/a named class declaration binds its statics',
  'class NS { static Base = Map; }\nsink(NS.Base);',
  (adapter, prog, lbl) => check(lbl, censusNames(prog.node), true),
);

// The alias pre-pass can register only a known global key. Ordinary destructuring must
// not start a scoped file walk; nested wrappers and all key spellings it accepts still do.
for (const [name, source, expected] of [
  ['plain object', 'const { array, itemSize } = attribute;', false],
  ['plain array', 'const [first, second] = items;', false],
  ['nested ordinary slots', 'const [{ options: { size } }] = items;', false],
  ['rest only', 'const { ...rest } = source;', false],
  ['unknown computed key', 'const { [key]: value } = source;', false],
  ['object literal is not a pattern', 'const [value] = items; const options = { Map: source };', false],
  ['parameter alone', 'function read({ Map: M }) { return M; }', false],
  ['parameter default alone', 'function read({ Map: M } = globalThis) { return M; }', false],
  ['known global declaration', 'const { Map: M } = source;', true],
  ['known global assignment', 'let M; ({ Map: M } = source);', true],
  ['statics-only globals', 'const { Array: A, Object: O, Math: M } = source;', true],
  ['nested proxy', 'const { self: { Map: M } } = source;', true],
  ['array wrapper', 'const [{ Map: M }] = [source];', true],
  ['deep array wrapper', 'const [[{ Map: M }]] = [[source]];', true],
  ['string key', "const { 'Map': M } = source;", true],
  ['computed string key', "const { ['Map']: M } = source;", true],
  ['computed template key', 'const { [`Map`]: M } = source;', true],
  ['exported declaration', 'export const { Map: M } = source;', true],
  ['known key beside rest', 'const { Map: M, ...rest } = source;', true],
]) {
  runBoth(`ctor-alias census/${ name }`, source, (adapter, program, label) => {
    check(label, collectFileCensus(program.node, [ctorAliasShapesReducer()]).hasCtorAliasShapes, expected);
  });
}

// `bind` invoked on the spot carries the arguments it captured ahead of the call's - and it may
// have captured NONE, in which case there is no leading argument to read a spread off
runBoth('callPairing/a bind with no captured arguments', 'f.bind()();', (adapter, prog, lbl) => {
  const pairing = callPairing(adapter.pickPath(prog, 'CallExpression', p => p.node.callee.type === 'CallExpression').node);
  checkDeep(lbl, [pairing.args.length, pairing.argsUnknown], [0, false]);
});
runBoth('callPairing/a bind capturing a spread cannot place the arguments', 'f.bind(...s)();', (adapter, prog, lbl) => {
  const pairing = callPairing(adapter.pickPath(prog, 'CallExpression', p => p.node.callee.type === 'CallExpression').node);
  checkDeep(lbl, [pairing.args.length, pairing.argsUnknown], [0, true]);
});

// the receiver slot an invoker spells comes off the argument list into `thisArg`, in every spelling
for (const [source, expected] of [
  ['f.call(Map, 1);', 'Map'],
  ['f.apply(Map, [1]);', 'Map'],
  ['Reflect.apply(f, Map, [1]);', 'Map'],
  ['f.bind(Map, 1)();', 'Map'],
  ['f(Map);', undefined],
]) {
  runBoth(`callPairing/receiver of ${ source }`, source, (adapter, prog, lbl) => {
    const pairing = callPairing(adapter.pickPath(prog, 'CallExpression', p => p.parentPath?.node?.type === 'ExpressionStatement').node);
    checkDeep(lbl, [pairing.thisArg?.name, pairing.args.length], [expected, expected ? 1 : 1]);
  });
}

for (const invoke of [
  'Reflect.apply.bind(null, f, Map)([Array]);',
  'Reflect.apply.bind()(f, Map, [Array]);',
  'Reflect.apply.call(null, f, Map, [Array]);',
  'Reflect.apply.apply(null, [f, Map, [Array]]);',
]) runBoth(`callPairing/composed ${ invoke }`, invoke, (parser, program, label) => {
  const call = parser.pickPath(program, 'CallExpression', path => path.parentPath.node.type === 'ExpressionStatement').node;
  const { callee, args, thisArg } = callPairing(call);
  checkDeep(label, [callee.name, thisArg.name, args.map(arg => arg.name)], ['f', 'Map', ['Array']]);
});

runBoth('callPairing/bound template tag', 'f.bind(Map, x)`str`;', (parser, program, label) => {
  const call = parser.pickPath(program, 'TaggedTemplateExpression').node;
  const { callee, args, thisArg } = callPairing(call);
  checkDeep(label, [callee.name, thisArg.name, args[0].name, args[1].type, args.length], ['f', 'Map', 'x', 'TemplateLiteral', 2]);
});

// A rewrite needs the invoker's authority, whereas the mutation census keeps its over-pairing.
// Redirected methods may inspect the argument's identity without invoking the apparent callee.
for (const [source, namespace, key] of [
  ['Reflect.apply(f, null, [Array]);', 'Reflect', 'apply'],
  ['f.call(null, Array);', 'Function.prototype', 'call'],
  ['f.apply(null, [Array]);', 'Function.prototype', 'apply'],
  ['f.bind(null, Array)();', 'Function.prototype', 'bind'],
]) {
  runBoth(`callPairing/mutated ${ namespace }.${ key }`, source, (adapter, prog, lbl) => {
    const call = adapter.pickPath(prog, 'CallExpression').node;
    const callee = adapter.pickPath(prog, 'Identifier', path => path.node.name === 'f').node;
    check(`${ lbl }: census still pairs`, callPairing(call).callee === callee, true);
    check(`${ lbl }: pristine rewrite pairs`, callPairing(call, null, { staticIsMutated: () => false }).callee === callee, true);
    const options = { staticIsMutated: (object, member) => object === namespace && member === key };
    check(`${ lbl }: redirected rewrite declines`, callPairing(call, null, options).callee === callee, false);
  });
}

// The scoped import registry is available before the pending import enters the Program body.
runBoth('callPairing/pending Reflect.apply binding', '_apply(f, null, [Array]);', (adapter, prog, label) => {
  const call = adapter.pickPath(prog, 'CallExpression').node;
  const [supplied] = call.arguments[2].elements;
  const pairing = callPairing(call, null, { getCalleeEntry: callee => callee.name === '_apply' ? 'reflect/apply' : null });
  check(`${ label }: target`, pairing.callee.name, 'f');
  check(`${ label }: supplied argument`, pairing.args[0] === supplied, true);
  check(
    `${ label }: shadow or reassignment removes authority`,
    callPairing(call, prog.node, { getCalleeEntry: () => null }).callee.name,
    '_apply',
  );
});

// Hoisted apply-forwarder declarations (Babel 8.1.3 `_callSpread`) pair through `callPairing`.
for (const [label, nodeType, source, expected] of [
  ['declaration', 'FunctionDeclaration', 'function _callSpread(a, e, l) { return a.apply(e, l); }', true],
  ['strict directive prologue', 'FunctionDeclaration', 'function _callSpread(a, e, l) { "use strict"; return a.apply(e, l); }', true],
  ['arrow rejected', 'ArrowFunctionExpression', 'const f = (a, e, l) => a.apply(e, l);', false],
  ['async rejected', 'FunctionDeclaration', 'async function f(a, e, l) { return a.apply(e, l); }', false],
  ['extra statement rejected', 'FunctionDeclaration', 'function f(a, e, l) { side(); return a.apply(e, l); }', false],
  ['optional call rejected', 'FunctionDeclaration', 'function f(a, e, l) { return a.apply?.(e, l); }', false],
  ['wrong param order rejected', 'FunctionDeclaration', 'function f(a, e, l) { return a.apply(l, e); }', false],
]) {
  runBoth(`isApplyForwarderFunction/${ label }`, source, (adapter, prog, lbl) => {
    check(lbl, isApplyForwarderFunction(adapter.pickPath(prog, nodeType).node), expected);
  });
}

runBoth('callPairing/hoisted apply forwarder', '_callSpread(f, receiver, [Array]); new _callSpread(f, receiver, [Array]);', (adapter, prog, lbl) => {
  const call = adapter.pickPath(prog, 'CallExpression').node;
  const constructed = adapter.pickPath(prog, 'NewExpression').node;
  function isApplyForwarder(callee) {
    return callee?.type === 'Identifier' && callee.name === '_callSpread';
  }
  const paired = callPairing(call, null, { isApplyForwarder });
  check(`${ lbl }: target`, paired.callee.name, 'f');
  check(`${ lbl }: thisArg`, paired.thisArg.name, 'receiver');
  check(`${ lbl }: argument`, paired.args[0].name, 'Array');
  check(`${ lbl }: viaForwarder`, paired.viaForwarder, true);
  check(`${ lbl }: new does not unwrap`, callPairing(constructed, null, { isApplyForwarder }).callee.name, '_callSpread');
  check(
    `${ lbl }: mutated Function.prototype.apply declines`,
    callPairing(call, null, { isApplyForwarder, staticIsMutated: (o, k) => o === 'Function.prototype' && k === 'apply' }).callee.name,
    '_callSpread',
  );
  check(
    `${ lbl }: own apply on target declines`,
    callPairing(call, null, { isApplyForwarder, ownInvoker: (_m, _r, synthetic) => synthetic }).callee.name,
    '_callSpread',
  );
});

const forwardedMutator = 'function put(R) { R.apply.call(null, R.set, null, [Object, "groupBy", replacement]); }';
for (const indexed of [false, true]) for (const [label, source, objectPatched, mapPatched] of [
  [
    'hoisted _callSpread Reflect.set',
    'function _callSpread(a, e, l) { return a.apply(e, l); } _callSpread(Reflect.set, Reflect, [Object, "groupBy", f]);',
    true,
    false,
  ],
  [
    'hoisted _callSpread Object.defineProperty',
    'function _callSpread(a, e, l) { return a.apply(e, l); } _callSpread(Object.defineProperty, Object, [Object, "groupBy", { value: f }]);',
    true,
    false,
  ],
  [
    'hoisted _callSpread Object.assign',
    'function _callSpread(a, e, l) { return a.apply(e, l); } _callSpread(Object.assign, Object, [Object, { groupBy: f }]);',
    true,
    false,
  ],
  [
    'direct Reflect.set.apply with array-like binding',
    'const args = [Object, "groupBy", f]; Reflect.set.apply(Reflect, args);',
    true,
    false,
  ],
  [
    'hoisted _callSpread Reflect.set with array-like binding',
    'function _callSpread(a, e, l) { return a.apply(e, l); } const args = [Object, "groupBy", f]; _callSpread(Reflect.set, Reflect, args);',
    true,
    false,
  ],
  [
    'hoisted _callSpread shadowed in inner block',
    'function _callSpread(a, e, l) { return a.apply(e, l); } { const _callSpread = () => {};'
      + ' _callSpread(Reflect.set, Reflect, [Map, "groupBy", f]); } _callSpread(Reflect.set, Reflect, [Object, "groupBy", f]);',
    true,
    false,
  ],
  [
    'hoisted _callSpread declines literal own apply',
    'function _callSpread(a, e, l) { return a.apply(e, l); } const fake = { apply() {} }; _callSpread(fake, null, [Object, "groupBy", f]);',
    false,
    false,
  ],
  [
    'hoisted _callSpread declines class static apply',
    'function _callSpread(a, e, l) { return a.apply(e, l); } class Fake { constructor(T) { T.groupBy = f; } static apply() {} }'
      + ' _callSpread(Fake, null, [Object]);',
    false,
    false,
  ],
  [
    'hoisted _callSpread declines on Function.prototype.apply write',
    'function _callSpread(a, e, l) { return a.apply(e, l); } function put(T) { T.groupBy = f; }'
      + ' Function.prototype.apply = custom; _callSpread(put, null, [Object]);',
    false,
    false,
  ],
  [
    'hoisted _callSpread mutator declines on Function.prototype.apply write',
    'function _callSpread(a, e, l) { return a.apply(e, l); } Function.prototype.apply = custom;'
      + ' _callSpread(Object.defineProperty, Object, [Object, "groupBy", { value: f }]);',
    false,
    false,
  ],
  [
    'hoisted _callSpread keeps pairing on Function.prototype.apply.sham write',
    'function _callSpread(a, e, l) { return a.apply(e, l); } function put(T) { T.groupBy = f; }'
      + ' Function.prototype.apply.sham = true; _callSpread(put, null, [Object]);',
    true,
    false,
  ],
  [
    'hoisted _callSpread keeps pairing when local Function param mutates prototype.apply',
    'function _callSpread(a, e, l) { return a.apply(e, l); } function put(T) { T.groupBy = f; }'
      + ' function decorate(Function) { Function.prototype.apply = custom; } _callSpread(put, null, [Object]);',
    true,
    false,
  ],
  ['replaced with a local', 'const box = { C: Object }; const local = {}; box.C = local; box.C.groupBy = f;', false, false],
  ['key replaces the selected slot', 'const b = { C: Object }; b.C = {}; b.C[(b.C = Map, "groupBy")] = f;', false, false],
  ['two successive owners', 'const b = { C: Map }; b.C = Map; b.C = Object; b.C.groupBy = f;', true, false],
  ['two possible owners', 'const b = { C: Map }; if (flag) b.C = Object; b.C.groupBy = f;', true, true],
  ['call installs Object', 'const box = { C: Map }; function put(b) { b.C = Object; } put(box); box.C.groupBy = f;', true, false],
  ['original owner', 'const box = { C: Map }; box.C.groupBy = f;', false, true],
  ['captured before replacement', 'const b = { C: Object }; const c = b.C; b.C = Map; c.groupBy = f;', true, false],
  ['receiver passed to a closed call', 'const X = Map; const put = Reflect.set.bind(null); function call(X) { put(X, "groupBy", f); } call(Object);', true, false],
  ['reused bound invoker', 'const put = Reflect.apply.bind(null, Reflect.set, null); put([Object, "groupBy", f]); put([Map, "groupBy", g]);', true, true],
  ['bound twice', 'const set = Reflect.set.bind(null); const put = set.bind(null, Object, "groupBy"); put(f);', true, false],
  ['bound Reflect.apply', 'const put = Reflect.apply.bind(null, Reflect.set, null); put([Object, "groupBy", f]);', true, false],
  ['realm parameter', `${ forwardedMutator } put(globalThis.Reflect);`, true, false],
  ['user parameter', `${ forwardedMutator } put({ set() {}, apply() {} });`, false, false],
  ['mixed parameter', `${ forwardedMutator } put({ set() {}, apply() {} }); put(Reflect);`, true, false],
  ['module var', 'var put = Reflect.set.bind(null); put(Object, "groupBy", f);', true, false],
  ['module var method', 'var o = { put(C) { C.groupBy = f; } }; o.put(Object);', true, false],
  ['installed function has its own this', 'var o = { put(C) { C.groupBy = function () { return this; }; } }; o.put(Object);', true, false],
  ['optional receiver', 'const put = Reflect.set?.bind(null); put(Object, "groupBy", f);', true, false],
  ['optional call', 'const put = Reflect.set.bind?.(null); put(Object, "groupBy", f);', true, false],
  ['shadowed module var', 'var put = Reflect.set.bind(null); { const put = () => {}; put(Map, "groupBy", f); } put(Object, "groupBy", f);', true, false],
]) runBoth(`static mutation owner/${ label }/indexed=${ indexed }`, source, (parser, program, name) => {
  const census = collectFileCensus(program.node, [mutationShapesReducer(null, indexed), escapedCtorReferencesReducer()]);
  const options = { method: 'usage-pure' };
  const { mutated } = parser.name === 'babel'
    ? collectBabelPrePassSites(program, createBabelAdapter(options), census)
    : collectPrePassSites({ ast: program.node, adapter: createEstreeAdapter(options), census, collectMutations: true });
  checkDeep(name, [mutated.has('Object.groupBy'), mutated.has('Map.groupBy')], [objectPatched, mapPatched]);
});

// The innermost bind still supplies arguments to each call, but resolving the saved chain must not read it twice.
for (const parser of adapters) {
  function reads(count) {
    const source = 'const set = Reflect.set.bind(null); const put = set.bind(null, Object); const f = put.bind(null, "groupBy");';
    const root = parser.parseAndScope(source + 'f(() => 3);'.repeat(count)).node;
    const [{ init }] = root.body[0].declarations;
    const args = init.arguments;
    let visits = 0;
    Object.defineProperty(init, 'arguments', {
      configurable: true,
      enumerable: true,
      get() {
        visits++;
        return args;
      },
    });
    collectFileCensus(root, [mutationShapesReducer(), escapedCtorReferencesReducer()]);
    return visits;
  }
  const once = reads(1);
  checkTruthy(`${ parser.name }/saved mutator bind/reuses the initializer`, once > 0 && reads(12) <= once + 11);
}

// --- the container slot an ESCAPE names: the whole key path, not the hop above it ---

// the census records what a value handed out of the file re-homes. the slot that leaks is the one
// the read LANDS on, so a call receiving `ns.g.Map` may mutate `ns.g.Map.*` but cannot replace
// the argument value already captured from that slot. Recording the
// `ns.g` it navigates through poisons the very container slot the receiver walk descends, and every
// value read through a container then stopped resolving while `new` / `extends` (no escape) kept
// working. one spelling serves the write recorder and this one
function censusSlots(programNode) {
  const { writtenContainerSlots } = collectFileCensus(programNode, [mutationShapesReducer(null)]);
  // the record key qualifies a name by its DECLARATION (`ns#1`); the path under it is what is asserted
  return writtenContainerSlots.keys().map(key => key.replaceAll(/#\d+/g, '')).toArray().sort();
}
for (const [label, code, expected] of [
  ['a member escape names its own slot', 'const ns = { g: globalThis }; f(ns.g.Map);', ['ns.g.Map.*']],
  ['a deeper chain keeps every hop', 'const ns = { a: { g: globalThis } }; f(ns.a.g.Map);', ['ns.a.g.Map.*']],
  ['an element index is a key like any other', 'const arr = [{ g: globalThis }]; f(arr[0].g.Map);', ['arr.0.g.Map.*']],
  ['a single hop exposes its members', 'const w = { k: Map }; f(w.k);', ['w.k.*']],
  ['an unreadable hop ends the path in the wildcard', 'const w = { a: { b: Map } }; f(w.a[k]);', ['w.a.*']],
  ['a bare container escapes whole', 'const w = { a: { b: Map } }; f(w);', ['w.*']],
  ['a write spells the same path', 'const w = { a: { b: Map } }; w.a.b = Map;', ['w.a.b']],
  ['a chain root no binding names descends', 'const w = { k: Map }; f([w][0].k);', ['w.*']],
]) {
  runBoth(`escape slot path/${ label }`, code, (adapter, prog, lbl) => {
    checkDeep(lbl, censusSlots(prog.node), expected);
  });
}

// Same-named declarations in unrelated scopes must not share their container writes. Repeating
// a var in its own scope keeps that identity, while parameters, catches and loop heads shadow it.
runBoth('container declaration scopes/aliases and repeated names', `
  const box = { value: Map };
  function left() {
    var box = { value: Array };
    var box;
    const alias = box;
    alias.value = Set;
  }
  function right() {
    const box = { value: WeakMap };
    { const alias = box; alias.value = WeakSet; }
  }
  function shadow(box) { box.value = Promise; }
  try { throw null; } catch (box) { box.value = Object; }
  for (let box of []) box.value = Promise;
`, (adapter, prog, lbl) => {
  const { writtenContainerSlots, containerSlotIndex } = collectFileCensus(prog.node, [mutationShapesReducer(null)]);
  for (const [initial, expected] of [['Map', []], ['Array', ['Set']], ['WeakMap', ['WeakSet']]]) {
    const declaration = adapter.pickPath(prog, 'VariableDeclarator', p => p.node.init?.type === 'ObjectExpression'
      && p.node.init.properties[0].value.name === initial).node;
    const key = containerSlotIndex.owners.get(nodePositionKey(declaration) ?? declaration);
    check(`${ lbl }/${ initial }: declaration indexed`, typeof key, 'string');
    const writes = writtenContainerSlots.get(`${ key }.value`) ?? [];
    checkDeep(`${ lbl }/${ initial }: own writes`, writes.map(node => node.name), expected);
  }
});

// --- an inline CALL standing where a container is due ---

// a container reached through a call resolves like the literal that call returns, wherever the call
// stands: as the chain ROOT (`plain().window.Array`) or as the container binding's INIT (`const ns =
// (() => ({ g: globalThis }))(); ns.g.Map`), which the dereference loop hands to the walk verbatim.
// so the peel is the WALK's, taken on its own hop through the shared inline-call canon - written as a
// root-only special case it left every bound spelling unresolved in every position and both flavors.
// the callee shapes whose body does not run at the call, and the ones no proof reaches, pin the boundary
function inlineCallContainerReceiver(adapter, prog, extraAdapter = {}) {
  const read = adapter.pickPath(prog, 'MemberExpression', p => p.node.property?.name === 'Map');
  const object = read.get('object');
  return staticContainerReceiverName({
    node: object.node,
    scope: object.scope,
    adapter: { ...superBaseAdapter, ...extraAdapter },
    path: read,
  }) ?? null;
}
for (const [label, init, expected] of [
  ['arrow IIFE', 'const ns = (() => ({ g: globalThis }))();', 'globalThis'],
  ['function-expression IIFE', 'const ns = (function () { return { g: globalThis }; })();', 'globalThis'],
  ['call inside the parens', 'const ns = (function () { return { g: globalThis }; }());', 'globalThis'],
  ['effect prefix in the body', 'const ns = (() => { side(); return { g: globalThis }; })();', 'globalThis'],
  ['nested IIFE', 'const ns = (() => (() => ({ g: globalThis }))())();', 'globalThis'],
  ['function declaration callee', 'function make() { return { g: globalThis }; }\nconst ns = make();', 'globalThis'],
  ['const-bound arrow callee', 'const make = () => ({ g: globalThis });\nconst ns = make();', 'globalThis'],
  ['optional call', 'const make = () => ({ g: globalThis });\nconst ns = make?.();', 'globalThis'],
  ['identity call over the container', 'const ns = (x => x)({ g: globalThis });', 'globalThis'],
  ['the call forwards a bound container', 'const box = { g: globalThis };\nconst ns = (() => box)();', 'globalThis'],
  // the callee's body does not run at the call: the value is a promise / an iterator, never the container
  ['async body', 'const ns = (async () => ({ g: globalThis }))();', null],
  ['generator body', 'const ns = (function * () { return { g: globalThis }; })();', null],
  ['`new` over the callee', 'const ns = new (function () { return { g: globalThis }; })();', null],
  ['tagged template', 'const ns = make`x`;', null],
  // an argument the body only PLACES IN A SLOT is what that slot holds: the call yields the literal
  // and the read through the slot lands on the argument, exactly as the identity call above resolves
  ['parameter placed in a slot', 'const ns = (x => ({ g: x }))(globalThis);', 'globalThis'],
  // ... a callee reached by NAME fills the slot per call, and so does one reached through a
  // receiver invoker: the call's own argument is what its slot holds
  ['named callee fills the slot', 'function make(x) { return { g: x }; }\nconst ns = make(globalThis);', 'globalThis'],
  ['named callee through call', 'function make(x) { return { g: x }; }\nconst ns = make.call(null, globalThis);', 'globalThis'],
  ['named callee through Reflect.apply', 'function make(x) { return { g: x }; }\nconst ns = Reflect.apply(make, null, [globalThis]);', 'globalThis'],
  // ... and the shapes no proof reaches: a parameter read anywhere BUT a slot, a callee with no
  // binding, a body binding of its own, and a container the source replaces
  ['parameter read beside its slot', 'const ns = (x => (use(x), { g: x }))(globalThis);', null],
  ['conditionally assigned callee', 'let make;\nif (c) make = () => ({ g: globalThis });\nconst ns = make();', 'globalThis'],
  ['unbound callee', 'const ns = make();', null],
  ['body binding of its own', 'const ns = (() => { const box = { g: globalThis }; return box; })();', null],
  ['container reassigned before the read', 'let ns = (() => ({ g: globalThis }))();\nns = {};', null],
]) {
  runBoth(`inline-call container/${ label }`, `${ init }\nf(ns.g.Map);`, (adapter, prog, lbl) => {
    check(lbl, inlineCallContainerReceiver(adapter, prog), expected);
  });
}

const INLINE_CALL_CONTAINER = 'const ns = (() => ({ g: globalThis }))();\nf(ns.g.Map);';

// the returned expression resolves where the CALLEE was declared, never at the call: a use site that
// shadows a name the body reads must not capture it
const SHADOWED_CALLEE_BODY = 'const realm = globalThis;\nconst make = () => ({ g: realm });\n'
  + 'function use() {\n  const realm = { g: 1 };\n  const ns = make();\n  return ns.g.Map;\n}';
runBoth('inline-call container/the body resolves in its own declaration scope', SHADOWED_CALLEE_BODY, (adapter, prog, lbl) => {
  check(lbl, inlineCallContainerReceiver(adapter, prog), 'globalThis');
});

// the value was captured where the call RAN, so a write after that cannot replace it - the walk keeps
// the capture site as its dominance anchor across the peel
runBoth(
  'inline-call container/a write after the capture leaves it standing',
  'let box = { g: globalThis };\nconst ns = (() => box)();\nbox = {};\nf(ns.g.Map);',
  (adapter, prog, lbl) => {
    check(lbl, inlineCallContainerReceiver(adapter, prog), 'globalThis');
  },
);

// a call with nothing left to descend belongs to the NAME channel - this walk answers about the
// container a call forwards, and forwards nothing of its own
runBoth('inline-call container/a call with no keys left is not this walk\'s', 'f((() => globalThis)().Map);', (adapter, prog, lbl) => {
  check(lbl, inlineCallContainerReceiver(adapter, prog), null);
});

runBoth(
  'inline-call container/a conditional pure receiver requires a capture',
  'let make; if (c) make = () => ({ g: globalThis }); const ns = make?.(); f(ns.g.Map);',
  (adapter, prog, lbl) => {
    const read = adapter.pickPath(prog, 'MemberExpression', p => p.node.property?.name === 'Map');
    const object = read.get('object');
    const options = { node: object.node, scope: object.scope, path: read, adapter: { ...superBaseAdapter, method: 'usage-pure' } };
    check(`${ lbl }: no capture`, staticContainerReceiverName(options), null);
    const conditionalSink = [];
    check(`${ lbl }: retained receiver`, staticContainerReceiverName({ ...options, conditionalSink }), 'globalThis');
    check(`${ lbl }: conditional call recorded`, conditionalSink.length, 1);
  },
);

// Adding a capture sink cannot make global retry the same failed callee query: its first query
// already accepts conditional definitions. Count AST reads instead of relying on transform time.
runBoth('inline-call container/global does not retry an unrestricted query', 'f(missing().g.Map);', (adapter, prog, lbl) => {
  const read = adapter.pickPath(prog, 'MemberExpression', p => p.node.property?.name === 'Map');
  const object = read.get('object');
  const callee = adapter.pickPath(prog, 'Identifier', p => p.node.name === 'missing').node;
  let reads = 0;
  Object.defineProperty(callee, 'name', { configurable: true, get() {
    reads++;
    return 'missing';
  } });
  const options = { node: object.node, scope: object.scope, path: read, adapter: { ...superBaseAdapter, method: 'usage-global' } };
  check(`${ lbl }: no capture`, staticContainerReceiverName({ ...options, unionSink: [] }), null);
  const withoutCapture = reads;
  reads = 0;
  const conditionalSink = [];
  check(`${ lbl }: with capture`, staticContainerReceiverName({ ...options, unionSink: [], conditionalSink }), null);
  check(`${ lbl }: callee query is live`, withoutCapture > 0, true);
  check(`${ lbl }: capture adds no duplicate query`, reads, withoutCapture);
  check(`${ lbl }: no conditional candidate`, conditionalSink.length, 0);
});

// the usage-global slot union rides through the peel like the primary value does: an alternative
// recorded for the slot walks the SAME remaining path
runBoth('inline-call container/the slot union rides through the call', INLINE_CALL_CONTAINER, (adapter, prog, lbl) => {
  const read = adapter.pickPath(prog, 'MemberExpression', p => p.node.property?.name === 'Map');
  const object = read.get('object');
  const unionSink = [];
  staticContainerReceiverName({
    node: object.node,
    scope: object.scope,
    path: read,
    unionSink,
    adapter: {
      ...superBaseAdapter,
      writtenContainerSlotValues(name, slot) {
        return name === 'ns' && slot.join('.') === 'g' ? [{ type: 'Identifier', name: 'Map' }] : [];
      },
    },
  });
  checkDeep(lbl, unionSink, ['Map']);
});

// the peel keeps the walk INSIDE the container it entered, so a slot the source WRITES is consulted
// against the binding that spells it - the same decline a literal container owes, on the same slot
runBoth('inline-call container/a written slot declines in pure', INLINE_CALL_CONTAINER, (adapter, prog, lbl) => {
  check(lbl, inlineCallContainerReceiver(adapter, prog, {
    method: 'usage-pure',
    isWrittenContainerSlot(name, slot) { return name === 'ns' && slot.join('.') === 'g'; },
  }), null);
});
runBoth('inline-call container/another slot leaves it resolving', INLINE_CALL_CONTAINER, (adapter, prog, lbl) => {
  check(lbl, inlineCallContainerReceiver(adapter, prog, {
    method: 'usage-pure',
    isWrittenContainerSlot(name, slot) { return name === 'ns' && slot.join('.') === 'other'; },
  }), 'globalThis');
});

// --- a container LITERAL standing where the chain ROOT is due ---

// the twin of the call peel above, for the nav whose chain starts at the container itself
// (`({ h: { g: globalThis } }).h`): the keys in front of the container are part of the walk's path,
// not a reason to stop, so the fold takes any root the walk can STAND on rather than a NAME alone.
// written as a name-only gate it stranded every such spelling in both flavors while the bound and
// call-forwarded spellings of the same reachability resolved
for (const [label, init, expected] of [
  ['object literal root', 'const ns = ({ h: { g: globalThis } }).h;', 'globalThis'],
  ['array literal root', 'const ns = ([{ g: globalThis }])[0];', 'globalThis'],
  ['two literal hops', 'const ns = ({ a: { h: { g: globalThis } } }).a.h;', 'globalThis'],
  ['three literal hops', 'const ns = ({ a: { b: { h: { g: globalThis } } } }).a.b.h;', 'globalThis'],
  ['array inside the object', 'const ns = ({ h: [{ g: globalThis }] }).h[0];', 'globalThis'],
  ['object inside the array', 'const ns = ([{ h: { g: globalThis } }])[0].h;', 'globalThis'],
  ['class expression statics', 'const ns = (class { static h = { g: globalThis }; }).h;', 'globalThis'],
  ['parens around the literal', 'const ns = ((({ h: { g: globalThis } }))).h;', 'globalThis'],
  ['transparent sequence', 'const ns = (0, { h: { g: globalThis } }).h;', 'globalThis'],
  ['an alias of the literal-rooted nav', 'const first = ({ h: { g: globalThis } }).h;\nconst ns = first;', 'globalThis'],
  // ... and a prefix that may RUN is transparent to THIS question: it decides when the container is
  // built, never which one the nav stands on. the peel that refuses such a prefix answers for a
  // caller about to rewrite through the node; standing down here dropped the injection whole
  ['effect in front of the sequence', 'const ns = (eff(), { h: { g: globalThis } }).h;', 'globalThis'],
  // the boundary: a key the walk cannot fold names no slot, and a root that hands out no literal of
  // this file has nothing to descend
  ['dynamic key off the literal', 'const ns = ({ h: { g: globalThis } })[k];', null],
  ['key the literal does not spell', 'const ns = ({ h: { q: globalThis } }).h;', null],
  ['slot holding no built-in', 'const ns = ({ h: { g: 1 } }).h;', null],
  ['call with arguments as root', 'const ns = mk(1).h;', null],
  ['container reassigned before the read', 'let ns = ({ h: { g: globalThis } }).h;\nns = {};', null],
]) {
  runBoth(`literal-rooted container/${ label }`, `${ init }\nf(ns.g.Map);`, (adapter, prog, lbl) => {
    check(lbl, inlineCallContainerReceiver(adapter, prog), expected);
  });
}

// the same chain with NO binding between the literal and the read: the entry classifies the root it
// stands on exactly as the fold does, so the two spellings of one reachability answer alike
runBoth(
  'literal-rooted container/no binding between the literal and the read',
  'f(({ h: { g: globalThis } }).h.g.Map);',
  (adapter, prog, lbl) => {
    check(lbl, inlineCallContainerReceiver(adapter, prog), 'globalThis');
  },
);

const LITERAL_ROOTED_CONTAINER = 'const ns = ({ h: { g: globalThis } }).h;\nf(ns.g.Map);';

// re-rooting at a literal LEAVES the named container - the loop's container entry is what normally
// re-establishes that bookkeeping and it does not run here, so carrying the name past the re-root
// would offset every later slot consult by exactly the fold's keys. pure asks the write question
// once at the fold instead, against the whole path still to be read under that name
runBoth('literal-rooted container/a written slot declines in pure', LITERAL_ROOTED_CONTAINER, (adapter, prog, lbl) => {
  check(lbl, inlineCallContainerReceiver(adapter, prog, {
    method: 'usage-pure',
    isWrittenContainerSlot(name, slot) { return name === 'ns' && slot.join('.') === 'g'; },
  }), null);
});
// the question carries the WHOLE path still to be read under that name, so a write anywhere along a
// multi-key descent is seen at the one place the fold can still ask it
const LITERAL_ROOTED_TWO_KEYS = 'const ns = ({ h: { g: { r: globalThis } } }).h;\nf(ns.g.r.Map);';
runBoth('literal-rooted container/a write deeper on the path declines too', LITERAL_ROOTED_TWO_KEYS, (adapter, prog, lbl) => {
  check(lbl, inlineCallContainerReceiver(adapter, prog, {
    method: 'usage-pure',
    isWrittenContainerSlot(name, slot) { return name === 'ns' && slot.join('.') === 'g.r'; },
  }), null);
});
runBoth('literal-rooted container/two keys under the name resolve', LITERAL_ROOTED_TWO_KEYS, (adapter, prog, lbl) => {
  check(lbl, inlineCallContainerReceiver(adapter, prog), 'globalThis');
});
runBoth('literal-rooted container/another slot leaves it resolving', LITERAL_ROOTED_CONTAINER, (adapter, prog, lbl) => {
  check(lbl, inlineCallContainerReceiver(adapter, prog, {
    method: 'usage-pure',
    isWrittenContainerSlot(name, slot) { return name === 'ns' && slot.join('.') === 'other'; },
  }), 'globalThis');
});
// the consult is pure's: global over-injects for a written slot rather than losing the read
runBoth('literal-rooted container/a written slot keeps resolving in global', LITERAL_ROOTED_CONTAINER, (adapter, prog, lbl) => {
  check(lbl, inlineCallContainerReceiver(adapter, prog, {
    method: 'usage-global',
    isWrittenContainerSlot(name, slot) { return name === 'ns' && slot.join('.') === 'g'; },
  }), 'globalThis');
});
// the keys the LITERAL spells are not the name's: `ns` stands at the fold's keys, so a write to the
// slot ABOVE it (`ns.h`, which the read never goes through) leaves the read resolving. carrying the
// container name past the re-root would ask about `h` under `ns` and decline on exactly this
runBoth(
  'literal-rooted container/a write to the literal\'s own key is not the name\'s slot',
  LITERAL_ROOTED_CONTAINER,
  (adapter, prog, lbl) => {
    check(
      lbl,
      inlineCallContainerReceiver(adapter, prog, {
        method: 'usage-pure',
        isWrittenContainerSlot(name, slot) { return name === 'ns' && slot.join('.') === 'h'; },
      }),
      'globalThis',
    );
  },
);

// the entry classifies the root it stands on, and the binding gate still owns a NAME: a read the
// declaration does not reach resolves nothing, whichever spelling the init uses
for (const [label, code] of [
  ['a bare container', 'f(ns.g.Map);\nvar ns = { g: globalThis };'],
  ['a literal-rooted nav', 'f(ns.g.Map);\nvar ns = ({ h: { g: globalThis } }).h;'],
]) {
  runBoth(`literal-rooted container/the init must reach the read/${ label }`, code, (adapter, prog, lbl) => {
    check(lbl, inlineCallContainerReceiver(adapter, prog), null);
  });
}

// the other two roots the entry stands up with no binding to look up, at the USE site: a call
// forwarding the container, and a transparent sequence around a bound one
runBoth(
  'literal-rooted container/a call is still a root the entry stands on',
  'const mk = () => ({ h: { g: globalThis } });\nf(mk().h.g.Map);',
  (adapter, prog, lbl) => {
    check(lbl, inlineCallContainerReceiver(adapter, prog), 'globalThis');
  },
);
runBoth(
  'literal-rooted container/a transparent sequence at the use site peels',
  'const w = { h: { g: globalThis } };\nf((0, w).h.g.Map);',
  (adapter, prog, lbl) => {
    check(lbl, inlineCallContainerReceiver(adapter, prog), 'globalThis');
  },
);

// --- the union sink of the container walk ---

// the sink both producers hand this walk is an array allocated whatever the flavor, so a row takes
// it off `staticContainerReceiverName` - the entry the member producer calls - and pins it beside
// the primary answer, one walk and both halves
function containerWalkUnion({ adapter, prog, unionSink = null, extraAdapter = {}, key = 'get' }) {
  const read = adapter.pickPath(prog, 'MemberExpression', p => p.node.property?.name === key);
  const object = read.get('object');
  return staticContainerReceiverName({
    node: object.node,
    scope: object.scope,
    adapter: { ...superBaseAdapter, ...extraAdapter },
    path: read,
    unionSink,
  }) ?? null;
}

const BRANCHING_HOP = 'const w1 = { k: Map };\nconst w2 = { k: Set };\nconst box = c ? w1 : w2;\nf(box.k.get);';

// a branching hop names NO single container, so the primary answers nothing while each arm walks the
// remaining path into the sink
for (const hasSink of [false, true]) runBoth(
  `container union/branch lookups with sink=${ hasSink }`,
  BRANCHING_HOP,
  (adapter, prog, lbl) => {
    const lookedUp = new Set();
    const unionSink = hasSink ? [] : null;
    const extraAdapter = { getBinding(options) {
      if (options.name === 'w1' || options.name === 'w2') lookedUp.add(options.name);
      return superBaseAdapter.getBinding(options);
    } };
    check(`${ lbl } primary`, containerWalkUnion({ adapter, prog, unionSink, extraAdapter }), null);
    checkDeep(`${ lbl } branch bindings`, [...lookedUp].sort(), hasSink ? ['w1', 'w2'] : ['w2']);
    if (hasSink) checkDeep(`${ lbl } sink`, unionSink, ['Map', 'Set']);
  },
);

// the sink holds receiver NAMES: an arm the walk resolves nothing for contributes nothing, or the
// union axis crosses a nameless entry with every reachable key
const UNRESOLVED_ARM = 'const w1 = { k: Map };\nconst w2 = { q: 1 };\nconst box = c ? w1 : w2;\nf(box.k.get);';
runBoth('container union/an arm that names nothing stays out', UNRESOLVED_ARM, (adapter, prog, lbl) => {
  const unionSink = [];
  containerWalkUnion({ adapter, prog, unionSink });
  checkDeep(lbl, unionSink, ['Map']);
});

// ... and arms that agree name ONE receiver - the sink is a set, and a repeated name would carry the
// same module twice through the axis
const AGREEING_ARMS = 'const w1 = { k: Map };\nconst w2 = { k: Map };\nconst box = c ? w1 : w2;\nf(box.k.get);';
runBoth('container union/arms naming the same receiver dedupe', AGREEING_ARMS, (adapter, prog, lbl) => {
  const unionSink = [];
  containerWalkUnion({ adapter, prog, unionSink });
  checkDeep(lbl, unionSink, ['Map']);
});

// an alternative replaces a SLOT, so it walks the rest of the path under that slot: the key it
// consumed rides with it, or its own deeper write (`ns.g.k` beneath the replaced `ns.g`) is looked
// up one level too high and the value that reaches the read is lost
const NESTED_SLOT_WRITE = 'const ns = { q: 1 };\nns.g = { k: Map };\nns.g.k = Set;\nf(ns.g.k.get);';
runBoth('container union/an alternative carries the key it replaced', NESTED_SLOT_WRITE, (adapter, prog, lbl) => {
  const written = adapter.pickPath(prog, 'ObjectExpression', p => p.node.properties[0]?.key?.name === 'k');
  const unionSink = [];
  check(`${ lbl } primary`, containerWalkUnion({
    adapter,
    prog,
    unionSink,
    extraAdapter: {
      writtenContainerSlotValues(name, slot) {
        if (name !== 'ns') return [];
        if (slot.join('.') === 'g') return [written.node];
        return slot.join('.') === 'g.k' ? [{ type: 'Identifier', name: 'Set' }] : [];
      },
    },
  }), null);
  checkDeep(`${ lbl } sink`, unionSink, ['Set', 'Map']);
});

// A decided slot has one receiver in either flavor; genuinely selecting slots still need the
// branch mirror in pure. A union sink cannot turn those alternatives into a single receiver.
const BRANCHING_SLOT = 'const box = [globalThis ?? {}];\nf(box[0].Map);';
runBoth('container union/a branching array slot resolves in global', BRANCHING_SLOT, (adapter, prog, lbl) => {
  check(lbl, containerWalkUnion({ adapter, prog, unionSink: [], key: 'Map' }), 'globalThis');
});
runBoth('container union/a decided array slot resolves in pure', BRANCHING_SLOT, (adapter, prog, lbl) => {
  check(`${ lbl } with a sink`, containerWalkUnion({
    adapter,
    prog,
    unionSink: [],
    key: 'Map',
    extraAdapter: { method: 'usage-pure' },
  }), 'globalThis');
  check(`${ lbl } without`, containerWalkUnion({
    adapter,
    prog,
    key: 'Map',
    extraAdapter: { method: 'usage-pure' },
  }), 'globalThis');
});
runBoth(
  'container union/an undecided array slot retains its alternatives in pure',
  'const box = [flag ? globalThis : userObj];\nf(box[0].Map);',
  (adapter, prog, lbl) => {
    check(
      `${ lbl } with a sink`,
      containerWalkUnion({
        adapter,
        prog,
        unionSink: [],
        key: 'Map',
        extraAdapter: { method: 'usage-pure' },
      }),
      null,
    );
    check(
      `${ lbl } without`,
      containerWalkUnion({
        adapter,
        prog,
        key: 'Map',
        extraAdapter: { method: 'usage-pure' },
      }),
      null,
    );
  },
);

for (const [name, setup, call, expected] of [
  ['shorthand', 'const o = { m() { return Map; } };', 'o.m()', 'Map'],
  ['function property', 'const o = { m: function () { return Map; } };', 'o.m()', 'Map'],
  ['arrow property', 'const o = { m: () => Map };', 'o.m()', 'Map'],
  ['function alias', 'const m = () => Map; const o = { m };', 'o.m()', 'Map'],
  ['namesake owner', 'function other() { const o = { m() { return Set; } }; return o.m(); } const o = { m() { return Map; } };', 'o.m()', 'Map'],
  ['effects', 'const o = { m() { effect(); return Map; } };', 'o.m(argument())', 'Map'],
  ['computed literal', 'const o = { m() { return Map; } };', 'o["m"]()', 'Map'],
  ['optional owner', 'const o = { m() { return Map; } };', 'o?.m()', 'Map'],
  ['optional call', 'const o = { m() { return Map; } };', 'o.m?.()', 'Map'],
  ['shadowed return', 'const Map = {}; const o = { m() { return Map; } };', 'o.m()', null],
  ['named function shadow', 'const o = { m: function Map() { return Map; } };', 'o.m()', null],
  ['aliased named function shadow', 'const m = function Map() { return Map; }; const o = { m };', 'o.m()', null],
  ['parameter shadow', 'const o = { m(Map) { return Map; } };', 'o.m(other)', null],
  ['async method', 'const o = { async m() { return Map; } };', 'o.m()', null],
  ['generator method', 'const o = { *m() { return Map; } };', 'o.m()', null],
  ['replaced method', 'const o = { m() { return Map; } }; o.m = other;', 'o.m()', null],
  ['later getter', 'const o = { m() { return Map; }, get m() { return other; } };', 'o.m()', null],
  ['later spread', 'const o = { m() { return Map; }, ...other };', 'o.m()', null],
  ['later unknown key', 'const o = { m() { return Map; }, [key]: other };', 'o.m()', null],
  ['receiver exposed by this', 'const o = { m() { return Map; }, expose() { return this; } };', 'o.m()', null],
  ['conditional owner', 'if (flag) { var o = { m() { return Map; } }; }', 'o?.m()', null],
]) runBoth(`local method return/${ name }`, `${ setup } const result = ${ call };`, (parser, program, label) => {
  collectFileCensus(program.node, [escapedCtorReferencesReducer()]);
  const value = parser.pickPath(program, 'VariableDeclarator', path => path.node.id.name === 'result').get('init');
  const adapter = parser.name === 'babel' ? createBabelAdapter({ method: 'usage-pure' }) : createEstreeAdapter({ method: 'usage-pure' });
  check(label, resolveObjectName({ objectNode: value.node, scope: value.scope, adapter, path: value }), expected);
  if (expected) check(`${ label }: preserves call`, inlineCallHasObservableEffects({
    callNode: unwrapRuntimeExpr(value.node),
    scope: value.scope,
    adapter,
    path: value,
  }), true);
});

// A static call guards its method binding; an earlier optional member still guards the receiver.
for (const [name, expression, mutated, expected] of [
  ['from call', '(held = globalThis.window)?.self.Array.from?.([1])', [], true],
  ['of call', '(held = globalThis.window)?.self.Array.of?.(1)', [], true],
  ['computed call', '(held = globalThis.window)?.self.Array["from"]?.([1])', [], true],
  ['missing method', '(held = globalThis.window)?.self.Array.custom?.([1])', [], false],
  ['mutated method', '(held = globalThis.window)?.self.Array.from?.([1])', ['Array.from'], false],
  ['receiver guard', '(held = globalThis.window)?.Array', [], false],
  ['stored bare constructor', '(held = Array).from?.([1])', [], true],
  ['stored constructor and receiver guard', '(held = Array)?.from?.([1])', [], true],
  ['prefixed stored constructor', '(effect(), held = Array).from?.([1])', [], true],
  ['nested stored constructor', '(held = other = (effect(), Array)).from?.([1])', [], true],
  ['stored constructor over stored realm', '(held = (other = globalThis).Array).from?.([1])', [], true],
  ['stored computed call', '(held = Array)["from"]?.([1])', [], true],
  ['wrapped callee', '((held = Array).from)?.([1])', [], true],
  ['decided or constructor', '(globalThis.Array || Array)?.from?.([1])', [], true],
  ['decided nullish constructor', '(globalThis.Array ?? Array)?.of?.(1)', [], true],
  ['stored mutated static', '(held = Array).from?.([1])', ['Array.from'], false],
  ['stored missing method', '(held = Array).custom?.([1])', [], false],
  ['stored unknown receiver', '(held = other).from?.([1])', [], false],
  ['stored undecided receiver', '(held = flag ? Array : other).from?.([1])', [], false],
]) runBoth(`optional static callee/${ name }`, `let held; const result = ${ expression };`, (parser, program, label) => {
  const value = parser.pickPath(program, 'VariableDeclarator', p => p.node.id.name === 'result').get('init');
  // the adapter answers the mutated static as the census-backed build does (`isDeoptedStaticRead`)
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({
    method: 'usage-pure',
    getMutatedStatics: () => new Set(mutated),
  });
  check(label, isPolyfillableOptional({
    node: unwrapRuntimeExpr(value.node),
    scope: value.scope,
    adapter,
    path: value,
    mutatedSet: new Set(mutated),
    resolve(meta) {
      if (meta.kind === 'global' && ['globalThis', 'self', 'Array'].includes(meta.name)) return { kind: 'global' };
      return meta.object === 'Array' && ['from', 'of'].includes(meta.key) ? { kind: 'static' } : null;
    },
  }), expected);
});

// A mixed static/instance key needs candidates, never one arm's receiver type.
for (const receiver of ['flag ? Object : user', 'user || Object', 'user ?? Object', 'flag && Object']) {
  for (const [key, guarded] of [['entries', true], ['at', false]]) {
    runBoth('mixed destructure receiver identity', `const { ${ key } } = ${ receiver };`, (parser, program, label) => {
      const adapter = parser.name === 'babel' ? createBabelAdapter({ method: 'usage-pure' })
        : createEstreeAdapter({ method: 'usage-pure' });
      const host = parser.pickPath(program, 'VariableDeclarator');
      const meta = buildDestructuringInitMeta({ initNode: host.node.init, key, scope: host.scope, path: host, adapter });
      check(`${ label } ${ receiver } ${ key }`, meta?.guardedAliasHint ?? null, guarded ? 'Object' : null);
      check(`${ label } keeps the unknown arm untyped`, meta?.object, null);
    });
  }
}

for (const [name, setup, receiver, expected] of [
  ['raw selection', '', 'flag ? Object : user', ['Object']],
  ['two raw candidates', '', 'flag ? Object : Math', ['Object', 'Math']],
  ['imported namespace', 'import Pony from "@core-js/pure/actual/map";', 'flag ? Pony : user', []],
  ['required namespace', 'const Pony = require("@core-js/pure/actual/map");', 'flag ? Pony : user', []],
  ['aliased namespace', 'import Pony from "@core-js/pure/actual/map"; const Another = Pony;', 'flag ? Another : user', []],
  ['import beside raw', 'import Pony from "@core-js/pure/actual/map";', 'flag ? Pony : Object', ['Object']],
]) runBoth(`selecting alias candidates/${ name }`, `${ setup } const held = ${ receiver }; held.entries;`, (parser, program, label) => {
  const adapter = parser.name === 'babel' ? createBabelAdapter({ method: 'usage-pure' })
    : createEstreeAdapter({ method: 'usage-pure' });
  const read = parser.pickPath(program, 'MemberExpression', p => p.node.object.name === 'held');
  checkDeep(label, aliasWriteCtorNames({ name: 'held', scope: read.scope, adapter, path: read }), expected);
});

// an OPEN pattern slot names its candidates the way a reassigned alias does - a slot paired past
// a spread holds its lone static as a maybe, a branching value holds every arm it resolves - so a
// static read off it earns the identity guard (a leaf spells its default before its paired value,
// and a default alone is a maybe where a pair the enumerator cannot see may fill the slot instead);
// a CERTAIN slot answers nothing, since pure substitutes that binding outright and there is no guard
// to justify - a default over a literal that provably leaves its slot undefined included. only the
// literal ITSELF proves that: a name holding it may have been written through, `undefined` may be
// a binding, and a key the literal lacks may still be inherited
for (const [name, source, expected] of [
  ['spread-shifted keyed', 'const xs = [1]; const { 1: held } = [...xs, Map];', ['Map']],
  ['spread-shifted positional', 'const xs = [1]; const [, held] = [...xs, Map];', ['Map']],
  ['spread-shifted nested', 'const xs = [1]; const [, { m: held }] = [...xs, { m: Map }];', ['Map']],
  ['branching array slot', 'const [held] = [flag ? Map : Object];', ['Map', 'Object']],
  ['branching object slot', 'const { a: held } = { a: flag || Map };', ['Map']],
  ['branching nested slot', 'const { n: { a: held } } = { n: { a: flag ? Map : Object } };', ['Map', 'Object']],
  ['branching slot default', 'const { a: held = flag ? Map : Object } = {};', ['Map', 'Object']],
  ['value beside a default', 'const { a: held = Object } = { a: Map };', ['Object', 'Map']],
  ['lone default, empty pair', 'const { a: held = Map } = {};', []],
  ['lone default, void pair', 'const [, held = Map] = [1, void 0];', []],
  ['lone default, fresh call pair', 'const f = () => ({}); const { a: held = Map } = f();', []],
  ['lone default, bare undefined pair', 'const [, held = Map] = [1, undefined];', ['Map']],
  ['lone default, inherited key', 'const { constructor: held = Map } = {};', ['Map']],
  ['lone default, pattern prototype key', 'const { __proto__: held = Map } = {};', ['Map']],
  ['lone default, aliased pair', 'const empty = []; const [held = Map] = empty;', ['Map']],
  ['lone default, aliased call pair', 'const f = () => ({}); const made = f(); const { a: held = Map } = made;', ['Map']],
  ['lone default, opaque pair', 'const [held = Map] = src;', ['Map']],
  ['lone default, spread pair', 'const { a: held = Map } = { ...src };', ['Map']],
  ['lone default, prototype pair', 'const { a: held = Map } = { __proto__: src };', ['Map']],
  ['lone default, unfoldable key', 'const { a: held = Map } = { [src]: 1 };', ['Map']],
  ['certain array slot', 'const [held] = [Map];', []],
  ['certain keyed slot', 'const { 1: held } = [Object, Map];', []],
  ['spread after the slot', 'const xs = [1]; const [held] = [Map, ...xs];', []],
  ['certain object slot', 'const { a: held } = { a: Map };', []],
  // a CALL init pairs through the call canon: a proven literal is as certain as an inline one, a
  // branching slot or disagreeing returns are open
  ['certain call slot', 'const f = () => ({ a: Map }); const { a: held } = f();', []],
  ['certain parameter-filled call slot', 'const f = x => ({ a: x }); const { a: held } = f(Map);', []],
  ['branching call slot', 'const f = () => ({ a: flag ? Map : Object }); const { a: held } = f();', ['Map', 'Object']],
  ['disagreeing returns', 'function f() { if (flag) return { a: Map }; return { a: Object }; } const { a: held } = f();', ['Object', 'Map']],
]) runBoth(`open pattern slot candidates/${ name }`, `${ source } held.groupBy;`, (parser, program, label) => {
  const adapter = parser.name === 'babel' ? createBabelAdapter({ method: 'usage-pure' })
    : createEstreeAdapter({ method: 'usage-pure' });
  const read = parser.pickPath(program, 'MemberExpression', p => p.node.object.name === 'held');
  checkDeep(label, aliasWriteCtorNames({ name: 'held', scope: read.scope, adapter, path: read }), expected);
});

// ... and a key the FILE writes onto a prototype is one every literal of that chain inherits too - an
// array literal's hole included, never a slot past its end, which the iterator stops before reading.
// the write is the mutation pre-pass's to name, so it runs ahead of the question here
for (const [name, source, expected] of [
  ['lone default, key the file writes onto the prototype', 'Object.prototype.held = 1; const { held = Map } = {};', ['Map']],
  [
    'lone default, key the file defines onto the prototype',
    'Object.defineProperty(Object.prototype, "held", { value: 1 }); const { held = Map } = {};',
    ['Map'],
  ],
  ['lone default, unknown key the file writes onto the prototype', 'Object.prototype[key] = 1; const { held = Map } = {};', ['Map']],
  ['lone default, another key the file writes onto the prototype', 'Object.prototype.other = 1; const { held = Map } = {};', []],
  ['lone default, array hole the file writes onto the array prototype', 'Array.prototype[0] = 1; const [held = Map] = [,];', ['Map']],
  ['lone default, array hole the file writes onto the object prototype', 'Object.prototype[1] = 1; const [, held = Map] = [1, ,];', ['Map']],
  ['lone default, past the end whatever the prototype holds', 'Array.prototype[0] = 1; const [held = Map] = [];', []],
]) runBoth(`open pattern slot candidates/${ name }`, `${ source } held.groupBy;`, (parser, program, label) => {
  const census = collectFileCensus(program.node, [mutationShapesReducer()]);
  const { mutated } = parser.name === 'babel'
    ? collectBabelPrePassSites(program, createBabelAdapter({ method: 'usage-pure' }), census)
    : collectPrePassSites({ ast: program.node, adapter: createEstreeAdapter({ method: 'usage-pure' }), census, collectMutations: true });
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure', getMutatedStatics: () => mutated });
  const read = parser.pickPath(program, 'MemberExpression', p => p.node.object.name === 'held');
  checkDeep(label, aliasWriteCtorNames({ name: 'held', scope: read.scope, adapter, path: read }), expected);
});

// Index-backed destructures retain their reads, but the resulting protocol key must
// remain recognizable without a body-extraction registration from either emitter.
for (const [name, source, expected] of [
  ['plain', 'import S from "@core-js/pure/full/symbol"; const { iterator: key } = S;', 'iterator'],
  ['default', 'import S from "@core-js/pure/full/symbol"; const { iterator: key = fallback } = S;', 'iterator'],
  ['alias', 'import S from "@core-js/pure/full/symbol"; const T = S; const { iterator: key } = T;', 'iterator'],
  ['require', 'const S = require("@core-js/pure/full/symbol"); const { iterator: key } = S;', 'iterator'],
  ['index extension', 'import S from "core-js-pure/features/symbol/index.js"; const { iterator: key } = S;', 'iterator'],
  ['narrow constructor', 'import S from "@core-js/pure/full/symbol/constructor"; const { iterator: key } = S;', null],
  ['foreign package', 'import S from "foreign/full/symbol"; const { iterator: key } = S;', null],
  ['nested binding', 'import S from "@core-js/pure/full/symbol"; const { iterator: { x: key } } = S;', null],
  ['reassigned key', 'import S from "@core-js/pure/full/symbol"; let { iterator: key } = S; key = other;', null],
  ['reassigned receiver', 'import S from "@core-js/pure/full/symbol"; let T = S; T = other; const { iterator: key } = T;', null],
  ['conditional capture', 'import S from "@core-js/pure/full/symbol"; if (flag) { var { iterator: key } = S; }', null],
  ['rest binding', 'import S from "@core-js/pure/full/symbol"; const { ...key } = S;', null],
]) runBoth(`index-backed symbol key/${ name }`, `${ source } arr[key];`, (parser, program, label) => {
  const adapter = parser.name === 'babel' ? createBabelAdapter({ method: 'usage-pure' })
    : createEstreeAdapter({ method: 'usage-pure' });
  const read = parser.pickPath(program, 'MemberExpression', p => p.node.object.name === 'arr');
  check(label, computedKeyWellKnownSymbolName({ keyNode: read.node.property, scope: read.scope, adapter, path: read }), expected);
});

// Keys moved out of a pattern must name a string without losing effects or symbol identity.
for (const [name, source, expected] of [
  ['literal', 'arr["at"]', 'at'],
  ['number', 'arr[0]', '0'],
  ['folded', 'const K = "a"; arr[K + "t"]', 'at'],
  ['symbol', 'arr[Symbol.iterator]', null],
  ['symbol alias', 'const K = Symbol.iterator; arr[K]', null],
  ['symbol spelling', 'const K = "Symbol.iterator"; arr[K]', 'Symbol.iterator'],
  ['effect', 'arr[(effect(), "at")]', null],
  ['coercion', 'const K = { toString() { return "at"; } }; arr[K]', null],
  ['unknown', 'arr[key]', null],
  ['TDZ', 'arr[K]; const K = "at"', null],
  ['early closure', 'f(); const K = "at"; function f() { arr[K]; }', null],
  ['early hoisted var', 'f(); var K = "at"; function f() { arr[K]; }', null],
  ['early nested caller', 'invoke(); const K = "at"; function f() { arr[K]; } function invoke() { f(); }', null],
  ['late closure', 'const K = "at"; function f() { arr[K]; } f();', 'at'],
  ['late alias', 'const A = "at", K = A; function f() { arr[K]; } f();', 'at'],
  ['named export', 'export function f() { arr[K]; } const K = "at";', 'at'],
  ['default export', 'export default function f() { arr[K]; } const K = "at";', 'at'],
  ['export specifier', 'function f() { arr[K]; } export { f }; const K = "at";', 'at'],
  ['early exported caller', 'f(); export function f() { arr[K]; } const K = "at";', null],
]) runBoth(`string pattern key/${ name }`, source, (parser, program, label) => {
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({
    method: 'usage-pure',
    collectBindingReferences: parser.makeResolver().collectBindingReferences,
  });
  const read = parser.pickPath(program, 'MemberExpression', path => path.node.object.name === 'arr');
  check(label, resolveStringKey({
    node: read.node.property,
    computed: true,
    scope: read.scope,
    adapter,
    path: read,
    bailOnSideEffectKey: true,
  }), expected);
});

for (const [key, expected, retainingEffects = expected] of [
  ['row', 'row'],
  ["['row']", 'row'],
  ["['r' + 'ow']", 'row'],
  ['0', null],
  ["['0']", '0'],
  ['[bound]', null],
  ['[Symbol.iterator]', null],
  ['["Symbol.iterator"]', 'Symbol.iterator'],
  ['[(effect(), "row")]', null, 'row'],
]) runBoth(
  `structural string pattern key/${ key }`,
  `const bound = 'row'; const { ${ key }: value } = source;`,
  (parser, program, label) => {
    const [prop] = parser.pickPath(program, 'ObjectPattern').node.properties;
    const options = { node: prop.key, computed: prop.computed };
    check(`${ label } consuming key`, resolveStringKey({ ...options, bailOnSideEffectKey: true }), expected);
    check(`${ label } retaining key`, resolveStringKey(options), retainingEffects);
  },
);

// Pending emission changes the initializer, not the binding's scope or write history.
for (const [name, source, expected] of [
  ['capture', 'const { Symbol: S } = globalThis; use(S);', '@core-js/pure/full/symbol'],
  ['alias', 'const { Symbol: S } = globalThis; const T = S; use(T);', '@core-js/pure/full/symbol'],
  ['reassigned', 'let { Symbol: S } = globalThis; S = other; use(S);', null],
  ['shadow', 'const { Symbol: S } = globalThis; function f(S) { use(S); }', null],
  ['sibling binding', 'const { Symbol: S, Object: O } = globalThis; use(O);', null],
  ['before capture', 'use(S); var { Symbol: S } = globalThis;', null],
]) runBoth(`pending module capture/${ name }`, source, (parser, program, label) => {
  const adapter = parser.name === 'babel' ? createBabelAdapter({ method: 'usage-pure' })
    : createEstreeAdapter({ method: 'usage-pure' });
  const declaration = parser.pickPath(program, 'VariableDeclarator', p => p.node.id.type === 'ObjectPattern');
  const [read] = parser.pickPath(program, 'CallExpression', p => p.node.callee.name === 'use').get('arguments');
  const query = { node: read.node, scope: read.scope, adapter, path: read };
  check(`${ label } before commit`, moduleDefaultSource(query), null);
  adapter.recordEmittedBindingSource(declaration.node, 'S', '@core-js/pure/full/symbol');
  check(label, moduleDefaultSource(query), expected);
});

for (const method of ['usage-global', 'usage-pure']) {
  for (const [receiver, expectedObject] of [
    ["'' || [1]", null],
    ["'' ?? [1]", 'string'],
    ["'text' || [1]", 'string'],
    ['[1] || "text"', null],
    ['Array || String', 'Array'],
  ]) runBoth('logical destructure keeps the receiver selector', `const { at } = ${ receiver };`, (parser, program, label) => {
    const host = parser.pickPath(program, 'VariableDeclarator');
    const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method });
    const before = JSON.stringify(host.node);
    const meta = buildDestructuringInitMeta({ initNode: host.node.init, key: 'at', scope: host.scope, adapter, path: host });
    check(`${ label }/${ method } selected receiver identity`, meta?.object, expectedObject);
    check(`${ label }/${ method } retains the ordinary instance decision`, !!meta?.fromFallback, false);
    check(`${ label }/${ method } read-only decision`, JSON.stringify(host.node), before);
  });
}

for (const method of ['usage-global', 'usage-pure']) for (const receiver of [
  'globalThis.selected || Map',
  'globalThis.selected ?? Map',
  'flag ? globalThis.selected : Map',
]) runBoth(
  `a generic instance claim reads every selected arm/${ receiver }/${ method }`,
  `const { includes, groupBy } = ${ receiver };`,
  (parser, program, label) => {
    const host = parser.pickPath(program, 'VariableDeclarator');
    const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method });
    const before = JSON.stringify(host.node);
    const instance = buildDestructuringInitMeta({ initNode: host.node.init, key: 'includes', scope: host.scope, adapter, path: host });
    const sibling = buildDestructuringInitMeta({ initNode: host.node.init, key: 'groupBy', scope: host.scope, adapter, path: host });
    check(`${ label } reads the selected instance surface`, instance?.placement, null);
    check(`${ label } keeps ordinary instance extraction`, !!instance?.fromFallback, false);
    check(`${ label } keeps the static sibling on its branch`, !!sibling?.fromFallback, true);
    check(`${ label } read-only decision`, JSON.stringify(host.node), before);
  },
);

// The OR's static receiver is the running value of a decided AND, before its fallback is considered.
for (const method of ['usage-pure', 'usage-global']) for (const [name, source, key, target, direct] of [
  ['decided declaration', "const { groupBy } = typeof Symbol != 'undefined' && (effect(), Map) || Object;", 'groupBy', 'Map', true],
  ['consumed assignment', "let from; const result = ({ from } = typeof Symbol != 'undefined' && Array || Object);", 'from', 'Array', true],
  ['runtime guard', 'function read(flag) { const { groupBy } = flag && Map || Object; }', 'groupBy', 'Map', false],
  ['shadowed Symbol', "function read(Symbol) { const { groupBy } = typeof Symbol != 'undefined' && Map || Object; }", 'groupBy', 'Map', false],
  ['false AND', 'const { from } = false && Array || Object;', 'from', 'Array', false],
]) runBoth(`decided running static/${ method }/${ name }`, source, (parser, program, label) => {
  const host = name === 'consumed assignment' ? parser.pickPath(program, 'AssignmentExpression')
    : parser.pickPath(program, 'VariableDeclarator', path => path.node.id.type === 'ObjectPattern');
  const initNode = host.node.type === 'AssignmentExpression' ? host.node.right : host.node.init;
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method, isEntryAvailable: () => true });
  const before = JSON.stringify(host.node);
  const meta = buildDestructuringInitMeta({ initNode, key, scope: host.scope, adapter, path: host });
  check(`${ label }/unconditional static receiver`, meta?.object === target && !meta.fromFallback && !meta.guardedAliasHint, direct);
  check(`${ label }/source remains live`, JSON.stringify(host.node), before);
});

// A source-known selector settles the slot value, while writes, TDZ and an absent optional arm
// still prevent unconditional extraction. This is the same decision adapter both emitters use.
for (const [name, source, walkPath, expected] of [
  ['selected array slot', 'let pick = 1; const userObj = {}; const { 0: { from: f } } = [pick ? Array : userObj];', ['0'], 'Array'],
  ['other selected arm', 'let pick = 0; const userObj = {}; const { 0: { from: f } } = [pick ? Array : userObj];', ['0'], null],
  ['reassigned selector', 'let pick = 1; const userObj = {}; pick = 0; const { 0: { from: f } } = [pick ? Array : userObj];', ['0'], null],
  ['selector TDZ', 'const userObj = {}; { const { 0: { from: f } } = [pick ? Array : userObj]; let pick = 1; }', ['0'], null],
  ['nullable selected arm', 'const c = 1; const { a: { of: f } } = { a: c ? globalThis.window?.Array : Set };', ['a'], null],
]) runBoth(`decided nested slot/${ name }`, source, (parser, program, label) => {
  const host = parser.pickPath(program, 'VariableDeclarator', path => path.node.id.type === 'ObjectPattern');
  const resolver = parser.makeResolver({ getDecisionAdapter: () => adapter });
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({
    method: 'usage-pure',
    isEntryAvailable: () => true,
    resolveConstantSelection: resolver.resolveConstantSelection,
  });
  const before = JSON.stringify(host.node);
  check(label, walkStaticReceiverChain({ receiverNode: host.node.init, walkPath, scope: host.scope, adapter, path: host }), expected);
  check(`${ label }/read-only`, JSON.stringify(host.node), before);
});

// Candidate pairing cannot prove that its arm wins past a later spread or computed key. Retaining
// the existing branch mirror keeps those overwrites, and a nullable arm's nested binding rejection.
for (const [name, source, key, fallback] of [
  ['fresh selected slot', 'let pick = 1; const userObj = {}; const { 0: { from: f } } = [pick ? Array : userObj];', 'from', false],
  ['later spread', 'let pick = 1; const userObj = {}; const { w: { from: f } } = { w: pick ? Array : userObj, ...more };', 'from', true],
  ['later computed key', 'let pick = 1; const userObj = {}; const { w: { from: f } } = { w: pick ? Array : userObj, [k()]: 1 };', 'from', true],
  ['nullable arm', 'const c = 1; const { a: { of: f } } = { a: c ? globalThis.window?.Array : Set };', 'of', true],
]) runBoth(`selected nested slot mirror/${ name }`, source, (parser, program, label) => {
  const objectPattern = parser.pickPath(program, 'ObjectPattern', path => path.node.properties[0]?.key?.name === key);
  const [property] = objectPattern.get('properties');
  const resolver = parser.makeResolver({ getDecisionAdapter: () => adapter });
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({
    method: 'usage-pure',
    isEntryAvailable: () => true,
    resolveConstantSelection: resolver.resolveConstantSelection,
  });
  const before = JSON.stringify(objectPattern.node);
  const { meta } = destructurePropLeafMeta({
    prop: property.node,
    objectPattern,
    scope: property.scope,
    path: property,
    adapter,
  });
  check(`${ label }/static receiver`, meta?.object, 'Array');
  check(`${ label }/selection obligation`, !!meta?.fromFallback, fallback);
  check(`${ label }/read-only`, JSON.stringify(objectPattern.node), before);
});

// Source positions before a changed iterator remain exact; consuming its spread does not.
for (const [name, source, before, consumed] of [
  ['direct', 'f(x, ...[y]);', 0, 1],
  ['apply', 'f.apply(null, [x, ...[y]]);', 0, 1],
  ['Reflect.apply', 'Reflect.apply(f, null, [x, ...[y]]);', 0, 1],
  ['leading empty spread', 'f(...[], x);', null, 0],
]) runBoth(`call positions through a changed iterator/${ name }`, source, (parser, program, label) => {
  const call = parser.pickPath(program, 'CallExpression', p => p.parentPath?.node?.type === 'ExpressionStatement').node;
  function staticIsMutated(owner, key) { return owner === 'Array.prototype' && key === 'Symbol.iterator'; }
  const pairing = callPairing(call, null, { staticIsMutated });
  check(`${ label }/source list is not opaque`, !!pairing.argsUnknown, false);
  if (before !== null) checkDeep(`${ label }/known prefix`, resolveCallArgument(pairing.args, before, staticIsMutated)?.name, 'x');
  checkDeep(`${ label }/iterator supplies no exact source position`, resolveCallArgumentCoords(pairing.args, consumed, staticIsMutated), null);
  checkDeep(`${ label }/pristine source position survives`, resolveCallArgument(pairing.args, consumed)?.name, before === null ? 'x' : 'y');
});

runBoth('unknown suffix does not override a known default prefix', 'f(undefined, ...[]);', (parser, program, label) => {
  const args = parser.pickPath(program, 'CallExpression').node.arguments;
  function staticIsMutated() { return true; }
  check(`${ label }/undefined prefix`, argumentOverridesSlot(args, 0, () => false, staticIsMutated), false);
  check(`${ label }/unknown suffix`, argumentOverridesSlot(args, 1, () => false, staticIsMutated), true);
  check(`${ label }/whole length remains unknown`, effectiveArgsLength(args, staticIsMutated), null);
});

// The new predicate runs only at a consumed spread, without a second source-shape scan.
for (const width of [32, 64]) runBoth(`positional iterator proof work ${ width }`, 'f();', (parser, program, label) => {
  const values = Array.from({ length: width }, () => ({ type: 'Identifier', name: 'value' }));
  values.push({ type: 'SpreadElement', argument: { type: 'ArrayExpression', elements: [] } });
  let reads = 0;
  let mutations = 0;
  const args = new Proxy(values, { get(target, key, receiver) {
    if (/^\d+$/u.test(String(key))) reads++;
    return Reflect.get(target, key, receiver);
  } });
  function staticIsMutated() {
    mutations++;
    return true;
  }
  checkDeep(`${ label }/last known prefix position`, resolveCallArgumentCoords(args, width - 1, staticIsMutated), [width - 1]);
  check(`${ label }/one linear walk`, reads <= width, true);
  check(`${ label }/no iterator question before the spread`, mutations, 0);
});

// The public receiver locator must carry the same positional proof through its private bridge.
for (const [name, source, changed] of [
  ['spread argument', '((value) => value)(...[x]);', null],
  ['prefix argument', '((value) => value)(x, ...[]);', 'x'],
]) runBoth(`destructure receiver positional bridge/${ name }`, source, (parser, program, label) => {
  const fn = parser.pickPath(program, 'ArrowFunctionExpression');
  const [parameter] = fn.node.params;
  function staticIsMutated() { return true; }
  check(`${ label }/pristine`, destructureReceiverNode(fn, parameter)?.name ?? null, 'x');
  check(`${ label }/changed iterator`, destructureReceiverNode(fn, parameter, staticIsMutated)?.name ?? null, changed);
});

for (const source of ['globalThis.Array;', 'globalThis.self.Array;']) runBoth(
  `unscoped realm census preserves its optional adapter/${ source }`,
  source,
  (parser, program, label) => {
    const { node } = parser.pickPath(program, 'MemberExpression');
    check(label, globalProxyMemberName({ node }), 'Array');
  },
);

// An undecidable spread may supply a value: it is never evidence that the default ran.
for (const [name, argumentsSource, expected] of [
  ['unknown spread', '...[]', null],
  ['explicit undefined prefix', 'undefined, ...[]', 'fallback'],
]) runBoth(`default receiver locator/${ name }`, `(({ at } = fallback) => at)(${ argumentsSource });`, (parser, program, label) => {
  const parameter = parser.pickPath(program, 'AssignmentPattern');
  function staticIsMutated() { return true; }
  check(`${ label }/node locator`, destructureReceiverNode(parameter, parameter.node.left, staticIsMutated)?.name ?? null, expected);
  check(`${ label }/fallback locator`, resolveFallbackReceiver(parameter, parameter.node.left, staticIsMutated)?.rhsNode?.name ?? null, expected);
});

// A completed record answers iteration-only protocol reads in constant work per read.
for (const width of [32, 64]) {
  let reads = 0;
  const escapes = new Proxy(Array.from({ length: width }, () => ({ iteration: true })), {
    get(target, key, receiver) {
      if (/^\d+$/u.test(String(key))) reads++;
      return Reflect.get(target, key, receiver);
    },
  });
  const index = { byName: new Map([['items', ['items#0']]]), escapes: new Map([['items#0.*', escapes]]), nonIterationEscapes: new Set() };
  const adapter = createDetectionAdapter({
    getWrittenContainerSlots: () => new Map([['items#0.*', []]]),
    getContainerSlotIndex: () => index,
  }, () => ({}));
  for (const phase of ['cold', 'warm']) {
    for (let read = 0; read < width; read++) check(
      `iterator summary/${ width }/${ phase }/${ read }`,
      adapter.isWrittenContainerSlot('items', [Symbol.iterator]),
      false,
    );
    check(`iterator summary/${ width }/${ phase }/no repeated list reads`, reads, 0);
  }
  index.nonIterationEscapes.add('items#0.*');
  check(
    `iterator summary/${ width }/an actual writer still invalidates the slot`,
    adapter.isWrittenContainerSlot('items', [Symbol.iterator]),
    true,
  );
  check(`iterator summary/${ width }/async protocol after escape`, adapter.isWrittenContainerSlot('items', [Symbol.asyncIterator]), true);
  index.nonIterationEscapes.clear();
  check(`iterator summary/${ width }/async iteration alone`, adapter.isWrittenContainerSlot('items', [Symbol.asyncIterator]), false);
  check(`iterator summary/${ width }/other slots keep their iteration escape`, adapter.isWrittenContainerSlot('items', ['at']), true);
}

// Certain defaults depend on the protocol as well as literal length. The returned default
// is a source node, so identity asserts the exact arm without depending on a dispatcher.
for (const [name, source, mutated, certain] of [
  ['pristine empty literal', 'const [value = [1]] = [];', false, true],
  ['changed iterator', 'const [value = [1]] = [];', true, false],
  ['assignment with pristine iterator', 'let value; [value = [1]] = [];', false, true],
  ['assignment host', 'let value; [value = [1]] = [];', true, false],
  ['parameter with pristine iterator', 'function read([value = [1]] = []) {}', false, true],
  ['parameter host', 'function read([value = [1]] = []) {}', true, false],
  ['numeric object property', 'const { 0: value = [1] } = {};', true, true],
  ['IIFE spread with pristine iterator', 'const [value = [1]] = ((arg) => arg)(...[[]]);', false, true],
  ['IIFE receiver spread', 'const [value = [1]] = ((arg) => arg)(...[[]]);', true, false],
]) runBoth(`certain default protocol/${ name }`, source, (parser, program, label) => {
  const wrapper = parser.pickPath(program, 'AssignmentPattern', path => path.node.left?.name === 'value');
  const pattern = wrapper.parentPath.node.type === 'ObjectProperty' || wrapper.parentPath.node.type === 'Property'
    ? wrapper.parentPath.parentPath : wrapper.parentPath;
  const host = pattern.parentPath;
  const rhs = host.node.type === 'VariableDeclarator' ? host.node.init : host.node.type === 'AssignmentExpression'
    || host.node.type === 'AssignmentPattern' ? host.node.right : null;
  const ctx = {
    path: host,
    scope: host.scope,
    followIifeReturns: true,
    resolveKey,
    adapter: { ...minimalAdapter, isMutatedStaticSlot: (owner, key) => mutated && owner === 'Array.prototype' && key === 'Symbol.iterator' },
  };
  check(label, patternSlotCertainDefault(pattern.node, rhs, 'value', ctx), certain ? wrapper.node.right : null);
});

// A replaced iterator declines pure extraction, while global still needs its typeless import.
runBoth(
  'a nested default retains the global instance claim after unknown iteration',
  'const [{ at } = [1]] = [];',
  (parser, program, label) => {
    const prop = parser.pickPath(program, parser.name === 'babel' ? 'ObjectProperty' : 'Property', path => path.node.key?.name === 'at');
    for (const method of ['usage-global', 'usage-pure']) {
      const adapter = {
        ...minimalAdapter,
        method,
        isMutatedStatic: (owner, key) => owner === 'Array.prototype' && key === 'Symbol.iterator',
      };
      const meta = buildDestructureLeafMeta({ descriptor: { host: 'array', objectPattern: prop.parentPath }, key: 'at', adapter });
      checkDeep(`${ label }/${ method }`, meta, method === 'usage-global' ? { kind: 'property', object: null, key: 'at', placement: null } : null);
    }
  },
);

finish();
