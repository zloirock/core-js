// usage-global mode dispatcher. given a resolved meta + AST path, decides which
// modules to inject. handles four cases:
//   - skip dispatch (TS type-only / disabled / for-x write target)
//   - `key in obj` (Symbol.X -> static module via symbolKeyToEntry)
//   - regular usage resolution
//   - inherited statics through super, static this or a class identifier
//   - `cond ? Array : Iterator` destructure (per-branch fallback)
// also handles `class extends Array { foo() { this.at(0) } }` shadow check
import {
  claimDeleteOperand,
  isForXWriteTarget,
  isMemberWriteHost,
  isThisReceiver,
  isTSTypeOnlyIdentifierPath,
  nonEmittedExpressionAncestor,
  peelParenAndTSParentPath,
  staticMemberKeyName,
  unwrapRuntimeExpr,
  POSSIBLE_GLOBAL_OBJECTS,
  SKIPPABLE_WRAPPER_TYPES,
} from '../helpers/ast-patterns.js';
import { isKnownGlobalName, symbolKeyToEntry } from '../detect-usage/globals.js';
import { hasOwnStaticDefinition } from '../index.js';

// bail when the usage is syntactically present but carries no runtime read - polyfilling
// would be pure over-injection. covers: plugin's disable marker, TS type-only contexts, a read
// written inside a declaration that never reaches the emit, for-x LHS where the
// MemberExpression targets a local write, not a prototype lookup, and the member a `delete`
// names, which the operator removes without reading - the members below it are read on the way
// and keep their own dispatch. the pure lane asks the same emit question through `claimIsInert`,
// which this mode's dispatch does not pass through
function shouldSkipUsageDispatch(meta, path, isDisabled, adapter) {
  if (isDisabled(path.node)) return true;
  if (path?.parentPath?.node?.type === 'TSTypeQuery') return true;
  if (isTSTypeOnlyIdentifierPath(path)) return true;
  if (nonEmittedExpressionAncestor(path)) return true;
  return meta.kind === 'property' && !!path?.node && (isForXWriteTarget(path, adapter) || claimDeleteOperand(path));
}

// `super.X(...)` / `this.X(...)` in a static method of `extends KnownGlobal { ... }`:
// regular MemberExpression resolution produces `{object: null, placement: 'prototype'}` which
// never matches `Array.from` etc. A class alias may instead carry its local constructor name.
// Retry those unresolved hints with a synthetic static meta against the captured parent class.
// Covers super, static this and stable class identifiers via `isInheritedStaticLookup`.
// the key comes from the META, not re-read off the member: a reachable-union EXTRA
// (`this[k]` with a reassigned `k`) carries its own alternative key, which a node re-read
// would collapse back to the primary and drop the alternative's static injection
function tryResolveSuperStaticMeta({ meta, path, resolveStaticInheritedMember, isInheritedStaticLookup }) {
  if (!resolveStaticInheritedMember || !isInheritedStaticLookup) return null;
  if (meta.kind !== 'property'
    || (meta.object === null ? meta.placement !== 'prototype' : isKnownGlobalName(meta.object))) return null;
  if (path?.node?.type !== 'MemberExpression' && path?.node?.type !== 'OptionalMemberExpression') return null;
  if (!isInheritedStaticLookup(path, meta)) return null;
  return resolveStaticInheritedMember(path, meta.key ?? null);
}

export function createUsageGlobalCallback({
  adapter = null,
  resolveUsage,
  injectModulesForModeEntry,
  staticEntryNeedsReceiver,
  isDisabled,
  resolveStaticInheritedMember,
  isInheritedStaticLookup,
  isInStaticContext,
  isShadowedByClassOwnMember,
  enumerateFallbackBranches,
}) {
  // recognized-but-out-of-layer static (`Symbol.metadata` / `Map.from` at mode=actual) OR an
  // unrecognized property on a known global (`Map.foo`): the bare constructor still needs
  // polyfilling so the read/write target exists at runtime (a polyfilled `Symbol` yields
  // `undefined` for `.metadata` instead of throwing). no-op for non-static / receiver-less metas
  // a hop-member VALUE meta (`globalThis.Reflect` inside `globalThis.Reflect.ownKeys(...)`) is
  // subsumed when the enclosing member READ is the hop global's OWN static: that static's module
  // defines / patches the receiver global itself (directly or through its compat dependency
  // chain), so its injection covers the receiver and the VALUE entry beside it is pure
  // over-injection (`globalThis.Reflect.ownKeys` pulled every es.reflect.* module). the meta
  // keeps firing when:
  //   - the outer key is NOT the global's own static: a generic-hint resolution
  //     (`self.Promise.name` -> es.function.name) or a `.prototype` chain (folded into ONE
  //     prototype-placement meta) carries NO receiver guarantee - this hop meta is its only
  //     carrier, exactly like the bare root's `{global}` meta
  //   - the outer member is a write target: its receiver must exist even when the
  //     target or filter skips the static's feature module
  //   - the outer key is dynamic (any member may be read off the value)
  //   - the key is itself a proxy-global hop (`globalThis.self`): its entry (`web.self`) backs
  //     the hop READ, which no outer member resolution carries
  function subsumedByOuterMemberRead(meta, path) {
    if (meta.kind !== 'property' || meta.placement !== 'static') return false;
    if (!POSSIBLE_GLOBAL_OBJECTS.has(meta.object) || POSSIBLE_GLOBAL_OBJECTS.has(meta.key)) return false;
    const outer = peelParenAndTSParentPath(path, SKIPPABLE_WRAPPER_TYPES);
    const outerNode = outer?.node;
    if (outerNode?.type !== 'MemberExpression' && outerNode?.type !== 'OptionalMemberExpression') return false;
    // the outer member's object slot may hold a this-transparent wrapper over the hop value
    // (`(globalThis.Reflect).ownKeys(...)` - oxc keeps the paren node, babel keeps TS casts):
    // peel it so the identity check recognises the wrapped hop the same as the bare one
    if (unwrapRuntimeExpr(outerNode.object) !== path.node) return false;
    // SE-folding key read (`[(e++, 'ownKeys')]` folds to 'ownKeys'), matching how the inner
    // meta key was resolved - a literal-only read left the SE form permanently un-subsumed;
    // a genuinely dynamic key still yields null and keeps the value meta firing
    const outerKey = staticMemberKeyName(outerNode);
    if (!outerKey || isMemberWriteHost(outer)) return false;
    return hasOwnStaticDefinition(meta.key, outerKey);
  }

  // does anything we just injected guarantee the receiver global EXISTS? Two ways it does not, and
  // they are unrelated:
  // the member is not this object's own static, so what resolved for it targets something else
  // entirely (`Promise.name` -> es.function.name) and nothing creates `Promise`;
  // or the member IS its own static but a PROPOSAL, and a proposal installs itself through the
  // constructor rather than defining it (`Symbol.metadata` reaches `Symbol` to hang itself off).
  // A standard static either exists on target or installs the namespace through its export helper.
  // An explicit exclusion can suppress that installation on a target missing the static.
  function receiverIsUnguaranteed(meta, deps) {
    if (meta.kind !== 'property' || meta.placement !== 'static' || !meta.object) return false;
    return !hasOwnStaticDefinition(meta.object, meta.key) || deps.some(staticEntryNeedsReceiver);
  }

  function injectBaseConstructor(meta, path) {
    if (meta.kind !== 'property' || meta.placement !== 'static' || !meta.object) return;
    // skip call-shape filters: this pass injects the constructor because a static member is read,
    // so the constructor's own arg-count filters must not gate it on the static-method call's args
    const constructorDeps = resolveUsage({ kind: 'global', name: meta.object }, path, { skipFilters: true });
    if (constructorDeps) for (const entry of constructorDeps) injectModulesForModeEntry(entry);
  }

  function dispatch(meta, path) {
    if (shouldSkipUsageDispatch(meta, path, isDisabled, adapter)) return;
    if (subsumedByOuterMemberRead(meta, path)) return;
    if (meta.kind === 'in') {
      // Symbol-sourced LHS (`Symbol.iterator in obj`) routes through the symbol-in entry table
      // for the dedicated polyfill (`is-iterable` etc.); bare-string LHS (`'from' in Array`)
      // falls through to the standard meta resolver which reaches the static polyfill at the
      // resolved receiver (es.array.from). symmetric with usage-pure's handleInExpression which
      // folds the same shape to `true` - in usage-global a side-effect import is enough since
      // post-polyfill the runtime check naturally yields true.
      // gated on the producer's provenance flag: a string spelling (`'Symbol.iterator' in Array`)
      // checks a plain string prop no symbol module defines - injecting it is pure over-injection
      const symbolEntry = meta.symbolSourced ? symbolKeyToEntry(meta.key) : null;
      if (symbolEntry) {
        injectModulesForModeEntry(symbolEntry);
        return;
      }
    }
    const deps = resolveUsage(meta, path);
    if (deps) for (const entry of deps) injectModulesForModeEntry(entry);
    // the static's own modules and the RECEIVER's are two independent obligations - reading
    // `Symbol.metadata` needs `Symbol` to exist whether or not the current layer polyfills the
    // member - and the second is decided by the SOURCE and the narrowest layer, never by how many
    // modules the configured one happened to yield. that count is what made the answer depend on
    // `mode`: `Symbol.metadata` at `full` resolved the member and dropped the `es.symbol.*` that
    // `actual` had injected, so widening the mode NARROWED the set. `injectBaseConstructor` bails
    // on its own for a non-static or receiver-less meta, and a globals-table miss no-ops
    if (!deps || receiverIsUnguaranteed(meta, deps)) injectBaseConstructor(meta, path);
  }
  return (meta, path) => {
    // shadow check for `this.X` - polyfill would bypass the user's own member
    // (`class C extends Array { at() {} foo() { this.at(0) } }`). `isThisReceiver` peels
    // parens / TS wrappers / chain so paren-preserving / TS-cast / non-null-assert variants
    // reach the same detection as bare `this.X`
    if (isShadowedByClassOwnMember && meta.kind === 'property' && meta.key
      && isThisReceiver(path?.node?.object)
      && isShadowedByClassOwnMember(path, meta.key)) return;
    const superMeta = tryResolveSuperStaticMeta({ meta, path, resolveStaticInheritedMember, isInheritedStaticLookup });
    // a STATIC-context inherited lookup whose member is not a static on the super class:
    // `class C extends Array { static foo() { this.at(0) } }` - `at` is instance-only and `this`/
    // `super` resolve to the class, so the instance polyfill is dead; bail. but `super.X()` in an
    // INSTANCE method reads the parent PROTOTYPE, where instance methods are live (`super.includes`
    // -> Array.prototype.includes), so DON'T bail there - fall through to instance dispatch and
    // inject (a static-named member like `super.from` resolves no prototype dep and no-ops anyway).
    // gate on the static context so usage-global injects the live instance-method polyfill
    if (isInheritedStaticLookup && !superMeta && isInheritedStaticLookup(path, meta)
      && (isInStaticContext?.(path) ?? true)) return;
    // ConditionalExpression / LogicalExpression destructure - runtime picks per-call.
    // dispatch each branch's deps independently so all viable polyfills get emitted at file
    // level; user's `cond ? Array : Iterator` for `from` brings in both `es.array.from` and
    // `es.iterator.from`. mirrors the per-branch synth-swap done in usage-pure mode
    if (enumerateFallbackBranches && meta?.fromFallback) {
      const branches = enumerateFallbackBranches(meta, path);
      if (branches?.length) {
        for (const branchMeta of branches) dispatch(branchMeta, path);
        return;
      }
    }
    // INDIRECT branching receiver (const-alias init / bound-callee return): the typeless
    // primary keeps the instance coverage, each resolved branch adds its STATIC deps beside
    // it - the member-form canon (static-only extras next to the typeless primary). when the
    // producer already routed through the union choke (`attachMemberUnionExtras` populated
    // `extraCandidates`, dispatched separately by the emitter) the branch statics are covered
    // there - re-enumerating here double-dispatches the same pairs. this backstop stays for
    // producers the choke cannot serve (IIFE-param destructure hosts and other
    // non-declarator / non-assignment hosts enumerate no union)
    if (enumerateFallbackBranches && meta?.kind === 'property' && meta.object === null
      && !meta.extraCandidates?.length) {
      const branches = enumerateFallbackBranches(meta, path);
      if (branches) for (const branchMeta of branches) {
        if (branchMeta.placement === 'static') dispatch(branchMeta, path);
      }
    }
    // the super-class alias's own reachable union: the visitor dispatched the extras of the meta it
    // built for `super.X` (a receiver it could not name), the inherited meta carries its own
    const candidates = superMeta?.extraCandidates;
    if (candidates) for (const extra of candidates) dispatch(extra, path);
    return dispatch(superMeta ?? meta, path);
  };
}
