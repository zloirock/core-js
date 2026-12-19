import { subsume } from './subsumption.js';
import {
  hasConstructorEntry,
  hasFunctionInstanceDefinition,
  hasInheritedConstructorFamily,
  hasOwnStaticDefinition,
  hasStaticDefinitionKey,
  namespaceEntryCarriesStatic,
} from '../index.js';
import { pureImportSubpath } from './path-normalize.js';
import { isKnownGlobalName, isSourcedSymbolIteratorMeta, NATIVE_STATIC_OWNERS } from '../detect-usage/globals.js';
import { matchSelfDefaultTernarySlot } from '../resolve-node-type/value-ops.js';
import { hasRange, nodeRangeContains } from '../resolve-node-type/base.js';
import {
  CLASS_DATA_FIELD_TYPES,
  classStaticSlotMember,
  callArgumentMayBeObserved,
  inheritedStaticOwner,
  isDeoptedStaticRead,
  isNonEmittedDeclarationNode,
  privateNameSpelling,
  CLASS_FIELD_TYPES,
  FUNCTION_LIKE_NODE_TYPES,
  FUSED_METHOD_TYPES,
  LET_SCOPE_HOST_TYPES,
  patternSlotTarget,
  pathOfNode,
  namedContainerOwner,
  memberChainKeys,
  followConstIdentifierInit,
  POSSIBLE_GLOBAL_OBJECTS,
  SKIPPABLE_WRAPPER_TYPES,
  STATEMENT_HOST_TYPES,
  aliasDeclScope,
  arrayWrapSlotBindsName,
  assignmentAliasHintSoundAtRead,
  bindingDeclaratorNode,
  bindingPolyfillHint,
  collectFileCensus,
  containerSlotWritten,
  findVarOwnerDeclaring,
  findEnclosingFunctionLikePath,
  isPropertyNode,
  cleanDestructureAliasWrites,
  definitionTimeSlotOf,
  conditionalEvaluationEdge,
  isDestructurePattern,
  isGuardedAliasingWrite,
  isMemberAccessNode,
  isThisReceiver,
  isMutatedGlobalSlot,
  isPristineProxyGlobal,
  isReassignedBeyondDeclarator,
  isVarScopeBoundary,
  objectPropertiesForKey,
  objectLiteralPrototypeValue,
  objectLevelPairedProperty,
  pairedArrayWrapInitElement,
  patternLiteralKeyPath,
  peelArrayWrapBindingLayers,
  peelChainAssignmentDeep,
  peelProxyGlobalObject,
  peelIifeReturnTarget,
  propertyKeyName,
  invocationNode,
  isTaggedTemplateTagPosition,
  peelParenAndTSParentPath,
  reachingReassignmentValueNode,
  reassignmentBlocksGlobalResolve,
  unwrapRuntimeExpr,
  unwrapSafeSequenceTail,
  varInitDominatesUsage,
  pureReturnBodyValue,
  pureImportEntryOf,
  testsOriginalStatic,
  testsStaticWriteFlag,
  rootProgramOf,
  singleReturnBodyExpression,
  subtreeContainsNode,
  withCanonicalViolations,
  writesPastCeiling,
} from './ast-patterns.js';
// the proxy-global recogniser lives with the value canon it narrows:
// asking "does this binding hold a proxy global" is asking the canon what the binding holds and
// keeping the proxy names - the copy that used to answer it here resolved fewer init spellings.
// the Symbol.X alias walk below looks its bindings up through that canon's in-flight guard: the
// adapters run it from inside their own `getBinding`
import {
  MAX_KEY_DEPTH,
  globalProxyMemberName,
  capturedRealmConstructor,
  resolveObjectName,
  isKnownStaticGlobal,
  isProxyGlobalIdentifierNode,
  pureEntryTarget,
  moduleDefaultSource,
  servedRead,
  withBindingLookupGuard,
} from '../detect-usage/resolve.js';

// peel parens / TS wrappers AND SequenceExpression tail (`(se(), X)` -> `X` at runtime)
// to a fixpoint; covers mixed-wrapper cases like `((se(), X) as any)`
function unwrapInitForResolution(node) {
  while (node) {
    // ... and the chain-assignment layers (`B = C = Array` writes the value into both names), so a
    // reaching write is judged like the container follow judges its own
    const peeled = unwrapRuntimeExpr(peelChainAssignmentDeep(node));
    if (peeled?.type === 'SequenceExpression') node = peeled.expressions.at(-1);
    else return peeled;
  }
  return node;
}

// const-alias chain: `const g = globalThis` -> recurse into the init. reassigned bindings
// bail (the init-time global identity is no longer guaranteed at the use site). two binding
// shapes flow in: (a) detect-usage adapter pre-unwraps the VariableDeclarator onto
// `binding.node`; (b) babelBindingAdapter (in resolve-node-type) passes the raw babel
// binding where `.node` is the bound Identifier and the declarator lives at `.path.node`.
// branch on `node.type` so a single predicate covers both shapes

// a BRANCHING init (ternary / logical) is value-sound only when every completing path
// yields the built-in. ternary: both branches resolve, or the SELF-DEFAULT shape
// (`X === void 0 ? d : X`, `typeof X === 'undefined' ? d : X` - the shared desugar canon)
// where the resolving branch is the tested reference: the fallback then only runs where
// the built-in is absent. logical: `X || d` / `X ?? d` keep the defaulted direction only
// (the left operand is the built-in); `&&` yields its LEFT operand on the falsy path, so
// only both-resolving operands are sound. either-branch acceptance registered aliases for
// values that are never the built-in and drove unguarded folds masking the native
// TypeError (`fake || globalThis`), plus wrong-value folds through the flat name-keyed
// alias info (`c ? Symbol : shim`)
// recursion depth here is the source's own branch nesting and carries no bound, but it is not the
// gate: a `const { k } = a0 || a1 || ...` init overflows the generic subtree walk (the
// scope-reassignment index in `ast-patterns.js`) first, and both hosts' own traversal gives out
// just past that - bounding this walker alone moves nothing
// `ctx`: the `{ scope, adapter, path }` the shadow questions are asked with - the PATH included,
// so a shadow local to a block the scope owner does not open (a static block's enum) is seen
function branchingInitResolves(node, ctx, resolvesBranch) {
  if (node.type === 'ConditionalExpression') {
    const consequent = resolvesBranch(node.consequent);
    const alternate = resolvesBranch(node.alternate);
    if (consequent && alternate) return true;
    if (!consequent && !alternate) return false;
    const defaultSlot = matchSelfDefaultTernarySlot(node, {
      isLocalUndefinedName: () => !!ctx.adapter?.getBinding?.({ scope: ctx.scope, name: 'undefined', path: ctx.path ?? null }),
    });
    if (!defaultSlot) return false;
    return defaultSlot === 'consequent' ? alternate : consequent;
  }
  if (node.operator === '&&') return resolvesBranch(node.left) && resolvesBranch(node.right);
  return resolvesBranch(node.left);
}

// does this alias-binding init reference the destructured global? the proxy-global predicate resolves the
// proxy-global object case (`= globalThis`, including `_globalThis` via polyfillHint and `const g =
// globalThis` alias chains); the injector's import table resolves the injected-import case an in-place
// rewrite leaves behind (`= _Promise`, or the defaulted `_Symbol === void 0 ? d : _Symbol` whose guard
// ternary is walked). Only validation of an already registered alias admits that substitution;
// registration must prove the realm, since a constructor's properties are not global slots.
// a user binding of the same name resolves to neither - uniqueName keeps injected
// UIDs collision-free
// `ctx` is `{ scope, adapter, injector, path }`: every shadow question below is asked AT the use
// path, never at the scope owner alone - a path-less lookup anchored at the owner missed a shadow
// local to a block the owner does not open (a static block's `enum globalThis`), and the alias
// registered over it
function aliasInitResolvesToGlobal(node, ctx, substituted = false) {
  if (!node) return false;
  const { scope, adapter, injector, path = null } = ctx;
  if (node.type === 'Identifier') {
    if (isProxyGlobalIdentifierNode({ node, scope, adapter, path })) return true;
    // plugin-minted UIDs only: a USER-named body-extract record shares the import table but is
    // scope-bound user code - serving it here would verify an alias shape against a coincident
    // name from another scope
    const imp = injector?.getPureImport?.(node.name);
    return substituted && !!imp && !imp.userNamed;
  }
  if (node.type === 'ConditionalExpression' || node.type === 'LogicalExpression') {
    return branchingInitResolves(node, ctx, branch => aliasInitResolvesToGlobal(branch, ctx, substituted));
  }
  // an array-wrapped alias (`const [{ Map: M }] = [globalThis]`) leaves an ArrayExpression init; an
  // element resolving to a global keeps the guard's established bar (receiver-is-global, key-blind).
  // needed post-consumption: babel's flatten empties the pattern slot before the member visit, so this
  // stale init is the only walkable evidence that the registered alias is THIS binding, not a shadow
  if (node.type === 'ArrayExpression') {
    return node.elements.some(el => el && el.type !== 'SpreadElement' && aliasInitResolvesToGlobal(el, ctx, substituted));
  }
  return false;
}

// the init node the alias judge must resolve for a binding named `boundName`: an array-wrap
// (`const [{ Set: A }, { Map: M }] = [userObj, globalThis]`) binds each ObjectPattern element to
// the init element at the SAME index, so `A` reads `userObj.Set`, NOT the whole array. return that
// POSITIONAL element (`null` on an absent or spread-shifted pairing - bail); a non-array-wrap shape
// returns the init verbatim (`undefined` sentinel means "not an array-wrap, use init as-is").
// deeper array-wrap layers (`[[{ Map: M }]] = [[globalThis]]`) recurse positionally, mirroring the
// receiver resolver's `resolveArrayWrappedProxyGlobalAlias` - the two paths must agree on nesting
function positionalArrayWrapInit(idPattern, init, boundName) {
  if (idPattern?.type !== 'ArrayPattern' || init?.type !== 'ArrayExpression') return undefined;
  const elements = idPattern.elements ?? [];
  for (let i = 0; i < elements.length; i++) {
    const slot = elements[i]?.type === 'AssignmentPattern' ? elements[i].left : elements[i];
    if (slot?.type === 'ObjectPattern' && (slot.properties ?? []).some(prop => {
      const value = prop.value?.type === 'AssignmentPattern' ? prop.value.left : prop.value;
      return value?.type === 'Identifier' && value.name === boundName;
    })) return pairedArrayWrapInitElement(init.elements, i);
    if (slot?.type === 'ArrayPattern' && arrayWrapSlotBindsName(slot, boundName)) {
      // recurse only into the nested wrapper that BINDS the name - a non-binding sibling's
      // "not found" answer is not terminal and must not abort the scan of later elements
      // (aligns with the mirror walk, which scans past non-binding siblings). a binding
      // subtree's answer IS terminal: `undefined` from an unpairable init means
      // found-but-unresolvable, so it bails as `null`
      return positionalArrayWrapInit(slot, pairedArrayWrapInitElement(init.elements, i), boundName) ?? null;
    }
  }
  return null;
}

// an ArrayExpression init can only alias through an ArrayPattern's positional wrap: an
// ObjectPattern (or a plain Identifier binding the whole array) reads NAMED keys off the array -
// always undefined for the ctor-named keys this registry serves (numeric slot keys never register:
// the known-global gate filters them), so the key-blind element scan must not accept it
function arrayInitServesPattern(id, init) {
  return unwrapInitForResolution(init)?.type !== 'ArrayExpression' || id?.type === 'ArrayPattern';
}

// judge ONE declarator (id pattern + init) as the alias source for `boundName`:
//   - an array-wrap judges the POSITIONALLY-paired element, never the whole array - a `.some()`
//     over all elements wrongly confirms a user-object slot (`{ Set: A } = userObj`)
//   - a genuinely NESTED binding of the name rejects: it inherits the flat name-keyed alias
//     registration but reads a different key path off the global (`globalThis.constructor.Map`,
//     not `globalThis.Map`)
//   - an ABSENT name (an SE-key extraction leaves a `_unused` residual whose pattern no longer
//     binds the name) still folds through the init
// shared by the init arm and the duplicate-var split anchor of `isPolyfillAliasBinding`, which
// must apply IDENTICAL pattern rejections (the anchor judging `write.init` wholesale folded a
// mispaired / nested shadow the init arm correctly rejected)
function declaratorInitResolvesForName({ id, init, boundName, ctx }) {
  if (!init) return false;
  const positional = positionalArrayWrapInit(id, init, boundName);
  if (positional !== undefined) return !!positional && aliasInitResolvesToGlobal(positional, ctx, true);
  if (id?.type === 'ObjectPattern' && patternBindsNameNested(id, boundName)) return false;
  return arrayInitServesPattern(id, init) && aliasInitResolvesToGlobal(init, ctx, true);
}

// shared shadow guard for a `registerGlobalAlias` destructure-alias (`info.source === null`): the binding
// must be an un-reassigned VariableDeclarator whose init resolves to the destructured global. used by both
// plugin adapters (babel mutates the init in place, unplugin keeps the source init) so a proxy-global alias
// re-polyfills its member reads regardless of declaration kind - a const-only gate dropped `let` / for-init
// aliases. callers pass their parser-specific binding (`.path.node` declarator + `.constantViolations`).
// an ASSIGNMENT-form alias (`let M; ({ Map: M } = globalThis)`) is accepted only through its REGISTERED
// trusted write (`info.aliasWrite`, recorded when the registration verified cleanliness + unconditional
// placement with the binding alive): the init-less declarator carries the global in that single write,
// so every violation must fall inside its span - any OTHER write makes the value flow-dependent -> native
export function isPolyfillAliasBinding({ info, binding, scope, adapter, injector, boundName = null, path = null }) {
  if (info?.source !== null || binding?.path?.node?.type !== 'VariableDeclarator'
    || writesPastCeiling(binding.constantViolations)) return false;
  const { id, init } = binding.path.node;
  const ctx = { scope, adapter, injector, path };
  // the writes that COUNT: a valueless twin, the declarator's own loop re-init and an identity
  // self-assign (`M = M`) leave the alias holding what its declaration gave it. the callers hand
  // a pared-down binding, so the name rides in beside it
  const violations = cleanDestructureAliasWrites(boundName ? { ...binding, name: boundName } : binding);
  if (init) {
    return !violations.length && declaratorInitResolvesForName({ id, init, boundName, ctx });
  }
  // duplicate-var SPLIT ANCHOR (`var M; var { Map: M } = g;`): the binding hangs off the bare
  // declarator while the value-writing same-name redeclaration carries the global - accept
  // exactly one writing declarator, judged with the SAME pattern rejections as the init arm,
  // with no other real writes
  if (!info.aliasWrite && violations.length === 1) {
    const write = violations[0]?.node ?? violations[0];
    if (write?.type === 'VariableDeclarator') {
      return declaratorInitResolvesForName({ id: write.id, init: write.init, boundName, ctx });
    }
  }
  if (!info.aliasWrite || !violations.length) return false;
  return violations.every(v => {
    const node = v?.node ?? v;
    return node?.start >= info.aliasWrite.start && node?.end <= info.aliasWrite.end;
  });
}

// the read an alias of a REALM makes where its statement captures it: one captured ahead of every write of the
// realm's slot holds the realm (`hintedRealmIsPristine`). a constructor hint is asked with no read - its
// capture order is not modeled
function realmCaptureRead(hint, stmtPath) {
  return POSSIBLE_GLOBAL_OBJECTS.has(hint) && stmtPath?.node ? { node: stmtPath.node, path: stmtPath } : null;
}

// registration-time gate for an ASSIGNMENT-form ctor alias (`let M; ({ Map: M } = globalThis)`): register
// the alias hint ONLY when, with the binding still alive, the write is provably the binding's sole value
// source on every path reaching later reads:
//   - the declarator is init-less (an initialized `var M = x; ({ Map: M } = globalThis)` has a second
//     value source - flow-dependent)
//   - every recorded write falls inside THIS assignment's span (cleanliness)
//   - the host statement's placement is unconditional (a conditional write - `if (c) ({Map:M} = gt)` -
//     leaves the native undefined on the untaken path; narrowing a later member read would un-throw it)
// a rejected registration keeps the destructure swap itself (value-correct in write order) but leaves
// member reads native. the recorded write span is what `isPolyfillAliasBinding` matches violations against
export function maybeRegisterAssignmentAliasWrite({ injector, adapter = null, binding, localName, hint, assignNode, stmtPath }) {
  // the hint asserts "this alias holds the pristine global" - with the hint's own SLOT
  // recorded mutated the capture order decides what the alias holds, which no span model
  // covers but a realm's (`realmCaptureRead`); decline like the binding-less form so reads stay on
  // the live-value channels
  if (isMutatedGlobalSlot(adapter, hint, realmCaptureRead(hint, stmtPath))) return false;
  const bindingNode = binding?.node ?? binding?.path?.node ?? null;
  // the span the alias is VISIBLE in, by the binding's kind like the declaration form: a `var`
  // reaches its whole function, a block-scoped binding its declaring block only - a function-wide
  // span served the registration to a same-named read outside that block, where the binding does
  // not exist and a narrow masks the ReferenceError
  const declarationPath = binding?.path ?? binding?.declarationPath ?? null;
  const scopeSpan = binding?.kind === 'var' || !declarationPath
    ? enclosingFunctionSpan(stmtPath) : enclosingLexicalSpan(declarationPath);
  if (!assignmentAliasWriteTrusted({ binding, assignNode, stmtPath })) {
    // refused flow-trust: register the binding as GUARDED - its member reads get the runtime
    // ctor guard instead of a static narrow (the guard self-corrects on any actual flow).
    // `srcPos` keys the multi-write merge: the LAST write's hint drives the guard
    injector.registerGlobalAlias(localName, hint, { bindingNode, guarded: true, scopeSpan, srcPos: assignNode.start });
    return false;
  }
  // `verified`: the trust predicate examined the binding's COMPLETE original write set - a
  // use-site identity hit may skip the live shape check (any later violation is our own swap).
  // decl-form registrations stay UNVERIFIED: their gate judges placement only, so a same-name
  // redeclaration write must still be caught live
  injector.registerGlobalAlias(localName, hint, {
    bindingNode,
    write: { start: assignNode.start, end: assignNode.end },
    scopeSpan,
    verified: true,
  });
  return true;
}

// SOLE-value-source core of the trust predicate: an init-less declarator whose EVERY write
// falls inside THIS assignment. placement is judged separately - a POSITIONAL order proof
// needs the unconditional-placement check on top (a control-guarded write may never run),
// while a STRUCTURAL branch-after-test proof carries its own execution evidence (reaching
// the branch means the test - and the write inside it - already ran, in any enclosing
// context including a try block). accepts either an adapter-normalized binding (`.node`)
// or a raw scope binding (`.path.node`)
export function soleAliasWrite({ binding, assignNode }) {
  const declarator = binding?.node ?? binding?.path?.node;
  if (declarator?.type !== 'VariableDeclarator' || declarator.init) return false;
  // the COMPLETE write set: a native lookup misses what its tracker never records - a write through a
  // wrapped target (`(M as any) = x`), a cross-block `var` write - and a sole-write verdict over that
  // partial list trusted the alias past a later write (`withCanonicalViolations`)
  const violations = withCanonicalViolations(binding, declarator.id?.type === 'Identifier' ? declarator.id.name : null)
    .constantViolations ?? [];
  // identity first: a SYNTHETIC write (an AST emitter's own memo assign on a re-visit)
  // carries no positions, and the babel violation path IS the assignment node
  if (!violations.length) return false;
  if (violations.every(v => {
    const node = v?.node ?? v;
    return node === assignNode || (node?.start >= assignNode.start && node?.end <= assignNode.end);
  })) return true;
  // writes that AGREE need no sole-write proof: every one of them stores the SAME proxy-global
  // spelling, so the value a read sees is that global whichever write ran. without this arm the
  // verdict flipped MID-FILE - the plugin rewrites one write into its pure spelling, and the next
  // read of the same alias then saw a different write set than the read before it, so two identical
  // source expressions in one file rendered differently
  const aliasName = assignNode.left?.type === 'Identifier' ? assignNode.left.name : null;
  const target = agreedProxyGlobalWrite(assignNode, aliasName);
  return !!target && violations.every(v => {
    const node = v?.node ?? v;
    // the violation is spelled per leg: babel hands the ASSIGNMENT itself, the estree pre-pass hands
    // the assigned IDENTIFIER, and a node carries no parent - the owner is then read off the PATH.
    // asking the node for a parent answered null on that leg, so two agreeing writes read as
    // disagreeing and the alias lost its trust as soon as a second copy of the same source appeared
    const owner = node?.type === 'AssignmentExpression' ? node
      : v?.parentPath?.node?.type === 'AssignmentExpression' ? v.parentPath.node
        : node?.parentPath?.node?.type === 'AssignmentExpression' ? node.parentPath.node : null;
    return agreedProxyGlobalWrite(owner, aliasName) === target;
  });
}

// what the SOURCE spelled into each proxy-global write, keyed by the assignment node: the plugin
// rewrites a write's RHS in place (`g = globalThis` -> `g = _globalThis`), and the agreement test
// below reads the live tree - mid-pass, an already-rewritten write then disagreed with its raw
// twin and the alias lost its trust for every read that followed, so two identical sources in one
// file rendered differently. the census walks the PRISTINE tree, so the record IS the source
// spelling; the rewrite swaps only the RHS child, never the assignment node, so the key survives
const PROXY_WRITE_ORIGINS = new WeakMap();

// census-reducer form, from the shared file-census walk both emitters run before any rewrite
export function proxyWriteOriginsReducer() {
  return {
    types: ['AssignmentExpression'],
    visit(node) {
      if (node.type !== 'AssignmentExpression' || node.operator !== '='
        || node.left?.type !== 'Identifier') return;
      let cur = node.right;
      while (cur?.type === 'AssignmentExpression' && cur.operator === '=') cur = cur.right;
      if (cur?.type === 'Identifier' && POSSIBLE_GLOBAL_OBJECTS.has(cur.name)) {
        PROXY_WRITE_ORIGINS.set(node, cur.name);
      }
    },
    result() { return {}; },
  };
}

// the possible-global NAME an alias write stores WHOLE, through a chain of `=` steps
// (`a = b = globalThis`), or null when the write stores anything else. the agreement test above is a
// NAME comparison on purpose: two writes of the same global are one value, and no order proof is owed
// between them. a PATTERN left stores a property of that global, never the global (`({ Map: M } =
// globalThis)`), so it never agrees - two such writes are two different constructors
// the live tree answers first; a write whose RHS this plugin already re-spelled answers from the
// census record - the mint stores the same global the source did, and without the fallback the
// verdict depended on which statements a pass had already visited
function agreedProxyGlobalWrite(assignNode, name) {
  if (assignNode?.type !== 'AssignmentExpression' || assignNode.operator !== '='
    || assignNode.left?.type !== 'Identifier' || assignNode.left.name !== name) return null;
  let cur = assignNode.right;
  while (cur?.type === 'AssignmentExpression' && cur.operator === '=') cur = cur.right;
  if (cur?.type === 'Identifier' && POSSIBLE_GLOBAL_OBJECTS.has(cur.name)) return cur.name;
  return PROXY_WRITE_ORIGINS.get(assignNode) ?? null;
}

// the full trust predicate behind the checked registration AND the resolver's lazy write
// lookup for POSITIONAL consumers: sole value source + unconditional placement
export function assignmentAliasWriteTrusted({ binding, assignNode, stmtPath, readNode = null }) {
  if (!soleAliasWrite({ binding, assignNode })) return false;
  const declarator = binding?.node ?? binding?.path?.node;
  return unconditionalStatementPlacement(stmtPath, declarator, readNode);
}

// trusted registration for a BINDING-LESS ctor-alias name (`({ Promise } = globalThis)` -
// writing the global itself, no user binding to contradict the hint). the hint asserts "this
// name IS the pristine global"; once the name's own slot is recorded mutated, the assertion
// is false - the name is DEOPTED and its reads stay verbatim, so a pristine hint would
// contradict the emit. ALL binding-less registration sites route through here
export function registerBindinglessCtorAlias({ injector, adapter, localName, hint }) {
  // the assertion is about the HINT - "this name holds the pristine `<hint>`" - so the hint's own
  // slot is what has to be untouched. asking only the LOCAL name covered the shorthand spelling
  // (`({ Promise } = globalThis)`, where the two coincide) and nothing else: under a RENAME
  // (`({ Promise: p } = globalThis)`) `p` names no global slot at all, so a replaced `Promise`
  // registered as pristine and every read of `p` narrowed to the ponyfill
  if (isMutatedGlobalSlot(adapter, hint) || isMutatedGlobalSlot(adapter, localName)) return;
  injector.registerGlobalAlias(localName, hint, { trusted: true });
}

// plan-level trust registration for ctor-alias extractions (`kind: 'global'`): run the checked
// registration once per plan (assignment host -> single trusted write; declaration host -> `var`-
// placement rule; a BINDING-LESS name - `({ Promise } = globalThis)` writing the global itself -
// registers trusted, there is no user binding whose writes could contradict the hint). a REFUSED
// registration only withholds the member-narrow HINT: the value swap itself stays - it is value-
// correct on every path (the polyfill lands exactly when the native write would run), and dropping
// it would strip the polyfill from conditional forms (`while (c) var { Promise } = globalThis`).
// registrations happen HERE (render sites must not re-register - a plain re-register would erase a
// trusted write span); `aliasGated` makes the cached-plan re-entry a no-op
export function registerCtorAliasExtractions({ plan, declarator, scope, adapter, injector, path }) {
  if (!plan || plan.aliasGated) return plan;
  plan.aliasGated = true;
  const isAssignmentHost = declarator?.type !== 'VariableDeclarator';
  for (const node of plan.outerProps) {
    const { extractions } = node;
    if (extractions) for (const e of extractions) {
      if (e.kind !== 'global') continue;
      const binding = adapter.getBinding({ scope, name: e.localName, path });
      if (!binding?.node && !binding?.path) {
        registerBindinglessCtorAlias({ injector, adapter, localName: e.localName, hint: e.hint });
      } else if (isAssignmentHost) {
        maybeRegisterAssignmentAliasWrite({
          injector,
          adapter,
          binding,
          localName: e.localName,
          hint: e.hint,
          assignNode: { start: declarator.id.start, end: declarator.init.end },
          stmtPath: path,
        });
      } else {
        registerDeclAliasIfSound({
          injector,
          adapter,
          kind: binding?.kind,
          localName: e.localName,
          hint: e.hint,
          stmtPath: path,
          bindingNode: binding?.node ?? binding?.path?.node ?? null,
          binding,
        });
      }
    }
  }
  return plan;
}

// enumerate TOP-LEVEL `{ GlobalCtor: local }` pairs of a destructure whose source resolves to a
// proxy global - the registerable ctor-alias surface. nested OBJECT-pattern values and defaults are
// not ctor aliases (their value is not the global member on every path), so they don't register; a
// computed key registers only as a STATIC STRING (`{ ['Map']: M }` - as deterministic as the plain
// form); the array-wrapped form pairs each ObjectPattern element positionally and RECURSES into
// deeper array-wrap layers (`[[{ Map: M }], y] = [[globalThis], 0]`) - the registration walk must
// agree on nesting with the alias judge and the receiver mirror, else a deep alias never gets its
// hint and its static reads stay raw in babel only (unplugin's visitor re-derives them)
function collectCtorAliasPairs({ pattern, init, ctx }) {
  const { adapter } = ctx;
  if (!init || !arrayInitServesPattern(pattern, init)
    || !aliasInitResolvesToGlobal(unwrapInitForResolution(init), ctx)) return [];
  const pairs = [];
  function collectFromObjectPattern(pat) {
    const { properties } = pat;
    if (properties) for (const prop of properties) {
      if (prop.type !== 'Property' && prop.type !== 'ObjectProperty') continue;
      const key = propertyKeyName(prop);
      if (!key) continue;
      if (prop.value?.type === 'Identifier') {
        pairs.push({ localName: prop.value.name, hint: key });
        continue;
      }
      // a PROXY-GLOBAL key names the SAME surface one level down, so a nested pattern under it
      // binds the very globals the flat form would (`{ window: { Array } }` -> the global
      // `Array`); without the descent the leaf keeps its native spelling and loses the polyfill
      if (prop.value?.type === 'ObjectPattern' && POSSIBLE_GLOBAL_OBJECTS.has(key)
        && isPristineProxyGlobal(adapter, key)) collectFromObjectPattern(prop.value);
    }
  }
  if (pattern?.type === 'ObjectPattern') collectFromObjectPattern(pattern);
  else if (pattern?.type === 'ArrayPattern') {
    // POSITIONAL match: an array-wrap binds each ObjectPattern element to the init element at the
    // SAME index, so a `{ Set: A }` element paired with a non-global init element (`[userObj, ...]`)
    // reads `userObj.Set` and must stay native. the top gate's `.some()` passes once ANY element is
    // a global; register a pattern element ONLY when its positional init element resolves to a global
    const initEls = unwrapInitForResolution(init)?.type === 'ArrayExpression'
      ? unwrapInitForResolution(init).elements : null;
    (pattern.elements ?? []).forEach((el, i) => {
      // a slot default (`[{ Set: C } = f]`) unwraps like the alias judge's positional walk:
      // registration fires only off a known-global pair (always defined), so the default is dead
      const slot = patternSlotTarget(el);
      const initEl = initEls && pairedArrayWrapInitElement(initEls, i);
      if (slot?.type === 'ArrayPattern') {
        // deeper layer: recurse with the POSITIONALLY-paired init element (the top gate re-judges
        // it); no sound pairing (spread-shifted / absent / non-array init) registers nothing
        if (initEl) pairs.push(...collectCtorAliasPairs({ pattern: slot, init: initEl, ctx }));
        return;
      }
      if (slot?.type !== 'ObjectPattern') return;
      // no positional init evidence (a non-array / babel-emptied init) keeps the established
      // whole-init bar so a post-consumption confirmation still recognises the alias
      if (!initEls || (initEl && aliasInitResolvesToGlobal(initEl, ctx))) collectFromObjectPattern(slot);
    });
  }
  return pairs;
}

// Collect declaration/assignment hosts in traversal order, keeping their original scope and
// declaration kind. Resolution waits for the injector and mutation enrichment. Babel also uses
// these paths for its pre-detection realm-host rewrites; callers choose whether opt-outs belong.
export function destructureSiteVisitors(sites, isDisabled = null) {
  function collect(path) {
    const { node } = path;
    const declaration = node.type === 'VariableDeclarator';
    const pattern = declaration ? node.id : node.left;
    const init = declaration ? node.init : node.right;
    if (!init || !declaration && node.operator !== '='
      || !isDestructurePattern(pattern) || isDisabled?.(node)) return;
    sites.push({
      pattern,
      init,
      declKind: declaration ? path.parent.kind : undefined,
      assignNode: declaration ? undefined : node,
      scope: path.scope,
      path,
    });
  }
  return { AssignmentExpression: collect, VariableDeclarator: collect };
}

// pre-pass registration of one destructure-of-global site (assignment or declaration form),
// through the SAME trust gates the render-time registration used - but BEFORE any member visit,
// so a use textually earlier than its write (a hoisted-var read, an earlier-defined closure)
// still resolves the alias table instead of silently missing a registration that happens later
// in visit order. `isKnownGlobalName` keeps the table's bar: only known global names register
export function registerAliasPrePassSite({ pattern, init, declKind, assignNode, scope, adapter, injector, path }) {
  for (const { localName, hint } of collectCtorAliasPairs({ pattern, init, ctx: { scope, adapter, injector, path } })) {
    // the NAME domain, not "has a whole-ctor pure entry": statics-only globals (Object / Array /
    // Math) carry no global-kind entry, but their aliases register just the same - without the
    // hint a split-anchor / hoisted-var alias never resolves (pure keeps the static raw,
    // usage-global drops the injection - the unsafe direction)
    if (!isKnownGlobalName(hint)) continue;
    const binding = adapter.getBinding({ scope, name: localName, path });
    if (!binding?.node && !binding?.path) {
      registerBindinglessCtorAlias({ injector, adapter, localName, hint });
    } else if (assignNode) {
      maybeRegisterAssignmentAliasWrite({ injector, adapter, binding, localName, hint, assignNode, stmtPath: path });
    } else {
      registerDeclAliasIfSound({
        injector,
        adapter,
        kind: declKind,
        localName,
        hint,
        stmtPath: path,
        bindingNode: binding?.node ?? binding?.path?.node ?? null,
        binding,
      });
    }
  }
}

// scope-less gate for the alias pre-pass: registration needs a destructure source AND a known
// global key, as collectCtorAliasPairs / registerAliasPrePassSite require. Ordinary data patterns
// need no scoped walk. The shared census sees nested patterns too; the two facts may come from
// unrelated sites, which only over-records candidates and keeps this gate conservative.
// The destructure-source fact also gates collection of Babel's realm-host rewrite paths.
export function ctorAliasShapesReducer() {
  let hasDestructureSource = false;
  let hasGlobalKey = false;
  return {
    types: ['AssignmentExpression', 'VariableDeclarator', 'ObjectPattern'],
    visit(node) {
      if (hasDestructureSource && hasGlobalKey) return;
      const pattern = node.type === 'AssignmentExpression' && node.operator === '=' ? node.left
        : node.type === 'VariableDeclarator' && node.init ? node.id : null;
      if (isDestructurePattern(pattern)) hasDestructureSource = true;
      if (!hasGlobalKey && node.type === 'ObjectPattern') {
        hasGlobalKey = node.properties.some(prop => isKnownGlobalName(propertyKeyName(prop)));
      }
    },
    result() { return { hasDestructureSource, hasCtorAliasShapes: hasDestructureSource && hasGlobalKey }; },
  };
}

export function hasCtorAliasCandidateShapes(programNode) {
  return collectFileCensus(programNode, [ctorAliasShapesReducer()]).hasCtorAliasShapes;
}

// a statement placement that provably executes whenever its enclosing function (or module body) runs:
// plain blocks and statement arms this build always takes pass through to the function/program
// boundary. any other control structure on the way makes execution path-dependent -> false.
// the walk starts at the statement's PARENT (the statement node itself - ExpressionStatement /
// VariableDeclaration - is not judged)
// the statements whose HEAD slot is an expression evaluated whenever the statement runs: the tests,
// the switch discriminant, and the for-of / for-in subject. a climb over expressions can reach one of
// these only from that head - every other slot is a statement, and the climb breaks at its own host.
// a do-while is NOT one: its test runs only after a body that completed normally, and a `for`
// hosts one through its init / test - its update is the conditional slot refused below
const CONTROL_TEST_HOSTS = new Set([
  'IfStatement',
  'WhileStatement',
  'ForStatement',
  'SwitchStatement',
  'ForOfStatement',
  'ForInStatement',
]);

// control statements HOST an unconditional write only through their always-evaluated-on-entry
// slot: the test (discriminant for switch) runs whenever the statement runs - a write there is
// as unconditional as an expression statement's. branches / bodies stay refused (the ancestor
// walk already rejects a host nested under them)
function unconditionalStatementPlacement(stmtPath, withinNode = null, readNode = null, adapter = null) {
  // callers pass paths at different depths (a declarator, the assignment, its statement) -
  // normalize by climbing to the hosting statement first, judging every EDGE on the way: a
  // conditional expression container (`c ? ({ Map: M } = g) : 0`, `c && ({ Map: M } = g)`) or a
  // function boundary (an expression-body arrow `() => ({ Map: M } = g)`) makes the write run on
  // one branch / an unknown call even though the statement placement itself is unconditional.
  // sequence / call-argument / object- and array-literal / await positions evaluate whenever the
  // statement runs, so they pass through; then judge the statement's ancestors.
  // an OPTIONAL chain short-circuits everything right of its `?.` hop: a write sitting in a
  // non-spine slot (call argument / member key) is conditional exactly when an optional hop
  // sits AT or BELOW its host (`host?.doThing(WRITE)`, `a?.[WRITE]`) - a hop RIGHT of the host
  // (`a[WRITE].b?.c`) cuts only after the slot already evaluated, so it passes. the spine head
  // (leftmost object/callee) always evaluates and passes
  let stmt = stmtPath;
  while (stmt && !STATEMENT_HOST_TYPES.has(stmt.node?.type)) {
    const parent = stmt.parentPath;
    const parentType = parent?.node?.type;
    // arriving at a control statement: only its test / discriminant slot can be reached by this
    // climb at all (the climb walks EXPRESSIONS and stops at every expression-hosting statement,
    // so a write in a branch or body has already broken out at its own host), and that slot
    // evaluates whenever the statement does - the statement itself is the host, stop here.
    // the slot is not re-tested against the child: a render REPLACES what stands in it, and the
    // climb from the detached node then ran past the statement, past the program, and answered
    // "conditional" from a walk that had lost its terminator. a slot that runs on SOME evaluations
    // of its statement only - a loop update, a do-while test, a `case` test, a for-x head, a
    // default - is refused first: the statement runs, the write may not - unless the read stands
    // in that same slot, which runs both or neither, as across a function boundary below. a slot a
    // render rebuilt (a helper call around a default) keeps no span, and holds the read by identity
    // A detached write keeps its source range, but the branch now holds its replacement.
    const operand = stmt.removed && !stmt.listKey ? parent?.node?.[stmt.key] : stmt.node;
    if (conditionalEvaluationEdge(parent?.node, operand)) {
      return nodeRangeContains(stmt.node, readNode) || (!hasRange(stmt.node) && subtreeContainsNode(stmt.node, readNode));
    }
    if (CONTROL_TEST_HOSTS.has(parentType)) {
      stmt = parent;
      break;
    }
    // a function boundary makes the write run on an unknown call - UNLESS the read this trust is
    // asked for stands inside that same function: then either both run or neither does, and the
    // edges below have already proven the write unconditional within it. a class FIELD initializer
    // defers the same way (it runs per instantiation), and answers to the same rule
    if (parentType && !STATEMENT_HOST_TYPES.has(parentType)
      && (FUNCTION_LIKE_NODE_TYPES.has(parentType) || CLASS_FIELD_TYPES.has(parentType))) {
      return nodeRangeContains(parent.node, readNode);
    }
    stmt = parent;
  }
  let throughStaticBlock = false;
  for (let child = stmt, cur = stmt?.parentPath; cur; child = cur, cur = cur.parentPath) {
    const type = cur.node?.type;
    // a class STATIC BLOCK owns a var scope but defers nothing: it runs exactly once, when the class
    // definition evaluates - so it is transparent here, and the walk goes on to judge where that
    // definition stands. terminating on it applied the containment test written for FUNCTIONS (which
    // may never be called) and refused every write whose binding is declared outside the class.
    // the class nodes above it open only for a walk that came THROUGH such a block: a field
    // initializer is the deferred sibling - it runs per instantiation, which may never happen
    if (type === 'StaticBlock') {
      throughStaticBlock = true;
      continue;
    }
    if (throughStaticBlock
      && (type === 'ClassBody' || type === 'ClassDeclaration' || type === 'ClassExpression')) continue;
    // terminate on any VAR-SCOPE OWNER (function-likes, TS namespace body, program): a statement
    // placed directly in one executes whenever that unit runs
    if (isVarScopeBoundary(type)) {
      // `withinNode` (the alias declarator) must live in THIS terminator's span - else the
      // statement sits in a nested function relative to the binding and may never execute
      // ... or the READ this trust is asked for stands inside that same unit: then either both run
      // or neither does, and the walk has already proven the write unconditional within it
      return !withinNode || type === 'Program'
        || (withinNode.start >= cur.node.start && withinNode.end <= cur.node.end)
        || (typeof readNode?.start === 'number' && typeof cur.node.start === 'number'
          && readNode.start >= cur.node.start && readNode.end <= cur.node.end);
    }
    // an export wrapper around the hosting statement (`export const r = (_g = g) == null ? ...`)
    // runs exactly when its module body does - transparent for placement, and so is a LABEL: it
    // names the statement it wraps without guarding it
    if (type === 'IfStatement' && adapter?.settledSelection) {
      const decision = adapter.settledSelection(cur.node, { scope: cur.scope, adapter, path: cur });
      if (decision?.fold && cur.node[decision.fold] === child?.node) continue;
    }
    if (type !== 'BlockStatement' && type !== 'LabeledStatement'
      && type !== 'ExportNamedDeclaration' && type !== 'ExportDefaultDeclaration') return false;
  }
  return false;
}

// registration gate for a DECLARATION-form ctor alias: a hoisted `var` alias declared under a
// conditional (`if (c) { var { Map: M } = globalThis }`) binds everywhere but assigns on one path -
// a member narrow through the hint would un-throw the untaken path, so it stays native. `let` /
// `const` are block-scoped (an out-of-block use never resolves the binding), so only `var` pays
// the placement walk
// a TRUSTED write / declaration supports a STATIC narrow only for a use textually AFTER its
// span end: a hoisted-var read or an earlier-defined closure body runs pre-assignment, and a
// static narrow there would un-throw it - those uses stay NATIVE. textually-later uses keep the
// static narrow (the locked decl canon: a later closure hoisted above its own definition and
// called pre-write is the accepted TDZ-class edge). callers without a use position keep the
// registration-only behavior
// span of the function (or program) hosting the registration statement: the name-fallback view
// disambiguates same-name entries positionally - a use belongs to an entry whose hosting scope
// contains it. spans, not scope objects: the fallback runs exactly when the live scope is
// unavailable (babel scope-tracker lag after `replaceWith`)
function enclosingFunctionSpan(stmtPath) {
  for (let cur = stmtPath; cur; cur = cur.parentPath) {
    if (isVarScopeBoundary(cur.node?.type)) {
      return { start: cur.node.start, end: cur.node.end };
    }
  }
  return null;
}

// the LEXICAL hosting span for a block-scoped (`let` / `const`) alias: the nearest block-like
// host, not the enclosing function - a function-wide span would serve the registration to a
// same-named read OUTSIDE the block, where the binding does not exist (a runtime
// ReferenceError a narrow would mask)
function enclosingLexicalSpan(stmtPath) {
  for (let cur = stmtPath?.parentPath; cur; cur = cur.parentPath) {
    // `LET_SCOPE_HOST_TYPES` already carries `TSModuleBlock`: a TS namespace body compiles to an
    // IIFE whose consts are namespace-scoped, so it hosts like a block even though the statement
    // lattice lists it as an ADDITION rather than a runtime block
    if (LET_SCOPE_HOST_TYPES.has(cur.node?.type)) return { start: cur.node.start, end: cur.node.end };
  }
  return null;
}

export function registerDeclAliasIfSound({
  injector,
  adapter = null,
  kind,
  localName,
  hint,
  stmtPath,
  bindingNode = null,
  binding = null,
}) {
  // mutated-slot hint: same decline as the assignment form - see maybeRegisterAssignmentAliasWrite
  if (isMutatedGlobalSlot(adapter, hint, realmCaptureRead(hint, stmtPath))) return false;
  let stmt = stmtPath;
  while (stmt && !STATEMENT_HOST_TYPES.has(stmt.node?.type)) stmt = stmt.parentPath;
  const declSpan = stmt?.node ? { start: stmt.node.start, end: stmt.node.end } : null;
  const scopeSpan = kind === 'var' ? enclosingFunctionSpan(stmtPath) : enclosingLexicalSpan(stmt ?? stmtPath);
  // the scope binding may resolve a use to a DIFFERENT declarator of the same `var` slot than
  // the registering one: a redeclaration merges into ONE runtime binding, but estree block-scopes
  // the inner `var` (registration sees it) while the read resolves the outer - and babel the
  // reverse. key the entry under EVERY same-name `var` declarator of the enclosing var scope
  const extraBindingNodes = [binding?.path?.node ?? binding?.node ?? null];
  // through the CACHED canonical var-scope index (one walk per owner, all names at once) rather
  // than a private full-subtree walk per registration: the private walk was O(owner nodes) on
  // EVERY `{ Global: local }` pair, i.e. O(pairs * scope size) for a file that destructures the
  // global repeatedly - and it also admitted ambient `declare var M`, which tsc elides
  if (kind === 'var') extraBindingNodes.push(...findVarOwnerDeclaring(stmtPath, localName)?.declarators ?? []);
  if (kind === 'var' && !unconditionalStatementPlacement(stmtPath, null, null, adapter)) {
    // refused flow-trust (conditional hoisted `var`): the member reads get the runtime ctor
    // guard. `srcPos` keys the multi-write merge positionally, same as the assignment form -
    // a MIXED decl+assignment dirty binding then deterministically guards on the LAST source
    injector.registerGlobalAlias(localName, hint, {
      bindingNode,
      guarded: true,
      scopeSpan,
      declSpan,
      extraBindingNodes,
      srcPos: declSpan?.start ?? null,
    });
    return false;
  }
  // `verified`: the registration examined the binding's COMPLETE original write set - no real
  // write beyond the registering declaration itself (a same-name redeclaration write / a later
  // assignment refuses). a verified entry may serve the scope-lag NAME fallback: any violation
  // appearing after registration is our own swap, and the declSpan dominance gate still applies
  const violations = binding ? cleanDestructureAliasWrites({ ...binding, name: localName }) : [];
  const verified = violations.every(violation => {
    const node = violation?.node ?? violation;
    return node === bindingNode || (declSpan && node?.start >= declSpan.start && node?.end <= declSpan.end);
  });
  injector.registerGlobalAlias(localName, hint, { bindingNode, declSpan, scopeSpan, verified, extraBindingNodes });
  return true;
}

// does the destructure RHS resolve to the Symbol constructor SPECIFICALLY? `aliasInitResolvesToGlobal`
// pinned to Symbol - accepts a bare `Symbol`, a proxy-global `globalThis.Symbol`, babel's rewritten
// `_Symbol`, and the defaulted-ternary form; rejects any other object
function aliasInitResolvesToSymbol(node, scope, adapter, injector, seen, followDestructured, keyCtx = null) {
  if (!node) return false;
  // a SLOT-mutated `Symbol` is the user's replacement and its keys are not the well-known symbols -
  // the half `resolvesToGlobalSymbol` asks before any name walk, owed by this fork too, with the read
  if (isMutatedGlobalSlot(adapter, 'Symbol', keyCtx?.path && { node, path: keyCtx.path })) return false;
  if (node.type === 'ConditionalExpression' || node.type === 'LogicalExpression') {
    return branchingInitResolves(
      node,
      { scope, adapter, path: keyCtx?.path ?? null },
      branch => aliasInitResolvesToSymbol(branch, scope, adapter, injector, seen, followDestructured, keyCtx),
    );
  }
  const peeled = peelProxyGlobalObject(node, adapter.isMutatedStaticSlot ?? adapter.isMutatedStatic);
  if (peeled?.type === 'Identifier') {
    // a bare `Symbol` counts only while unshadowed - a user binding (`const Symbol = Array`)
    // redirects the read to the user object, and folding its keys as well-known symbols
    // would substitute the wrong VALUE
    if (peeled.name === 'Symbol') return !adapter?.hasBinding?.({ scope, name: 'Symbol', path: keyCtx?.path ?? null, read: peeled });
    // plugin-minted imports only (`_Symbol` after an in-place rewrite): a USER-named
    // body-extract record carries its binding NAME as the fallback hint, so a user binding
    // that happens to be NAMED `Symbol` (`const { iterator: Symbol } = ...`) would masquerade
    // as the constructor and fold keys off the VALUE it actually holds
    const imp = injector?.getPureImport?.(peeled.name);
    if (imp && !imp.userNamed && imp.hint === 'Symbol') return true;
    // an intermediate user alias of the constructor (`const S = Symbol`, `= globalThis.self.Symbol`,
    // or a destructured `const { self: { Symbol: S } } = globalThis`) - babel's member-injection
    // resolves such chains in place and folds the well-known-symbol read, so the mutation-free estree
    // side must follow the same chain to keep the fold decision identical
    return userAliasBindingResolvesToSymbol(peeled, scope, adapter, injector, seen, followDestructured, keyCtx);
  }
  return globalProxyMemberName({ node: peeled, scope, adapter, path: null }) === 'Symbol';
}

// re-anchor a key ctx at the binding's declarator: an alias hop READS its source there, so
// the flow gates riding ctx.path (hint span-dominance, key dominance / reaching-value) must
// judge that position, not the outer use the ctx was built at
function hopAnchoredCtx(keyCtx, binding) {
  return keyCtx && binding.path ? { ...keyCtx, path: binding.path } : keyCtx;
}

// follow a user alias binding to Symbol and re-resolve through this same conservative predicate.
// two binding shapes: a SIMPLE alias (`const S = Symbol` / `= globalThis.self.Symbol`) recurses on
// its init; a DESTRUCTURED alias (`const { self: { Symbol: S } } = globalThis`) resolves the pattern's
// literal key-path off the proxy-global init. re-resolving preserves the shadow guard (`const S = Array`
// lands on Array -> stays native). cycle-guarded by declaration node (const-alias cycles) and by the
// in-flight lookup guard, reassignment bails.
// `followDestructured` gates the destructured shape: babel's member-injection resolves a destructured
// constructor alias ONLY when the CONSUMING destructure is defaulted (the default drives an in-place
// inline); a non-defaulted consumer leaves it native, so the estree side follows only under the same
// condition (a simple const-alias, which babel's hint propagation crosses regardless, is unconditional)
function userAliasBindingResolvesToSymbol(node, scope, adapter, injector, seen, followDestructured, keyCtx = null) {
  // the adapters run this walk from inside their own `getBinding`, so a self-referential init
  // (`const { at } = at`) re-enters it through this lookup before `seen` is ever consulted
  const binding = withBindingLookupGuard(scope, node.name, () => adapter?.getBinding?.({
    scope,
    name: node.name,
    path: keyCtx?.path ?? null,
    read: node,
  }));
  // an assignment-form ctor alias (`let S; ({ Symbol: S } = globalThis)`) carries an init-less
  // declarator, but the adapter's hint machinery already verified its write shape AND that the
  // write span dominates the read anchored at `keyCtx.path` - the surfaced hint IS the
  // resolution. babel reaches the same fold through its in-place inline of the defaulted
  // consumer, a rewrite the unplugin emitter never performs, so this walker must accept the hint
  // or the two emitters desync on every assignment-form host
  if (binding?.polyfillHint === 'Symbol') return true;
  const declarator = bindingDeclaratorNode(binding);
  if (declarator?.type !== 'VariableDeclarator' || !declarator.init) return false;
  const declNode = binding.node ?? declarator;
  if (seen?.has(declNode) || reassignmentBlocksGlobalResolve({ binding, adapter, path: null })) return false;
  const next = new Set(seen).add(declNode);
  const nextScope = aliasDeclScope(binding, scope);
  const hopCtx = hopAnchoredCtx(keyCtx, binding);
  if (declarator.id?.type === 'Identifier') {
    return aliasInitResolvesToSymbol(declarator.init, nextScope, adapter, injector, next, followDestructured, hopCtx);
  }
  if (!followDestructured && !keyCtx) return false;
  // peel array-wrap layers positionally (`const [{ Symbol: S }] = [globalThis]`) to the inner
  // ObjectPattern + init element (shared with resolveDestructuredGlobalName; spread-shifted
  // pairing bails inside the peel) before resolving the key-path off the proxy-global
  const peeled = peelArrayWrapBindingLayers(declarator.id, declarator.init, node.name);
  if (!peeled) return false;
  // a LITERAL-key hop honors `followDestructured` (babel inlines it only for a defaulted
  // consumer); a CONSTANT-RESOLVED computed hop collapses to a simple alias on babel
  // (`{ [k]: S }` -> `S = _Symbol`), whose hint propagation crosses UNCONDITIONALLY - the
  // estree side follows it likewise or the non-defaulted consumer desyncs
  const literalPath = patternLiteralKeyPath(peeled.id, node.name);
  if (literalPath) {
    return followDestructured && destructuredGlobalKeyPathNamesSymbol({
      init: peeled.init,
      keyPath: literalPath,
      scope: nextScope,
      adapter,
      seen: next,
      path: hopCtx?.path ?? null,
    });
  }
  if (!keyCtx) return false;
  // the computed key EVALUATES at the alias declarator, not at the eventual use: anchor the
  // key canon's dominance / reaching-value analysis there via `usageNode`, or a key reassigned
  // AFTER the capture would resolve to the post-capture value - a wrong-value fold
  return destructuredGlobalKeyPathNamesSymbol({
    init: peeled.init,
    keyPath: patternLiteralKeyPath(
      peeled.id,
      node.name,
      { resolveKey: keyCtx.resolveKey, scope: nextScope, adapter, path: binding.path ?? keyCtx.path ?? null, usageNode: declarator },
    ),
    scope: nextScope,
    adapter,
    seen: next,
    path: hopCtx?.path ?? null,
  });
}

// resolve a destructure key-path (`['self','Symbol']`) off a proxy-global init to the Symbol leaf,
// mirroring globalProxyMemberName's chain walk: the root must be a proxy-global, every intermediate
// hop must stay on the proxy-global surface (and be un-mutated), the leaf must name Symbol - un-mutated
// where the capture of `init` at `path` reads it
function destructuredGlobalKeyPathNamesSymbol({ init, keyPath, scope, adapter, seen, path = null }) {
  const leaf = destructuredGlobalKeyPathLeaf(init, keyPath, scope, adapter, seen);
  return leaf === 'Symbol' && !isMutatedGlobalSlot(adapter, leaf, path && { node: init, path });
}

// resolve a destructure key-path off a proxy-global init to its LEAF name, mirroring
// globalProxyMemberName's chain walk: the root must resolve to a proxy global and every
// intermediate hop must stay on the pristine proxy-global surface. the LEAF's own semantics
// (Symbol ctor / proxy-global re-entry / anything else) are the caller's judgment
function destructuredGlobalKeyPathLeaf(init, keyPath, scope, adapter, seen) {
  // thread the caller's cycle guard: a cyclic destructure chain (`{ x: a } = b; { y: b } = a`)
  // re-enters this walk through the init's own proxy-root resolution
  if (!keyPath?.length) return null;
  if (!isProxyGlobalIdentifierNode({ node: peelProxyGlobalObject(
    init,
    adapter.isMutatedStaticSlot ?? adapter.isMutatedStatic,
  ), scope, adapter, path: null, seen })) return null;
  for (let i = 0; i < keyPath.length - 1; i++) {
    if (!isPristineProxyGlobal(adapter, keyPath[i])) return null;
  }
  return keyPath.at(-1);
}

// shadow guard for a body-extract Symbol.X destructure alias (`const { iterator } = Symbol`). the
// injector's binding-info is name-keyed (flat), so a NESTED same-name binding queries the outer
// alias's registered source; confirming THIS binding is an un-reassigned ObjectPattern destructure
// whose RHS resolves to Symbol rejects a shadow off another object (`= { iterator: 5 }` / `= Array`)
// does `pattern` bind `name` as a DIRECT top-level `{ key: name }` / shorthand value? a nested
// binding (`{ constructor: { iterator } }`) reads `<init>.constructor.iterator`, NOT the top-level
// well-known key `<init>.iterator`, so the flat name-keyed symbol fold would substitute the wrong
// value (`Symbol.constructor.iterator === undefined`). peels an `= default` wrapper on the value slot.
// an EMPTY ObjectPattern is a babel post-fold artifact: babel rewrites a valid top-level symbol
// destructure in-place (emptying its properties) BEFORE the use is judged, while it never folds a
// NESTED shadow (that pattern stays pristine + non-empty), so empty <=> a consumed top-level alias
function patternBindsNameAtTopLevel(pattern, name) {
  if (pattern?.type !== 'ObjectPattern' || !name) return false;
  const props = pattern.properties ?? [];
  if (!props.length) return true;
  return props.some(prop => {
    if (prop.type !== 'Property' && prop.type !== 'ObjectProperty') return false;
    const value = prop.value?.type === 'AssignmentPattern' ? prop.value.left : prop.value;
    return value?.type === 'Identifier' && value.name === name;
  });
}

// does `pattern` bind `name` BELOW its top level (`{ constructor: { iterator } }` /
// `{ a: [Map] }`)? a top-level value (`{ Map }`) and an ABSENT name (an extracted / residual
// slot) both return false - only a genuinely nested binding, which reads a different key path
// off the init, must be barred from inheriting the flat name-keyed alias fold
function patternBindsNameNested(pattern, name) {
  if (!name) return false;
  function walk(node, depth) {
    if (node?.type === 'ObjectPattern') {
      return (node.properties ?? []).some(prop => {
        if (prop.type === 'RestElement') return walk(prop.argument, depth + 1);
        if (prop.type !== 'Property' && prop.type !== 'ObjectProperty') return false;
        const value = prop.value?.type === 'AssignmentPattern' ? prop.value.left : prop.value;
        return value?.type === 'Identifier' ? depth > 0 && value.name === name : walk(value, depth + 1);
      });
    }
    if (node?.type === 'ArrayPattern') {
      return (node.elements ?? []).some(el => {
        const slot = patternSlotTarget(el);
        if (slot?.type === 'RestElement') return walk(slot.argument, depth + 1);
        return slot?.type === 'Identifier' ? depth > 0 && slot.name === name : walk(slot, depth + 1);
      });
    }
    return false;
  }
  return walk(pattern, 0);
}

export function isSymbolDestructureAliasBinding({
  info,
  binding,
  scope,
  adapter,
  injector,
  boundName: passedName = null,
  keyCtx = null,
}) {
  // a synthetic var-hoist binding (estree nested-block `var`) carries `.node` without `.path`
  const declarator = binding?.path?.node ?? binding?.node;
  if (!info?.source || declarator?.type !== 'VariableDeclarator') return false;
  // the flat name-keyed info can belong to an OUTER same-name alias, so THIS binding's
  // write must be judged here: a conditionally-executed write (hoisted `var` in a branch,
  // guarded assignment) reads undefined on the untaken path - the registration refusal
  // poisoned ITS entry, but the positional name view still surfaces the outer one
  if (isGuardedAliasingWrite(binding)) return false;
  // the real writes through the shared canon: a for-init-hosted alias otherwise never judges clean
  // while the block-hosted twin does (emitter desync), and a re-spelled filter here would count the
  // records that are not writes - the loop-reinit declarator-self and an identity self-assign
  const writes = cleanDestructureAliasWrites(binding);
  // babel exposes the bound identifier at `binding.identifier`; estree-toolkit at `binding.name`;
  // a synthetic var-hoist binding carries neither, so the caller passes the name explicitly
  const boundName = passedName ?? binding.identifier?.name ?? binding.name
    ?? (binding.node?.type === 'Identifier' ? binding.node.name : null);
  // declarator form: `const { X } = Symbol` - no real write beyond the declaration itself. the
  // bound name must be a DIRECT top-level value of the pattern (a nested shadow reads a different
  // key path off the init and must not inherit the flat well-known-symbol fold)
  if (declarator.id?.type === 'ObjectPattern') {
    const followCtx = hopAnchoredCtx(keyCtx, binding);
    return !writes.length && patternBindsNameAtTopLevel(declarator.id, boundName)
      && aliasInitResolvesToSymbol(
        declarator.init,
        scope,
        adapter,
        injector,
        undefined,
        topLevelPropertyDefaulted(declarator.id, boundName),
        followCtx,
      );
  }
  // babel INLINES a DEFAULTED symbol destructure (`const { iterator = fb } = Symbol`) to a plain
  // `const iterator = _Symbol$iterator === void 0 ? fb : _Symbol$iterator` guard-ternary BEFORE this
  // judge runs, so the ObjectPattern arm never sees it. the guarded value is the SPECIFIC well-known
  // symbol import (not the Symbol ctor), so resolve the self-default guard down to that import and
  // confirm its module is the source the registration already recorded - else the use stays native
  // (missed polyfill on ie:11) while the mutation-free estree side folds
  if (declarator.id?.type === 'Identifier' && declarator.id.name === boundName && declarator.init && !writes.length) {
    const guardSlot = declarator.init.type === 'ConditionalExpression'
      ? matchSelfDefaultTernarySlot(declarator.init, { isLocalUndefinedName: () => !!adapter?.getBinding?.({ scope, name: 'undefined' }) })
      : null;
    const guarded = guardSlot === 'consequent' ? declarator.init.alternate
      : guardSlot === 'alternate' ? declarator.init.consequent : declarator.init;
    return guarded?.type === 'Identifier' && injector?.getPureImport?.(guarded.name)?.source === info.source;
  }
  // assignment form: `var X; ({ iterator: X } = Symbol)` - a bare declarator whose ONLY real
  // write is the aliasing destructure; resolving the write's RHS keeps the two parsers'
  // fold decisions identical (babel otherwise folds via its in-place polyfillHint while the
  // mutation-free estree side stayed native)
  if (declarator.init || writes.length !== 1) return false;
  const assign = assignmentAliasWriteAssign(writes[0], boundName);
  // an assignment-destructure alias follows the chain UNCONDITIONALLY: babel's hint propagation
  // folds a well-known-symbol read off an assignment-destructured constructor regardless of a slot
  // default, unlike a const-destructure (which babel resolves only when defaulted-inlined - the
  // declarator arm above gates on that). matching babel keeps the two emitters' fold decisions identical
  return !!assign && aliasInitResolvesToSymbol(assign.right, scope, adapter, injector, undefined, true, keyCtx);
}

// does `pattern` bind `name` at its top level through an `= default` wrapper (`{ key: name = d }`)?
// gates the destructured-alias chain-follow: babel resolves a destructured constructor alias only
// when the CONSUMING slot is defaulted (see userAliasBindingResolvesToSymbol)
function topLevelPropertyDefaulted(pattern, name) {
  if (pattern?.type !== 'ObjectPattern') return false;
  return (pattern.properties ?? []).some(prop => (prop.type === 'Property' || prop.type === 'ObjectProperty')
    && prop.value?.type === 'AssignmentPattern' && prop.value.left?.type === 'Identifier' && prop.value.left.name === name);
}

// the aliasing-destructure WRITE assignment from either parser's violation shape: babel records the
// AssignmentExpression itself, estree records the bound identifier inside the LHS pattern - climb to
// the assignment. anything but a plain `=` into an object pattern (a for-x head rebind, a nested array
// wrap) stays null. `boundName` must be a DIRECT top-level value of the LHS pattern - a nested binding
// reads a different key path off the RHS, so inheriting the flat well-known-symbol fold would substitute
// a wrong value. caller reads `.right` (the RHS to resolve) and `.left` (defaulted-slot gate)
function assignmentAliasWriteAssign(violation, boundName) {
  function assignIfTopLevel(assign) {
    return assign.operator === '=' && assign.left?.type === 'ObjectPattern'
      && patternBindsNameAtTopLevel(assign.left, boundName) ? assign : null;
  }
  const node = violation?.node ?? violation;
  if (node?.type === 'AssignmentExpression') return assignIfTopLevel(node);
  if (node?.type !== 'Identifier') return null;
  // climb through the pattern layers estree records around the bound identifier; an
  // AssignmentPattern is the `= default` wrapper on a defaulted slot (`{ iterator: X = fb } = S`)
  // and must be crossed too, else the defaulted assignment-alias never reaches the assignment
  for (let p = violation?.parentPath; p; p = p.parentPath) {
    const type = p.node?.type;
    if (type === 'AssignmentExpression') return assignIfTopLevel(p.node);
    if (type !== 'Property' && type !== 'ObjectProperty' && type !== 'ObjectPattern' && type !== 'AssignmentPattern') return null;
  }
  return null;
}

// strict: IIFE caller-arg overrides wrapper-default ONLY when it is a bare Identifier the
// static layer can actually CLASSIFY - a known proxy global, a constructor-shaped
// (capitalised) name, or a binding that follows to a known realm or constructor,
// including its own pure import. An UNRESOLVABLE arg
// (lowercase unbound name, local non-global binding) must NOT preempt: the wrapper default
// owns the undefined-arg path, so keeping IT as the synth target leaves the live arg native
// (caller value wins) while the no-arg / undefined-arg call still gets the polyfill -
// preempting with an unresolvable arg dropped the usage entirely.
// the GLOBAL `undefined` arg is special: it makes the runtime apply the parameter default, so
// it is NOT a classifiable receiver. but `undefined` is shadowable - a local binding named
// `undefined` is a real value, so the call-arg DOES override the default in that case. consult
// `adapter.hasBinding` (when scope/adapter are available) to tell global from shadowed; without
// them, treat `undefined` as the global sentinel. `void x` is a UnaryExpression and is
// rejected by the Identifier gate above
export function isClassifiableReceiverArg(node, scope, adapter, path = null) {
  if (node?.type !== 'Identifier') return false;
  if (node.name === 'undefined') {
    if (!scope || !adapter) return false;
    return adapter.hasBinding({ scope, name: 'undefined', path, read: node });
  }
  if (POSSIBLE_GLOBAL_OBJECTS.has(node.name)) return true;
  // ... and a capitalised name is classifiable as a BINDING the class walk reads; unbound, it reads a
  // realm slot, which only a known built-in proves present - a user global may hold `undefined`
  if (node.name[0] >= 'A' && node.name[0] <= 'Z') {
    return !scope || !adapter || adapter.hasBinding({ scope, name: node.name, path, read: node })
      || isKnownStaticGlobal(node.name, adapter);
  }
  if (!scope || !adapter) return false;
  const held = resolveObjectName({ objectNode: node, scope, adapter, path });
  return !!held && (POSSIBLE_GLOBAL_OBJECTS.has(held) || isKnownStaticGlobal(held, adapter));
}

// a fallback-destructure receiver (IIFE call-arg / wrapper RHS) usable in place of the param default:
// a classifiable single receiver OR a CONDITIONAL / LOGICAL whose branches are enumerated per-branch
// downstream (`(({from}=Object) => ...)(c ? Array : Map)`). a non-receiver arg (notably the global
// `undefined`, where the runtime applies the default) is not usable and keeps the default. shared by
// every meta / synth receiver-choice so the call-arg-wins rule never drifts between sites
export function isUsableFallbackReceiverArg(node, scope, adapter, path = null) {
  // peel a safe SE tail so an SE-prefixed arg (`(eff(), c ? Set : Iterator)`) classifies by its
  // receiver value, not the raw SequenceExpression - the provider enumeration callers pass the raw
  // arg, and without this an SE-branching arg is judged unusable and the runtime-dead default wins,
  // dropping the arg's reachable branch polyfill. the detect callers pre-peel too (now idempotent)
  const peeled = unwrapSafeSequenceTail(node);
  return isClassifiableReceiverArg(peeled, scope, adapter, path)
    || peeled?.type === 'ConditionalExpression' || peeled?.type === 'LogicalExpression';
}

// Without a parameter default, a known argument is the receiver to synthesize.
// Stored member bases and calls use the value proof too; an opaque source remains native.
export function isExpandedClassifiableReceiver({ node, scope, adapter, path, resolveStaticKey }) {
  if (node?.type === 'Identifier') return true;
  return globalProxyMemberName({ node, scope, adapter, path, resolveStaticKey }) !== null
    || !!adapter && (isMemberAccessNode(node) || !!invocationNode(node))
      && !!resolveObjectName({ objectNode: node, scope, adapter, path, resolveStaticKey });
}

// mark a synth-swap receiver and all inner sub-nodes as owned by skippedNodes so the
// inner-Identifier visitor doesn't double-fire (orphan import / an overlapping rewrite).
// walks through paren / chain / TS wrappers on each `.object` hop too
export function markSynthReceiverSkipped(receiver, skippedNodes) {
  for (const node of subsume(receiver, { form: 'kept-spine', skippableTypes: SKIPPABLE_WRAPPER_TYPES })) skippedNodes.add(node);
}

// skip a synth-swap receiver subtree the literal REPLACES (or DROPS, re-emitting only its harvested
// SE ahead). `markSynthReceiverSkipped` walks the `.object` spine only and stops at a SequenceExpression,
// leaving a prefix's dropped globals (`(gt.x, gt.self).Array`) to inject a dead import or orphan
// a rewrite into the dead span. this skip-marks the WHOLE receiver, then UN-skips the
// harvested-SE subtrees so their own globals still polyfill (empty list = plain replace, nothing kept).
// `walkNode(root, visit)` is the emitter's full-subtree walker (babel `traverseFast`, estree `walkAstNodes`)
export function markReplacedReceiverSkipped({ receiver, keepSe = [], skippedNodes, walkNode }) {
  if (!receiver) return;
  for (const node of subsume(receiver, { form: 'replace', rescueRoots: keepSe, walkNode })) skippedNodes.add(node);
}

// rewire `superMeta.object` from binding name (`MyPromise`) to registered global hint
// (`Promise`) so resolver tables key by the global. pure - caller cache reuse stays safe
export function resolveSuperImportName(injector, superMeta) {
  if (!superMeta?.object || !injector) return superMeta;
  const imp = injector.getPureImport(superMeta.object);
  return imp ? { ...superMeta, object: imp.hint } : superMeta;
}

// remap inherited-static meta while preserving the computed-key sideEffects channel
// (`super[(fn(),'X')]` would otherwise lose `fn()` evaluation on static-dispatch retarget)
// and the symbol-key provenance (`this[Symbol.iterator]` in a static block keeps routing
// through the iterator-method helper after the static-dispatch retarget).
// `receiverEffectCount` travels WITH `sideEffects` - it is the recorded receiver/key split of
// that very list, and a remap that carries one without the other leaves the emit side splitting
// the list at an unrecorded point. `chainAssignInsertAt` / `protoCtorReceiverSE` have no
// counterpart here: the original receiver is `super`, `this` or a stable class identifier,
// none carrying a chain-assignment or a buried prototype-ctor sub-receiver
export function remapInheritedStaticMeta(injector, originalMeta, inheritedMeta) {
  if (!inheritedMeta || inheritedMeta.inheritedTag) return null;
  let remapped = resolveSuperImportName(injector, inheritedMeta);
  if (remapped && originalMeta?.sideEffects?.length) {
    remapped = { ...remapped, sideEffects: originalMeta.sideEffects, receiverEffectCount: originalMeta.receiverEffectCount ?? 0 };
  }
  if (remapped?.inheritedReceiver) {
    const effects = [remapped.inheritedReceiver, ...remapped.sideEffects ?? []];
    // A named receiver can throw in TDZ before an effectful key. Calls already
    // evaluate it, but their leading key effects must not run before that first read.
    remapped = { ...remapped, inheritedReadEffects: effects, inheritedCallEffects: remapped.sideEffects?.length ? effects : undefined };
  }
  if (remapped && originalMeta?.symbolSourced) remapped = { ...remapped, symbolSourced: true };
  return remapped;
}

// `super.X` in a static method -> static meta on the parent class. peel parens + TS casts
// on the superClass node so `class C extends (Base as typeof Base)` resolves to Base
export function buildSuperStaticMeta(classNode, key, resolveSuperType, staticIsMutated = null) {
  if (classNode?.type !== 'ClassDeclaration' && classNode?.type !== 'ClassExpression') return null;
  // the SE-aware peel, like every other entry into the name walk: an effect-wrapped base
  // (`class C extends (n++, Map)`) names the same super statics as its plain twin, and the
  // effect stays where the source ran it
  const superClass = peelProxyGlobalObject(classNode.superClass, staticIsMutated);
  if (!superClass) return null;
  const resolved = resolveSuperType(superClass);
  // `inheritedStatic` marks a synthetic lookup through super, static this or a class identifier.
  // The key belongs to the base's static surface. When resolution finds it is actually
  // an INSTANCE-only member (`super.at()` -> Array#at), the consumer bails rather than inject the
  // instance polyfill (over-injection); a real inherited static (`super.from()`) resolves and injects
  return resolved ? { kind: 'property', object: resolved, key, placement: 'static', inheritedStatic: true } : null;
}

// verdict for a container member's key in a REVERSE (last-wins) scan, resolved with the SAME
// canonical `resolveKey` the access uses (so a computed `[CONST]` / `["Promise"]` / `[Symbol.x]`
// resolves): 'match' - this member wins the key; 'bail' - a computed key we can NOT name statically
// may BE propName at this (later) source position and would shadow an earlier literal (mirrors the
// SpreadElement bail); 'skip' - a different named key, or a non-computed unresolvable key
// (PrivateName) that can never collide with a public propName
// `privateKey` comes from the source read, not from a public string beginning with #.
function memberKeyVerdict(key, computed, scope, propName, adapter, resolveKey, privateKey = false) {
  const privateName = privateNameSpelling(key);
  if (privateKey ? privateName === null : privateName !== null) return 'skip';
  const name = privateName ?? resolveKey({ node: key, computed, scope, adapter });
  if (name === propName) return 'match';
  return name === null && computed ? 'bail' : 'skip';
}

// namespace container = class body (static properties) or object literal - anything we can
// statically look up by name. methods / getters / static blocks skipped (runtime values). iterate
// the node shapes `findNamespaceMemberValue` can index by name - what a container walk is after
function isNamespaceContainer(node) {
  return node?.type === 'ClassDeclaration' || node?.type === 'ClassExpression' || node?.type === 'ObjectExpression';
}

// the value a READ of this static member yields, or null when the read is dynamic: a method
// shorthand hands back a function the reader would read THROUGH, a setter-won key answers
// `undefined`, and a getter answers whatever its body computes - so only a body that is ONE PURE
// RETURN names a value this walk may hand on. A caller preserving the read may also classify a
// single return whose body has effects or unrelated local declarations, because the getter still
// runs where the source reads it. returned references to getter-local names remain unclassified,
// and a body the single-return proof cannot settle hands its returns to `returnSink` when given.
// babel spells accessors and method shorthands as
// `ObjectMethod` / `ClassMethod`, ESTree as a `Property` / `MethodDefinition` carrying `kind` and
// `method` - both spellings reach one reading, or the two legs answer differently about one source
function staticMemberReadValue(member, { preservesRead = false, returnSink = null, ctx = null } = {}) {
  const kind = FUSED_METHOD_TYPES.has(member.type) || member.type === 'MethodDefinition' || !member.method ? member.kind : 'method';
  if (kind !== 'get') return kind === 'init' || kind === undefined ? member.value ?? null : null;
  const body = FUSED_METHOD_TYPES.has(member.type) ? member.body : member.value?.body;
  return preservesRead ? singleReturnBodyExpression(body, { preservesBody: true, returnSink }) : pureReturnBodyValue(body, ctx);
}

// the value a namespace-shaped container binds to `propName`, scanning its members in REVERSE so the
// LAST member with the key wins, matching JS runtime semantics: `{ Base: Promise, Base: Object }`
// evaluates `NS.Base` to Object. what a winning member HANDS BACK is `staticMemberReadValue`'s to
// say - the cross-parser reading a data+getter duplicate key needs, since babel emits ObjectMethod /
// a non-field ClassMethod where oxc emits a Property / MethodDefinition carrying `method` or a
// non-`init` kind, and reading only one spelling resolved a stale data value on one leg.
// `spreadVetoes` is the caller's promise about what it does with the answer: a spread reached in the
// reverse scan sits AT OR AFTER the matched key and may redefine it, so a caller that REWRITES the
// read keeps the veto, while one that only INJECTS off the answer turns it off and treats the
// literal's own last-wins value as one more candidate to inject for. An unknown computed sibling
// has the same possible-overwrite standing, and a getter's effects do not erase its returned type
// while that caller keeps the read itself.
export function findNamespaceMemberValue(container, propName, scope, adapter, resolveKey, {
  spreadVetoes = true,
  candidateSink = null,
  rescuesRead = false,
  rescueSink = null,
  getterSink = null,
  readNode = null,
  privateKey = false,
  inherited = null,
} = {}) {
  // the winning member's value for a REWRITING caller: it keeps the spread veto - which value wins
  // is still the literal's to say - and may keep the READ too, by re-emitting it where the source
  // wrote it. that is a promise about EFFECTS, orthogonal to the veto, so it arrives as its own
  // option: a getter whose body runs effects still names its returned value for such a caller, and
  // the member it was read off joins `rescueSink` for that caller's discard channel to replay once
  function readValue(member) {
    if (member.kind === 'get') getterSink?.push(member);
    // ... a getter the proof cannot settle still hands an injecting caller the returns it spells
    const returns = candidateSink && !spreadVetoes && member.kind === 'get' ? [] : null;
    // A rescue query must prove the body quiet even for an injecting caller: preserving the getter's
    // value cannot skip recording the read the caller is about to discard.
    // The body's own reads are asked in the container's scope: a getter reading another getter runs it.
    let settled = staticMemberReadValue(
      member,
      { preservesRead: !spreadVetoes && !rescuesRead, returnSink: returns, ctx: { scope, adapter, path: null } },
    );
    if (!settled && rescuesRead) {
      settled = staticMemberReadValue(member, { preservesRead: true, returnSink: returns });
      // A getter can run effects even if its body has no return value to classify.
      if (member.kind === 'get') rescueSink?.push(member);
    }
    if (!settled && returns?.length) candidateSink.push(...returns);
    return settled;
  }
  if (container?.type === 'ClassDeclaration' || container?.type === 'ClassExpression') {
    const member = classStaticSlotMember(container, propName, {
      readNode,
      keyOf(m) {
        const verdict = memberKeyVerdict(m.key, m.computed, scope, propName, adapter, resolveKey, privateKey);
        return verdict === 'match' ? propName : verdict === 'bail' ? null : undefined;
      },
      ignoreUnknown: !spreadVetoes,
      unknown(m) {
        const candidate = candidateSink ? staticMemberReadValue(m, { preservesRead: true }) : null;
        if (candidate) candidateSink.push(candidate);
      },
    });
    if (member === null && inherited && !privateKey && container.superClass && !container.decorators?.length
      && propName !== 'prototype' && propName !== 'length' && propName !== 'name') inherited(container.superClass);
    return member ? CLASS_DATA_FIELD_TYPES.has(member.type) ? member.value ?? null : readValue(member) : null;
  }
  if (container?.type === 'ObjectExpression') {
    const props = objectPropertiesForKey(container.properties, propName) ?? [];
    let setterSeen = false;
    for (let i = props.length - 1; i >= 0; i--) {
      const p = props[i];
      // a spread (`{ X: V, ...rest }`) reached in this reverse scan sits AT OR AFTER the matched
      // key, so its statically-unknown contents may redefine the key at runtime - bail. a spread
      // BEFORE the key is reached only after the key already returned, so it stays irrelevant
      // ... unless the caller only INJECTS off this answer: what a spread could add is then one more
      // candidate to over-inject for, and skipping it keeps the literal's own last-wins answer
      if (p.type === 'SpreadElement') {
        if (spreadVetoes) return null;
        if (candidateSink) {
          const operand = unwrapRuntimeExpr(p.argument);
          const source = operand?.type === 'Identifier' && adapter.getBinding
            ? followConstIdentifierInit({ node: operand, readNode: operand, ctx: { scope, adapter, path: null } }).node : operand;
          const copied = objectLevelPairedProperty(source, propName, undefined, { preservesBody: true });
          if (copied) candidateSink.push(copied.read);
        }
        continue;
      }
      if (p.type !== 'Property' && p.type !== 'ObjectProperty' && p.type !== 'ObjectMethod') continue;
      const verdict = memberKeyVerdict(p.key, p.computed, scope, propName, adapter, resolveKey);
      if (verdict === 'bail') {
        const candidate = candidateSink ? staticMemberReadValue(p, { preservesRead: true }) : null;
        if (candidate) candidateSink.push(candidate);
        if (spreadVetoes) return null;
        continue;
      }
      if (verdict === 'skip') continue;
      // A setter preserves an earlier getter, but replaces an earlier data descriptor.
      // Keep that getter as a candidate only when the caller retains the original read - or asks
      // whether the read runs an accessor (`rescueSink`): the pair's getter is what the read runs
      if ((!spreadVetoes || rescueSink) && p.kind === 'set') {
        setterSeen = true;
        continue;
      }
      if (setterSeen && p.kind !== 'get') return null;
      // a method shorthand or a SETTER winning the key is dynamic - a function the reader would read
      // through, or a key whose read answers undefined; a GETTER is dynamic only in its body, so one
      // that RETURNS a pure expression names its value as plainly as a data property does
      return readValue(p);
    }
    if (inherited && !setterSeen) {
      const prototype = objectLiteralPrototypeValue(container);
      if (prototype) inherited(prototype);
    }
  }
  return null;
}

// shared `super.X` / `this.X` class-walking helpers.
// - `t`: babel/types or estree-compat types
// - `adapter`: scope/binding accessor (polyfillHint for plugin-managed imports)
// - `resolveKey`: provider's key resolver, injected to avoid circular deps via helpers barrel
// - `attachUnionExtras`: the usage-global union choke (`attachMemberUnionExtras`), injected for the
//   same reason - a super-class alias with writes is a union producer like any member receiver
// - `containerReceiverName`: the union's container axis (`staticContainerReceiverName`), injected
//   beside the choke it feeds - `detect-usage/destructure.js` reads THIS file, so the import edge
//   only goes one way and the walk reaches the extends clause as a parameter
// - `getInjector`: lazy accessor for the per-file ImportInjector (factory may run before pre())
// caches on the closure - call once per file
export function createClassHelpers({
  t,
  adapter,
  resolveKey,
  getInjector = null,
  attachUnionExtras = null,
  containerReceiverName = null,
  resolvePure = null,
  descendantShadowsStatic = null,
  staticThisIsClosed = null,
}) {
  function isClassMember(node) {
    return t.isClassMethod(node) || t.isClassPrivateMethod(node)
      || t.isClassProperty(node) || t.isClassPrivateProperty(node) || t.isClassAccessorProperty(node);
  }

  // arrows are transparent (lexical super/this); non-arrow fns short-circuit except for the
  // ESTree `MethodDefinition.value = FunctionExpression` wrapper. back-fills visited ancestors
  // so sibling walks in the same subtree are amortized O(1)
  let enclosingCache = new WeakMap();

  function backfill(visited, value) {
    for (const n of visited) enclosingCache.set(n, value);
    return value;
  }

  function findEnclosingClassMember(path) {
    const visited = [];
    let prev = path;
    for (let cur = path.parentPath; cur; cur = cur.parentPath) {
      const { node } = cur;
      // a stale path from a replaced subtree has detached ancestors (node === null): no
      // enclosing member is derivable. bail WITHOUT backfilling - live nodes already in
      // `visited` may be reused in the rebuilt tree, and a cached null would poison
      // their fresh revisit
      if (!node) return null;
      if (enclosingCache.has(node)) return backfill(visited, enclosingCache.get(node));
      // a definition-time slot of a member (its computed key, its decorators) evaluates in the
      // OUTER scope (this !== the class) - skip the member when prev's node stands in one so
      // `class C { [this.X]() {} }` / `class C { @(this.X) m() {} }` don't resolve `this` to C
      // (mirrors resolveThisAnchor's Decorator bail). skip BEFORE the push so body-side walks
      // reaching the same node fresh resolve to the class context instead of inheriting this
      // walk's outer-null conclusion via the cache
      if (isClassMember(node) && prev && definitionTimeSlotOf(node, prev.node)) {
        prev = cur;
        continue;
      }
      visited.push(node);
      if (isClassMember(node) || t.isStaticBlock(node)) {
        return backfill(visited, {
          classBodyNode: cur.parentPath?.node,
          classNode: cur.parentPath?.parentPath?.node,
          isStatic: !!node.static || t.isStaticBlock(node),
          method: node,
        });
      }
      if (t.isFunction(node) && !t.isArrowFunctionExpression(node)) {
        const outer = peelParenAndTSParentPath(cur);
        const member = outer?.node;
        if (t.isClassMethod(member) || member?.static && CLASS_DATA_FIELD_TYPES.has(member.type)
          && unwrapRuntimeExpr(member.value) === node) {
          prev = cur;
          continue;
        }
        // C.read() calls the function returned by a static getter with C as its receiver.
        // The same function can be extracted, so keep its actual receiver at the call.
        if (member?.type === 'ReturnStatement') {
          const fn = findEnclosingFunctionLikePath(outer);
          const getter = fn?.parentPath?.node.type === 'MethodDefinition' ? fn.parentPath : fn;
          if (getter?.node.static && getter.node.kind === 'get' && t.isClassBody(getter.parentPath?.node)) {
            return backfill(visited, {
              classBodyNode: getter.parentPath.node,
              classNode: getter.parentPath.parentPath.node,
              isStatic: true,
              method: getter.node,
              returned: unwrapRuntimeExpr(singleReturnBodyExpression(getter.node.body ?? getter.node.value?.body)) !== node,
            });
          }
        }
        return backfill(visited, null);
      }
      prev = cur;
    }
    return backfill(visited, null);
  }

  // the ancestor path (inclusive) whose node === `node`, walking up from `from`, or null. used to
  // anchor the usage-pure reassignment proof at the class node rather than the method-nested super site
  function ancestorPathOf(from, node) {
    for (let cur = from; cur; cur = cur.parentPath) if (cur.node === node) return cur;
    return null;
  }

  // find `{ key: binding }` / shorthand `{ key }` in ObjectPattern where value binds to
  // targetName. returns the property key via canonical resolveKey, so a computed `{ [CONST]: x }`
  // resolves too (not just Identifier / StringLiteral)
  function findDestructureKeyForBinding(objectPattern, targetName, scope, path) {
    const { properties } = objectPattern;
    if (properties) for (const p of properties) {
      if (p.type !== 'Property' && p.type !== 'ObjectProperty') continue;
      const keyName = resolveKey({ node: p.key, computed: p.computed, scope, adapter, path });
      if (!keyName) continue;
      const value = p.value?.type === 'AssignmentPattern' ? p.value.left : p.value;
      if (value?.type !== 'Identifier' || value.name !== targetName) continue;
      return keyName;
    }
    return null;
  }

  // follow `const X = Y` aliases to the first unshadowed global; null on real local bindings.
  // ES imports pass through for `resolveSuperImportName` to remap via injector's `#byName`.
  // `seen` is shared with `resolveBindingToGlobalName` so namespace-cycle detection survives.
  // `start` is the identifier read first; each hop's name is read at the value naming it
  function resolveSuperClassName(start, scope, seen = new Set(), path = null, classAnchor = null) {
    let { name } = start,
        read = start;
    while (seen.size < MAX_KEY_DEPTH) {
      // polyfillHint wins: `handleDestructuredProperty` rewrites destructure-with-default
      // shapes in-place, so `binding.path.init` is unrecoverable. plugin adapters expose
      // via binding object; resolver-tier adapter via side-channel
      const hintBinding = adapter.getBinding?.({ scope, name, path, read });
      const hint = bindingPolyfillHint({ binding: hintBinding, scope, name, adapter, path });
      if (hint) {
        // usage-pure must not trust an assignment-form hint whose write ENDS after the capture read
        // (`let P; class C extends P {...}; ({ Promise: P } = globalThis)` - the class captures P
        // undefined pre-write). a narrow there un-throws the native undefined-base failure. shared
        // gate with the canonical resolver; the super-class walk anchors the read at the class node
        const readAnchor = classAnchor ?? path;
        const readNode = readAnchor?.node ?? readAnchor ?? null;
        if (adapter.method === 'usage-pure' && hintBinding
          && !assignmentAliasHintSoundAtRead({ binding: hintBinding, adapter, readNode })) return null;
        return hint;
      }
      const binding = hintBinding?.declarationPath ? { ...hintBinding, path: hintBinding.declarationPath }
        : adapter.getBinding ? hintBinding : scope?.getBinding?.(name);
      const identity = binding?.path?.node;
      if (identity && seen.has(identity)) return null;
      if (identity) seen.add(identity);
      // no binding: TS-runtime fallback (`enum X` / `namespace X` / `import X = require()`)
      // anchored on `path` - estree-toolkit's scope tracker misses these
      if (!binding) {
        if (path && adapter.hasBinding?.({ scope, name, path, read })) return null;
        return name;
      }
      // method-aware reassignment bail: usage-global keeps resolving the super-class alias when the
      // reassignment does not dominate the CAPTURE point (init still live); usage-pure resolves only
      // when no reassignment reaches it. the super site is nested in a method, but `extends` evaluates
      // the base at class-definition time - so both modes anchor the proof at the class node
      // (`classAnchor`), letting a reassignment after capture (post-class OR in-method, before the
      // super call) still resolve. fall back to the super site (`path`) only when no anchor was supplied
      if (reassignmentBlocksGlobalResolve({ binding, adapter, path: classAnchor ?? path })) {
        // the dominating reassignment IS the captured base - keep resolving through the value that
        // reaches the class, like the container walk: the enumerable one for usage-global, the
        // single observable one for usage-pure (an unconditional write with nothing written after
        // the class definition - the only base `extends` can have evaluated)
        const anchor = classAnchor ?? path;
        const { method } = adapter;
        const reaching = method === 'usage-global' || method === 'usage-pure' ? reachingReassignmentValueNode({
          binding,
          usagePath: anchor,
          usageNode: anchor?.node ?? null,
          requireSingleObservation: method === 'usage-pure',
        }) : null;
        if (!reaching) return null;
        const reachingValue = unwrapInitForResolution(reaching);
        const at = pathOfNode(anchor, reachingValue) ?? anchor;
        return resolveBindingToGlobalName(reachingValue, at?.scope ?? scope, seen, at, at);
      }
      const decl = binding.path?.node;
      if (decl?.type === 'ImportDefaultSpecifier' || decl?.type === 'ImportSpecifier'
        || decl?.type === 'ImportNamespaceSpecifier') {
        // pass-through ONLY for injector-registered core-js imports - otherwise `import
        // {fn as Promise} from './local'` would dispatch `super.X` as the global's polyfill.
        // an ABSENT injector is not a licence to pass through: that arm declared every imported
        // super-class a global, exactly what the rule above forbids. no producer reaches it
        return getInjector?.()?.getPureImport?.(name) ? name : null;
      }
      if (decl?.type !== 'VariableDeclarator') return null;
      // usage-pure must not resolve a conditional / non-dominating var init (`if (c) { var A =
      // globalThis.Promise } class C extends A {...}`) - the super narrow would un-throw the native
      // undefined-base access on the skipped path. shared dominance gate with the canonical resolver,
      // anchored at the class capture point (extends evaluates the base at class-definition time)
      if (adapter.method === 'usage-pure'
        && !varInitDominatesUsage({ declaratorNode: decl, usagePath: classAnchor ?? path, kind: binding.kind })) return null;
      // upstream hops anchor their reassignment proofs at THIS declarator: the capture reads
      // the next binding here, so a reassignment AFTER the capture must not block (one
      // dominance policy with the proxy-root recogniser's own binding follow)
      const captureAnchor = binding.path ?? classAnchor ?? path;
      const init = unwrapInitForResolution(decl.init);
      // every init hop resolves in the alias's OWN declaration scope, not the super site's -
      // `const MyP = R.Promise` reads `R` where `MyP` was declared, so an inner shadow of a
      // receiver / intermediate name at the class site must not capture it (the missed-injection
      // gap: `super.race` dropped `promise.race` under a shadow). mirrors the canonical resolver's
      // `initScope` hop-threading in detect-usage/resolve.js
      const declScope = aliasDeclScope(binding, scope);
      if (decl.id?.type === 'ArrayPattern') {
        const followed = followConstIdentifierInit({ node: read, ctx: { scope, adapter, path: classAnchor ?? path } });
        return followed.node === read ? null
          : resolveBindingToGlobalName(followed.node, followed.ctx.scope, seen, captureAnchor, captureAnchor);
      }
      // ObjectPattern: `const { Promise: MyP } = R` -> `const MyP = R.Promise`. unplugin
      // keeps raw destructure; babel-plugin already rewrites it
      if (decl.id?.type === 'ObjectPattern') {
        const keyName = findDestructureKeyForBinding(decl.id, name, declScope, captureAnchor);
        if (!keyName) return null;
        // a bare proxy-global init short-circuits to the key, and so does a member chain whose
        // LEAF is itself a proxy-global (`globalThis.self.window` re-enters the global surface).
        // any other leaf (`globalThis.Reflect`) names an arbitrary member - short-circuiting
        // there dispatched a vendor slot (`Reflect.Map`) as the pristine global - so it falls
        // to the synthesized-member walk, which applies the hop rules and bails
        const memberRoot = globalProxyMemberName({ node: init, scope: declScope, adapter, path: captureAnchor });
        if (isProxyGlobalIdentifierNode({ node: init, scope: declScope, adapter, path: captureAnchor })
          || POSSIBLE_GLOBAL_OBJECTS.has(memberRoot)) return keyName;
        return resolveBindingToGlobalName({
          type: 'MemberExpression',
          object: init,
          property: { type: 'Identifier', name: keyName },
          computed: false,
        }, declScope, seen, captureAnchor, captureAnchor);
      }
      if (init?.type === 'Identifier') {
        name = init.name;
        read = init;
        scope = declScope;
        classAnchor = captureAnchor;
        continue;
      }
      // delegate proxy-global / namespace-member chains; share `seen` so namespace-member
      // recursion can't loop
      return resolveBindingToGlobalName(init, declScope, seen, captureAnchor, captureAnchor);
    }
    return null;
  }

  // Identifier -> reachable static container (ClassDeclaration / ClassExpression /
  // ObjectExpression via `const X = ...`). seen guards alias cycles
  function bindingContainerValue(name, scope, seen, classAnchor = null, read = null, capture = false) {
    const binding = adapter.getBinding ? adapter.getBinding({ scope, name, path: classAnchor, read }) : scope?.getBinding?.(name);
    // method-aware reassignment bail. usage-global resolves the static container regardless (over-
    // inject-safe; its anchor stays null, so dominance can't be proven and the inject-if-maybe-needed
    // bias wins). usage-pure resolves only when no reassignment reaches the class-definition capture
    // point - `classAnchor` (the class node) for the `class C extends NS.Base` path - else bails
    const declPath = binding?.declarationPath ?? binding?.path;
    const declNode = declPath?.node;
    if (!declNode || seen.has(declNode) || seen.size >= MAX_KEY_DEPTH) return null;
    seen.add(declNode);
    if (reassignmentBlocksGlobalResolve({ binding, adapter, path: classAnchor })) {
      // ONE reassignment policy with the super-class sibling: keep resolving through the value the
      // reassignment REACHES (the dominating write is the captured container) - enumerable for
      // usage-global, the single observable one for usage-pure. the flat bail here read as "no
      // container" for both
      const { method } = adapter;
      const reaching = (method === 'usage-global' || method === 'usage-pure') && classAnchor && isReassignedBeyondDeclarator(binding)
        ? reachingReassignmentValueNode({
          binding,
          usagePath: classAnchor,
          usageNode: classAnchor?.node ?? null,
          requireSingleObservation: method === 'usage-pure',
        }) : null;
      const at = reaching && pathOfNode(classAnchor, reaching);
      return reaching ? resolveToContainer(reaching, at?.scope ?? scope, seen, at ?? classAnchor) : null;
    }
    const declScope = aliasDeclScope(binding, scope);
    if (declNode?.type === 'ClassDeclaration' || declNode?.type === 'ClassExpression') return declNode;
    // A direct class read can keep its source lookup when the initializer might not have run.
    if (adapter.method === 'usage-pure' && binding.kind === 'var' && declNode.type === 'VariableDeclarator' && classAnchor
      && !(capture && read === classAnchor.node.object && declNode.init?.type === 'ClassExpression')) {
      const readAt = (read && pathOfNode(classAnchor, read)) ?? classAnchor;
      if (!varInitDominatesUsage({
        declaratorNode: declNode,
        usagePath: readAt,
        usageNode: read ?? classAnchor.node,
        kind: 'var',
        adapter,
        allowDeferred: true,
      })) return null;
    }
    // destructured container: `const { sub: NS } = lib` -> NS is `lib.sub`. resolve that member
    // access to its container so a later `NS.X` indexes the inner object. mirrors
    // resolveSuperClassName's ObjectPattern branch, which maps to a global name instead of a container
    if (declNode?.type === 'VariableDeclarator' && declNode.id?.type === 'ObjectPattern') {
      const keyName = findDestructureKeyForBinding(declNode.id, name, declScope, declPath);
      const init = unwrapInitForResolution(declNode.init);
      if (!keyName || !init) return null;
      return resolveToContainer({
        type: 'MemberExpression',
        object: init,
        property: { type: 'Identifier', name: keyName },
        computed: false,
      }, declScope, seen, declPath);
    }
    // a container bound through a zero-arg IIFE (`const NS = (() => ({...}))(); NS.X`) resolves
    // to the IIFE's returned container, same as the inline-IIFE extends clause
    const value = resolveToContainer(declNode.init, declScope, seen, declPath, capture);
    if (value?.type !== 'ThisExpression') return value;
    // Only the receiver terminal needs the immutable binding and TDZ proof at each hop.
    const init = unwrapRuntimeExpr(declNode.init);
    return binding.kind === 'const' && (init?.type === 'Identifier' || init?.type === 'ThisExpression')
      && varInitDominatesUsage({ declaratorNode: declNode, usagePath: classAnchor, usageNode: read, kind: binding.kind }) ? value : null;
  }

  // member-access value lookup: outer -> container, look up leaf property. shared by
  // resolveToContainer (recurses on value) and resolveBindingToGlobalName (maps to global)
  function resolveMemberAccess(memberNode, scope, seen, classAnchor = null) {
    const propName = resolveKey({ node: memberNode.property, computed: memberNode.computed, scope, adapter, path: classAnchor });
    if (!propName) return null;
    const readNode = Number.isInteger(memberNode.start) ? memberNode : classAnchor?.node ?? null;
    const readPath = Number.isInteger(memberNode.start) && pathOfNode(classAnchor, memberNode) || classAnchor;
    if (adapter.method === 'usage-pure' && readPath) {
      const spine = memberChainKeys(memberNode, member => resolveKey({
        node: member.property,
        computed: member.computed,
        scope,
        adapter,
        path: readPath,
      }));
      const ctx = { scope, adapter, path: readPath };
      if (spine.keys.length && containerSlotWritten(spine.root, spine.keys, ctx, readNode)) {
        const binding = adapter.getBinding({ scope, name: spine.root.name, path: readPath, read: spine.root });
        if (!binding || reassignmentBlocksGlobalResolve({ binding, adapter, path: readPath, usageNode: readNode })) return null;
        const owner = namedContainerOwner(spine.root, ctx);
        if (!owner?.ownerNode) return null;
        const nested = spine.keys.length > 1;
        const replacement = adapter.containerSlotWriteDominatesUsage?.(
          nested ? spine.keys.slice(0, -1) : spine.keys,
          owner.ownerNode,
          readPath,
          readNode,
          unwrapRuntimeExpr,
        );
        if (!replacement) return null;
        const site = pathOfNode(readPath, replacement);
        const store = peelParenAndTSParentPath(site);
        if (owner.ownerNode !== bindingDeclaratorNode(binding)) {
          // A write through the original name must still target the object captured by the alias.
          const at = pathOfNode(readPath, owner.ownerNode);
          const source = at && adapter.getBinding({ scope: at.scope, name: owner.ownerName, path: at, read: owner.ownerNode.id });
          const use = store?.node.type === 'AssignmentExpression' && store.node.operator === '=' ? store : readPath;
          if (!source || reassignmentBlocksGlobalResolve({ binding: source, adapter, path: use })) return null;
        }
        if (!nested) return replacement;
        if (!store || adapter.hasObservedSlotWrite?.(owner.ownerName, spine.keys, owner.ownerNode, readPath, readNode)
          || containerSlotWritten(spine.root, spine.keys, ctx, readNode, null, true)) return null;
        const captured = { ...ctx, scope: site.scope };
        if (containerSlotWritten(replacement, [propName], captured, readNode, escape => escape.store === store.node)) return null;
        const value = followConstIdentifierInit({ node: replacement, ctx: { ...captured, path: site } });
        return objectLevelPairedProperty(value.node, propName)?.read ?? null;
      }
    }
    const outer = resolveToContainer(memberNode.object, scope, seen, classAnchor);
    if (!outer) return null;
    const at = pathOfNode(classAnchor, outer);
    return findNamespaceMemberValue(outer, propName, at?.scope ?? scope, adapter, resolveKey, { readNode });
  }

  // any expression -> namespace container that `findNamespaceMemberValue` can index by name.
  // handles bare Identifier (lookup), nested member chain (recurse + property lookup), direct
  // container literals. null when no static container is reachable
  function resolveToContainer(node, scope, seen, classAnchor = null, capture = false) {
    const peeled = peelIifeReturnTarget(unwrapRuntimeExpr(node), adapter.isMutatedStaticSlot ?? adapter.isMutatedStatic);
    if (peeled?.type === 'Identifier') {
      return bindingContainerValue(peeled.name, scope, seen, classAnchor, peeled, capture);
    }
    if (peeled?.type === 'MemberExpression' || peeled?.type === 'OptionalMemberExpression') {
      const value = resolveMemberAccess(peeled, scope, seen, classAnchor);
      const at = value && pathOfNode(classAnchor, value);
      return value ? resolveToContainer(value, at?.scope ?? scope, seen, at ?? classAnchor) : null;
    }
    // direct container - inline `({Promise}).Promise`. rare but free via the same path
    // A captured method receiver is a terminal for classReceiver. Only namespace containers have members to follow.
    return isNamespaceContainer(peeled) || capture && peeled?.type === 'ThisExpression' ? peeled : null;
  }

  // unified "what global name does this expression resolve to?" primitive. covers Identifier
  // alias chains, proxy-global member chains, user-namespace object literals, static
  // class-as-namespace, and any N-level composition through them. shared `seen` enables
  // mutually-recursive alias cycle detection; `path` anchors TS-runtime shadow checks
  function resolveBindingToGlobalName(node, scope, seen = new Set(), path = null, classAnchor = null) {
    const peeled = peelIifeReturnTarget(unwrapRuntimeExpr(node), adapter.isMutatedStaticSlot ?? adapter.isMutatedStatic);
    if (peeled?.type === 'Identifier') return resolveSuperClassName(peeled, scope, seen, path, classAnchor);
    if (peeled?.type !== 'MemberExpression' && peeled?.type !== 'OptionalMemberExpression') return null;
    const proxyKey = globalProxyMemberName({ node: peeled, scope, adapter, path });
    if (proxyKey !== null) return proxyKey;
    // namespace-member: feed leaf value back through self so deeper chains compose
    if (seen.has(peeled)) return null;
    const nextSeen = new Set(seen).add(peeled);
    const value = resolveMemberAccess(peeled, scope, nextSeen, classAnchor);
    const at = value && pathOfNode(classAnchor ?? path, value);
    return value ? resolveBindingToGlobalName(value, at?.scope ?? scope, nextSeen, at ?? path, at ?? classAnchor) : null;
  }

  // A named class uses the same captured heritage as this/super. Only a stable
  // identifier is admitted here; arbitrary receiver expressions still own their reads.
  // Global only injects: writes can keep a possible base without proving a pure rewrite.
  function classReceiver(path, key = null, object = path.node.object, ignoreKey = false) {
    const receiver = unwrapRuntimeExpr(object);
    if (receiver?.type !== 'Identifier') return null;
    if (!ignoreKey) {
      key ??= resolveKey({ node: path.node.property, computed: path.node.computed, scope: path.scope, adapter, path });
      if (!hasStaticDefinitionKey(key)) return null;
    }
    const value = resolveToContainer(receiver, path.scope, new Set(), path, true);
    if (value?.type === 'ThisExpression') {
      const anchor = pathOfNode(path, value);
      const owner = anchor && findEnclosingClassMember(anchor);
      return owner?.isStatic ? { ...owner, alias: true } : null;
    }
    return value?.type === 'ClassDeclaration' || value?.type === 'ClassExpression' ? value : null;
  }

  // A user class between the read and a built-in can shadow the inherited key. Ask
  // the class-slot canon at the read position, including static initialization order.
  function classStaticIsShadowed(classNode, key, path, callProof = false, guardedAlias = false) {
    const needsValue = callProof || adapter.method !== 'usage-global';
    if (classNode.decorators?.length && needsValue) return true;
    const anchor = pathOfNode(path, classNode);
    const scope = anchor?.scope ?? path.scope;
    const holder = anchor?.parentPath?.node;
    const owner = holder?.type === 'VariableDeclarator' ? holder : classNode;
    const own = classOwnStatic(classNode, key, path, scope, anchor);
    const deletion = owner.id && adapter.classSlotDeletion?.(owner, key, path);
    if (guardedAlias) return !!own && !deletion;
    if (deletion === 'certain' || (deletion && !needsValue)) return false;
    return (needsValue ? own !== null : !!own)
      || !!(needsValue && owner.id && adapter.isWrittenContainerSlot?.(
        owner.id.name,
        [key],
        owner,
        path,
        path.node,
        inheritedCallPreserves,
      ));
  }

  function classOwnStatic(classNode, key, path, scope, anchor) {
    return classStaticSlotMember(classNode, key, {
      readNode: path.node,
      keyOf: member => privateNameSpelling(member.key) ?? resolveKey({
        node: member.key,
        computed: member.computed,
        scope,
        adapter,
        path: anchor,
      }),
    });
  }

  // The extends expression captures its value at the class definition. A local
  // superclass is followed only through unshadowed slots, within the common alias-depth budget.
  function inheritedBaseName(classNode, key, path, onBase, callProof = false) {
    const seen = new Set();
    while (classNode && !seen.has(classNode) && seen.size < MAX_KEY_DEPTH) {
      seen.add(classNode);
      const anchor = pathOfNode(path, classNode) ?? path;
      const { scope } = anchor;
      const superClass = peelProxyGlobalObject(classNode.superClass, adapter.isMutatedStaticSlot ?? adapter.isMutatedStatic);
      let base;
      if (superTypeCache.has(classNode)) base = superTypeCache.get(classNode);
      else {
        base = resolveBindingToGlobalName(superClass, scope, new Set(), anchor, anchor);
        superTypeCache.set(classNode, base);
      }
      onBase?.(superClass, { scope, adapter, path: anchor }, base, classNode);
      if (base) return base;
      // A base captured through a container alias still observes writes to that
      // class's static slots. Resolve the recorded owner at the alias's own scope.
      const followed = followConstIdentifierInit({ node: superClass, ctx: { scope, adapter, path: anchor } });
      const spine = memberChainKeys(followed.node, member => resolveKey({
        node: member.property,
        computed: member.computed,
        ...followed.ctx,
      }));
      if ((callProof || adapter.method !== 'usage-global')
        && containerSlotWritten(spine.root, [...spine.keys, key], followed.ctx, path.node, inheritedCallPreserves)) return null;
      const parent = resolveToContainer(superClass, scope, new Set(), anchor);
      if ((parent?.type !== 'ClassDeclaration' && parent?.type !== 'ClassExpression')
        || classStaticIsShadowed(parent, key, path, callProof)) return null;
      classNode = parent;
    }
    return null;
  }

  // A static already carried by the captured pure base stays an inherited read.
  // Ask the entry's data, not merely whether some import for that constructor exists.
  function inheritedStaticCarried(node, ctx, name, key) {
    if (!hasConstructorEntry(name) && !hasInheritedConstructorFamily(name)) return false;
    let followed = followConstIdentifierInit({ node, ctx });
    const seen = new Set();
    while (isMemberAccessNode(followed.node) && !seen.has(followed.node) && seen.size < MAX_KEY_DEPTH) {
      seen.add(followed.node);
      const spine = memberChainKeys(followed.node, member => resolveKey({
        node: member.property,
        computed: member.computed,
        ...followed.ctx,
      }));
      if (containerSlotWritten(spine.root, spine.keys, followed.ctx, followed.node, inheritedCallPreserves)) return false;
      const value = resolveMemberAccess(followed.node, followed.ctx.scope, new Set(), followed.ctx.path);
      if (!value) break;
      const at = pathOfNode(followed.ctx.path, value);
      // Source slots use their own scope; freshly emitted imports have no indexed path yet.
      followed = followConstIdentifierInit({
        node: value,
        ctx: { ...followed.ctx, scope: at?.scope ?? followed.ctx.scope, path: at ?? followed.ctx.path },
      });
    }
    const source = moduleDefaultSource({ node: followed.node, ...followed.ctx });
    const imported = source && pureImportSubpath(source, adapter.packages);
    if (imported) return namespaceEntryCarriesStatic(imported, name, key);
    if (!servedRead(followed.node, followed.ctx)?.substituted) return false;
    const entry = resolvePure?.({ kind: 'global', name }, followed.ctx.path, { node: followed.node, path: followed.ctx.path })?.entry;
    return !!entry && namespaceEntryCarriesStatic(`${ getInjector().mode }/${ entry }`, name, key);
  }

  // Only the current proof chain is retained; cyclic captures remain unknown.
  const activeInheritedCalls = new Set();
  // A captured inherited builtin invoked with a class receiver has the same escape
  // policy as a direct builtin call. Resolve at the capture, never from its spelling.
  function inheritedCallPreserves(escape, pairing, path) {
    if (!path || !pairing || pairing.thisArg !== escape?.argument || !escape.call
      || activeInheritedCalls.has(escape.call) || activeInheritedCalls.size >= MAX_KEY_DEPTH) return false;
    const callPath = pathOfNode(path, escape.call);
    if (!callPath) return false;
    activeInheritedCalls.add(escape.call);
    try {
      const followed = followConstIdentifierInit({ node: pairing.callee, ctx: { scope: callPath.scope, adapter, path: callPath } });
      const injector = getInjector?.();
      const imported = followed.node?.type === 'Identifier' && injector?.getPureImport(followed.node.name);
      if (imported && (injector.isOwnPassPureBinding(followed.node.name)
        || adapter.getBinding({ ...followed.ctx, name: followed.node.name })?.importSource === imported.source)) {
        // An earlier emission may have replaced the capture with its pure import.
        const target = pureEntryTarget(imported.entry);
        return !!target && hasOwnStaticDefinition(target.global, target.member);
      }
      const memberPath = pathOfNode(callPath, followed.node);
      if (!memberPath || !isInheritedStaticLookup(memberPath)) return false;
      const key = resolveKey({
        node: memberPath.node.property,
        computed: memberPath.node.computed,
        scope: memberPath.scope,
        adapter,
        path: memberPath,
      });
      if (adapter.method === 'usage-global'
        && containerSlotWritten(
          memberPath.node.object,
          [key],
          { scope: memberPath.scope, adapter, path: memberPath },
          memberPath.node,
          inheritedCallPreserves,
        )) return false;
      const meta = resolveSuperImportName(getInjector?.(), resolveStaticInheritedMember(memberPath, key, memberPath.node.object, true));
      return !!meta && hasOwnStaticDefinition(meta.object, meta.key)
        && !adapter.isMutatedStaticSlot?.(meta.object, meta.key, { node: memberPath.node, path: memberPath });
    } finally {
      activeInheritedCalls.delete(escape.call);
    }
  }

  function classIdAtRead(owner, classNode, path) {
    return owner.id && resolveToContainer(owner.id, path.scope, new Set(), path) === classNode ? owner.id : null;
  }

  // A super lookup starts at the lexical base even when the method is borrowed. Reuse the
  // heritage binding only if it still spells that same builtin at the actual read.
  function superFallbackBase(heritage, parent, name, path, owner, classAnchor, key) {
    const base = unwrapRuntimeExpr(heritage);
    const read = { node: path.node, path };
    const local = parent && classIdAtRead(parent, parent, path);
    if (local) return local;
    if (!base || isMutatedGlobalSlot(adapter, name, read)) return null;
    if (base.type === 'Identifier' && resolveBindingToGlobalName(base, path.scope, new Set(), path) === name) return base;
    if (!adapter.hasBinding?.({ scope: path.scope, name, path, read })) return { type: 'Identifier', name };
    const meta = { kind: 'global', name: 'globalThis' };
    const rootIntact = isPristineProxyGlobal(adapter, meta.name, read);
    const realm = rootIntact && resolvePure?.(meta, path);
    if (realm) return { name, realm };
    const intrinsic = name === 'Object' && !adapter.isMutatedStatic?.('Object.prototype', 'constructor', read);
    // Builtin prototypes name their constructor. Super resolves the lexical base even for a borrowed method.
    const superPrototype = !intrinsic && !parent && !adapter.isMutatedStatic?.(`${ name }.prototype`, 'constructor', read);
    const nativeRealm = rootIntact && adapter.available?.(meta)
      && !adapter.hasBinding?.({ scope: path.scope, name: meta.name, path, read });
    if (nativeRealm || intrinsic || superPrototype) return { name, nativeRealm, intrinsic, superPrototype };
    const objectAccessor = name === 'Object' && adapter.programObjectAccessor?.(path);
    if (objectAccessor) return { name, objectAccessor };
    const subclass = name === 'Object' && !parent && classAnchor && classIdAtRead(owner, classAnchor.node, path);
    if (!subclass) return null;
    // The builtin static accepts a class on ES5 targets and ignores a borrowed receiver.
    if (!adapter.isMutatedStaticSlot?.('Object', 'getPrototypeOf', read)) return { name, subclass };
    // Without an own slot, presence on a closed subclass also proves presence on its base.
    return staticThisIsClosed?.(classAnchor) && !classStaticIsShadowed(classAnchor.node, key, path) ? subclass : null;
  }

  // On the live arm of an immediate presence test the source super read already supplies the method.
  function superReadProvenPresent(path, base, key, builtin) {
    const parent = peelParenAndTSParentPath(path)?.node;
    if (parent?.type === 'ConditionalExpression' && parent.alternate === path.node && parent.consequent.type === 'Identifier') {
      const injector = getInjector?.();
      const { name } = parent.consequent;
      const target = pureEntryTarget(injector?.getPureImport(name)?.entry ?? pureImportEntryOf(path, name, adapter.packages));
      if (target?.global === builtin && target.member === key && (testsStaticWriteFlag(parent.test, builtin, key)
        || testsStaticWriteFlag(parent.test, inheritedStaticOwner(builtin, key), key)
        || testsOriginalStatic(parent.test, key))) return true;
    }
    const guard = parent?.type === 'ConditionalExpression' && unwrapRuntimeExpr(parent.consequent) === path.node && parent.test;
    const test = base.nativeRealm && guard?.type === 'LogicalExpression' && guard.operator === '||'
      && guard.left.type === 'BinaryExpression' && guard.left.operator === '===' && guard.left.right.value === 'undefined'
      && guard.left.left.operator === 'typeof' && guard.left.left.argument?.name === 'globalThis' ? guard.right : guard;
    if (test?.type !== 'BinaryExpression' || test.operator !== 'in' || test.left.value !== key) return false;
    const right = unwrapRuntimeExpr(test.right);
    // A conditional receiver also proves presence when both arms spell the same lexical base.
    const owners = right.type === 'ConditionalExpression' ? [right.consequent, right.alternate] : [right];
    return owners.every(arm => {
      const node = unwrapRuntimeExpr(arm);
      if (base.type === 'Identifier') return node.type === 'Identifier' && node.name === base.name;
      if (base.subclass) return node.type === 'CallExpression' && node.arguments.length === 1
        && node.arguments[0].type === 'Identifier' && node.arguments[0].name === base.subclass.name
        && isMemberAccessNode(node.callee) && !node.callee.computed && node.callee.property.name === 'getPrototypeOf'
        && node.callee.object.type === 'Super';
      if (base.objectAccessor && node.type === 'CallExpression' && !node.arguments.length) {
        return node.callee.type === 'Identifier' && node.callee.name === base.objectAccessor.name
          || resolveObjectName({ objectNode: node, scope: path.scope, adapter, path }) === base.name;
      }
      if (!isMemberAccessNode(node) || node.computed) return false;
      const object = unwrapRuntimeExpr(node.object);
      if (base.superPrototype && node.property.name === 'constructor') return isMemberAccessNode(object) && !object.computed
        && object.property.name === 'prototype' && object.object.type === 'Super';
      if (base.intrinsic && object.type === 'ObjectExpression') return !object.properties.length && node.property.name === 'constructor';
      if (node.property.name !== base.name) return false;
      if (base.nativeRealm) return object.type === 'Identifier' && object.name === 'globalThis';
      const source = base.realm && moduleDefaultSource({ node: object, scope: path.scope, adapter, path });
      return source && pureImportSubpath(source, adapter.packages)?.endsWith(`/${ base.realm.entry }`);
    });
  }

  function isFlatReceiverPattern(path, receiver, alias) {
    if (!isThisReceiver(receiver) && !alias) return false;
    const leaf = path.node.type === 'ThisExpression' && path.parentPath?.node.operator === '??'
      && path.parentPath.node.left === path.node ? path.parentPath.parentPath : path;
    const host = isPropertyNode(leaf.node) ? leaf.parentPath?.parentPath
      : leaf.node.type === 'ObjectPattern' ? leaf.parentPath : leaf;
    if (!((host?.node?.type === 'VariableDeclarator' || host?.node?.type === 'AssignmentExpression'
      || host?.node?.type === 'AssignmentPattern')
      && (host.node.id?.type === 'ObjectPattern' || host.node.left?.type === 'ObjectPattern'))) return false;
    let init = unwrapRuntimeExpr(host.node.init ?? host.node.right);
    while (init) {
      if (isThisReceiver(receiver) ? init.type === 'ThisExpression' : init === receiver) return true;
      if (init.type === 'LogicalExpression' && init.operator === '??') init = unwrapRuntimeExpr(init.left);
      else if (init.type === 'SequenceExpression') init = unwrapRuntimeExpr(init.expressions.at(-1));
      else if (init.type === 'AssignmentExpression' && init.operator === '=') init = unwrapRuntimeExpr(init.right);
      else break;
    }
    return false;
  }

  // `super.X`, static `this.X`, and a stable class name look up the captured base's static
  // surface. provider's `resolveKey` (not staticKeyName) so `super[CONST]` / aliased Symbol.X
  // still resolve
  // `explicitKey` lets a caller resolve `super.<key>` from a path that is INSIDE the static method
  // but is not the `super.<key>` member itself (e.g. the optional-chain deopt check anchors on the
  // trailing instance member's path, which shares the enclosing class + scope). when omitted the key
  // is read off `path.node.property` as usual
  // A call proof requires an intact method even in global mode, where injection may keep possible owners.
  function resolveStaticInheritedMember(path, explicitKey = null, receiver = path.node.object, callProof = false) {
    const key = explicitKey
      ?? resolveKey({ node: path.node.property, computed: path.node.computed, scope: path.scope, adapter });
    if (!key) return null;
    const target = classReceiver(path, key, receiver);
    const namedClass = target?.type && target;
    const info = namedClass ? { classNode: namedClass, isStatic: true } : target ?? findEnclosingClassMember(path);
    // anchor the reassignment proof at the class node (where `extends` captures the base), not the
    // method-nested super site. the extends clause is the sole evaluation point of the superclass
    // alias, so a reassignment after capture - even one textually before the super call inside a
    // method - cannot change super.X resolution. both modes anchor here: anchoring at the super
    // site instead would wrongly bail on an in-method pre-super reassign (missed polyfill)
    const classAnchor = info?.isStatic && pathOfNode(path, info.classNode);
    const thisOrAlias = isThisReceiver(receiver) || Boolean(info?.alias);
    const receiverReadSite = isMemberAccessNode(path.node) && path.node.object === receiver
      || isFlatReceiverPattern(path, receiver, info?.alias);
    const classScope = classAnchor?.scope ?? path.scope;
    const owner = classAnchor?.parentPath?.node.type === 'VariableDeclarator' ? classAnchor.parentPath.node : info?.classNode;
    // A held method still reads its foreign receiver. An escaped heritage supplies the method itself.
    const guardedAlias = !callProof && adapter.method === 'usage-pure' && receiverReadSite;
    if (!info?.isStatic || info.alias && (!classAnchor || classStaticIsShadowed(info.classNode, key, path, callProof, guardedAlias)
      || !guardedAlias && (callProof || adapter.method !== 'usage-global') && !staticThisIsClosed?.(classAnchor))) return null;
    // resolve the `extends` superclass in the CLASS scope, not the method-body scope: the extends
    // clause is evaluated where the class is defined, so a method-local shadow (`static m() { const
    // Array = Object; super.from() }`) must not be seen - using the method scope follows the wrong
    // binding and drops the inherited-static polyfill (ie:11). classAnchor is the class node path
    let fallbackOwner = namedClass && classAnchor?.parentPath?.parentPath?.node.kind === 'var' && adapter.method === 'usage-pure'
      && !varInitDominatesUsage({
        declaratorNode: owner,
        usagePath: path,
        usageNode: receiver,
        kind: 'var',
        adapter,
        allowDeferred: true,
      }) ? receiver : null;
    if (fallbackOwner && (callProof || !receiverReadSite)) return null;
    let thisMayShadow = false;
    if (classAnchor && (callProof || adapter.method === 'usage-pure')) {
      if (owner.id && adapter.hasObservedSlotWrite?.(owner.id.name, ['__proto__'], owner, path, path.node)) return null;
      if (namedClass || info.alias || isThisReceiver(receiver)) {
        const ownSlotUncertain = classOwnStatic(info.classNode, key, path, classScope, classAnchor) === undefined
          || owner.id && adapter.classSlotDeletion?.(owner, key, path) === 'possible';
        const ownerWritten = !namedClass && owner.id && adapter.isWrittenContainerSlot?.(
          owner.id.name,
          [key],
          owner,
          path,
          path.node,
          inheritedCallPreserves,
        );
        if (ownSlotUncertain || ownerWritten || !namedClass && descendantShadowsStatic?.(classAnchor, key)) {
          // A guarded read can supply a missing inherited method on this particular class.
          // A borrowed call must still read its actual receiver, including getters and proxies.
          if (callProof || !receiverReadSite) return null;
          if (!thisOrAlias && (!owner.id || !namedClass && !classIdAtRead(owner, info.classNode, path))) return null;
          thisMayShadow = thisOrAlias;
          fallbackOwner = thisOrAlias || namedClass ? receiver : owner.id;
        }
      }
    }
    if (namedClass && !fallbackOwner && classStaticIsShadowed(namedClass, key, path, callProof)) return null;
    const declaredBase = unwrapRuntimeExpr(info.classNode.superClass);
    const captured = namedClass && classAnchor && declaredBase && !callProof
      && adapter.method === 'usage-pure' && adapter.mutatedStatics?.size && (adapter.originalRealmCapture?.(info.classNode)
        ?? capturedRealmConstructor(declaredBase, { scope: classScope, adapter, path: classAnchor }, true));
    const repeatedBase = captured && hasOwnStaticDefinition(captured.name, key) ? captured.name : null;
    let carried = false;
    let open = false;
    let heritage;
    let parent;
    const meta = buildSuperStaticMeta(
      info.classNode,
      key,
      () => inheritedBaseName(
        info.classNode,
        key,
        path,
        (node, ctx, name, base) => {
          if (adapter.method === 'usage-pure') {
            heritage = node;
            if (base !== info.classNode) parent ??= base;
            carried = !!name && inheritedStaticCarried(node, ctx, name, key);
          } else open ||= !!namedClass && (!!base.decorators?.length || classStaticSlotMember(base, key) === undefined)
            || containerSlotWritten(node, [key], ctx, path.node, inheritedCallPreserves, true);
        },
        callProof,
      ) ?? repeatedBase,
      adapter.isMutatedStaticSlot ?? adapter.isMutatedStatic,
    );
    // The escape belongs to the class even when its base has only union candidates.
    if (adapter.method === 'usage-global' && namedClass) open ||= containerSlotWritten(
      receiver,
      [key],
      { scope: path.scope, adapter, path },
      path.node,
      inheritedCallPreserves,
      true,
    );
    function applyInheritedReceiver() {
      const inherited = inheritedStaticOwner(meta.object, key);
      const fallbackStatic = !callProof && adapter.method === 'usage-pure' && (inherited || hasOwnStaticDefinition(meta.object, key));
      const nativeBase = fallbackStatic && (inherited || NATIVE_STATIC_OWNERS.has(meta.object) || meta.object === repeatedBase);
      const classMayShadow = !!fallbackOwner;
      const missing = nativeBase && (namedClass || info.alias || isThisReceiver(receiver) || receiver?.type === 'Super')
        && receiverReadSite
        && adapter.staticInstallMayBeMissing?.(meta.object, key, path, null, false, meta, meta.object === repeatedBase && captured);
      const rebindable = info.method?.kind || unwrapRuntimeExpr(info.method?.value)?.type === 'FunctionExpression';
      const openMethod = fallbackStatic && thisOrAlias && classAnchor && rebindable
        && (info.returned || !staticThisIsClosed?.(classAnchor));
      const borrowed = fallbackStatic && thisOrAlias && classAnchor && (openMethod || thisMayShadow);
      if (borrowed) {
        if (carried || !receiverReadSite) return null;
        fallbackOwner = receiver;
      }
      if (missing) {
        if (meta.object === repeatedBase) {
          const writer = meta.selectedWriter.receiverWriter ?? meta.selectedWriter;
          // A class keeps the base it captured, even when the realm is replaced before the call.
          writer.classHeritage = true;
        }
        if (receiver.type === 'Super') {
          fallbackOwner = superFallbackBase(heritage, parent, meta.object, path, owner, classAnchor, key);
          if (fallbackOwner && superReadProvenPresent(path, fallbackOwner, key, meta.object)) return null;
        } else if (!borrowed) fallbackOwner = namedClass || classAnchor && staticThisIsClosed?.(classAnchor)
          ? receiver : classIdAtRead(owner, info.classNode, path);
      }
      if (fallbackOwner) {
        if (!(nativeBase || borrowed)
          || !missing && (!borrowed && path.node.computed || isDeoptedStaticRead({ meta, adapter, path }))) return null;
        meta.inheritedFallbackOwner = fallbackOwner;
        // The heritage walk already excludes a shadowing parent. An own property still wins on this class.
        if (!borrowed && (classMayShadow || !missing && !parent)) meta.ownStaticFallback = true;
        if (borrowed) {
          const spec = { owner: inherited ?? meta.object, program: rootProgramOf(classAnchor) };
          if (getInjector) spec.capture = (injectImport, needsRef) => getInjector().nativeStaticCapture(spec, key, injectImport, needsRef);
          meta.borrowedStatic = spec;
        }
        meta.inheritedKeyEffect = isMemberAccessNode(path.node) && path.node.computed && callArgumentMayBeObserved(path.node.property);
      }
      if (carried) meta.inheritedStaticCarried = true;
      if (namedClass || info.alias) meta.inheritedReceiver = receiver;
      // An opaque handout can expose any inherited static. A captured builtin's
      // `.call(Subclass)` is accounted for by the same proof used by pure reads.
      if (adapter.method === 'usage-global') meta.unnamedStaticOwner = open ? meta.object : null;
      // A tag also binds the subclass, but neither plain replacement nor call dispatch
      // represents that invocation. Pure keeps it native; global still injects its static.
      if (isTaggedTemplateTagPosition(peelParenAndTSParentPath(path)?.node, path.node)) meta.inheritedTag = true;
      return meta;
    }
    if (meta && !applyInheritedReceiver()) return null;
    // a base the class may have captured under ANOTHER value - a conditional or closure write the
    // dominance proof cannot settle - unions its written constructors' statics beside the primary,
    // exactly as a member read off the same slot does (usage-global over-inject-safe; the union
    // choke leaves pure metas untouched). resolved in the class scope and anchored at the class
    // node, where `extends` captured the base, and taking that base WHOLE in whatever shape it is
    // spelled - a bare alias, a container hop (`ns.Base`), an array slot, an optional hop, an
    // IIFE - because the axis asks what VALUE the clause captured, never how it was written. an
    // Identifier-only gate read every hop as no base at all, so a class extending one lost the
    // alternatives its member-read sibling (`ns.Base.from()`) enumerates off that very slot; the
    // container leg of the axis is that sibling's own walk, run here with its union sink
    const superClass = attachUnionExtras ? peelProxyGlobalObject(
      info.classNode.superClass,
      adapter.isMutatedStaticSlot ?? adapter.isMutatedStatic,
    ) : null;
    if (superClass) {
      // an UNRESOLVED base still reaches every constructor written into its slot, and `super.X`
      // dispatches whichever one ran - so the enumeration rides the typeless carrier the member
      // producer's own null-object meta is. dropped again when nothing enumerates, so a base that
      // names no value keeps injecting nothing, and pure keeps `null` throughout (the choke is
      // usage-global-only, so its extras are always empty there)
      const carrier = meta ?? { kind: 'property', object: null, key, placement: 'static', inheritedStatic: true };
      const containerWalkObjects = [];
      containerReceiverName?.({
        node: superClass,
        scope: classScope,
        adapter,
        path: classAnchor ?? path,
        unionSink: containerWalkObjects,
      });
      attachUnionExtras(carrier, {
        objectNode: superClass,
        computedKeyNode: null,
        primaryObject: carrier.object,
        primaryKey: key,
        scope: classScope,
        adapter,
        path: classAnchor ?? path,
        containerWalkObjects,
      });
      const candidates = carrier.extraCandidates;
      if (candidates) for (const extra of candidates) {
        extra.inheritedStatic = true;
        if (open) extra.unnamedStaticOwner = extra.object;
      }
      if (!meta) return carrier.extraCandidates?.length ? carrier : null;
    }
    return meta;
  }

  let superTypeCache = new WeakMap();

  let ownNamesCache = new WeakMap();
  function getOwnNames(classBodyNode, kind, scope) {
    let cached = ownNamesCache.get(classBodyNode);
    if (!cached) ownNamesCache.set(classBodyNode, cached = { instance: null, static: null });
    if (cached[kind]) return cached[kind];
    const names = new Set();
    const wantStatic = kind === 'static';
    for (const m of classBodyNode.body) {
      if (isClassMember(m) && !isNonEmittedDeclarationNode(m) && !!m.static === wantStatic) {
        // canonical resolveKey (not staticKeyName) so a computed own member `static [CONST]`
        // resolves to its name and correctly shadows `this.<name>`. a well-known-symbol member
        // (key "Symbol.x") is EXCLUDED: its polyfill is self-referential (getIterator dispatches to
        // this[Symbol.iterator]) so an own symbol member is reached, not shadowed - only plain
        // string property names gate the this.X polyfill bail
        const name = resolveKey({ node: m.key, computed: m.computed, scope, adapter });
        if (name && !name.startsWith('Symbol.')) names.add(name);
      }
    }
    cached[kind] = names;
    return names;
  }

  // `this.X` shadowed when class declares own `X` of the matching kind (static / instance).
  // nested non-arrow fn rebinds `this` -> ownership can't be proven there
  function isShadowedByClassOwnMember(path, key) {
    if (typeof key !== 'string') return false;
    const info = findEnclosingClassMember(path);
    if (!info || !t.isClassBody(info.classBodyNode)) return false;
    // resolve computed keys in the CLASS-definition scope (where `[CONST]` is evaluated), not a
    // method-local shadow - mirrors the extends-clause scope choice in resolveStaticInheritedMember
    const anchor = ancestorPathOf(path, info.classNode);
    const classScope = anchor?.scope ?? path.scope;
    if (info.isStatic && !key.startsWith('Symbol.') && hasStaticDefinitionKey(key)) {
      const own = classOwnStatic(info.classNode, key, path, classScope, anchor);
      const owner = anchor?.parentPath?.node.type === 'VariableDeclarator' ? anchor.parentPath.node : info.classNode;
      return !!own && !adapter.classSlotDeletion?.(owner, key, path);
    }
    return getOwnNames(info.classBodyNode, info.isStatic ? 'static' : 'instance', classScope).has(key);
  }

  function reset() {
    enclosingCache = new WeakMap();
    ownNamesCache = new WeakMap();
    superTypeCache = new WeakMap();
  }

  // true when `path` lives inside a static method or static block - `this` there is the
  // constructor, so unshadowed `this.X` reads the super class's static surface
  function isInStaticContext(path) {
    return !!findEnclosingClassMember(path)?.isStatic;
  }

  // gates static-inheritance dispatch + instance-fallback bail. peel parens / TS casts on
  // the object so `(this as any).X` / `(super).X` still route to static dispatch. direct
  // type-string checks because estree-compat's `types` doesn't export `isSuper`
  // A sourced iterator on this reads its method through the iterator helper, even in a static member.
  function isInheritedStaticLookup(path, meta) {
    const obj = unwrapRuntimeExpr(path.node.object);
    const objType = obj?.type;
    if (objType === 'Super') return true;
    if (objType === 'ThisExpression') {
      if (meta && isSourcedSymbolIteratorMeta(meta)) return false;
      const key = meta?.key ?? resolveKey({ node: path.node.property, computed: path.node.computed, scope: path.scope, adapter, path });
      if (key && !hasStaticDefinitionKey(key) && hasFunctionInstanceDefinition(key)) return false;
      return isInStaticContext(path);
    }
    return (!meta?.object || meta.inheritedStatic || !isKnownGlobalName(meta.object))
      && !!classReceiver(path, meta?.key);
  }

  // Patterns over static `this`, and global patterns/tests over named classes, read the same
  // inherited surface as members. The two emitters build this factory differently - unplugin per transform, babel ONCE
  // per plugin instance with `reset()` doing the per-file isolation - so the hook MUTATES the
  // shared per-instance adapter. unplugin saves/restores the hook with its other per-transform
  // slots: leaving this closure installed would retain the last transform's injector and AST
  adapter.resolveClassStaticHost = function (path, key, receiver = null, aliasOnly = false) {
    if (receiver) {
      if (key === null) {
        const target = classReceiver(path, null, receiver, true);
        return Boolean(aliasOnly ? target?.alias : target?.type || target?.alias);
      }
      const target = classReceiver(path, key, receiver);
      return (aliasOnly ? target?.alias : target?.type || target?.alias)
        ? resolveStaticInheritedMember(path, key, receiver) : null;
    }
    if (key === null) return isInStaticContext(path);
    if (!isInStaticContext(path) || isShadowedByClassOwnMember(path, key)) return null;
    return resolveStaticInheritedMember(path, key, isThisReceiver(path.node.object) ? path.node.object : { type: 'ThisExpression' });
  };

  return {
    resolveStaticInheritedMember,
    isInStaticContext,
    isInheritedStaticLookup,
    isShadowedByClassOwnMember,
    reset,
  };
}
