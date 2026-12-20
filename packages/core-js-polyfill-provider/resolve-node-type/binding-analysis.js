// Module-level binding analysis for closure / mutation tracking. classifies every
// reference of a class / object / instance binding into trivial (member-access receiver,
// destructure source, non-mutating call arg, type-position) vs alias (`const aliasName =
// existingBinding`) vs carrier (a literal slot) vs leak (any other escape). closure builder walks
// alias chains and carriers until every reachable use is closed - leaks return null which the
// caller propagates as "can't safely narrow this binding".
//
// Public surface:
//   getExportedNames(programPath)            - module-exported name Set, cached per program
//   isBindingExportedByName(name, program)   - quick predicate
//   classBindingName(classPath)              - declarator name (preferred) | class id | null
//   isClassExported(classPath)               - whether the class binding is module-exported
//   isNewOfClass / isReceiverNewOfClass      - `new <Name>()` recognizers
//   objectBindingName(objectPath)            - declarator name (only stable form) | null
//   isMemberRefReceiver(parent, refNode)     - `<name>.X` / `<name>?.X` receiver predicate
//   resolveStaticCalleePair(hop, { method? })  - `(constructor, method)` pair from various
//                                              member-access shapes of the callee the hop stands on,
//                                              and through the canon where it stands on its own path;
//                                              `method` restricts it to that one name, decided off
//                                              the node where the shape allows
//   protoSetterCalleeArms(calleePath)        - `Object` / `Reflect` `setPrototypeOf` recognizer: 'lone'
//                                              for its canonical spelling, 'every' / 'some' for an open
//                                              selection every / some arm of which is one; 'unknown'
//                                              for a local body's possible install, else null
//   resolveKnownStaticEntry(callee, refPath) - registry lookup via the resolved pair
//   isReflectConstructCallee(callee, scope)  - non-shadowed Reflect.construct recognizer
//   isKnownNonMutatingCallSite               - SpreadElement-aware non-mutating arg check
//   collectBindingReferences                 - babel referencePaths or estree-toolkit walk
//   defaultAliasRefClassifier                - trivial / alias / carrier / leak classifier
//   classBindingRefClassifier                - relaxed for `new C`, `extends C`, etc.
//   isTypePositionParent(parentType)         - TS / Flow type-position recognizer
//   computeAliasClosureFromBinding           - the main closure walker
//
// Service object passes factory helpers (`memoize`, `findProgramPath`, `getDeclaratorBindingName`,
// `staticPairFromPolyfillEntry`, `resolveGlobalMember`, `globalNamedThroughOwnImport`,
// `staticPairFromDestructure`, `lookupNested`, `KNOWN_STATIC_METHOD_RETURN_TYPES`) and the Babel/ESTree type
// adapter `t`. Module-level state (`exportedNamesCache`) ships with `reset()`.
import { MAX_DEPTH, PRIMITIVES, directivesOf } from './base.js';
import { mutatorInstalledValues } from '../detect-usage/mutations.js';
import { resolveInlineCalleeFunction } from '../detect-usage/resolve.js';
import {
  POSSIBLE_GLOBAL_OBJECTS,
  TS_EXPR_WRAPPERS,
  calleeParameterMemberRead,
  canonAnswerTable,
  cycleGuardCuts,
  cycleGuardHas,
  findNearestVarScopeOwner,
  withCanonQuestion,
  writeNeverRuns,
  annexBHoistOutrunsBinding,
  bindingBoundName,
  isBindingDeclarationPath,
  isForXStatement,
  isMemberAccessNode,
  getFallbackBranchSlots,
  computedKeyStaticName,
  NO_PROTOTYPE_VALUE,
  installedPrototypeValueAt,
  prototypeValueMayDispatch,
  isMemberWriteHost,
  isNonReferencePosition,
  jsxIdentifierReferencesBinding,
  isTSTypeOnlyIdentifierPath,
  memberReadKeyName,
  pathOfNode,
  walkAstNodes,
  patternSlotTarget,
  patternSlotHost,
  objectOwnThisMethodInfo,
  ownThisMethodKeyMatches,
  peelSkippableWrapperPath,
  peelTransparentExprAncestorPath,
  prototypeWriteHostPath,
  aliasTargetName,
  nodeSpan,
  positionDisposition,
  POSITION_CONSUMES,
  POSITION_FORWARDS,
  propertyKeyName,
  resolveCallArgument,
  valueMayBeCallable,
  valueIsDroppedAt,
  unwrapRuntimeExpr,
  walkPatternIdentifiers,
  isDestructurePattern,
} from '../helpers/ast-patterns.js';

// Does a destructuring pattern bind an own-this method at its top level? Deeper levels
// read field values; rest and an untrackable key can extract any of the owner's methods.
function patternBindsMethodKey(pattern, methodInfo) {
  if (pattern?.type !== 'ObjectPattern') return false;
  const { properties } = pattern;
  if (properties) for (const p of properties) {
    if (p.type === 'RestElement' || p.type === 'SpreadElement') return true;
    if (ownThisMethodKeyMatches(methodInfo, propertyKeyName(p))) return true;
  }
  return false;
}

// Does a pattern reach the anonymous object along its carrier slot path? A held carrier
// keeps wildcard array steps. Only an immediately paired fresh literal supplies a position;
// its caller drops those positions before following a stored carrier or a rest copy.
// `targetLeaks` asks about each matching binding instead of treating the binding as a handout.
export function destructureReachesAnon(pattern, fieldPath, methodInfo = null, level = 0, targetLeaks = null) {
  pattern = unwrapRuntimeExpr(patternSlotTarget(unwrapRuntimeExpr(pattern)));
  if (!pattern) return false;
  if (targetLeaks && pattern.type === 'Identifier' && level <= fieldPath.length) {
    return targetLeaks(pattern, fieldPath.slice(level));
  }
  if (level === fieldPath.length) {
    // Data destructures read through the owner. A fresh target walk also follows a rest
    // binding's own closure; held carriers retain their unknown-key and iterator boundary.
    if (pattern.type !== 'ObjectPattern') return !targetLeaks;
    return pattern.properties.some(item => {
      if (item.type === 'RestElement' || item.type === 'SpreadElement') {
        return !!methodInfo
          || !!targetLeaks && destructureReachesAnon(item.argument, fieldPath, methodInfo, level, targetLeaks);
      }
      const key = propertyKeyName(item);
      return !targetLeaks && (key === null || key === undefined)
        || !!methodInfo && ownThisMethodKeyMatches(methodInfo, key);
    });
  }
  const step = fieldPath[level];
  if (pattern.type === 'ObjectPattern') {
    return (pattern.properties ?? []).some(item => {
      if (item.type === 'RestElement' || item.type === 'SpreadElement') {
        return !targetLeaks || destructureReachesAnon(item.argument, fieldPath, methodInfo, level, targetLeaks);
      }
      const key = item.computed ? null : propertyKeyName(item);
      if (key === null || key === undefined) {
        if (!targetLeaks) return true;
      } else if (step.index ? step.position !== undefined && key !== String(step.position) : key !== step.key) return false;
      return destructureReachesAnon(item.value, fieldPath, methodInfo, level + 1, targetLeaks);
    });
  }
  if (pattern.type === 'ArrayPattern') {
    return (pattern.elements ?? []).some((item, index) => {
      if (!item) return false;
      if (item.type === 'RestElement' || item.type === 'SpreadElement') {
        // Rest creates a different array. Its index origin no longer matches the literal.
        return !targetLeaks || destructureReachesAnon(
          item.argument,
          fieldPath.map(part => part.index ? { index: true } : part),
          methodInfo,
          level,
          targetLeaks,
        );
      }
      return (!step.index || step.position === undefined || step.position === index)
        && destructureReachesAnon(item, fieldPath, methodInfo, level + 1, targetLeaks);
    });
  }
  // A bare name or member target above the object's level takes its carrier with it.
  return true;
}

// eslint-disable-next-line max-statements -- factory of the binding / reference analysis
export function createBindingAnalysis({
  getScopeBinding,
  resolveComputedKeyName,
  resolveRuntimeExpression,
  getDecisionAdapter,
  bindingAdapter,
  walkObjectLiteralPropertyPath,
  scannedMethodInstall,
  t,
  memoize,
  findProgramPath,
  getDeclaratorBindingName,
  staticPairFromPolyfillEntry,
  namespaceFromPolyfillBinding,
  resolveGlobalMember,
  globalNamedThroughOwnImport,
  // late-bound: the call-resolution cluster instantiates after this one
  staticPairFromDestructure,
  lookupNested,
  KNOWN_STATIC_METHOD_RETURN_TYPES,
  // thunk (late-binding: sibling clusters instantiate after this one) returning the visitor
  // bundles the shared program census runs alongside this cluster's own collectors
  extraProgramCensusCollectors = null,
  // Late-bound carrier walk shared with anonymous literals; only object closures use it.
  forwardedObjectClosure,
}) {
  let forwardingRefs = null;
  let localCallMemberReadCache = new WeakMap();
  let parameterMemberReadCache = new WeakMap();
  let usesMethodReceiver = new WeakMap();

  // every module-level export name as a Set: covers `export const X`, `export class X`,
  // `export function X`, `export default class X`, `export default function X`,
  // `export const {a, b: {c}, d = 1, ...rest} = src` destructured forms, `export default <Ident>`
  // bare-identifier form, and the separate-specifier forms `export { X }` / `export { X as Y }`.
  // cached per program node. used by closure builders to bail on any closure binding whose
  // name is exported - an importer with `import { X }` then `X.field = Y` mutates state we
  // can't enumerate. re-export specifiers `export { X } from 'mod'` don't bind locally and
  // are skipped via the `stmt.source` filter
  let exportedNamesCache = new WeakMap();
  function getExportedNames(programPath) {
    if (!programPath) return null;
    return memoize(exportedNamesCache, programPath.node, () => {
      const names = new Set();
      for (const stmt of programPath.node.body) {
        if (stmt.type === 'ExportNamedDeclaration') {
          // type-only exports (`export type { X }` / `export type X = ...`) are tsc-elided
          // at runtime - importers see nothing, so the binding isn't externally reachable
          // and shouldn't bail closure-narrow. covers both declaration-level `exportKind`
          // and per-specifier `exportKind` (TS allows mixed `export { type X, Y }`)
          if (stmt.exportKind === 'type') continue;
          // re-export (`export { X } from 'mod'`) doesn't reference a local binding;
          // `spec.local` points at the source module's name. skip to avoid false-positive
          // export marks on coincidentally-named locals
          if (stmt.specifiers && !stmt.source) {
            for (const spec of stmt.specifiers) {
              if (spec.exportKind === 'type') continue;
              // local is Identifier for in-module specs; defensive `?.type` check handles
              // any future parser shapes where the field is StringLiteral or missing
              if (spec.local?.type === 'Identifier') names.add(spec.local.name);
            }
          }
          const decl = stmt.declaration;
          if (decl?.type === 'VariableDeclaration') {
            // destructured exports: `export const {a, b: {c}, d = 1, ...rest} = src` -
            // `walkPatternIdentifiers` enumerates EVERY binding leaf the pattern introduces
            // so closure-analyzer sees all exported names, not just the trivial Identifier form
            const { declarations } = decl;
            if (declarations) for (const d of declarations) walkPatternIdentifiers(d.id, id => names.add(id.name));
          } else if (decl?.id?.name) names.add(decl.id.name);  // ClassDeclaration / FunctionDeclaration
        } else if (stmt.type === 'ExportDefaultDeclaration') {
          const exported = stmt.declaration;
          // `export default class X {}` / `export default function X() {}` - the named form
          // both exposes `default` to importers AND retains the local binding `X`. anonymous
          // default declarations (`export default {...}`) carry no in-module name, so caller
          // already had no enumerable name to track. bare `export default X;` re-exports the
          // existing local binding `X` under the `default` name - the local IS reachable
          // externally via `import D from 'mod'` followed by `D.field = Y`
          if (exported?.id?.name) names.add(exported.id.name);
          else if (exported?.type === 'Identifier') names.add(exported.name);
        } else if (stmt.type === 'TSExportAssignment' && stmt.expression?.type === 'Identifier') {
          // TS CJS interop: `export = X` makes X module.exports. just like named export,
          // X is reachable externally - any importer can mutate its public fields, so
          // closure-narrow must bail (otherwise unsound polyfill emit on a binding the
          // outside world can rewrite). non-Identifier expressions (`export = { ... }`)
          // expose the literal but not any enumerable in-module name to track
          names.add(stmt.expression.name);
        }
      }
      return names;
    });
  }

  function isBindingExportedByName(name, programPath) {
    return !!name && (getExportedNames(programPath)?.has(name) ?? false);
  }

  // canonical name for the OUTER binding through which the class is reachable from peer
  // module code. for `const C = class XYZ {}` the inner `XYZ` is a class-body-only binding;
  // every external reference (`new C()`, `extends C`, `C.staticField = ...`) uses `C`. so
  // declarator name wins over class id; class id is only the fallback for declaration-form
  // (`class XYZ {}`) or unbound class expressions where no outer binding exists
  function classBindingName(classPath) {
    return getDeclaratorBindingName(classPath) ?? classPath.node.id?.name ?? null;
  }

  // is this class reachable from outside the module? exported classes lose external-write
  // tracking - any importer can mutate public fields. all named-export forms are covered
  // by `getExportedNames` (decl-as-export `export class C {}` / `export const C = class {}`,
  // separate spec `export { C }`, default-named `export default class C {}`). anonymous
  // classes have no `classBindingName` so caller bails before reaching here.
  // CommonJS (`module.exports.C = C`) currently NOT detected - usage-pure flows assume ESM
  function isClassExported(classPath) {
    return isBindingExportedByName(classBindingName(classPath), findProgramPath(classPath));
  }

  // is the node `new <X>(...)` for any X in the accepted names Set? callee is unwrapped
  // from ParenthesizedExpression and TS expression wrappers so `new (C)()` / `new (C as any)()`
  // parser-preserved shapes still match. instance flow scan passes the inheritance-descendant
  // name set so `new Sub()` is recognized as instantiating a Base-derived class
  function isNewOfClass(node, classNames) {
    if (!t.isNewExpression(node)) return false;
    const callee = unwrapRuntimeExpr(node.callee);
    if (!callee || callee.type !== 'Identifier') return false;
    return classNames.has(callee.name);
  }

  // does `<expr>` look like a direct `new <X>(...)` write target (`(new C()).x = Y`)?
  // class closure tracks bound instances; this predicate covers the residual shape where
  // an unbound instance immediately receives a write via member access. peels the receiver
  // expression through ParenthesizedExpression + TS expression wrappers so user-written
  // `(new C() as any).x = Y` / `(new C() satisfies T).x = Y` shapes still match - both are
  // runtime no-ops over the same NewExpression. without the peel, the outer wrapper masks
  // the new-expression and the external write silently drops from field-flow narrowing
  function isReceiverNewOfClass(objPath, classNames) {
    return isNewOfClass(unwrapRuntimeExpr(objPath.node), classNames);
  }

  // object-literal binding name for identity matching in the external-write scan. only
  // declarator-init form (`const o = {...}` / `let o = {...}`) - other shapes (function
  // arg, return value, property value) carry no stable name through which external writes
  // can be enumerated. anonymous literals -> null (caller bails)
  function objectBindingName(objectPath) {
    return getDeclaratorBindingName(objectPath);
  }

  // is the parent of an Identifier reference a member-access where the identifier is the
  // receiver (object slot)? `o.x` / `o?.x` / `o.x = y` / `o[expr]` all qualify. used to
  // distinguish trivial member access from any other use (alias, call arg, return value,
  // computed-key on another receiver, ...) that constitutes an escape channel
  function isMemberRefReceiver(parent, refNode) {
    return (parent?.type === 'MemberExpression' || parent?.type === 'OptionalMemberExpression')
      && parent.object === refNode;
  }

  // resolve a callee node to its (constructor, method) pair if it's a known-static call.
  // covers four shapes, read under the callee's transparent wrappers - `(Object.keys)(o)` or a cast
  // names the same function with the same receiver, and only the ESTree parser keeps the
  // parentheses as a node:
  //   1. bare member access `Object.assign(...)` - object is a no-local-shadow Identifier
  //   2. proxy-global wrap `globalThis.Object.assign(...)` / `self.Object.assign(...)` -
  //      outer is a proxy-global, peel it and treat inner property as the constructor name
  //   3. post-rewrite polyfill alias `_Object$assign` - identifier resolves through the
  //      injector's binding hint via `staticPairFromPolyfillEntry`
  //   4. Reflect.construct etc - handled identically by the same shapes
  // every other spelling goes to the canon where the hop - as it was handed, wrappers and all -
  // stands on the callee's own path (`canonicalCalleePair`) and bails without one. returns
  // `{ constructor, method }` or null.
  // callers add their own table lookup (`KNOWN_STATIC_METHOD_RETURN_TYPES`)
  // or pair match (Reflect.construct) on top of the resolved pair
  // `method`, when given, is the only method name the caller can accept. a member-spelled callee
  // carries that name ON THE NODE, so the mismatch is decided there instead of after the two
  // scope-chain lookups the shape otherwise pays - and the two consumers that match against a
  // FIXED pair (`Object.create`, `Reflect.construct`) are the hot ones. the identifier spelling
  // (a post-rewrite alias like `_Object$create`) carries no readable name, so it still resolves
  // in full and the caller compares as before
  // the hop stands on the callee; its `ctx.path` recovers the positional anchor for a callee an
  // emitter re-emitted (a clone carries no span): the injector's name-keyed lookup is
  // span-disciplined, and a null anchor is refused outright - the nearest positioned ancestor
  // still sits inside every hosting span (`hopAnchorStart`)
  function resolveStaticCalleePair(hop, { method = null } = {}) {
    const callee = unwrapRuntimeExpr(hop.node);
    const { scope } = hop.ctx;
    if (!callee) return null;
    if (callee.type === 'MemberExpression' || callee.type === 'OptionalMemberExpression') {
      if (callee.computed) return null;
      if (callee.property?.type !== 'Identifier') return null;
      if (method !== null && callee.property.name !== method) return null;
      if (callee.object?.type === 'Identifier') {
        // post-rewrite namespace / constructor VALUE alias first (`_Math.max(...)` after the
        // value swap): the polyfill-import registry names the global the binding carries. it
        // is consulted before the scope lookup - scope registration of a freshly injected
        // import can lag behind the AST substitution (babel); user bindings are unknown to
        // the registry and fall through to the shadow bail exactly as before
        const aliased = namespaceFromPolyfillBinding(callee.object.name, { ...hop, node: callee.object });
        if (aliased) return { constructor: aliased, method: callee.property.name };
        // RAW existence check on purpose: a user binding is no global even when the funnel's
        // twin filter would drop a namespace-local binding for a pathless lookup - only the
        // canon can tell an alias of the global from a shadow
        if (scope?.getBinding?.(callee.object.name)) return canonicalCalleePair(hop, method);
        return { constructor: callee.object.name, method: callee.property.name };
      }
      if ((callee.object?.type === 'MemberExpression' || callee.object?.type === 'OptionalMemberExpression')
        && !callee.object.computed
        && callee.object.object?.type === 'Identifier'
        && callee.object.property?.type === 'Identifier'
        && POSSIBLE_GLOBAL_OBJECTS.has(callee.object.object.name)
        // RAW existence check - same shadow-bail contract as the single-hop branch above
        && !scope?.getBinding?.(callee.object.object.name)) {
        return { constructor: callee.object.property.name, method: callee.property.name };
      }
      return canonicalCalleePair(hop, method);
    }
    // the alias spelling carries no readable method name, so the filter applies to the RESOLVED
    // pair here. it is the whole contract either way: with `method` given, a returned pair always
    // names it, and a caller matching a fixed pair only has to compare the constructor
    const pair = callee.type === 'Identifier' && scope ? staticPairFromPolyfillEntry(callee.name, hop) : null;
    if (pair) return method !== null && pair.method !== method ? null : pair;
    return canonicalCalleePair(hop, method);
  }

  // the spellings the shapes above leave to the canon, asked only where the hop stands on the
  // callee's own path: the value walk follows an alias of the static (`const sp =
  // Object.setPrototypeOf`) and steps a selection this build decides, the owner resolves the way
  // every static read of this layer resolves it (`resolveGlobalMember`: a constructor alias, a proxy
  // hop over this build's own import, a decided `(typeof Symbol != 'undefined' ? Object :
  // Reflect).setPrototypeOf`), and a name this build's import or a destructure binds pairs as the
  // call lanes pair it (`const { setPrototypeOf } = Object`)
  function canonicalCalleePair({ node, ctx: { path } }, method) {
    if (!path || path.node !== node) return null;
    const resolved = resolveRuntimeExpression(path);
    let pair = null;
    if (isMemberAccessNode(resolved.node)) {
      // a member names its method on the node, so a mismatch is decided there - before the owner walk
      const { computed, property } = resolved.node;
      if (method !== null && !computed && property?.type === 'Identifier' && property.name !== method) return null;
      const member = resolveGlobalMember(resolved);
      if (member) pair = { constructor: member.objectName, method: member.memberName };
    } else if (resolved.node?.type === 'Identifier') {
      pair = (resolved.node !== node
        && staticPairFromPolyfillEntry(resolved.node.name, { node: resolved.node, ctx: { scope: resolved.scope, path: resolved } }))
        || staticPairFromDestructure(resolved.scope, resolved.node.name, resolved);
    }
    return pair && (method === null || pair.method === method) ? pair : null;
  }

  // resolve callee to the entry from `KNOWN_STATIC_METHOD_RETURN_TYPES` (mutation profile,
  // return-type hint, ...). null when callee is not a known static, the (constructor, method)
  // pair has no registered entry, or the module may replace that static - the entry describes the
  // built-in, a replacement does whatever it does with its arguments, and the return-type tables
  // drop a patched static by the same census
  function resolveKnownStaticEntry(callee, refPath, pair) {
    if (pair === undefined) pair = resolveStaticCalleePair({ node: callee, ctx: { scope: refPath?.scope, path: refPath } });
    if (!pair || bindingAdapter.isMutatedStatic(pair.constructor, pair.method, { node: callee, path: refPath })) return null;
    const hint = lookupNested(KNOWN_STATIC_METHOD_RETURN_TYPES, pair.constructor, pair.method);
    // A callability-only or key-observation entry supplies no argument escape or mutation guarantees.
    return typeof hint === 'string' || hint?.type !== undefined ? hint : null;
  }

  // is `callee` a (non-shadowed) reference to `Reflect.construct`? same shape coverage as
  // `resolveKnownStaticEntry` (member / proxy-global / post-rewrite alias) - the pair just
  // gates on a fixed `(Reflect, construct)` match instead of a registry lookup
  function isReflectConstructCallee(callee, scope) {
    return resolveStaticCalleePair({ node: callee, ctx: { scope } }, { method: 'construct' })?.constructor === 'Reflect';
  }

  // is `refNode` at a slot of a known call through which nothing can write it? the entry names
  // the slots the call writes (`mutatesArgument`) and the ones it hands on (`exposesArgument`:
  // stored into another argument, a callback's `this`, a result built from its values), and a
  // call running the callback its first argument holds hands that callback every other argument
  // (`Promise.try(fn, ...args)`). SpreadElement is unwrapped first:
  // `f(...o)` re-targets argIndex computation to the spread node within `f`'s arg list,
  // `[...o]` / `{...o}` shortcut to true since the value-source containers have no callee
  // that could mutate `o`. leading SpreadElement before the slot perturbs the runtime index
  // (`f(...rest, o)` - o lands at unknown position), so we bail. for spread refs we widen
  // the slot checks to "any annotated index >= argIndex" since spread expands into
  // runtime positions [argIndex, argIndex+1, ...] (covers Reflect.set's [0,3] receiver-slot
  // mutation reachable via `Reflect.set(t, k, ...o)`). resolveKnownStaticEntry handles both
  // pre-rewrite member (`Object.assign`) and post-rewrite alias (`_Object$assign`)
  function isKnownNonMutatingCallSite(parent, refNode, refPath, entry) {
    if (parent?.type === 'SpreadElement') {
      const container = refPath?.parentPath?.parent;
      if (container?.type === 'ArrayExpression' || container?.type === 'ObjectExpression') return true;
      refNode = parent;
      parent = container;
    }
    // NewExpression with a known-static MemberExpression callee (`new Reflect.X(o)`,
    // `new Object.create(o)`-style) routes through the same resolveKnownStaticEntry as
    // a regular call - what the entry says of each slot applies identically. bare
    // constructor callees (`new Set(o)`) need their entries in the registry to benefit;
    // without them the resolver returns null and the call falls through to leak
    if (parent?.type !== 'CallExpression' && parent?.type !== 'OptionalCallExpression'
      && parent?.type !== 'NewExpression') return false;
    const argIndex = parent.arguments?.indexOf(refNode) ?? -1;
    if (argIndex === -1) return false;
    for (let i = 0; i < argIndex; i++) if (parent.arguments[i]?.type === 'SpreadElement') return false;
    if (entry === undefined) entry = resolveKnownStaticEntry(parent.callee, refPath);
    if (entry === null) return !!localCallMemberRead(parent, refNode, refPath);
    const spread = refNode.type === 'SpreadElement';
    if (slotListReaches(entry.mutatesArgument, argIndex, spread) || slotListReaches(entry.exposesArgument, argIndex, spread)) return false;
    // a call answering with its callback's return (`argument-return`) runs that callback - which is
    // called, not handed on
    return !((spread || argIndex > 0) && directivesOf(entry).includes('argument-return'));
  }

  // A call can write a field and also return the same object to a later writer.
  function visitArgumentWrites(call, arg, write) {
    const { callee, arguments: args } = call.node;
    const pair = resolveStaticCalleePair({ node: callee, ctx: { scope: arg.scope, path: arg } });
    const entry = resolveKnownStaticEntry(callee, arg, pair);
    if (!isKnownNonMutatingCallSite(call.node, arg.node, arg, entry)) {
      if (!entry || args.some(node => node.type === 'SpreadElement')) write(null);
      else if (pair.constructor === 'Reflect' && pair.method === 'deleteProperty') write(computedKeyStaticName(unwrapRuntimeExpr(args[1])));
      else {
        const entries = mutatorInstalledValues(pair.constructor, pair.method, args);
        const copies = pair.constructor === 'Object' && (pair.method === 'assign' || pair.method === 'defineProperties');
        if (!entries.length && !copies) write(null);
        for (const { targetNode, key, value } of entries) if (targetNode === arg.node) write(key, value);
      }
    }
    return args[0] === arg.node && entry?.type === 'argument' && call.node.type !== 'NewExpression';
  }

  // does a list of argument slots name `argIndex` - or, for a spread argument, any position it fills?
  function slotListReaches(slots, argIndex, spread) {
    return Array.isArray(slots) && (spread ? slots.some(idx => idx >= argIndex) : slots.includes(argIndex));
  }

  // Pair a local reader's parameter with THIS invocation's argument. Callee resolution shares
  // the alias, reassignment and invoker canon; cache it once per call, not once per argument use.
  function localCallMemberRead(callNode, argNode, argPath) {
    if (callNode?.type !== 'CallExpression' && callNode?.type !== 'OptionalCallExpression') return null;
    if (!argNode || argNode.type === 'SpreadElement') return null;
    const read = memoize(localCallMemberReadCache, callNode, () => {
      // A member callee can ask this closure again while resolving its owner.
      localCallMemberReadCache.set(callNode, null);
      const callee = resolveInlineCalleeFunction({
        node: callNode,
        ctx: { scope: argPath?.scope, path: peelTransparentExprAncestorPath(argPath)?.parentPath, adapter: bindingAdapter },
        seen: new Set(),
      }, { allowIdentityParam: true, rejectConditional: true, allowAsync: false });
      const returned = callee && memoize(parameterMemberReadCache, callee.node, () => calleeParameterMemberRead(callee.node));
      return returned && !callee.argsUnknown && { member: returned.member, argument: resolveCallArgument(
        callee.args,
        returned.paramIndex,
        getDecisionAdapter()?.isMutatedStaticSlot,
      ) };
    });
    return read?.argument && unwrapRuntimeExpr(read.argument) === unwrapRuntimeExpr(argNode) ? read.member : null;
  }

  // `let c; c = new C();` as ExpressionStatement-direct AssignmentExpression: assignment is the
  // binding's SOLE source (caller's gate on let-with-no-init + single constantViolation lives
  // in `resolveInstanceBindingName`). returns the LHS Identifier name or null when the shape
  // doesn't qualify
  function assignmentInitNameOf(effectivePath) {
    const parent = effectivePath.parentPath?.node;
    if (parent?.type !== 'AssignmentExpression' || parent.operator !== '=') return null;
    if (parent.right !== effectivePath.node || parent.left?.type !== 'Identifier') return null;
    if (effectivePath.parentPath?.parentPath?.node?.type !== 'ExpressionStatement') return null;
    return parent.left.name;
  }

  // classify the effective parent context of a `new C()` so `collectClassInstanceClosure` /
  // temporal-bound consumers decide leak / declarator-init / chain semantics without re-walking.
  // `isMemberRecv` carries the parent MemberExpression for `new C().X(...)` chain detection (the
  // bound consumer needs both the call's start AND that `.X(...)` follows the new-expression).
  // `assignmentInitName` recovers narrow for `let c; c = new C()` shapes - bare-let with single
  // assignment-init binding mirrors declarator-init semantics (see comment on `assignmentInitNameOf`)
  function classifyNewExprPosition(originalPath, effectivePath) {
    const effective = effectivePath.node;
    const parent = effectivePath.parentPath?.node;
    const isDeclaratorInit = parent?.type === 'VariableDeclarator' && parent.init === effective;
    const isExprStmt = parent?.type === 'ExpressionStatement' && parent.expression === effective;
    // babel models `new C()?.m()` with the new-expr parent as OptionalMemberExpression; oxc as
    // MemberExpression{optional:true}. accept both so a transient optional-chain receiver classifies
    // identically across parsers (a read-only transient can't mutate, so the narrow stays sound)
    const isMemberRecv = isMemberAccessNode(parent) && parent.object === effective;
    const assignmentInitName = assignmentInitNameOf(effectivePath);
    return {
      path: originalPath,
      // wrapperPath is the outermost transparent-wrapper path (or `originalPath` when no wrappers
      // present). consumers reach the effective declarator / member-receiver parent without
      // re-walking. `effectivePath !== originalPath` is the only signal that peel changed the
      // position, but consumers can read `wrapperPath.parentPath` uniformly
      wrapperPath: effectivePath,
      isDeclaratorInit,
      isLeakPosition: !isDeclaratorInit && !isExprStmt && !isMemberRecv && !assignmentInitName,
      isMemberRecv,
      assignmentInitName,
    };
  }

  function pushByKey(map, key, value) {
    let list = map.get(key);
    if (!list) map.set(key, list = []);
    list.push(value);
  }

  // shared per-program CENSUS: ONE walk collects this cluster's raw material (reference
  // Identifier paths by spelling - the cheap filters run here, the scope resolution is
  // deferred to `buildProgramIndex` below - plus the `NewExpression`-by-callee-name map)
  // AND every visitor bundle the factory contributes from sibling clusters (the module-field
  // index). visitor keys across contributions are disjoint - the factory owns that invariant.
  // without the sharing, each lazy index re-walked the whole program on its own first query
  // Paths and native scopes belong to the current Program path context. A recrawl can
  // retain every source node while replacing that context and its binding references.
  let programCensusCache = new WeakMap();
  let currentTreeReferences = false;
  function programCensus(programPath) {
    return memoize(programCensusCache, programPath, () => {
      const referenceIdentifiersByName = new Map();
      const newExprByName = new Map();
      const visitors = {
        Identifier(p) {
          // declaration-id slots are NOT references (mirrors babel's `referencePaths`).
          // estree-toolkit also walks identifier-shaped name positions that babel's reference
          // walker skips: object property keys, class method names, import / export specifier
          // ident-slots, member-property names, label-statement labels. without
          // `isNonReferencePosition`, those would slip through as false references against a
          // closure-binding of the same name and force `defaultAliasRefClassifier` to fall
          // through to `'leak'`, disabling the narrow
          if (isBindingDeclarationPath(p)) return;
          if (isNonReferencePosition(p.parent, p.node)) return;
          pushByKey(referenceIdentifiersByName, p.node.name, p);
        },
        // a JSX tag name is a runtime reference too: the element hands the component to a renderer
        // that calls it with props, which is a CALLER the file does not otherwise spell. babel's
        // `referencePaths` carries these, and a census without the visitor answered an EMPTY set -
        // read as "no callers", which is the one wrong answer every consumer here is unsound on
        JSXIdentifier(p) {
          if (!jsxIdentifierReferencesBinding(p.node, p.parent)) return;
          pushByKey(referenceIdentifiersByName, p.node.name, p);
        },
        NewExpression(p) {
          const callee = unwrapRuntimeExpr(p.node.callee);
          if (!callee || callee.type !== 'Identifier') return;
          const effectivePath = peelTransparentExprAncestorPath(p);
          pushByKey(newExprByName, callee.name, classifyNewExprPosition(p, effectivePath));
        },
      };
      const contributions = extraProgramCensusCollectors?.() ?? [];
      for (const contribution of contributions) Object.assign(visitors, contribution.visitors);
      programPath.traverse(visitors);
      const census = { referenceIdentifiersByName, newExprByName };
      for (const contribution of contributions) Object.assign(census, contribution.finish());
      return census;
    });
  }

  // the `Identifier`-by-binding map (used by `collectBindingReferences` for the
  // estree-toolkit fallback and by `closure-analysis` temporal bound classification),
  // derived lazily per spelling from the census. A query for one binding must not resolve
  // every unrelated reference in the file. Spelling only selects candidates: scope resolution
  // still separates namesakes, and declaration identity still joins equivalent binding views.
  // The closure temporal bound requests the full index; it fills only the remaining names.
  // Both views share the Program path lifetime and reset with the source-reference census.
  let programIndexCache = new WeakMap();
  function buildProgramIndex(programPath, wantedName = null) {
    const index = memoize(programIndexCache, programPath, () => {
      const { referenceIdentifiersByName, newExprByName } = programCensus(programPath);
      return {
        identifierByBinding: new Map(),
        bindingByDeclaration: new Map(),
        newExprByName,
        pendingNames: new Map(referenceIdentifiersByName),
      };
    });
    const { pendingNames, bindingByDeclaration } = index;
    for (const [spelling, paths] of wantedName === null ? pendingNames : [[wantedName, pendingNames.get(wantedName)]]) {
      if (!paths) continue;
      const identifierByBinding = new Map();
      // the binding each reference position resolves to, null for one that names no binding
      const bindingAtPosition = new Map();
      for (const p of paths) {
        const binding = getScopeBinding({ scope: p.scope, name: p.node.name, path: p });
        bindingAtPosition.set(nodeSpan(p.node)?.start ?? p.node, binding ?? null);
        if (binding) pushByKey(identifierByBinding, binding, p);
      }
      // ESTree keeps source references under `references`, but misses some TS wrappers.
      // Merge the census additions by source position, keeping the native path where an
      // emitter replaced its parent. A cloned receiver passed to our helper is still the
      // original member read, rather than a new handout to an unknown call. A native reference
      // the census resolves elsewhere stays there: a tracker without a scope for a loop body, a
      // case block or a namespace lists a nested namesake's references under the outer binding
      for (const [binding, indexed] of identifierByBinding) {
        if (currentTreeReferences || !Array.isArray(binding.references)) continue;
        identifierByBinding.set(binding, bindingReferencesOverIndex(binding, indexed, bindingAtPosition));
      }
      // a scope tracker may hand a later lookup another object for the same binding: its declaration and
      // its name identify it, so the references are found through that too - by both, since a pattern, a
      // catch parameter or a parameter list declares several bindings at one node
      for (const [binding, indexed] of identifierByBinding) {
        index.identifierByBinding.set(binding, indexed);
        const declaration = binding.path?.node ?? binding.node;
        const name = indexed[0]?.node.name;
        if (!declaration || !name) continue;
        let byName = bindingByDeclaration.get(declaration);
        if (!byName) bindingByDeclaration.set(declaration, byName = new Map());
        if (!byName.has(name)) byName.set(name, binding);
      }
      pendingNames.delete(spelling);
    }
    return index;
  }

  // Merge the tracker's current references with census-only source positions. A selective
  // scope crawl can add a reference without replacing the Program path or any source node.
  // The native path wins at a shared position; consumers still validate a retained source
  // path's live role and binding before using it as a runtime dependency.
  function bindingReferencesOverIndex(binding, indexed, bindingAtPosition = null) {
    const answers = canonAnswerTable(bindingReferencesOverIndex, [bindingAtPosition]);
    const known = answers?.get(binding);
    if (known) return known;
    const cuts = cycleGuardCuts();
    const declaration = binding.path?.node ?? binding.node;
    const references = new Map();
    for (const ref of binding.references) {
      const key = nodeSpan(ref.node)?.start ?? ref.node;
      const resolved = bindingAtPosition ? bindingAtPosition.get(key)
        : getScopeBinding({ scope: ref.scope, name: ref.node.name, path: ref });
      if (resolved === undefined || (resolved && (resolved.path?.node ?? resolved.node) === declaration)) references.set(key, ref);
    }
    for (const ref of indexed) {
      const key = nodeSpan(ref.node)?.start ?? ref.node;
      if (!references.has(key)) references.set(key, ref);
    }
    const result = references.values().toArray();
    if (cycleGuardCuts() === cuts) answers?.set(binding, result);
    return result;
  }

  // a JSXIdentifier babel's reference walker reports that the tag-name canon does not: babel keeps
  // any non-lowercase JSXIdentifier outside an attribute name / member tail, which admits BOTH
  // halves of a namespaced name - a slot that lowers to a string and names no binding. filtering
  // here is what makes the two legs answer one rule; a set with no JSX in it is handed back as is
  function overReportedJsxReference(path) {
    return path.node?.type === 'JSXIdentifier' && !jsxIdentifierReferencesBinding(path.node, path.parent);
  }

  // collect every reference path of `binding` (excluding the declarator id slot). babel
  // exposes the canonical `binding.referencePaths`; estree-toolkit doesn't - fall back to
  // the shared per-program index. null result signals "couldn't enumerate" - no program path, or a
  // set neither tracker holds whole
  function collectBindingReferences(binding, anchorPath) {
    // A plugin-minted binding can still have an empty or partial reference list before the
    // host rebuilds scope. Its missing source span cannot prove that a carried object is local.
    if (!nodeSpan(binding.path?.node)) return null;
    // an Annex-B hoisted block `function` is reachable outside the block both trackers scope it to,
    // and neither records those uses here - the set they hold is a subset, so the answer is
    // "not enumerable" rather than the shorter list
    if (annexBHoistOutrunsBinding(binding.path)) return null;
    const { referencePaths } = binding;
    if (!currentTreeReferences && Array.isArray(referencePaths)) {
      return referencePaths.some(overReportedJsxReference)
        ? referencePaths.filter(p => !overReportedJsxReference(p)) : referencePaths;
    }
    const program = findProgramPath(anchorPath);
    if (!program) return null;
    const { identifierByBinding, bindingByDeclaration } = buildProgramIndex(program, bindingBoundName(binding));
    const sameDeclaration = bindingByDeclaration.get(binding.path?.node ?? binding.node);
    const indexed = identifierByBinding.get(binding) ?? identifierByBinding.get(sameDeclaration?.get(bindingBoundName(binding))) ?? [];
    return !currentTreeReferences && Array.isArray(binding.references)
      ? bindingReferencesOverIndex(binding, indexed) : indexed;
  }

  // computed member key that's a compile-time constant - a write through it touches a KNOWN
  // field, so field-flow can fold or ignore it. dynamic keys (`o[i]`, `o[f()]`) are unknowable
  function isStaticComputedKey(property) {
    const type = property?.type;
    // ONLY a string / number literal key (`o['f']`, `o[0]`) names a field field-flow can fold or
    // ignore. babel: StringLiteral / NumericLiteral. estree (oxc): a `Literal` whose value is a
    // string or number. BigInt / boolean / null / regex / template keys are treated as DYNAMIC
    // (their fold isn't reliable, so the write stays a leak that bails the narrow) - this also
    // keeps the parsers aligned on the bool case (a bare `type === 'Literal'` check would admit
    // it on oxc, while babel has no BooleanLiteral entry)
    if (type === 'StringLiteral' || type === 'NumericLiteral') return true;
    return type === 'Literal' && (typeof property.value === 'string' || typeof property.value === 'number');
  }

  // `o[k] = v` / `o[k]++` / `delete o[k]` with a dynamic key: an unmonitored write to ANY field
  // (k could equal a tracked field name at runtime) that field-flow can't enumerate - a leak.
  // `parent` is the member node; `refPath.parentPath.parent` is the assignment / update / delete above it
  function isDynamicComputedKeyWrite(parent, refNode, refPath) {
    if (parent?.type !== 'MemberExpression' && parent?.type !== 'OptionalMemberExpression') return false;
    if (parent.object !== refNode || !parent.computed || isStaticComputedKey(parent.property)
      || resolveComputedKeyName(parent.property, refPath?.scope) !== null) return false;
    // a dynamic computed-key member (`c[k]`) writes when it is the target of its host; the host
    // enumeration (assignment / update / delete / destructure slot / for-x head) is the canonical
    // `isMemberWriteHost`. `refPath.parentPath` is the `c[k]` MemberExpression path
    return isMemberWriteHost(refPath?.parentPath);
  }

  // does handing a value to this call at this argument slot EXPOSE it? the single decision both walks
  // ask - the named-holder classifier and the anonymous-object one - so an object written inline at the
  // argument reads exactly like one bound to a name first. Three layers: own-`this` methods need a
  // method-safe slot or a proven read that cannot extract one, the callee must neither write nor
  // hand on that slot, and a callee whose result retains the value must not have that result held
  // (the result aliases the value back out).
  function callArgumentEscapes({ callNode, argNode, argPath, methodInfo = null, valueRead = false }) {
    if (referenceInstallsUnreadBody(callNode, argNode, argPath, null)) return true;
    // Promise resolution reads then synchronously even when the new promise is discarded.
    if (methodInfo && callNode.arguments[0] === argNode
      && (methodInfo.foreignPrototype || methodInfo.getterKeys?.has('then'))
      && resolveKnownStaticEntry(callNode.callee, argPath) === KNOWN_STATIC_METHOD_RETURN_TYPES.Promise.resolve) return true;
    if (methodInfo && !methodSafeCallArgSlot(callNode, argPath)) {
      const read = localCallMemberRead(callNode, argNode, argPath);
      if (!read || methodReadLeaks(read, null, methodInfo, valueRead)) return true;
    }
    if (!isKnownNonMutatingCallSite(callNode, argNode, argPath)) return true;
    return heldResultRetainsArgument(callNode, argNode, argPath);
  }

  // The pattern consuming this particular receiver, including a literal element in a loop head.
  function receiverDestructurePattern(ref) {
    const value = peelTransparentExprAncestorPath(ref);
    const host = value.parentPath;
    if (host?.node.type === 'ArrayExpression') {
      const loop = peelTransparentExprAncestorPath(host).parentPath?.node;
      if (loop?.type === 'ForOfStatement' && unwrapRuntimeExpr(loop.right) === host.node) {
        return loop.left.type === 'VariableDeclaration' ? loop.left.declarations[0].id : loop.left;
      }
    }
    return destructuringPatternOver(host?.node, value.node) ?? wrapperDestructureReadsSlot(host?.node, value.node, value);
  }

  // the PATTERN a destructuring host reads a value through: a declarator's id over its init, an
  // assignment's left over its right. the value is matched as written or through its runtime peel,
  // since one caller climbs a reference to its outermost wrapper and another holds the raw literal
  // under an unpeeled slot. both spellings read the value alike - the slots the pattern names and
  // nothing else - so every classifier asks this one question of both; a declarator-only arm left
  // `({ x } = o)` a leak that killed the holder's field narrow for every read after it
  function destructuringPatternOver(host, valueNode) {
    let pattern = null;
    let slot = null;
    if (host?.type === 'VariableDeclarator') ({ id: pattern, init: slot } = host);
    else if (host?.type === 'AssignmentExpression' && host.operator === '=') ({ left: pattern, right: slot } = host);
    if (!slot || (slot !== valueNode && unwrapRuntimeExpr(slot) !== valueNode)) return null;
    return isDestructurePattern(pattern) ? pattern : null;
  }

  // The nested pattern consuming a literal's slot, or null. Array slots cannot shift through a
  // spread; an object wrapper must have just the one named slot on both sides of the pairing.
  // Return the pattern so method-aware callers also check which of the receiver's methods it binds.
  function wrapperDestructureReadsSlot(parent, refNode, refPath) {
    const array = parent?.type === 'ArrayExpression';
    const property = parent?.type === 'Property' || parent?.type === 'ObjectProperty';
    if (!array && (!property || parent.value !== refNode)) return null;
    const literalPath = array ? refPath?.parentPath : refPath?.parentPath?.parentPath;
    const literal = literalPath?.node;
    const hostPattern = destructuringPatternOver(peelTransparentExprAncestorPath(literalPath)?.parentPath?.node, literal);
    if (!hostPattern) return null;
    let slot;
    if (array) {
      if (hostPattern.type !== 'ArrayPattern' || literal.elements.some(item => item?.type === 'SpreadElement')) return null;
      const index = literal.elements.indexOf(refNode);
      if (index === -1) return null;
      slot = hostPattern.elements[index];
    } else {
      if (literal?.type !== 'ObjectExpression' || literal.properties.length !== 1
        || hostPattern.type !== 'ObjectPattern' || hostPattern.properties.length !== 1) return null;
      const [paired] = hostPattern.properties;
      const key = propertyKeyName(parent);
      if (key === null || key === undefined || propertyKeyName(paired) !== key) return null;
      slot = paired.value;
    }
    if (slot?.type === 'AssignmentPattern') slot = slot.left;
    return isDestructurePattern(slot) ? slot : null;
  }

  // ref classifier used during alias-closure construction. categories:
  //   'trivial' - reference is a member-access receiver (`<name>.X` / `<name>?.X` / `<name>[expr]`)
  //               or any other shape that doesn't escape the binding's value
  //   'alias'   - `const <newName> = <ref>` declarator; closure absorbs `newName` and recurses
  //   'carrier' - a literal slot whose subsequent uses need the field-path closure walk
  //   'leak'    - everything else; opens an unmonitored mutation channel
  // default classifier is used by object-literal and class-instance closures (binding holds an
  // object-shape value). class-binding closure swaps in `classBindingRefClassifier` which also
  // accepts `new ClassName()`, `class Sub extends ClassName`, `x instanceof ClassName` -
  // those uses don't escape the binding's value (the class) for static-state mutation purposes
  function defaultAliasRefClassifier(parent, refNode, refPath) {
    // a dynamic computed-key write is an unenumerable mutation channel - leak before the
    // member-receiver shortcut would otherwise treat it as trivial
    if (isDynamicComputedKeyWrite(parent, refNode, refPath)) return 'leak';
    if (isMemberRefReceiver(parent, refNode)) return 'trivial';
    // type-only positions (`export type { X }` / `export { type X }`, `class implements
    // Foo<X>` heritage) are tsc-elided at runtime - reference doesn't escape the module so
    // closure-narrow stays in scope. shared helper covers both declaration-level and
    // per-specifier `exportKind` and the implements-heritage walk
    if (isTypePositionParent(parent?.type) || refPath && isTSTypeOnlyIdentifierPath(refPath)) return 'trivial';
    // Both forms bind the value to one tracked name. The closure walker also checks the consumer
    // of an assignment's result, with the same method-aware classifier used for direct references.
    if (parent?.type === 'VariableDeclarator' && parent.init === refNode && aliasTargetName(parent)) return 'alias';
    if (parent?.type === 'AssignmentExpression' && parent.right === refNode && aliasTargetName(parent)) return 'alias';
    // a destructure reading off `o` - `const { x } = o` / `const [x] = o`, and the assignment
    // spelling `({ x } = o)` / `([x] = o)` - only reads named / indexed properties off `o`, no
    // mutation channel: equivalent to a bag of `o.x` / `o[N]` member-receiver reads
    if (destructuringPatternOver(parent, refNode)) return 'trivial';
    // ... and the same read one WRAPPER deep (`const [{ x }] = [o]`, `([{ x }] = [o])`): the literal is built only to be
    // destructured, so nothing downstream reaches `o` through it. the matching pattern slot decides:
    // a nested PATTERN reads properties off it like the direct form, including a sole-key object
    // wrapper (`const { w: { x } } = { w: o }`); a bare name would bind the value itself
    if (wrapperDestructureReadsSlot(parent, refNode, refPath)) return 'trivial';
    const disposition = positionDisposition(parent, refNode, refPath?.parentPath);
    if (disposition === POSITION_CONSUMES) return 'trivial';
    if (disposition === POSITION_FORWARDS && parent?.type === 'ThrowStatement') return 'carrier';
    if (parent?.type === 'ReturnStatement' || parent?.type === 'ArrowFunctionExpression' && parent.body === refNode) return 'carrier';
    // a `for...of` head is deliberately NOT in that list: it invokes `o[Symbol.iterator]()`, and an
    // own iterator is free to yield `this`. with no own iterator to invoke the loop throws before it
    // binds anything, so the holder stays local here and the method-aware wrapper draws the line
    if (parent?.type === 'ForOfStatement' && parent.right === refNode) return 'trivial';
    // obj is the target of a WRITE that rebinds the binding, not a leaking read - a constantViolation
    // babel drops from `referencePaths` (the estree-toolkit program-index collects writes, so neutralize
    // to match). covers any AssignmentExpression LHS: direct (`o = v`, `o += v`, `o ||= v`) or
    // destructuring (`({ o } = v)`, `([o] = v)`), operator irrelevant - a compound write still coerces +
    // rebinds. a for-of / for-in head counts ONLY when it destructures (`for ({ o } of v)`); babel keeps
    // a simple head (`for (o of v)`) as a reference, so that path stays a leak
    const writeSlot = patternSlotHost(refNode, refPath);
    if (writeSlot && writeSlot.host.left === writeSlot.node) {
      const hostType = writeSlot.host.type;
      if (hostType === 'AssignmentExpression'
        || (writeSlot.node !== refNode && (hostType === 'ForOfStatement' || hostType === 'ForInStatement'))) {
        return 'trivial';
      }
    }
    // Literal slots carry the value on. The closure walker follows that carrier with the same
    // slot-path analysis as an inline literal, retaining its write and method-extraction gates.
    if (disposition === POSITION_FORWARDS && (parent?.type === 'ArrayExpression'
      || parent?.type === 'ObjectProperty' || parent?.type === 'Property'
      || parent?.type === 'ConditionalExpression' || parent?.type === 'LogicalExpression')) return 'carrier';
    // pass-through to a known-built-in static at a slot it neither writes nor hands on doesn't
    // escape: `JSON.stringify(obj)`, `Object.keys(obj)`, `Object.assign(target, obj)`, `f(...obj)`,
    // `[...obj]`, `{...obj}` - all routed through the helper which unwraps SpreadElement
    // and consults the callee's mutatesArgument / exposesArgument profile
    if (isKnownNonMutatingCallSite(parent, refNode, refPath)) {
      // some of those callees alias the argument through the call RESULT - by returning it
      // (`Object.freeze(o)`) or by boxing it (`Array.of(o)`). a held result re-exposes the object
      // outside the closure's name set (writes and method extraction through it are invisible),
      // so only a discarded call stays trivial
      return heldResultRetainsArgument(parent, refNode, refPath) ? 'leak' : 'trivial';
    }
    return 'leak';
  }

  // container returns that can carry a value the call was handed. a plain `Object` return is never
  // one of them here: the registry's object-typed statics derive their result FROM the argument
  // (`getPrototypeOf`, `getOwnPropertyDescriptor`) rather than boxing it
  const ARGUMENT_HOLDING_RETURN_TYPES = new Set([
    'Array',
    'AsyncIterator',
    'Iterator',
    'Map',
    'Promise',
    'Set',
    'WeakMap',
    'WeakSet',
  ]);

  // a container whose element hint is pinned to primitives holds no reference to the argument -
  // `Object.keys(o)` is string, `Reflect.ownKeys(o)` a string | symbol union. an unconstrained
  // element (`Array.of`, `Promise.resolve`) can hold anything the call was given.
  // an ARGUMENT directive in that slot reads as non-primitive and therefore HOLDS - which is the
  // right answer by construction: the directive exists precisely because the value came from the
  // call. so this predicate needs no directive branch of its own
  function returnMayHoldArgument(hint) {
    if (!ARGUMENT_HOLDING_RETURN_TYPES.has(hint?.type)) return false;
    const inner = hint.element ?? hint.resolved ?? null;
    if (inner === null) return true;
    const members = Array.isArray(inner) ? inner : [inner];
    return members.some(member => !PRIMITIVES.has(member?.type ?? member));
  }

  // known callees whose RESULT re-exposes an argument, DERIVED from the static-return metadata
  // (single source of truth). two shapes, and the argument slots differ: an identity returner hands
  // back arg 0 itself (`Object.freeze(o)`), while a holding container can carry any argument it was
  // given (`Array.of(a, b)`). `Object.assign` / `defineProperty` also carry the `argument` directive but ALSO mutate
  // it, so their target slot is already a mutating-arg leak - only the non-mutating identity
  // returners need the held-result check. `Reflect.setPrototypeOf` returns a boolean, so it carries
  // no `argument` directive and is excluded by construction
  const IDENTITY_RETURNING_STATIC_CALLEES = new Set();
  const ARGUMENT_HOLDING_STATIC_CALLEES = new Set();
  for (const [ctor, methods] of Object.entries(KNOWN_STATIC_METHOD_RETURN_TYPES)) {
    for (const [method, hint] of Object.entries(methods)) {
      if (hint?.type === 'argument' && !hint.mutatesArgument) IDENTITY_RETURNING_STATIC_CALLEES.add(`${ ctor }.${ method }`);
      if (returnMayHoldArgument(hint)) ARGUMENT_HOLDING_STATIC_CALLEES.add(`${ ctor }.${ method }`);
    }
  }
  // does THIS call hand the value back out through its result? the two sets above name the callees
  // that can; this asks whether the argument sits in a slot they carry, and whether the result is
  // held at all - a discarded call re-exposes nothing
  function heldResultRetainsArgument(parent, refNode, refPath) {
    if (parent?.type !== 'CallExpression' && parent?.type !== 'OptionalCallExpression') return false;
    // `refNode` is the walker-peeled OUTERMOST wrapper - the argument node itself
    if (!parent.arguments?.includes(refNode)) return false;
    const pair = resolveStaticCalleePair({ node: parent.callee, ctx: { scope: refPath?.scope, path: refPath } });
    if (!pair) return false;
    const key = `${ pair.constructor }.${ pair.method }`;
    const retains = ARGUMENT_HOLDING_STATIC_CALLEES.has(key)
      || (parent.arguments[0] === refNode && IDENTITY_RETURNING_STATIC_CALLEES.has(key));
    if (!retains) return false;
    const ctx = peelTransparentExprAncestorPath(refPath?.parentPath)?.parentPath?.node;
    if (ctx?.type === 'ExpressionStatement') return false;
    if (ctx?.type === 'UnaryExpression' && ctx.operator === 'void') return false;
    return true;
  }

  // The class binding is still uninitialized during evaluation of its own computed keys.
  function ownComputedClassKeyRead(binding, ref) {
    const read = ref.parentPath;
    const element = read?.parentPath;
    return binding.path?.node?.type === 'ClassDeclaration' && isMemberAccessNode(read?.node) && read.node.object === ref.node
      && element?.node.computed && element.node.key === read.node && element.parentPath?.node === binding.path.node.body;
  }

  function classBindingRefClassifier(parent, refNode, refPath) {
    const base = defaultAliasRefClassifier(parent, refNode, refPath);
    if (base !== 'leak') {
      // An empty prototype still exposes its constructor; a superclass exposes inherited statics.
      const read = localCallMemberRead(parent, refNode, refPath);
      const key = read && memberReadKeyName(read);
      return key === 'prototype' || key === '__proto__' ? 'leak' : base;
    }
    if (parent?.type === 'NewExpression' && parent.callee === refNode) return 'trivial';
    if ((parent?.type === 'ClassDeclaration' || parent?.type === 'ClassExpression')
      && parent.superClass === refNode) return 'trivial';
    if (parent?.type === 'BinaryExpression' && parent.operator === 'instanceof' && parent.right === refNode) return 'trivial';
    return 'leak';
  }

  // is a member access the callee of a DIRECT call (`o.read(...)` / `o.read?.()` / `(o.read as any)()`)?
  // that is the only use of an own-this method read that keeps `this` bound to the receiver: a held
  // read, `.call/.apply/.bind` chains and a sequence-detached callee (`(0, o.read)()`) all rebind.
  // `memberPath` is the member's path; wrappers above it peel like `classifyClosureRef`'s call check
  function memberUseIsDirectCall(memberPath) {
    const outer = peelTransparentExprAncestorPath(memberPath);
    const ctx = outer?.parent ?? outer?.parentPath?.node;
    // A retained source path still names its callee slot after Babel replaces that callee with
    // a dispatcher or its parent with an optional-call guard. Node identity alone would turn
    // the original call into a harmless held read.
    if (ctx?.type === 'TaggedTemplateExpression') return outer.key === 'tag' || unwrapRuntimeExpr(ctx.tag) === memberPath?.node;
    return (ctx?.type === 'CallExpression' || ctx?.type === 'OptionalCallExpression')
      && (outer.key === 'callee' || unwrapRuntimeExpr(ctx.callee) === memberPath?.node);
  }
  // Can this use run a body on the holder? Slot reads and non-coercing observations cannot;
  // calls, iteration and coercion can - save a call to a static the registry marks `inert`.
  // A carrier stays conservative across nested closures.
  function referenceMayInvokeBody(parent, refNode, refPath) {
    if (isMemberRefReceiver(parent, refNode)) return memberUseIsDirectCall(refPath.parentPath);
    if (isTypePositionParent(parent?.type) || isTSTypeOnlyIdentifierPath(refPath)) return false;
    const pattern = destructuringPatternOver(parent, refNode) ?? wrapperDestructureReadsSlot(parent, refNode, refPath);
    if (pattern?.type === 'ObjectPattern') return false;
    if (inertStaticCallArgument(parent, refNode, refPath)) return false;
    return !valueIsDroppedAt(refPath);
  }

  // A named function stored on a literal may mutate the holder through its dynamic receiver.
  function indirectMethodMayUseReceiver(identifier, memberPath) {
    const value = pathOfNode(memberPath, identifier);
    const fn = value && resolveRuntimeExpression(value);
    if (!fn || !t.isFunction(fn.node)) return true;
    if (t.isArrowFunctionExpression(fn.node)) return false;
    return memoize(usesMethodReceiver, fn.node, () => {
      let uses = false;
      walkAstNodes({ root: fn.node, visit(node) {
        uses ||= node.type === 'ThisExpression' || node.type === 'Identifier' && node.name === 'eval';
        return !uses;
      } });
      return uses;
    });
  }

  // does a member READ off the tracked object hand out an own-this method? a resolvable key leaks
  // when it names a method and the read is neither a direct call nor discarded; a dynamic key could
  // name ANY method, so it applies whenever the object has one (or hides one behind an untrackable
  // key). a DISCARDED read (`c[k];` statement / `void c[k]`) cannot hold the function - no rebind
  function methodReadLeaks(memberNode, memberPath, methodInfo, valueRead = false) {
    // A proven installation writes the slot without extracting its previous method.
    if (isMemberWriteHost(memberPath) && scannedMethodInstall(peelTransparentExprAncestorPath(memberPath)?.parentPath)) return false;
    const key = memberReadKeyName(memberNode);
    // a key this module never wrote may still name a body it copied in through a spread. such a body
    // runs with our receiver as `this`, so unlike an own method it is NOT made safe by being called
    // directly - nobody scanned what it does with that receiver
    const foreign = !!methodInfo.unscannableBodies
      && !(key !== null && key !== undefined && methodInfo.declaredKeys?.has(key));
    if (methodInfo.indirectMethods?.size && memberUseIsDirectCall(memberPath)) {
      if (key === null || key === undefined) return true;
      const value = methodInfo.indirectMethods.get(key);
      if (value === null || value && indirectMethodMayUseReceiver(value, memberPath)) return true;
    }
    if (!foreign && (valueRead || !ownThisMethodKeyMatches(methodInfo, key))) return false;
    if (foreign && methodInfo.foreignPrototype) return true;
    if (memberUseIsDirectCall(memberPath)) return foreign;
    const ctx = peelTransparentExprAncestorPath(memberPath)?.parentPath?.node;
    if (ctx?.type === 'ExpressionStatement') return false;
    if (ctx?.type === 'UnaryExpression' && ctx.operator === 'void') return false;
    return true;
  }
  // does this call slot keep the value's methods in place? only a known static's can, and a writing
  // one's never does: it puts the members of its other arguments on the one it writes
  // (`Object.assign` copies a source's methods onto its target, where they run with the target as
  // `this`). what a known static writes or hands on is the mutation gate's question, asked next for
  // every value, methods or not
  function methodSafeCallArgSlot(callNode, argPath) {
    const entry = resolveKnownStaticEntry(callNode.callee, argPath);
    return !!entry && !entry.mutatesArgument;
  }

  // is this reference an argument of a call to a static that runs no code of its arguments? such a
  // call reads keys, flags, the prototype or identity, and never coerces, iterates or calls what it
  // is handed (the registry's `inert`). the reference arrives climbed past its transparent wrappers,
  // so it is the argument node itself
  function inertStaticCallArgument(parent, refNode, refPath) {
    return (parent?.type === 'CallExpression' || parent?.type === 'OptionalCallExpression')
      && parent.arguments.includes(refNode) && resolveKnownStaticEntry(parent.callee, refPath)?.inert === true;
  }

  function invokesOwnIterator(parent, refNode, refPath) {
    if (parent?.type === 'SpreadElement') return refPath?.parentPath?.parent?.type !== 'ObjectExpression';
    return parent?.type === 'ForOfStatement' && parent.right === refNode;
  }

  // `Object.setPrototypeOf` / `Reflect.setPrototypeOf` only - a same-named method on any other object
  // installs nothing. the owner is RESOLVED through the canonical callee resolver, never name-matched:
  // a shadowed `Object` is rejected, while an alias, a proxy-global hop, a selection this build decides
  // and the plugin's own injected static binding (usage-pure may have rewritten the call before a
  // later receiver is typed) all name it: `lone`, the spelling no render takes out of the tree. A
  // selection the build leaves open names no one pair, yet installs through whichever arm runs, and an
  // arm that is no setter installs nothing: the install runs with the call where `every` arm is a
  // setter, only where a setter arm runs where `some` is, and never where none is (null). such a
  // selection is one of setters, spelled in place or held by a name (`(c ? Object.setPrototypeOf :
  // fn)`), or one of their owners the setter is read off (`(c ? Object : shim).setPrototypeOf`, a name
  // holding one included). the setter read off a name the pair cannot follow to its owner installs on
  // `every` run: the pair's alias walk names constructors alone, and `Reflect` is a namespace (`const R
  // = Reflect`). only those spellings reach the value walk - any other call the pair rejects pays a node
  // test. A guard render copies an open setter call into its arms; its source reference still
  // describes an installation while its argument survives in the replacement; the
  // install collector checks that source argument. Shared by the type
  // layer's install channel and the closure classifier,
  // so the two cannot disagree on which call installs a prototype. A local function's live
  // writes through its first parameter may install too, but its second argument proves no family:
  // the body supplies an unknown install, never a family from an unselected native setter
  function protoSetterCalleeArms(calleePath, seen = new Set()) {
    const setter = protoSetterOwner(calleePath);
    if (setter) return setter === 'Reflect' ? 'reflect' : 'lone';
    const callee = peelSkippableWrapperPath(calleePath);
    const { node } = callee;
    const readOffOwners = isMemberAccessNode(node) && !node.computed
      && node.property?.type === 'Identifier' && node.property.name === 'setPrototypeOf';
    if (!readOffOwners && node.type !== 'Identifier' && !getFallbackBranchSlots(node) && !t.isFunction(node)) return null;
    const value = resolveRuntimeExpression(readOffOwners ? callee.get('object') : callee);
    const selection = !!getFallbackBranchSlots(value.node);
    if (!selection && !readOffOwners) {
      if (!t.isFunction(value.node) || value.node.params?.[0]?.type !== 'Identifier') return null;
      return withCanonQuestion(() => {
        if (cycleGuardHas(seen, value.node)) return null;
        const adapter = getDecisionAdapter();
        const answers = canonAnswerTable(protoSetterCalleeArms, [adapter, bindingAdapter]);
        if (answers?.has(value.node)) return answers.get(value.node);
        const cuts = cycleGuardCuts();
        const [parameter] = value.get('params');
        const binding = getScopeBinding({ scope: parameter.scope, name: parameter.node.name, path: parameter });
        const closure = binding && computeAliasClosureFromBinding({
          rootBinding: binding,
          rootName: parameter.node.name,
          anchorPath: value,
        });
        const undefinedShadowed = !!getScopeBinding({ scope: value.scope, name: 'undefined', path: value });
        const nextSeen = new Set(seen).add(value.node);
        const writes = binding && [...closure?.keys() ?? [binding]].some(alias => collectBindingReferences(alias, value)?.some(ref => {
          if (writeNeverRuns({ write: ref, usagePath: ref, adapter })) return false;
          for (let owner = findNearestVarScopeOwner(ref); owner?.node && owner.node !== value.node;
            owner = findNearestVarScopeOwner(owner.parentPath)) {
            const name = owner.node.type === 'FunctionDeclaration' ? owner.node.id?.name : getDeclaratorBindingName(owner);
            const held = name && getScopeBinding({ scope: owner.parentPath.scope, name, path: owner });
            if (held && collectBindingReferences(held, owner)?.length === 0 || valueIsDroppedAt(owner)) return false;
          }
          return installedPrototypeValueAt(ref, path => protoSetterCalleeArms(path, nextSeen), undefinedShadowed);
        }));
        // A local body's live write may install, but its parameter supplies no proven family.
        const answer = writes ? 'unknown' : null;
        if (cuts === cycleGuardCuts()) answers?.set(value.node, answer);
        return answer;
      });
    }
    if (selection) return openArmsPassing(value, readOffOwners ? namesProtoSetterOwner : path => protoSetterCalleeArms(path, seen));
    return namesProtoSetterOwner(value);
  }

  // the lone spelling: the canonical callee pair
  function protoSetterOwner(calleePath) {
    const hop = { node: calleePath.node, ctx: { scope: calleePath.scope, path: calleePath } };
    const pair = resolveStaticCalleePair(hop, { method: 'setPrototypeOf' });
    return pair?.constructor === 'Object' || pair?.constructor === 'Reflect' ? pair.constructor : null;
  }

  // an owner arm, read through the value walk the callee pair reads its callee through (an alias, a
  // selection this build decides) to the global it names - or to this build's own import of the
  // namespace (`_Reflect`), which a rewrite may have put there before the install is read
  function namesProtoSetterOwner(armPath) {
    const name = globalNamedThroughOwnImport(resolveRuntimeExpression(armPath));
    return name === 'Object' ? 'every' : name === 'Reflect' ? 'reflect' : null;
  }

  // which arms of the open selection `path` stands on pass `test`: `every` one, only `some`, or none
  // (null). an arm failing it is read through the value walk - an alias, a selection this build decides,
  // whose arm it never takes passes nothing - and asked of its own arms where it holds an open selection.
  // A local writer's unknown install dominates known setter families; a proven no-op passes nothing.
  // each selection is walked once per question: one reached again inside its own walk passes nothing
  function openArmsPassing(path, test, verdicts = new Map()) {
    const slots = getFallbackBranchSlots(path.node);
    if (!slots) return null;
    if (verdicts.has(path.node)) return verdicts.get(path.node);
    verdicts.set(path.node, null);
    let every = true;
    let some = false;
    let reflect = false;
    for (const slot of slots) {
      const arm = peelSkippableWrapperPath(path.get(slot));
      const value = resolveRuntimeExpression(arm);
      const passed = !getFallbackBranchSlots(value.node) && test(arm);
      const verdict = passed === true || passed === 'lone' ? 'every' : passed || openArmsPassing(value, test, verdicts);
      if (verdict === 'unknown') {
        verdicts.set(path.node, verdict);
        return verdict;
      }
      every &&= verdict === 'every' || verdict === 'reflect';
      reflect ||= verdict === 'reflect';
      some ||= verdict !== null;
    }
    const verdict = every ? reflect ? 'reflect' : 'every' : some ? 'some' : null;
    verdicts.set(path.node, verdict);
    return verdict;
  }

  // does this REFERENCE to the holder INSTALL a body nobody read? two shapes reach that, and the
  // classifier asks about both in one place: a member WRITE - on the holder itself or on the
  // prototype every instance shares - and a call that installs a PROTOTYPE, whose members the holder
  // then inherits. a key the caller reports as DECLARED is exempt on a holder, where those writes
  // feed the field fold the narrow already reads; a prototype has no such fold and passes nothing.
  // Ordinary stores ask whether the value can be called; prototype stores ask whether
  // it can supply members. Arrays and plain objects differ between those questions.
  // READING a member is the other question, and what the holder's own SHAPE says is the third
  function referenceInstallsUnreadBody(parent, refNode, refPath, declaredKeys) {
    if (isMemberRefReceiver(parent, refNode)) {
      const memberPath = refPath?.parentPath;
      if (!isMemberWriteHost(memberPath)) return false;
      const host = peelTransparentExprAncestorPath(memberPath)?.parentPath;
      const key = parent.computed ? resolveComputedKeyName(parent.property, refPath?.scope) : memberReadKeyName(parent);
      if (key !== null && key !== undefined && declaredKeys?.has(key)) return false;
      const stored = host?.node?.type === 'AssignmentExpression' ? unwrapRuntimeExpr(host.node.right) : null;
      return !stored || (key === '__proto__' || key === 'prototype'
        ? prototypeValueMayDispatch(stored, true) : valueMayBeCallable(stored, true));
    }
    // POSITION comes from the canonical detector - it climbs the wrappers and sequences a reference
    // can sit under (`setPrototypeOf((eff(), o), P)`) and covers the `o.__proto__ = P` spelling. the
    // VALUE is this arm's own question: the canon reports the slot, its consumers decide what landed
    // in it. a missing second argument makes the call throw, so nothing is installed
    const undefinedShadowed = !!getScopeBinding({ scope: refPath?.scope, name: 'undefined' });
    const installed = installedPrototypeValueAt(refPath, protoSetterCalleeArms, undefinedShadowed);
    return !!installed && installed !== NO_PROTOTYPE_VALUE
      && prototypeValueMayDispatch(unwrapRuntimeExpr(installed), undefinedShadowed);
  }

  // wrap a base classifier with the own-this method-extraction gate: any channel that can HOLD one
  // of the object's methods rebinds `this` at a later invocation, so the this-field narrow premise
  // breaks and the closure must die. gated channels: a held method read (dotted / static-computed /
  // dynamic), a top-level destructure of a method key or rest, an object-spread copy (`{ ...o }`
  // shares the method bodies with a foreign receiver - array / call spread only ITERATES, which
  // cannot reach named methods), and call / new argument positions a known static cannot vouch for.
  // `valueRead` asks whether the holder SLOT can change, not whether an extracted method
  // can rebind its own `this`. Only method reads are exempt; writes and opaque handouts remain gates.
  // An unread ordinary store returns `unread-body` for the closure to pair with possible calls.
  // `prototypeInfo` (class flavor) gates the `C.prototype` hop the same way: a held
  // `C.prototype.<instanceMethod>` read - or `C.prototype` itself held - hands instance methods out
  function makeMethodAwareRefClassifier(base, { methodInfo, prototypeInfo, valueRead = false }) {
    return function (parent, refNode, refPath) {
      if (isMemberRefReceiver(parent, refNode)) {
        if (methodInfo && methodReadLeaks(parent, refPath?.parentPath, methodInfo, valueRead)) return 'leak';
        // A written body needs its own scan even when it replaces a declared method.
        // Merely storing a possibly callable value does not run it; the closure pairs
        // unread installations with uses that can invoke them across every alias.
        const host = peelTransparentExprAncestorPath(refPath?.parentPath)?.parentPath;
        const declaredKeys = valueRead ? null : methodInfo?.declaredKeys ?? methodInfo?.methodKeys;
        if ((methodInfo?.declaredKeys || valueRead)
          && referenceInstallsUnreadBody(parent, refNode, refPath, declaredKeys)
          && !(valueRead && scannedMethodInstall(host))) {
          const key = parent.computed ? resolveComputedKeyName(parent.property, refPath?.scope) : memberReadKeyName(parent);
          return valueRead && key !== '__proto__' && key !== 'prototype' && base(parent, refNode, refPath) === 'trivial'
            ? 'unread-body' : 'leak';
        }
        if (prototypeInfo && memberReadKeyName(parent) === 'prototype'
          && prototypeReadLeaks(refPath?.parentPath, prototypeInfo)) return 'leak';
      }
      // A safe method read still needs its base classifier's class-prototype boundary.
      if (methodInfo && (parent?.type === 'CallExpression' || parent?.type === 'NewExpression'
        || parent?.type === 'OptionalCallExpression') && parent.arguments?.includes(refNode)) {
        return callArgumentEscapes({
          callNode: parent,
          argNode: refNode,
          argPath: refPath,
          methodInfo,
          valueRead,
        }) ? 'leak' : base(parent, refNode, refPath);
      }
      if (!methodInfo) return base(parent, refNode, refPath);
      const wrappedPattern = wrapperDestructureReadsSlot(parent, refNode, refPath);
      const pattern = wrappedPattern ?? destructuringPatternOver(parent, refNode);
      if (pattern?.type === 'ArrayPattern' && methodInfo.mayIterate) return 'leak';
      if (pattern?.type === 'ObjectPattern' && methodInfo.foreignPrototype
        && pattern.properties.some(prop => prop.type !== 'RestElement'
          && !methodInfo.declaredKeys?.has(propertyKeyName(prop)))) return 'leak';
      if (wrappedPattern) return !valueRead && patternBindsMethodKey(wrappedPattern, methodInfo) ? 'leak' : 'trivial';
      // ToPrimitive can run an inherited getter or method with the holder as its receiver.
      if (methodInfo.foreignPrototype && (parent?.type === 'TemplateLiteral'
        || parent?.computed && (parent.key === refNode || parent.property === refNode)
        || parent?.type === 'BinaryExpression' && !['===', '!==', 'instanceof'].includes(parent.operator)
          && (parent.operator !== 'in' || parent.left === refNode)
        || parent?.type === 'UnaryExpression' && ['+', '-', '~'].includes(parent.operator))) return 'leak';
      // an OBJECT spread copies the holder's own props - methods included - into the new object
      if (parent?.type === 'SpreadElement' && (methodInfo.methodKeys.size || methodInfo.unknownKey)
        && refPath?.parentPath?.parent?.type === 'ObjectExpression') return 'leak';
      // positions that invoke the holder's OWN iterator - an array / call spread, a `for...of` /
      // `for await...of` head - hand nothing out on their own, but a holder that can carry an
      // iterator is free to yield `this` straight to the consumer. `for...in` is NOT one of them:
      // it enumerates keys and never calls into the holder
      if (methodInfo.mayIterate && invokesOwnIterator(parent, refNode, refPath)) return 'leak';
      if (!valueRead && patternBindsMethodKey(pattern, methodInfo)) return 'leak';
      return base(parent, refNode, refPath);
    };
  }
  // `C.prototype` read on a method-bearing class: a member continuation runs the method-read gate
  // against the INSTANCE method set (`C.prototype.read` held -> leak, direct call / discard / other
  // key -> local); a non-member use holds the prototype object itself (`const p = C.prototype` /
  // an argument) - every instance method is then one read away, so leak unless discarded
  function prototypeReadLeaks(protoMemberPath, prototypeInfo) {
    const outer = peelTransparentExprAncestorPath(protoMemberPath);
    const next = outer?.parentPath?.node;
    if (isMemberRefReceiver(next, outer?.node)) {
      // WRITING through the hop (`C.prototype.m = fn`, `delete C.prototype.m`) installs or REPLACES
      // a body on the shared prototype - a declared name is no exemption here, since replacing a
      // scanned body leaves an unscanned one. reading is the other question below
      const host = outer.parentPath;
      if (referenceInstallsUnreadBody(next, outer.node, outer, null)) return true;
      return methodReadLeaks(next, host, prototypeInfo);
    }
    if (!prototypeInfo.methodKeys.size && !prototypeInfo.unknownKey) return false;
    if (next?.type === 'ExpressionStatement') return false;
    if (next?.type === 'UnaryExpression' && next.operator === 'void') return false;
    return true;
  }
  // classifier for a NESTED anon: `fieldPath` is its slot path inside the carrier binding (`[{index}]` array
  // slot / `[{key}]` object field, outermost-first). a read through its OWN slot (`a[i]` / `o.wrap`)
  // stays local when the continuation only reads data fields, by member access or a pattern;
  // a HELD slot read (`sink(a[i])` / `sink(o.wrap)`) aliases it out. a reference that does NOT follow the slot
  // path could still expose the whole carrier - iteration, spread, a destructure, a method call on the
  // binding; a structural read / a DIFFERENT field doesn't reach the anon, so the shared default decides
  function makeNestedAnonAliasRefClassifier(fieldPath, methodInfo, valueRead, anchorPath) {
    // Data steps and shapes stay unchanged during this closure walk; share them across refs.
    let getterStepCache;
    let getterDataCache;
    return function (parent, refNode, refPath) {
      let access = refPath;
      let matched = true;
      for (let index = 0; index < fieldPath.length; index++) {
        const step = fieldPath[index];
        // paren / TS wrappers between steps (`(o.a as any).b` - both parsers; `(o.a).b` - oxc keeps the
        // paren) are runtime-transparent: peel so the interposed cast doesn't drop the slot match and
        // fall a held read through to the default's trivial member-receiver verdict
        const outer = peelTransparentExprAncestorPath(access);
        const member = outer?.parentPath?.node;
        // a COMPUTED read (`a[i]` array slot / `o["wrap"]` / `o[0]` / dynamic `o[k]`) could extract this slot,
        // so it matches conservatively; a DOTTED read matches only its own key, keeping a different field
        // (`o.count`) provably-local
        const stepOk = isMemberRefReceiver(member, outer?.node) && (member.computed
          || (!step.index && member.property?.type === 'Identifier' && member.property.name === step.key));
        if (!stepOk) {
          // A pattern may continue the navigation after any member prefix (`o.a` followed by
          // `{ b: { data } }`), just as it may consume the whole path from the carrier's name.
          const pattern = destructuringPatternOver(member, outer?.node);
          if (pattern) return destructureReachesAnon(pattern, fieldPath.slice(index), valueRead ? null : methodInfo) ? 'leak' : 'trivial';
          matched = false;
          break;
        }
        access = outer.parentPath;
      }
      if (matched) {
        const outer = peelTransparentExprAncestorPath(access);
        const use = outer?.parentPath?.node;
        // the matched slot as the target of a plain `=` (the store that placed the anon there / a later
        // overwrite) doesn't READ the slot - the stored value's own escape is analyzed at its source.
        // compound / logical assigns also produce the slot's value, so they stay on the held-read verdict
        if (use?.type === 'AssignmentExpression' && use.operator === '=' && use.left === outer?.node) return 'trivial';
        const pattern = destructuringPatternOver(use, outer?.node);
        if (pattern) return destructureReachesAnon(pattern, [], valueRead ? null : methodInfo) ? 'leak' : 'trivial';
        if (!isMemberRefReceiver(use, outer?.node)) return 'leak';
        // the continuation member reads a member of the ANON itself: a held own-this method read
        // hands out a this-rebindable function - same gate as the named-object classifier
        if (methodInfo && methodReadLeaks(use, outer.parentPath, methodInfo, valueRead)) return 'leak';
        // a WRITE through the matched slot (`o.a.data = 5` / `o.a.data++` / `delete o.a.data` / a deeper
        // chain ending in a write) mutates the anon from OUTSIDE its this-scan - the zero-external-write
        // premise breaks. Calls end that chain; a proven getter read is an implicit call too.
        let writePath = outer.parentPath;
        while (!isMemberWriteHost(writePath)) {
          const memberOuter = peelTransparentExprAncestorPath(writePath);
          if (!isMemberRefReceiver(memberOuter?.parentPath?.node, memberOuter?.node)) return 'trivial';
          writePath = memberOuter.parentPath;
        }
        // Only written chains need the getter proof. Walk their data slots up to the write;
        // a write to the getter slot itself never crosses its invocation boundary.
        let readPath = outer.parentPath;
        let receiverPath = anchorPath;
        let receiverInfo = methodInfo;
        while (readPath !== writePath) {
          const member = readPath.node;
          const key = member.computed ? resolveComputedKeyName(member.property, readPath.scope) : memberReadKeyName(member);
          if (receiverInfo?.getterKeys?.has(key)) return 'trivial';
          const step = receiverPath && memoize(
            memoize(getterStepCache ??= new WeakMap(), receiverPath.node, () => new Map()),
            key,
            () => {
              const path = walkObjectLiteralPropertyPath(receiverPath, key, getterDataCache ??= new WeakMap());
              return { path, info: path && objectOwnThisMethodInfo(resolveRuntimeExpression(path).node) };
            },
          );
          receiverPath = step?.path;
          receiverInfo = step?.info;
          readPath = peelTransparentExprAncestorPath(readPath).parentPath;
        }
        return 'leak';
      }
      if (isForXStatement(parent) && parent.right === refNode) return 'leak';
      if (parent?.type === 'SpreadElement') return 'leak';
      if (isMemberRefReceiver(parent, refNode) && memberUseIsDirectCall(refPath?.parentPath)) return 'leak';
      // the WHOLE carrier passed to a function (`Object.values(o)` / `Object.assign(t, o)` / `sink(o)`) may
      // hand the nested anon - or its values - out. this overrides the default's non-MUTATING trivials
      // (`Object.values` / `Object.entries` / `Object.assign`-source EXPOSE values without mutating), at the
      // cost of over-bailing a rare non-exposing call (`JSON.stringify(o)`) - the bias-safe direction
      if ((parent?.type === 'CallExpression' || parent?.type === 'NewExpression'
        || parent?.type === 'OptionalCallExpression') && parent.arguments?.includes(refNode)) return 'leak';
      return defaultAliasRefClassifier(parent, refNode, refPath);
    };
  }

  // recognise type-position parent node types where an Identifier child is a TYPE reference
  // (TS or Flow). TS shares a common `TS`-prefix; Flow uses suffix-based naming
  // (`*TypeAnnotation` / `*TypeIdentifier`) plus a small explicit set of declaration sites
  function isTypePositionParent(parentType) {
    if (!parentType || TS_EXPR_WRAPPERS.has(parentType)) return false;
    if (parentType.startsWith('TS')) return true;
    if (parentType.endsWith('TypeAnnotation') || parentType.endsWith('TypeIdentifier')) return true;
    if (parentType.startsWith('Declare')) return true;
    return parentType === 'ClassImplements'
      || parentType === 'InterfaceExtends'
      || parentType === 'TypeAlias'
      || parentType === 'OpaqueType'
      || parentType === 'InterfaceDeclaration'
      || parentType === 'TypeParameterDeclaration'
      || parentType === 'TypeParameterInstantiation';
  }

  // build the alias closure starting from `(rootBinding, rootName)`: every binding reachable
  // via `const alias = <existing-name-in-closure>` chains. returns Map<binding, name> on
  // success or null when a leak is detected (any reference of a closure name that isn't a
  // member-access AND isn't an alias-creation AND isn't a rebinding-to-the-binding-itself -
  // call args, returns, spread, `x[name]`, ... open mutation channels we can't enumerate)
  // OR when any closure name is module-exported (importer can mutate from outside).
  // `classifier` parametrizes what counts as trivial / alias / leak so class binding (relaxed
  // for `new C()` / `extends C` / `instanceof C` / TS types) and object-literal / instance
  // binding (strict) share the same walker.
  // binding identity (not name) is the cycle-guard and merge key: two sibling scopes both
  // declaring `const c = obj` would collide on name but each gets its own binding, so the
  // closure tracks both. shadow-loss avoided
  function computeAliasClosureFromBinding({
    rootBinding,
    rootName,
    additionalRoot = null,
    anchorPath,
    classifier = defaultAliasRefClassifier,
    fieldPath = null,
    methodInfo,
    prototypeMethodInfo = null,
    valueRead = false,
  }) {
    if (!rootBinding) return null;
    // the extraction gate needs the narrow target's own-this method set: the object literal itself
    // when the anchor IS one (named object / nested anon flows), or an explicit `methodInfo` from
    // the class-instance / class-static walkers whose anchor is the instance binding, not the shape
    const ownThisInfo = methodInfo ?? objectOwnThisMethodInfo(unwrapRuntimeExpr(anchorPath?.node));
    if (valueRead && ownThisInfo?.unscannableBodies && !ownThisInfo.declaredKeys) return null;
    // a nested anon (`const a = [{...}]` / `const o = { f: {...} }`) is held by a slot of the binding, so a
    // held read of THAT slot aliases it out even though the binding stays local - swap in the path classifier
    if (fieldPath?.length) classifier = makeNestedAnonAliasRefClassifier(fieldPath, ownThisInfo, valueRead, anchorPath);
    else if (ownThisInfo || prototypeMethodInfo || valueRead) {
      classifier = makeMethodAwareRefClassifier(classifier, { methodInfo: ownThisInfo, prototypeInfo: prototypeMethodInfo, valueRead });
    }
    const root = [rootBinding, rootName];
    const closure = new Map(additionalRoot ? [root, additionalRoot] : [root]);
    const queue = additionalRoot ? closure.keys().toArray() : [rootBinding];
    let unreadBody = false;
    let invokesBody = false;
    while (queue.length) {
      const binding = queue.shift();
      const refs = collectBindingReferences(binding, anchorPath);
      if (!refs) return null;
      for (const ref of refs) {
        // The consumer sees transparent wrappers and sequence tails, never sequence prefixes.
        const refContext = prototypeWriteHostPath(ref);
        const { node: refNode, parent } = refContext;
        const kind = binding === rootBinding && ownComputedClassKeyRead(binding, ref) ? 'trivial' : classifier(parent, refNode, refContext);
        if (kind === 'unread-body') {
          unreadBody = true;
          continue;
        }
        if (valueRead && kind !== 'alias' && (ownThisInfo?.accessors
          || referenceMayInvokeBody(parent, refNode, refContext))) invokesBody = true;
        if (kind === 'trivial') continue;
        if (kind === 'carrier' && anchorPath?.node?.type === 'ObjectExpression' && forwardedObjectClosure) {
          if (fieldPath?.length >= MAX_DEPTH) return null;
          // A cycle or a diamond can revisit one reference under different slot paths. A verdict
          // for one path proves nothing about the other; widening bounds the walk by references
          // instead of enumerating every path through the carrier graph.
          const outermost = forwardingRefs === null;
          forwardingRefs ??= new WeakSet();
          if (forwardingRefs.has(refNode)) return null;
          forwardingRefs.add(refNode);
          try {
            if (!forwardedObjectClosure(anchorPath, refContext, fieldPath, closure, valueRead)) return null;
          } finally {
            if (outermost) forwardingRefs = null;
          }
          continue;
        }
        if (kind === 'alias') {
          if (parent.type === 'AssignmentExpression') {
            const host = peelTransparentExprAncestorPath(refContext.parentPath);
            if (classifier(host?.parent, host?.node, host) !== 'trivial') return null;
          }
          const aliasName = aliasTargetName(parent);
          // 3rd arg is a use-PATH (drives rebuildLaggedScopeBinding / pathContainedBy recovery), not
          // a node: `parent` is `refContext.parent` (a VariableDeclarator NODE) and defeats both
          // recoveries -> over-bail. pass the reference PATH, mirroring the sibling site
          const aliasBinding = getScopeBinding({ scope: refContext.scope, name: aliasName, path: refContext });
          if (!aliasBinding) return null;
          if (closure.has(aliasBinding)) continue;
          closure.set(aliasBinding, aliasName);
          queue.push(aliasBinding);
          continue;
        }
        return null;
      }
    }
    if (unreadBody && invokesBody) return null;
    // any closure binding declared via decl-as-export (`export const X = ...`) or named
    // `export default class X` exposes `X` to importers, who can mutate fields outside our
    // scan window. classifier-level leak detection only catches separate-spec exports
    // (`export { X }`) via the ExportSpecifier reference; declarator-id slots are excluded
    // from `binding.referencePaths`, so this post-build check covers the gap. soundness
    // contract: any export -> bail to no-narrow rather than emit unsound polyfill
    const exported = getExportedNames(findProgramPath(anchorPath));
    if (exported) {
      for (const name of closure.values()) if (exported.has(name)) return null;
    }
    return closure;
  }

  function reset({ currentTreeReferences: current = false } = {}) {
    currentTreeReferences = current;
    localCallMemberReadCache = new WeakMap();
    parameterMemberReadCache = new WeakMap();
    usesMethodReceiver = new WeakMap();
    exportedNamesCache = new WeakMap();
    programCensusCache = new WeakMap();
    programIndexCache = new WeakMap();
  }

  // cluster-private helpers (used only by other cluster functions, not by the factory
  // or other clusters): `getExportedNames` / `isMemberRefReceiver` /
  // `resolveKnownStaticEntry` /
  // `isTypePositionParent`
  return {
    buildProgramIndex,
    visitArgumentWrites,
    receiverDestructurePattern,
    programCensus,
    collectBindingReferences,
    defaultAliasRefClassifier,
    isBindingExportedByName,
    resolveStaticCalleePair,
    resolveKnownStaticEntry,
    protoSetterCalleeArms,
    classBindingName,
    isClassExported,
    isNewOfClass,
    isReceiverNewOfClass,
    objectBindingName,
    isReflectConstructCallee,
    callArgumentEscapes,
    classBindingRefClassifier,
    computeAliasClosureFromBinding,
    memberUseIsDirectCall,
    methodReadLeaks,
    reset,
  };
}
