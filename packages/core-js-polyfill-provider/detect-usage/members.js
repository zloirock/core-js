// member-expression resolution + `key in obj` BinaryExpression handler. produces meta for
// the polyfill resolver (kind / object / key / placement) and seeds `handledObjects` so
// downstream identifier visits don't double-process subsumed receiver chains
import {
  asProxyGlobalName,
  bindingDeclaratorNode,
  bindingPolyfillHint,
  trustedIdentifierAliasWrite,
  callArgumentMayBeObserved,
  CHAIN_HOP_WRAPPER_TYPES,
  claimDeleteOperand,
  climbTransparentWrapperPath,
  collectFoldedReceiverSideEffects,
  containerSlotWritten,
  followConstIdentifierInit,
  findNodeSlot,
  pathOfNode,
  deleteHostAboveChain,
  deleteOverOpenContinuation,
  definedBranchOfGuardConditional,
  getFallbackBranchSlots,
  isMemberAccessNode,
  isDestructurePattern,
  isAliasProxyRoot,
  isForXWriteTarget,
  isMemberMutationContext,
  peelTransparentExprAncestorPath,
  isMemberWriteHost,
  logicalSlotPatchHost,
  isDeoptedStaticRead,
  isMutatedStaticPair,
  isMutatedGlobalSlot,
  isPristineProxyGlobal,
  isReusableReceiver,
  isQuietLiteralOperand,
  CENSUS_STATIC_RECEIVERS,
  PARAMETER_STATIC_SOURCES,
  sourceCensusFact,
  isTaggedTemplateTagPosition,
  mayHaveSideEffects,
  memberChainEndPath,
  memberKeyName,
  memberKeepsReceiverThrow,
  memberProxyHopName,
  nestedSequenceValueSpelling,
  nodeCarriesSourceSpan,
  nodePositionKey,
  peelNestedSequenceExpressions,
  peelParenAndTSParentPath,
  peelSequenceTail,
  peelFallbackReceiver,
  POSSIBLE_GLOBAL_OBJECTS,
  privateNameSpelling,
  proxyNavEffectsHarvestable,
  reassignmentBlocksGlobalResolve,
  runStandsInLoweredGuardTest,
  rootProgramOf,
  findNearestVarScopeOwner,
  SKIPPABLE_WRAPPER_TYPES,
  spineHasOptionalHop,
  subtreeContainsNode,
  propertyKeyName,
  provablyPrecedes,
  positionDisposition,
  POSITION_CONSUMES,
  staticMemberKeyName,
  staticStringKey,
  stepOverChainWrappers,
  testsOriginalStatic,
  testsStaticWriteFlag,
  unwrapRuntimeExpr,
  isTransparentWrapper,
  patternEdgeSide,
  peelChainAssignment,
  unwrapTransparentSeq,
} from '../helpers/ast-patterns.js';
import { pureImportSourceEntry, pureImportSubpath } from '../helpers/path-normalize.js';
import {
  GET_ITERATOR_ENTRY,
  IS_ITERABLE_ENTRY,
  NATIVE_STATIC_OWNERS,
  isKnownGlobalName,
  staticReceiverHint,
  SYMBOL_ITERATOR_PURE_RESULT,
  isSourcedSymbolIteratorMeta,
  symbolKeyToEntry,
} from './globals.js';
import {
  aliasWriteCtorNames,
  attachMemberUnionExtras,
  buildDestructuringInitMeta,
  decidedRunningOperand,
  decidingFallbackLeft,
  flattenFallbackBranches,
  forOfHeadLeftAlwaysYields,
  guardedInstanceLeaf,
  guardableSelectionArms,
  repeatedSelectionOwners,
  importedStaticReadMeta,
  navigatedChainKeys,
  navigatedSelectionArms,
  nestedAssignmentStatementOf,
  staticContainerReceiverName,
  containerReceiverWithPrimary,
  unionKeyedCarrierRides,
  discardRescueNodesWithReads,
  provenRealmCallName,
} from './destructure.js';
import {
  hasOwnStaticDefinition,
  hasStaticDefinitionKey,
  resolve as resolveBuiltIn,
} from '../index.js';
import { binaryOperatorResultKind, unaryOperatorResultKind } from '../resolve-node-type/value-ops.js';
import { planCaptureSiblings, planNestedKeyedPatternCapture } from '../destructure-host-shape.js';
import {
  aliasRootedReadMayThrow,
  pristineRealmHopKey,
  callValueCanBeUndefined,
  proxyCollapseConsumer,
  proxyCollapseBase,
  asSymbolRef,
  decidedReceiverSpelling,
  descendToChainRoot,
  findChainRootCallExpression,
  isSymbolSourcedKey,
  collectChainAssignsThroughMemberChain,
  seBearingChainRootCall,
  computedKeyWellKnownSymbolName,
  symbolSourcedFoldedKey,
  ownChainOptionalCount,
  canCollapseDeletedNavigation,
  findProxyGlobal,
  foldableRealmHop,
  inlineCallHasObservableEffects,
  discardedIdentifierMayThrow,
  keySideEffectsOnly,
  observablePrefixOperand,
  inlineCallProxyGlobalRoot,
  inlineCallReturnExpression,
  interopDefaultProxyName,
  isCallShape,
  isKnownStaticGlobal,
  isStaticPlacement,
  maximalProxyGlobalPrefix,
  mutationGuardKeepingHop,
  keptProbeStore,
  navHasUnresolvableProxyHop,
  carriesRealmAlias,
  peelChainRootValue,
  prependChainAssignmentEffect,
  peelReceiverSequenceTail,
  proxyGlobalRootName,
  proxyHopLacksPureEntry,
  realmHopKeyName,
  effectfulRealmHop,
  realmRootIsSpellable,
  requireBoundProxyGlobalName,
  resolveKey,
  globalProxyMemberName,
  capturedRealmConstructor,
  memberTargetTakesExtraction,
  guardedNavPassthroughPlan,
  resolveObjectName,
  storedUserAssignmentOf,
  storedValueConsumedAbove,
  storeReadHopOptional,
  unwrapParensCollectingEffects,
  chainReadsThroughSeal,
  chainSealsAShortCircuit,
  navValueCanShortCircuit,
  storedGuardReadsThroughProbe,
  sealedLayerBetween,
  ownChainOptionalObjects,
  navHopChain,
  unbackedProxyHopKey,
  receiverSequenceTailKeys,
  proxyReceiverValueCanBeUndefined,
  proxyGlobalMemberCtorPureSwap,
  claimAlreadyRendered,
  readKeepingAdapter,
} from './resolve.js';
import { isOwnSealedBindTagRead, ownEmittedLogicalPatch, ownOutputTests, ownStaticWriteReceiver } from './own-output.js';
import { identifier, memberExpression, planReceiverMemo } from '../render.js';

// A logical patch's implicit read takes an instance dispatcher before its conditional write.
// Source and prior-output refusals precede resolution; the query never imports or edits.
// The target read and key can change the receiver before the fallback. Reuse the common
// snapshot decision; the live RHS is read only by the renderer.
export function planLogicalSlotPatch(meta, path, { tests, skippedNodes, resolvePure, ctx = null }) {
  const patch = logicalSlotPatchHost(path);
  if (!patch || ownEmittedLogicalPatch(path, patch, tests)) return null;
  const pure = resolvePure(meta, path);
  if (pure?.kind !== 'instance' || skippedNodes.has(patch.host)) return null;
  return {
    ...patch,
    pure,
    path,
    adapter: ctx?.adapter,
    key: meta.key,
    computed: !!path.node.computed,
    keyNode: path.node.property,
    receiverMemo: planReceiverMemo(patch.receiverNode, { interveningEffects: true, ctx }),
  };
}

function guardComparatorName(name) {
  return POSSIBLE_GLOBAL_OBJECTS.has(name) ? 'globalThis' : name;
}

// is this read the RAW branch of a ctor-identity guard this plugin already emitted (`M === _Map ?
// _Map$groupBy : M.groupBy`)? a second pass over its own output sees the alternate as an ordinary
// read off a written binding and would guard it again, twice per read
function insideEmittedCtorGuardBranch(path, adapter, receiver, candidate = 'globalThis') {
  if (receiver?.type !== 'Identifier') return false;
  const expected = guardComparatorName(candidate);
  for (let up = path?.parentPath, child = path?.node; up?.node; child = up.node, up = up.parentPath) {
    const { node } = up;
    if (node.type !== 'ConditionalExpression' || node.alternate !== child) {
      if (isMemberAccessNode(node) && node.object === child || isCallShape(node) && node.callee === child
        || node.type === 'BinaryExpression' && node.operator === 'in' && node.left === child
        || SKIPPABLE_WRAPPER_TYPES.has(node.type)) continue;
      break;
    }
    const { test } = node;
    // An intervening test can assign the receiver before its alternate reads it.
    if (test?.type !== 'BinaryExpression' || test.operator !== '===') break;
    const side = test.left.name === receiver.name ? test.right : test.right.name === receiver.name ? test.left : null;
    // Under a local shadow the comparator is an imported realm's property.
    // Other known constructors can be tested inside this candidate's alternate.
    const qualified = isMemberAccessNode(side);
    const id = qualified ? side.object : side;
    if (id?.type !== 'Identifier') break;
    const binding = adapter.getBinding?.({ scope: up.scope, name: id.name, path: up, read: id });
    if (qualified) {
      if (binding?.polyfillHint !== 'globalThis') break;
    } else if (binding) {
      if (guardComparatorName(binding.polyfillHint) === expected) return true;
      continue;
    }
    const name = qualified ? staticMemberKeyName(side) : id.name;
    if (!isKnownGlobalName(name) || isMutatedGlobalSlot(adapter, name, { node: side, path: up })) break;
    if (name === expected) return true;
  }
  return false;
}

// direct `X.prototype.Y` -> instance-method meta on X. indirect alias (`const P = X.prototype`
// / `const { prototype: P } = X`) is picked up by type engine's `resolvePrototypeAsInstance`
// via `enhanceMeta`, not here
function tryBuildPrototypeMeta({ obj, key, scope, adapter, path }) {
  if (obj.type !== 'MemberExpression' && obj.type !== 'OptionalMemberExpression') return null;
  if (resolveKey({ node: obj.property, computed: obj.computed, scope, adapter, path }) !== 'prototype') return null;
  const protoName = resolveObjectName({ objectNode: obj.object, scope, adapter, path, repeatedReceiver: true });
  return protoName ? { kind: 'property', object: protoName, key, placement: 'prototype' } : null;
}

// true when a member ABOVE this one in the chain resolves to a receiver-WRAPPING `instance` polyfill
// (`_nameMaybeFunction(recv)` / `_flatMaybeArray(recv)`): such a leaf keeps the whole chain as a runtime
// receiver, so the optional rebind keeps the chain-root call LIVE (its inner must be visitor-rewritten).
// if NO wrapper sits above - the chain instead navigates a polyfilled ctor's prototype (`_Map.prototype.has`,
// whose leaf `resolveMeta` is null) or collapses to a ctor / static - the call is DROPPED, subsuming its
// inner. mirrors babel exactly: REBIND iff the leaf is a Maybe-wrapper, COLLAPSE for everything reached
// via `_Ctor...`. walks outward through the consuming member chain, peeling parser wrappers
function hasInstanceWrapperAbove({ path, scope, adapter, resolveMeta }) {
  if (!resolveMeta) return false;
  let parentPath = path?.parentPath;
  while (parentPath) {
    const type = parentPath.node?.type;
    if (SKIPPABLE_WRAPPER_TYPES.has(type)) {
      parentPath = parentPath.parentPath;
      continue;
    }
    if (type !== 'MemberExpression' && type !== 'OptionalMemberExpression') return false;
    const meta = buildMemberMeta({ node: parentPath.node, scope, adapter, path: parentPath });
    // a `[Symbol.iterator]` leaf is also a receiver-WRAPPING helper (`_getIteratorMethod(recv)`) but
    // `resolveMeta` does not classify the computed symbol key, so match it by key - gated on the
    // symbol provenance so a string-spelled `['Symbol.iterator']` (kept raw) doesn't count as a wrapper
    if (meta && (isSourcedSymbolIteratorMeta(meta)
      || resolveMeta(meta, parentPath)?.kind === 'instance')) return true;
    parentPath = parentPath.parentPath;
  }
  return false;
}

// collapse plan for a multi-hop proxy-global receiver whose root the BARE-Identifier collapse cannot
// own (`(() => globalThis)().self.Array`, `(c++, globalThis.self).Array`, `(q = globalThis).self.Array`):
// the proxy hop (`.self`) reads an undefined intermediate off the global object on hosts without it
// (ie:11 / Node throw), and `maximalProxyGlobalPrefix` / `findProxyGlobal` validate only bare-Identifier
// roots, so those roots never collapse and the hop survives verbatim. an Identifier root reached through
// a sequence prefix or a value-bare chain-assignment is IN scope here - what this plan adds over the
// standard collapse is the call proof and rescue for the prefix the collapse drops. Returns the
// resolved root name and source rescue set; the common inner plan collects effects and selects the
// landing. Null unless the receiver is `<root>.<proxy-hop>.<leaf>` - a
// single hop (`(() => globalThis)().Array`) has no undefined intermediate to drop
function resolveCallRootedProxyCollapse({ receiver, scope, adapter, path }) {
  if (receiver?.type !== 'MemberExpression' && receiver?.type !== 'OptionalMemberExpression') return null;
  const hop = receiver.object;
  // the immediate hop is normally a proxy-nav MEMBER (`<call>.self` / `.window`); a SE-wrapping
  // SequenceExpression (`(c++, globalThis.self).Array`) hides that member as its TAIL - peel to it for the
  // key/root checks, but harvest SE from the WHOLE original `hop` below (`collectFoldedReceiverSideEffects`
  // recurses in source order, so nested sequences keep evaluation order). the peel is unconditional
  // because it is idempotent for a bare member, and gating it on a RAW sequence type read the same
  // source two ways: a parser that keeps wrapper NODES puts one between the member and its consumer
  // (`(eff(), nav).X` under `createParenthesizedExpressions`, the shape oxc always hands the other
  // leg), and the gate then declined the whole plan - the hops survived raw off the pure root
  const hopMember = peelReceiverSequenceTail(hop);
  if (hopMember?.type !== 'MemberExpression' && hopMember?.type !== 'OptionalMemberExpression') return null;
  // the immediate hop must be a proxy navigation (`<call>.self` / `.window`): its own leaf key has to
  // be a proxy-global name. `resolveObjectName(hop)` is too weak - it returns truthy for a real ctor
  // leaf (`<root>.self.Map` resolves `'Map'`), wrongly accepting `globalThis.self.Map.prototype` as
  // proxy navigation and dropping `Map` to `_globalThis.prototype` (undefined off-engine)
  const hopKey = resolveKey({ node: hopMember.property, computed: hopMember.computed, bailOnSideEffectKey: true, scope, adapter, path });
  // ... and a pristine one: a MUTATED hop slot holds the user's own object, so the run stops below it and
  // the hop stays spelled, as every other collapse keeps it (`maximalProxyGlobalPrefix`)
  if (!hopKey || !isPristineProxyGlobal(adapter, hopKey, path && { node: hopMember, path })) return null;
  // The whole receiver must still prove the realm; a quiet last hop does not erase an
  // effectful key below it. Read that proof before the root-only landing question.
  if (!asProxyGlobalName(resolveObjectName({ objectNode: hopMember, scope, adapter, path }))) return null;
  // a chain-ASSIGN root whose VALUE is a NAVIGATION is not this plan's shape: it leaked in through
  // `resolveObjectName`, which peels the assignment and reports the value's LEAF
  // (`(k = globalThis.self)?.self` -> 'self') as the "root" - the render then substituted the leaf's
  // ponyfill where every sibling path substitutes the chain ROOT (one object at runtime, a diverging
  // import set). the standard collapse anchors through assignments now, so it owns that shape. an assign
  // storing a BARE identifier (`(q = globalThis).self`) stays: there the peel reports the actual root,
  // and this plan's SE harvest is what keeps the sequence-prefixed twins of that shape collapsing
  const { value: caValue, outer: caOuter } = peelChainAssignment(descendToChainRoot(hopMember).root ?? hopMember);
  if (caOuter && peelReceiverSequenceTail(caValue)?.type !== 'Identifier') return null;
  // resolve the CHAIN ROOT global, matching the Identifier collapse which substitutes the ROOT (not the
  // leaf hop): walk past the proxy hops to the call and resolve it by inlining. `.window` / `.self` chains
  // alike then read off the always-pure `_globalThis`, where the leaf-hop `window` may carry no pure entry
  const rootName = proxyGlobalChainRootName({ node: hopMember, scope, adapter, path });
  if (!rootName) return null;
  // Preserve the root call and sequence prefixes when the quiet navigation collapses.
  const rescue = seedChainRootCallRescue({ node: receiver, scope, adapter, path });
  return { rootName, rescue };
}

// A collapse must read the source alias at its trusted write. A ponyfill import is
// already a rendered root: its remaining hops belong to a probe, not another fold.
export function collapseRootHoldsItsGlobal(root, aliasCtx) {
  if (root?.type !== 'Identifier' || POSSIBLE_GLOBAL_OBJECTS.has(root.name)) return true;
  const { scope, adapter, path } = aliasCtx;
  const binding = adapter.getBinding?.({ scope, name: root.name, path });
  if (binding?.importSource && POSSIBLE_GLOBAL_OBJECTS.has(bindingPolyfillHint({ binding, scope, name: root.name, adapter }))) {
    return false;
  }
  return (binding?.constantViolations?.length ?? 0) <= 1
    || !!trustedIdentifierAliasWrite({ scope, name: root.name, adapter, path, readNode: root });
}

// Source product of an inward realm collapse. The root, outermost store and effects
// retain source identity; nothing is injected or mutated. `root` and `keptStore` can
// carry proofs already obtained by the receiver's prefix/guard admission. Otherwise
// every erased hop must be pristine and quiet, and a call needs explicit defined-yield
// permission. A bare hop fold cannot replay an observable call; receiver plans own
// that separate rescue channel: `rootName` supplies its resolved value and `rescue`
// its retained call. `valueConsumer` describes a whole destructuring source: a live
// fallback or absentable probe must keep that value; ordinary navigation keeps an
// alias instead. Delete can land navigation on the root while a retained write still
// stores the ordinary, deepest backed value. Without a scope context the root is
// classified by name and only its own entry can supply the landing.
// A nullable alias needs a retained plain static `reader` to inherit its erased throw.
export function planInnerProxyCollapse(node, {
  aliasCtx = null,
  resolvePure,
  root = null,
  rootName = null,
  keptStore,
  rescue = null,
  allowOptional = false,
  provenCallRoot = false,
  deleteFold = false,
  valueConsumer = null,
  reader = null,
}) {
  if (effectfulRealmHop(reader, aliasCtx) && unwrapRuntimeExpr(reader.object) === node) return null;
  if (!deleteFold && storedGuardReadsThroughProbe(node, resolvePure, aliasCtx)) return null;
  if (valueConsumer) {
    if (!isDestructurePattern(valueConsumer.target) || valueConsumer.observed
      || !navHasUnresolvableProxyHop(node, resolvePure, aliasCtx)
      || proxyReceiverValueCanBeUndefined(node, resolvePure, aliasCtx, {
        observableRead: !!storedUserAssignmentOf(aliasCtx?.path),
      })) return null;
    // A whole source fold has no retained member at which to replay a computed key.
    for (let hop = node; isMemberAccessNode(hop); hop = hop.object) if (hop.computed) return null;
  }
  const admittedRoot = !!root;
  let resolvedValue = !!rootName;
  if (!root && !rootName) {
    let cur = node;
    while (isMemberAccessNode(cur)) {
      if (!pristineRealmHopKey(cur, aliasCtx, { allowOptional })) return null;
      cur = peelChainRootValue(cur.object);
    }
    root = cur;
  }
  const sourceRoot = descendToChainRoot(node).root;
  const keptWrite = peelChainAssignment(sourceRoot).outer;
  const effects = collectFoldedReceiverSideEffects(node, {
    rescue: rescue && new Set(rescue),
    ctx: aliasCtx,
    observePrefix: observablePrefixOperand,
    preserveSourceReads: root?.type === 'CallExpression',
  });
  if (root?.type === 'CallExpression' && aliasCtx && !keptWrite && provenCallRoot) {
    for (let scan = node; isMemberAccessNode(scan); scan = peelReceiverSequenceTail(scan.object)) {
      if (scan.optional && (!allowOptional
        || proxyReceiverValueCanBeUndefined(peelReceiverSequenceTail(scan.object), resolvePure, aliasCtx))) return null;
    }
    const rootId = inlineCallProxyGlobalRoot({ callNode: root, ...aliasCtx, rejectConditional: true });
    if (!rootId || callValueCanBeUndefined(root, aliasCtx, resolvePure)
      || inlineCallHasObservableEffects({ callNode: root, ...aliasCtx })) return null;
    rootName = POSSIBLE_GLOBAL_OBJECTS.has(rootId.name) ? rootId.name
      : resolveObjectName({ objectNode: rootId, ...aliasCtx });
    resolvedValue = true;
  }
  if (!resolvedValue && root?.type !== 'Identifier') return null;
  keptStore ??= keptWrite && keptProbeStore(node, resolvePure, aliasCtx);
  const writeStoreSpellable = !keptStore;
  if (!resolvedValue && isAliasProxyRoot(root, aliasCtx) && !valueConsumer) {
    // Keeping a nullable binding does not keep the erased read through it: an
    // outer optional or computed member could skip or postpone its exception.
    if (aliasRootedReadMayThrow(root, resolvePure, aliasCtx)
      && !(memberKeepsReceiverThrow(reader) && unwrapRuntimeExpr(reader.object) === node)) return null;
    // A claimless alias carrier still reads its unbacked hop after its prefix or write.
    // Replaying the setup and substituting the alias would lose that read on an absent host.
    const carriesAlias = !!effects.length && peelChainRootValue(sourceRoot) === root;
    if (carriesAlias && !deleteFold && navHasUnresolvableProxyHop(node, resolvePure, aliasCtx)) return null;
    if (!deleteFold && nodeCarriesSourceSpan(root) && !proxyRunLandingPure({
      navNode: node,
      ctx: aliasCtx,
      resolvePure,
      rootName: proxyGlobalRootName({ node: root, ...aliasCtx }),
    })) return null;
    if (!admittedRoot) {
      const { scope, adapter, path } = aliasCtx;
      if (adapter.getBinding({ scope, name: root.name })?.polyfillHint
        || !collapseRootHoldsItsGlobal(root, aliasCtx)) return null;
      const name = resolveObjectName({ objectNode: root, scope, adapter, path });
      if (!name || !isPristineProxyGlobal(adapter, name)) return null;
    }
    return {
      aliasRoot: root,
      effects,
      keptWrite,
      carriesAlias,
      writeStoreSpellable: writeStoreSpellable || unwrapRuntimeExpr(keptWrite?.right) === root,
    };
  }
  if (!resolvedValue) {
    if ((!valueConsumer && !POSSIBLE_GLOBAL_OBJECTS.has(root.name))
      || (aliasCtx && !proxyGlobalRootName({ node: root, ...aliasCtx }))) return null;
    rootName = root.name;
  }
  const pure = aliasCtx ? proxyRunLandingPure({ navNode: node, ctx: aliasCtx, resolvePure, rootName, deleteFold })
    : resolvePure({ kind: 'global', name: rootName });
  if (!pure) return resolvedValue ? null : { unbackedRoot: root, effects };
  if (resolvedValue) return { entry: pure.entry, hintName: pure.hintName, effects, writeStoreSpellable: true };
  const valuePure = aliasCtx && deleteFold
    ? proxyRunLandingPure({ navNode: node, ctx: aliasCtx, resolvePure, rootName }) : pure;
  return {
    entry: pure.entry,
    hintName: pure.hintName,
    valueEntry: valuePure?.entry ?? pure.entry,
    valueHintName: valuePure?.hintName ?? pure.hintName,
    effects,
    keptWrite,
    writeStoreSpellable,
  };
}

// A terminal delete claim lands on the run's root, while a claim inside a store
// still owns that stored value. A read through a retained probe observes its value;
// a direct delete can use the navigation root without replacing what was written.
// A call needs a quiet, defined yield. Alias-only runs keep their binding in the
// inward receiver route. No host mutates here.
export function planDeletedProxyClaim(node, { aliasCtx, resolvePure, deleteFold, claimName }) {
  if (!deleteFold || !isMemberAccessNode(node) || !POSSIBLE_GLOBAL_OBJECTS.has(claimName)
    || storedUserAssignmentOf(aliasCtx.path)) return null;
  // A read THROUGH the stored surface still observes its absence, even when a
  // later slot is deleted. Direct delete and ordinary navigation share this owner.
  const keptStore = keptProbeStore(node, resolvePure, aliasCtx);
  if (keptStore) {
    const slot = climbTransparentWrapperPath(aliasCtx.path);
    const host = slot.parentPath;
    if (proxyCollapseConsumer({
      node: slot.node,
      host: host?.node,
      keptWrite: keptStore,
      deleteAbove: true,
      writeTarget: isMemberWriteHost(host),
      deleted: claimDeleteOperand(host),
    }, { adapter: aliasCtx.adapter, resolvePure }).navigated) {
      return { keep: keptStore, effects: collectFoldedReceiverSideEffects(node, { ctx: aliasCtx }).filter(effect => effect !== keptStore) };
    }
  }
  const { root } = descendToChainRoot(node);
  const stored = root?.type === 'AssignmentExpression' && root.operator === '=';
  const storedRootName = stored ? asProxyGlobalName(descendToChainRoot(root.right, true).root?.name) : null;
  const rootName = root?.type === 'Identifier' ? asProxyGlobalName(root.name)
    : stored ? asProxyGlobalName(resolveObjectName({ objectNode: root, ...aliasCtx })) ?? storedRootName
      : root?.type === 'CallExpression' && !root.optional && aliasCtx.scope
        ? asProxyGlobalName(provenRealmCallName(root, aliasCtx, { rejectConditional: true, definedBy: resolvePure })) : null;
  const pure = rootName && isPristineProxyGlobal(aliasCtx.adapter, rootName)
    && (proxyRunLandingPure({ ctx: aliasCtx, resolvePure, rootName })
      ?? (storedRootName && storedRootName !== rootName
        ? proxyRunLandingPure({ ctx: aliasCtx, resolvePure, rootName: storedRootName }) : null));
  return pure ? { pure } : null;
}

// substrate-neutral proxy-global receiver collapse DECISION. the emitter collapsers (babel
// `collapseProxyGlobalReceiver`, unplugin `renderProxyReceiverPlan`)
// once re-implemented this same decision (drop redundant `.self`/`.window` hops, swap the root to its pure
// import or keep an alias, harvest buried SE in eval order, recurse a deeper nav) against their own
// substrates. this is the single source; each emitter RENDERS the result. null when
// not collapsible. uses only shared provider primitives + the passed `resolvePure`. shapes:
//   { kind: 'collapse', rootBinding: { alias: node } | { keep: node } | { pure: { entry, hintName } },
//     harvestedSE: node[], property: node, computed: bool, optional: bool }
//   { kind: 'member', inner: <plan>, property: node, computed: bool }  // deeper nav under a kept leaf chain
// the three root kinds differ in what the renderer owes them. `alias` is an identifier whose OWN declaration
// the pass already rewrote, so it is emitted verbatim. `pure` is swapped for an injected binding. `keep` is
// an expression that must stay (a chain-assign the plan may not root through), and unlike `alias` its own
// proxy root is still raw - a renderer that emits it verbatim leaks that root (`globalThis` on ie:11).
// `optional` re-hangs a `?.` the erased span carried onto the kept leaf. only ever set for a KEPT root, whose
// definedness the plan cannot vouch for: `X?.self.Array` is `X?.Array` because a proxy hop is a realm-local
// self-reference, so the hop drops while its guard has to stay. a SWAPPED root is always defined, so its
// guard is dead and never travels
export function planProxyReceiver(receiver, {
  aliasCtx = null,
  isWriteTarget = false,
  throughChainAssign = false,
  guardedProbe = null,
  resolvePure,
}) {
  if (receiver?.type !== 'MemberExpression' && receiver?.type !== 'OptionalMemberExpression') return null;
  // a chain-assignment whose assigned VALUE navigates a hop with no ponyfill entry (`(n = globalThis.window)
  // .self.X`) may not be rooted THROUGH: routing to the pure root would re-bind the user's variable to a
  // global the source never stored there, and off-browser the value really is undefined. but the assignment
  // EXPRESSION still sits on the proxy surface, so it is a root in its own right - exactly what an alias
  // root is (`const g = globalThis; g.self.X` keeps `g`, drops the hops). keeping it verbatim leaves target
  // and value precisely as written, while the redundant hops above it still drop: those are realm-local
  // self-references (`x.self === x`), and reading one raw would lean on an engine `self` that need not
  // exist. the plain descent (no `throughChainAssign`) stops AT the assignment, so the subject falls out of
  // the canonical walk with no bespoke one. a ponyfilled value (`(q = globalThis.self).X`) roots through as
  // before - there the value provably IS the global
  const keptAssignRoot = throughChainAssign ? keptProbeStore(receiver, resolvePure, aliasCtx) : null;
  // a live `?.` in the chain over an undefinable read (the environment probe - `globalThis
  // .window?.[(c++, 'self')]?.X`) may not collapse: the erase runs the key SE and reads the
  // leaf where native short-circuits. a kept-assign root keeps its own canon (the
  // guard-building rewrite owns it); the refusal leaves the chain raw with the root
  // substituted in place - the standdown shape both emitters spell. per-link via
  // the shared value canon, so declared all-plain navs (`globalThis.self.window?.X`) and
  // pony-backed hops keep collapsing. a WRITE target bails the same way: the only legal
  // write through an optional chain is `delete`, and no write canon builds the guard - a
  // collapse would delete the slot on the very branch native short-circuits past
  // a `delete` consumer names a member that is never READ: no `?.` over the navigation below it is
  // load-bearing, so the collapse takes it whole and the slot is reached off the ponyfill - the owner's
  // rule for this family. asked of the CONSUMER, not of `isWriteTarget`: an assignment host under a
  // seal keeps its read, and `delete` is the only write legal past a `?.` anyway
  // ... EXCEPT the delete-DECIDING guard (`deleteGuardKeepingHop`): a live `?.` over the
  // environment probe decides whether the delete HAPPENS, and the collapse below would drop it
  // ... and only where the operator actually names a slot ON THIS RUN: a DISPATCH standing between
  // them takes the run as its argument, so the read rule applies and the run lands the deepest hop
  // pure can back. the same gate every other channel puts on its own delete-fold question - asked
  // once for every root kind, or one source shape lands on two bindings (an identifier root rode
  // the run's root binding where its call-rooted twin rode the ponyfill)
  const deleteConsumer = !!aliasCtx?.path
    && canCollapseDeletedNavigation({
      hosted: deleteHostAboveChain(aliasCtx.path, receiver, unwrapRuntimeExpr)
        && !dispatchConsumesRun({ path: aliasCtx.path, resolvePure, aliasCtx }),
      guardNode: receiver,
      resolvePure,
      aliasCtx,
    });
  // ... and the hop a MUTATING consumer keeps stands this collapse down whatever the value canon
  // says about the probe: the guard channel owns that shape, and folding here lands the write or
  // the delete on the ponyfill global in the realms where the source throws
  if (mutationGuardKeepingHop(receiver, resolvePure, aliasCtx)) return null;
  if (!deleteConsumer && !keptAssignRoot && aliasCtx
    && (ownChainOptionalObjects(receiver)
      // a NESTED-sequence value stays unproven under the kept-sequence boundary, so the `?.`
      // reading it is as load-bearing as one over a genuine probe - the kept-guard channels own
      // the shape, and collapsing here erased the guard and re-rooted the memo the other leg keeps
      // an enclosing synth guard can establish ONE exact probe; a further optional
      // object or a seal still owes its own check and cannot borrow that proof
      .some(object => unwrapRuntimeExpr(object) !== guardedProbe
        && (proxyReceiverValueCanBeUndefined(object, resolvePure, aliasCtx, { throughChainAssign })
          || nestedSequenceValueSpelling(object)))
      // a SEALED SHORT-CIRCUIT under the chain (`((c++, globalThis.window)?.self).X` - the paren'd
      // sequence hides the `?.` from the own-chain walk) may not collapse either: the read/write host
      // is the short-circuited value, and dropping the hop erases the source throw. a seal over a
      // PLAIN nav is not that shape - it collapses like its unsealed twin (the value canon says why)
      || chainSealsAShortCircuit(receiver, resolvePure, aliasCtx, { throughChainAssign }))) return null;
  // collapsible only when the whole `.object` is the proxy-nav prefix; else try call/IIFE-rooted, then a deeper
  // nav stacked under a non-proxy leaf chain (`(c++, globalThis.self).Array.prototype`). compare against the
  // WRAPPER-peeled object - the prefix walker returns the peeled member while the raw `.object` may be a
  // transparent wrapper node sitting between the hops (`((a = globalThis).self as any).Array` - the cast),
  // which would force the member-recursion onto the non-member wrapper and null the plan. wrappers ONLY
  // for a READ - peeling a sequence TAIL would claim SE-prefixed objects the emitters route through their
  // own SE-tail collapse paths, overlapping their queued rewrites. a WRITE target has no such owner (the
  // leaf is the assignment slot, never an SE-tail read), so its sequence tail peels here - else a raw hop
  // survives off the pure root (`(0, globalThis.window).Set = fn` -> `(0, _globalThis.window).Set`, an
  // undefined write host off-engine); the prefix effects ride the harvest below
  let objectCore = unwrapRuntimeExpr(receiver.object);
  // A write keeps its slot. A backed hop can use the alias directly after a comma.
  // An unbacked hop still needs the normal navigation fold, including its environment check.
  const throughRoot = findProxyGlobal(receiver, aliasCtx, throughChainAssign);
  if (isWriteTarget || objectCore?.type === 'SequenceExpression' && isAliasProxyRoot(throughRoot, aliasCtx)
    && !navHasUnresolvableProxyHop(objectCore, resolvePure, aliasCtx)) {
    objectCore = peelReceiverSequenceTail(objectCore);
  }
  if (maximalProxyGlobalPrefix(receiver, aliasCtx, { throughChainAssign }) !== objectCore) {
    const callRooted = planCallRootedProxyReceiver({ receiver, aliasCtx, resolvePure, deleteFold: deleteConsumer });
    if (callRooted) return callRooted;
    // the deeper nav decides for itself: the recursion re-asks every root form this plan owns
    // (identifier, alias, call/IIFE), so no root pre-filter belongs here - an identifier-only
    // gate left a call-rooted deep nav (`(() => globalThis)().window.foo[Symbol.iterator]`)
    // un-collapsed on the leg that renders through this plan while the other leg folded it
    const inner = planProxyReceiver(objectCore, { aliasCtx, throughChainAssign, guardedProbe, resolvePure });
    // This level still owns its short-circuit; the guard channel must split it first.
    return inner && !receiver.optional ? { kind: 'member', inner, property: receiver.property, computed: receiver.computed } : null;
  }
  // a pure-ctor leaf (`globalThis.self.Map`) is whole-swapped to `_Map` elsewhere, so bail here (a
  // root-collapse would emit native `_globalThis.Map` + a dead import). asked through the canon, so a
  // leaf named by a FOLDED key (`[(c++, 'Map')]`, a template, a pure zero-arg call) bails with the
  // dotted one - the whole-swap covers every spelling now that its own harvest gate does, and a
  // narrower question here left exactly those spellings to the root collapse, which renders the ctor
  // read RAW off the substituted root. a WRITE target's leaf is the assignment slot - hops still collapse.
  // a MUTATED ctor slot (`globalThis.Set = Patched`) cancels the whole-swap - nothing downstream owns the prefix -
  // so when the collapse is FORCED anyway (an unresolvable hop in the chain, or an alias/ref root the leaf swap
  // cannot reach), the plan proceeds and the leaf reads raw off the collapsed base. an all-resolvable
  // literal-rooted nav keeps the bail: its leaf-adjacent hop still earns the natural ponyfill swap (`_self.Set`).
  // a nav still CARRYING `?.` keeps the bail too: the exception's renders vouch no root guard, so a live
  // optional must first pass the guard-building rewrite - its guarded REBUILD comes back here optional-free
  const leafKey = realmHopKeyName(receiver, aliasCtx, { allowSideEffectKeys: true });
  if (!isWriteTarget && leafKey && resolvePure({ kind: 'global', name: leafKey })
    && !(proxyCollapseConsumer(
      { node: receiver.object, host: receiver, keyName: leafKey },
      { adapter: aliasCtx?.adapter, resolvePure },
    ).mutatedSlot
      // ... and the `?.` a `delete` folds is not live either: the guard-building rewrite this
      // waits for never runs there, so the bail would strand the prefix the mutation just took
      // the leaf swap away from
      && (ownChainOptionalCount(receiver) === 0 || deleteConsumer)
      && (navHasUnresolvableProxyHop(receiver.object, resolvePure, aliasCtx)
        || (!keptAssignRoot && isAliasProxyRoot(throughRoot, aliasCtx))))) return null;
  // the leaf is itself a redundant proxy hop reached via a SE-bearing key (`globalThis[(e++, 'self')]`) - the
  // harvest reads the chain OBJECT not the key, so collapsing would re-root a proxy chain and loop; bail
  if (leafKey && POSSIBLE_GLOBAL_OBJECTS.has(leafKey)) return null;
  const source = planInnerProxyCollapse(receiver.object, {
    aliasCtx,
    resolvePure,
    root: throughRoot,
    keptStore: keptAssignRoot,
    allowOptional: true,
    deleteFold: deleteConsumer,
    reader: receiver,
  });
  if (!source || source.unbackedRoot) return null;
  const earlyReadReceiver = (isWriteTarget && !deleteHostAboveChain(aliasCtx.path, receiver, unwrapRuntimeExpr)
    || receiver.computed && memberKeyName(receiver) === null) ? receiver.object : null;
  return {
    kind: 'collapse',
    rootBinding: proxyCollapseBase({
      keptStore: keptAssignRoot,
      aliasCtx,
      earlyReadReceiver,
      aliasRoot: source.aliasRoot,
      rootPure: source.entry && { entry: source.entry, hintName: source.hintName },
    }),
    // The retained base already replays its own children; only outer effects precede it.
    harvestedSE: source.effects.filter(effect => effect !== keptAssignRoot),
    // the `?.` of the hop READING the kept root slides onto the leaf that now reads off it - the
    // store-fold verdict: only that hop can see the store's void, a deeper `?.` guards a realm
    // object the first read already proved and never travels. UNLESS a seal stands between them
    // (`((q = gw)?.self).self.box`): there the source reads the sealed value PLAINLY and throws,
    // and re-hanging the guard answers `undefined` instead
    optional: !!(keptAssignRoot && storeReadHopOptional(objectCore)
      && !chainReadsThroughSeal(receiver, resolvePure, aliasCtx)),
    property: receiver.property,
    computed: receiver.computed,
  };
}

// A claim-less read over a nested sequence retains that sequence and its optional guard,
// but its plain realm tail still folds. A dispatch owns its own memo-tail plan instead.
// Return the exact source slot: replacing its containing sequence would lose prefix effects.
// A single terminal probe stays raw; a longer plain run lands on its deepest backed span.
// An alias keeps the binding whose initializer the normal visitor already substitutes.
export function planKeptSequenceReceiver(path, { aliasCtx, resolvePure }) {
  const receiver = path.node;
  if (ownChainOptionalObjects(receiver).every(object => !nestedSequenceValueSpelling(object))
    || dispatchConsumesRun({ path, resolvePure, aliasCtx })) return null;
  const node = peelReceiverSequenceTail(receiver.object);
  if (!isMemberAccessNode(node)) return null;
  if (unwrapRuntimeExpr(node.object)?.type === 'Identifier' && unbackedProxyHopKey(node, resolvePure)) return null;
  const { root, keys, computed, wrapped } = navHopChain(node);
  // This residual fold owns plain dotted hops only; keys, wrapped roots and optionals keep their own route.
  if (root?.type !== 'Identifier' || keys.some(key => !POSSIBLE_GLOBAL_OBJECTS.has(key))
    || computed || wrapped
    || maximalProxyGlobalPrefix(node, aliasCtx) !== node || !findProxyGlobal(node, aliasCtx, true)) return null;
  const direct = POSSIBLE_GLOBAL_OBJECTS.has(root.name);
  const pure = proxyRunLandingPure({
    navNode: node,
    ctx: aliasCtx,
    resolvePure,
    rootName: direct ? root.name : proxyGlobalRootName({ node: root, ...aliasCtx }),
  });
  if (!pure && nodeCarriesSourceSpan(root)) return null;
  return { keys: ['object', ...receiverSequenceTailKeys(receiver.object)], root, pure: direct ? pure : null };
}

// the canonical RE-READ target of a memoized receiver, peeled to its SE tail: a bare unbound global
// or pure-ctor leaf whole-swaps (the erased navigation's harvested effects re-run ahead of the binding),
// an alias or proxy chain collapses through `planProxyReceiver`, and a live optional keeps its guarded
// landing. null where none resolves - the caller
// re-reads the receiver verbatim, and only that remainder does, because a re-traversed verbatim
// clone picks a per-shape collapse (`_self.Map` vs `_Map` vs a kept dead hop) and desyncs the legs
export function planMemoReadTarget(memoReceiver, { aliasCtx, resolvePure }) {
  const { prefix, tail } = peelNestedSequenceExpressions(memoReceiver);
  const value = unwrapRuntimeExpr(tail);
  const globalPure = value?.type === 'Identifier' && aliasCtx
    && !aliasCtx.adapter?.hasBinding?.({ ...aliasCtx, name: value.name, read: value })
    && resolvePure({ kind: 'global', name: value.name });
  const ctorSwap = globalPure && globalPure.kind !== 'instance' ? { pure: globalPure, se: [] }
    : proxyGlobalMemberCtorPureSwap({ receiver: tail, aliasCtx, resolvePure });
  const plan = ctorSwap ? null : planProxyReceiver(tail, { aliasCtx, resolvePure });
  const probe = !ctorSwap && !plan && aliasCtx ? guardedNavPassthroughPlan(tail, resolvePure, aliasCtx) : null;
  if (!ctorSwap && !plan && !probe) return null;
  // The landing decision belongs to the source. Children can be replaced before a
  // deferred synth or sink renders it; retain their slots instead of proving the
  // generated receiver again or freezing the effects in registration-time clones.
  const se = ctorSwap?.se ?? [];
  const carried = new Set([...prefix, ...se]);
  if (probe) carried.add(probe.test.source.source);
  for (let step = plan; step; step = step.inner) {
    carried.add(step.property);
    if (step.kind === 'member') continue;
    const root = step.rootBinding.alias ?? step.rootBinding.keep;
    if (root) carried.add(root);
    for (const effect of step.harvestedSE) carried.add(effect);
  }
  const slots = new Map([...carried].map(node => {
    const path = aliasCtx?.path && pathOfNode(aliasCtx.path, node);
    return [node, path ? { owner: path.container, key: path.key } : findNodeSlot(memoReceiver, node)];
  }));
  return { prefix, se, pure: ctorSwap?.pure ?? null, plan, probe, tail, readSource(node) {
    const slot = slots.get(node);
    return slot?.owner[slot.key] ?? node;
  } };
}

// Plan the inner dispatch while the original pattern still carries its type.
function guardedPatternCapture({
  binding,
  nested,
  meta,
  path,
  memberTarget,
  adapter,
  resolvePure,
}) {
  if (!nested) return null;
  const host = nested.host.node;
  const innerProp = meta.guardOnly && guardedInstanceLeaf(binding);
  const child = innerProp && !adapter?.isOptedOut?.(innerProp)
    && resolvePure({ kind: 'property', object: null, key: innerProp.key.name, placement: null }, path.get('value').get('properties')[0]);
  const projected = child?.kind === 'instance';
  const retained = projected || memberTarget || path.parentPath.node.properties.some(item => item.value?.type === 'AssignmentPattern');
  const capture = binding.type === 'Identifier' || memberTarget || projected
    ? planNestedKeyedPatternCapture({
      pattern: host.id ?? host.left,
      init: host.init ?? host.right,
      force: !retained,
      plansLeaf: !!retained,
      holdsReceiver: !!retained,
      prop: retained ? path.node : null,
      ancestors: nested.ancestors,
      ctx: { scope: path.scope, adapter, path },
    }) : null;
  if (capture && projected) capture.innerRead = { ...child, target: innerProp.value };
  return capture;
}

// The destructured guarded-alias narrow (`const { groupBy: g } = M`): admit a named binding
// and a proven effect-free key, and return the existing identity guard. Direct scalar hosts also
// retain user defaults; their raw branch reads once before testing undefined. Direct hosts can replace their
// binding or split a fully answered pattern; a pattern with an unanswered prop keeps it in the
// original node and `detach`es only a claim at its EDGE ('before' / 'after'), so source order holds.
// Nested hosts can capture their receiver for the same guard; an instance fallback takes that
// capture before a static-only mirror.
export function planGuardedDestructureNarrow({
  propNode,
  patternNode,
  hostNode,
  hostInStatement,
  meta,
  path,
  resolvePure,
  adapter = null,
  isConsumedProp = null,
}) {
  if (patternNode?.type !== 'ObjectPattern' || !patternNode.properties.length) return null;
  const defaultValue = propNode?.value?.type === 'AssignmentPattern' ? propNode.value.right : null;
  const binding = defaultValue ? propNode.value.left : propNode?.value;
  const memberTarget = isMemberAccessNode(binding) && meta.guardOnly && !defaultValue
    && (hostNode?.type === 'Property' || hostNode?.type === 'ObjectProperty')
    && memberTargetTakesExtraction(binding, { hostPattern: patternNode, prop: propNode });
  if (binding?.type !== 'Identifier' && binding?.type !== 'ObjectPattern' && !memberTarget) return null;
  const ctx = { scope: path?.scope, adapter, path };
  if (propNode.computed && (!adapter || resolveKey({
    node: propNode.key,
    computed: true,
    bailOnSideEffectKey: true,
    ...ctx,
  }) !== meta.key)) return null;
  // Nested captures retain their own pattern/default renderer. The scalar extension owns direct
  // hosts only; rest over an uncertain constructor keeps its native reads and exclusions.
  if ((defaultValue || propNode.computed) && (binding.type !== 'Identifier'
    || !['VariableDeclarator', 'AssignmentExpression'].includes(hostNode?.type)
    || patternNode.properties.some(item => item.type === 'RestElement'))) return null;
  // A nested guard must occupy this property's Get without moving surrounding bindings.
  // The capture keeps ordinary outer siblings in order; a rest still needs its own copy plan.
  // A constructor read can itself feed a nested pattern. Guard that outer Get before the pattern
  // reads a static from a possibly missing constructor; the inner pattern retains native binding.
  let nested = binding.type === 'ObjectPattern' && patternNode.properties.length !== 1 ? {
    host: path?.parentPath?.parentPath,
    receiverPattern: path?.parentPath,
    statement: nestedAssignmentStatementOf(path),
  } : null;
  if (hostNode?.type === 'Property' || hostNode?.type === 'ObjectProperty') {
    let up = path?.parentPath;
    const receiverPattern = up;
    const ancestors = [];
    while (up?.parentPath?.node?.type === 'Property' || up?.parentPath?.node?.type === 'ObjectProperty') {
      const owner = up.parentPath;
      const outer = owner.parentPath;
      if (owner.node.value !== up.node || outer?.node?.type !== 'ObjectPattern') return null;
      ancestors.unshift({ pattern: outer.node, prop: owner.node });
      up = outer;
    }
    const root = up?.parentPath;
    const statement = root?.node?.type === 'AssignmentExpression' ? nestedAssignmentStatementOf(path) : null;
    if (!(root?.node?.type === 'VariableDeclarator' && root.node.init)
      && !(root?.node?.type === 'AssignmentExpression' && root.node.operator === '=')) return null;
    nested = { host: root, receiverPattern, statement, ancestors };
    hostNode = nested.host.node;
    if (statement) hostInStatement = true;
  }
  const isDeclarator = hostNode?.type === 'VariableDeclarator' && !!hostNode.init;
  if (!isDeclarator && !(hostNode?.type === 'AssignmentExpression' && hostNode.operator === '='
    && (nested || hostNode.left === patternNode))) return null;
  const captureCandidate = guardedPatternCapture({
    binding,
    nested,
    meta,
    path,
    memberTarget,
    adapter,
    resolvePure,
  });
  // a DIRECT multi-prop pattern becomes one read per prop, in source order - but only where THIS plan
  // answers for every one of them. a prop it cannot answer would have to reach the claim funnel on
  // its own, and only one leg re-visits what it splices, so the two would disagree about it; with
  // every prop answered here nothing is left for that pass to do. each has to be re-spellable for
  // the split at all: a rest gathers what no read names; a computed key must fold without effects.
  // Scalar defaults use the existing single-read default renderer on the guard's raw branch.
  const receiverNode = nested ? { type: 'Identifier', name: '' } : isDeclarator ? hostNode.init : hostNode.right;
  // A direct host's REST gathers what no read names, so it cannot become a read of its own - but it can stay
  // BEHIND them, reading the same receiver with every consumed key renamed to a sentinel. that is
  // the shape the direct-receiver hosts already print for this pattern, so the guarded twin spells
  // it too rather than declining. a rest also forces the SPLIT: the sole-prop render replaces the
  // whole host, which would take the rest with it
  const restResidual = !nested && patternNode.properties.some(item => item.type === 'RestElement');
  const remainingProps = !nested && isConsumedProp
    ? patternNode.properties.filter(item => item === propNode || !isConsumedProp(item))
    : patternNode.properties;
  const splitProps = remainingProps.filter(item => item.type !== 'RestElement');
  const split = (nested && !captureCandidate) || (splitProps.length === 1 && !restResidual) ? null : splitProps.map(item => {
    const fallback = item.value?.type === 'AssignmentPattern' ? item.value.right : null;
    const target = fallback ? item.value.left : item.value;
    if (nested && fallback && isQuietLiteralOperand(fallback) && item !== propNode && !item.computed && target.type === 'Identifier'
      && item.key.type === 'Identifier' && !hasStaticDefinitionKey(item.key.name)
      && !resolvePure({ kind: 'property', key: item.key.name, placement: 'prototype' })) return { prop: item, retained: true };
    if (target?.type !== 'Identifier' || (nested || restResidual) && (fallback || item.computed)) return null;
    const key = item.computed ? adapter && resolveKey({
      node: item.key,
      computed: true,
      bailOnSideEffectKey: true,
      ...ctx,
    }) : item.key?.name ?? item.key?.value ?? null;
    if (key === null) return null;
    if (item === propNode) return { key, name: target.name, prop: item, plan: null, self: true, defaultValue: fallback };
    const sibling = planGuardedStaticNarrow({
      memberNode: memberExpression(receiverNode, identifier(key)),
      parent: null,
      meta: { ...meta, key },
      path,
      resolvePure,
      adapter,
    });
    return sibling && !sibling.bail ? { key, name: target.name, prop: item, plan: sibling, self: false, defaultValue: fallback } : null;
  });
  let detach = null;
  if (split && split.some(item => !item)) {
    detach = patternEdgeSide({ properties: remainingProps }, propNode);
    if (!detach || nested || restResidual || binding.type !== 'Identifier'
      || unwrapRuntimeExpr(decidedReceiverSpelling(receiverNode, meta.decidedReceiver))?.type !== 'Identifier') return null;
  }
  // A split in value position captures its RHS and yields that same value after the writes.
  // ... and the REST residual needs a declaration to sit in: an assignment host would have to
  // re-spell the whole pattern as a second assignment, which is a shape of its own
  if (restResidual && !isDeclarator) return null;
  const plan = planGuardedStaticNarrow({
    memberNode: memberExpression(receiverNode, identifier(meta.key)),
    parent: null,
    meta,
    path,
    resolvePure,
    adapter,
    pattern: binding.type === 'ObjectPattern' && !captureCandidate?.innerRead ? binding : null,
  });
  if (!plan || plan.bail) return null;
  // ... and never beside an effect: the prefix runs ONCE, ahead of the whole init, where a split
  // would leave it standing in front of whichever read the claim happens to be. a receiver the guard
  // CAPTURES (`captureGuardReceiver`: `const { groupBy } = box.C`) is read once too, so it renders only
  // where the guard takes the receiver's whole place - not in a render spelling it once per read
  if ((split || detach) && plan.seqPrefix.length || plan.captureReceiver && (split || detach || restResidual
    || remainingProps.length !== patternNode.properties.length)) return null;
  if (defaultValue) plan.destructureDefault = { value: defaultValue, name: binding.name };
  for (const item of detach ? [] : split ?? []) {
    if (item.self) item.plan = plan;
    if (item.defaultValue) item.plan.destructureDefault = { value: item.defaultValue, name: item.name };
  }
  // Each property read, default or write can rebind the source before the next read or the result.
  if (!nested && (split || detach || !isDeclarator && !hostInStatement)
    && !(adapter && path && isReusableReceiver(receiverNode, {
      interveningEffects: true,
      ctx: { ...ctx, path: path.parentPath.parentPath },
    }))) {
    plan.captureReceiver = receiverNode;
    plan.seqPrefix = []; // The capture evaluates the entire source, including its prefix.
  }
  return {
    plan,
    detach,
    // The following slots see the captured name. Preserve candidates, never a proof of identity.
    registerCapture(injector) {
      if ((!isDeclarator && !hostInStatement) || detach !== 'before') return;
      for (const hint of [meta.guardedAliasHint, ...meta.guardedAliasHints ?? [], ...meta.guardedWriteObjects ?? []]) {
        injector.registerGlobalAlias(plan.recvIdent.name, hint, { guarded: true, minted: true });
      }
    },
    hasConsumedProps: remainingProps.length !== patternNode.properties.length,
    nested,
    capture: captureCandidate?.leafPattern.properties.includes(propNode) ? planCaptureSiblings(captureCandidate, {
      hostPath: nested.host,
      adapter,
      resolvePure,
      planGuardedNarrow: planGuardedStaticNarrow,
      isClaimedProp: isConsumedProp,
    }) : null,
    captureFirst: captureCandidate?.leafPattern.properties.includes(propNode) && plan.instanceFallback?.kind === 'instance',
    keepPatternLive: binding.type === 'ObjectPattern',
    split: detach ? null : split,
    restResidual,
    bindingName: binding.name,
    hostKind: isDeclarator ? 'declarator' : hostInStatement ? 'assignment-statement' : 'assignment-value',
  };
}

// is this run rooted in a ref THIS PASS minted (a guard memo, a receiver memo)? such a root has no
// source spelling behind it - the render that created it already answered for the value - so a
// collapse reading it back is folding our own output rather than the program's
function mintedRefRoot(receiver, aliasCtx) {
  if (!aliasCtx?.adapter) return false;
  const { root } = descendToChainRoot(receiver);
  const core = unwrapRuntimeExpr(peelReceiverSequenceTail(root));
  return core?.type === 'Identifier'
    && !!aliasCtx.adapter.getBinding({ scope: aliasCtx.scope, name: core.name, path: aliasCtx.path, read: core })?.polyfillHint;
}

// call/IIFE-rooted proxy nav (`(() => globalThis)().self.Array`): `findProxyGlobal` validates only bare-Identifier
// roots, so the main path bails. resolve the root global (inlining the call), drop the proxy hops onto the
// binding the landing canon names, keep an SE-bearing chain-root call as the harvested prefix.
// `deleteFold` is the CONSUMER fact its caller already answered - the landing canon takes it as a flag,
// and re-deriving nothing here is what keeps the two spellings of one run on one binding
function planCallRootedProxyReceiver({ receiver, aliasCtx, resolvePure, deleteFold = false }) {
  if (!aliasCtx) return null;
  const plan = resolveCallRootedProxyCollapse({ receiver, ...aliasCtx });
  if (!plan) return null;
  const leafName = staticMemberKeyName(receiver);
  if (leafName && resolvePure({ kind: 'global', name: leafName })) return null;
  // the landing canon answers WHERE such a run rides, but only for a run the SOURCE wrote: a
  // receiver rooted in a ref THIS PASS minted is our own render read back, and folding it a second
  // time rewrites a guard that already spelled the value (`_ref[(c++, 'self')].Array`)
  const source = mintedRefRoot(receiver, aliasCtx) ? null : planInnerProxyCollapse(receiver.object, {
    aliasCtx,
    resolvePure,
    rootName: plan.rootName,
    rescue: plan.rescue,
    deleteFold,
  });
  if (!source) return null;
  return {
    kind: 'collapse',
    rootBinding: { pure: { entry: source.entry, hintName: source.hintName } },
    harvestedSE: source.effects,
    property: receiver.property,
    computed: receiver.computed,
  };
}

// the member ENDING an all-proxy run, climbed from the claim that fires inside it - THROUGH the
// wrapper nodes one dialect keeps (`delete ((c++, dh()).window).customUserSlot` - the seal is not
// load-bearing over a run this walk unwraps), and only through a hop the fold may actually DROP: a
// MUTATED slot holds the user's own object (`globalThis.self = ...`), so the run stops below it and
// its read stays spelled. the plan below is the only caller: written out at each binding instead,
// the same climb asked the hop through a canon of its own and stopped a hop apart
function claimlessRunEndPath(path, ctx) {
  let end = path;
  for (;;) {
    const [inner, up] = stepOverChainWrappers(end.node, end.parentPath, end === path);
    const above = up?.node;
    if (above?.type !== 'MemberExpression' && above?.type !== 'OptionalMemberExpression') return end;
    const core = unwrapRuntimeExpr(inner);
    if (unwrapRuntimeExpr(above.object) !== core || !pristineRealmHopKey(core, ctx)) return end;
    end = up;
  }
}

// the CLAIMLESS proxy nav rooted in an inline-resolvable CALL (`(() => globalThis)().self
// .customUserSlot`): no claim leads a channel here, so the fold verdicts live once - the
// identifier twin's bytes, cell for cell. the run's own END is found HERE, by climbing from `path`:
// each binding's claim fires where its meta declined, one hop short of that end whenever navigation
// continues above, and the climb spelled out at each of them asked the hop through a canon of its
// own - the bare NAME on one leg, the pristine-slot rule the fold actually obeys on the other - so
// one binding stopped a hop short of the other and a MUTATED slot's read folded away with the run.
// `endPath` comes back for the caller that must name the dropped span. `deleteFold` is the
// caller's consumer fact - the delete host is a path question each binding answers through
// its own anchoring, while who owns a STORED value is asked here, of the run's END. verdicts: 'guard' - a
// run with a LIVE short-circuit, the guard channels own the render; 'stand-down' - a delete
// whose deciding `?.` stays (the ut-family locks); 'kept-value' - a STORED probe-leaf value
// nothing reads through, over a run with nothing to re-emit: the kept-value canon owns that fold;
// 'swap-call' - the probe keeps its slot where it is the environment the source reads, and
// `swapNode` (the deepest span pure can back, or the WHOLE run where a consumer reads through the
// store) becomes `basePure` carrying `droppedSe`; 'fold-whole' - an ordinary leaf reads THROUGH the
// run (a delete reads nothing over it), and the whole navigation folds onto the root, erasing the
// same intermediate-hop throw the identifier twin erases; 'leaf-fold' - a probe-YIELD root names a
// global the value never reached, so the nav collapses onto the ponyfill of what it NAVIGATES. null -
// not this family: a step the hop-name canon cannot NAME (an effect-bearing key among them, whose
// effects the fold has no slot for) or one that is no hop at all, a MUTATED hop (the mutation
// gate's channels keep the patched read raw), an effectful or unprovable call, a probe yield with
// nothing backed to land on - a verdict of null, never a null plan: `endPath` stands whatever the
// verdict is. `loweredGuardTest` is the binding's own fact - this node is a clone the
// guard render already made its test out of, so the `?.` it answers for is gone from the tree
export function planClaimlessCallRootedNav({
  deleteFold = false,
  loweredGuardTest = false,
  scope,
  adapter,
  path,
  resolvePure,
}) {
  const ctx = { scope, adapter, path };
  const endPath = claimlessRunEndPath(path, ctx);
  const endNode = unwrapRuntimeExpr(endPath.node);
  // a verdict-less plan is still the run's END: the caller that names the dropped span asks for it
  // whatever this one answers
  const declined = { verdict: null, endPath };
  if (endNode?.type !== 'MemberExpression' && endNode?.type !== 'OptionalMemberExpression') return declined;
  let root = unwrapRuntimeExpr(peelReceiverSequenceTail(endNode.object));
  if (root?.type !== 'MemberExpression' && root?.type !== 'OptionalMemberExpression') return declined;
  // the `?.` the SOURCE wrote over the whole run stands on the run's own end member, not on any hop
  // inside it, and a scan that reads only the hops answered "no short-circuit" for the very spelling
  // the guard channels exist for (`delete <call>.self.window?.k` dropped the test that decides
  // whether the delete happens)
  let guardedRun = !!endNode.optional;
  while (root?.type === 'MemberExpression' || root?.type === 'OptionalMemberExpression') {
    // by the hop's NAME, whatever spells its key: a shape-blind refusal of computed keys left this
    // channel declining runs the identifier twin folds, and the fallback claim then stopped mid-run
    if (!pristineRealmHopKey(root, ctx)) return declined;
    guardedRun ||= !!root.optional;
    root = unwrapRuntimeExpr(peelReceiverSequenceTail(root.object));
  }
  // a `?.` in the run belongs to the guard channels only while it can actually SHORT-CIRCUIT
  // (the value canon's question): one testing a proven-defined value - the run over an
  // inline-proven call included - is dead and folds with the plain twin
  if (guardedRun && !navValueCanShortCircuit(endNode, resolvePure, ctx)) guardedRun = false;
  // an ALREADY-LOWERED guard test carries no `?.` for these rules to reach - the branch it spells was
  // the source's own, consumed by the test - so a fold here answers for a run it can no longer read.
  // only where the landing is the run's own ROOT is there nothing above it the test still reads, and
  // there the fold spells what the identifier twin spells; a BACKED hop above the root keeps the
  // spelling the guard render already gave it
  if (loweredGuardTest && deepestBackedProxySpan(endNode.object, ctx, resolvePure)) {
    return { verdict: 'stand-down', endPath };
  }
  if (guardedRun && !deleteFold) return { verdict: 'guard', endPath };
  const deleteRunEnd = deleteFold
    ? unwrapRuntimeExpr(memberChainEndPath({ path: endPath, unwrap: unwrapRuntimeExpr })?.node) ?? endNode : endNode;
  if (deleteFold && !canCollapseDeletedNavigation({
    hosted: deleteFold,
    guardNode: deleteRunEnd,
    resolvePure,
    aliasCtx: ctx,
  })) return { verdict: 'stand-down', endPath };
  if ((root?.type !== 'CallExpression' && root?.type !== 'OptionalCallExpression') || root.optional) return declined;
  const rootId = inlineCallProxyGlobalRoot({ callNode: root, ...ctx, rejectConditional: true });
  if (!rootId) return declined;
  // the fold drops the call with the nav and has no slot to replay what it DID on the way
  if (inlineCallHasObservableEffects({ callNode: root, ...ctx })) return declined;
  if (!proxyReceiverValueCanBeUndefined(root, resolvePure, ctx)) {
    const rootName = POSSIBLE_GLOBAL_OBJECTS.has(rootId.name) ? rootId.name
      : resolveObjectName({ objectNode: rootId, ...ctx });
    const rootPure = rootName && POSSIBLE_GLOBAL_OBJECTS.has(rootName)
      && resolvePure({ kind: 'global', name: rootName });
    // the run's TERMINAL hop is named by the same canon its inner hops are, keys with effects
    // included: naming only ever KEEPS this hop, so the widest name is its safe pole - read off the
    // node alone a key BOUND to a constant string named nothing, and the run folded whole through
    // the very probe its dotted twin keeps (`f().self[k]` stored `_self`)
    const leafName = realmHopKeyName(endNode, ctx, { allowSideEffectKeys: true });
    const leafKey = leafName !== null && POSSIBLE_GLOBAL_OBJECTS.has(leafName) ? leafName : null;
    if (!deleteFold && leafKey && !resolvePure({ kind: 'global', name: leafKey })) {
      // the probe run rides off the deepest hop pure can back, and the span holding it is what
      // the swap consumes - with its observable setup, which the swap has no other slot for
      // (`(c++, dh()).self.window`). with nothing backed under the run the call itself is that
      // span, and a sequence around it keeps its own prefix where the source wrote it
      const backed = deepestBackedProxySpan(endNode.object, ctx, resolvePure);
      // a STORE hands the realm object on, so the kept-value canon folds the probe away - but only
      // for a run with nothing to re-emit. with an effect inside, that fold has no slot for it and
      // the collapse keeps its own spelling instead, the probe riding the ponyfill.
      // a CONSUMER reading THROUGH that store owns the value instead, and its read is the proof the
      // value must be the realm object: the probe folds there whatever the run carries, so the swap
      // takes the WHOLE run - with everything the run did, which this render re-emits either way
      const consumed = storedValueConsumedAbove(endPath);
      const swapNode = consumed ? endNode : backed?.span ?? root;
      const droppedSe = backed || consumed ? collectFoldedReceiverSideEffects(swapNode, { ctx }) : [];
      if (!consumed && storedUserAssignmentOf(endPath) && !droppedSe.length) return { verdict: 'kept-value', endPath };
      if (backed) return { verdict: 'swap-call', swapNode, basePure: backed.pure, droppedSe, endPath };
      return rootPure ? { verdict: 'swap-call', swapNode, basePure: rootPure, droppedSe, endPath } : declined;
    }
    // the whole-nav fold lands where the shared canon says - a backed leaf IS the deepest span
    // (`(() => globalThis)().self` rides `_self`); only the `delete` fold keeps the root base
    const foldPure = proxyRunLandingPure({ navNode: endNode, ctx, resolvePure, rootName, deleteFold });
    return foldPure ? { verdict: 'fold-whole', rootPure: foldPure, endPath } : { verdict: 'guard', endPath };
  }
  const navName = resolveObjectName({ objectNode: endNode.object, ...ctx });
  let pure = navName && POSSIBLE_GLOBAL_OBJECTS.has(navName) && resolvePure({ kind: 'global', name: navName });
  // the delete fold over a probe-yield root still takes the whole nav, but its base is the
  // ponyfill of what the nav NAVIGATES - a window-terminated run hands the deepest BACKED
  // spelling on; a run with nothing backed below the call keeps the raw read and its throw
  if (!pure && deleteFold) pure = deepestBackedProxySpan(endNode.object, ctx, resolvePure)?.pure ?? null;
  return pure ? { verdict: 'leaf-fold', pure, endPath } : declined;
}

// Complete a declined navigation before either binding imports or replaces anything.
// `receiver` is an already queried inner collapse and its source/consumer facts. Its
// alias wins over a call landing; a delete-only landing still needs a real reader.
// Effects belong to the span actually replaced, which can end above the original claim.
export function planDeclinedNavigation({ receiver = null, meta = null, ...options }) {
  const plan = planClaimlessCallRootedNav(options);
  const { path, scope, adapter } = options;
  const inner = receiver?.collapse;
  const callPure = plan.rootPure ?? plan.pure;
  const pure = callPure ?? (receiver?.deleteFold && inner?.entry ? inner : null);
  if ((!inner?.aliasRoot && !pure) || (!callPure && !receiver?.navigated)) return plan;
  // A probe-yielding call folds the receiver up to its backed leaf. Its reader,
  // including a final environment probe, stays in place.
  const target = plan.verdict !== 'leaf-fold' && plan.endPath === path && receiver?.node === path.node
    ? path : plan.endPath.get('object');
  const source = target.node;
  // Reuse the effects of the exact alias span being replaced. A wider call fold
  // must collect its own effects; a delete-only fold cannot move the receiver setup.
  const replay = callPure && !inner?.aliasRoot || inner?.carriesAlias && source === receiver.node
    && (!inner.keptWrite || inner.keptWrite.left.type === 'Identifier');
  const effects = !replay ? [] : source === receiver?.node && inner ? inner.effects
    : collectFoldedReceiverSideEffects(source, { ctx: { scope, adapter, path }, preserveSourceReads: true });
  const seFree = !meta?.sideEffects?.length && !meta?.receiverEffectCount;
  const covered = replay ? seFree || (meta.sideEffects ?? []).slice(0, meta.receiverEffectCount ?? 0)
    .every(effect => effects.includes(effect) || effects.some(held => subtreeContainsNode(held, effect)))
    : seFree && !inner.effects.length;
  if (!covered) return { ...plan, verdict: null };
  return { ...plan, fold: {
    path: target,
    source,
    base: proxyCollapseBase({ aliasRoot: inner?.aliasRoot, rootPure: pure }),
    effects,
  } };
}

// what a run of unbacked realm hops RIDES OFF: walking down from the terminal, the first span
// pure can back - `<root>.self.window` hands `_self` on, `<root>.window` finds nothing and leaves
// the root's own ponyfill to answer. the span comes back with its pure so a caller that SWAPS it
// (rather than folding the whole nav) has the node to replace
function deepestBackedProxySpan(navNode, ctx, resolvePure) {
  let span = unwrapRuntimeExpr(peelReceiverSequenceTail(navNode));
  for (;;) {
    const isHop = span?.type === 'MemberExpression' || span?.type === 'OptionalMemberExpression';
    // the run's own ROOT is a span like any other: a backed name spelled BARE is the deepest thing
    // pure can back, and a walk that stops above it leaves one source two landings - `self.window
    // .Number` would ride nothing where `globalThis.self.window.Number` rides `_self`, and every
    // rule the landing carries (the read-through fold above it, the vestigial `?.` on the binding
    // it lands) would reach only the run one hop longer
    if (!isHop && span?.type !== 'Identifier') return null;
    // the run is a PROVEN proxy navigation, so a hop names its own value: the name walk is asked
    // first, and its own HOP KEY answers where the walk declines. the two legs' scope shims part
    // company exactly there (a self-cycle shadow `var globalThis = globalThis` reads as a local
    // binding on one leg), and a landing that moved with the shim landed the run on two bindings.
    // a ROOT is the other question - does this NAME read the realm - and its own canon answers it,
    // asked of the name the source SPELLS: the value walk would follow an ALIAS to the global it
    // holds, and the landing then substituted a ponyfill for the local binding the source named
    // (`g.window` stays `g.window`) - or for one holding a value that can be absent
    // (`const w = dw()?.self`), where the `?.` over the store is the whole point
    const spanName = isHop ? resolveObjectName({ objectNode: span, ...ctx }) ?? realmHopKeyName(span, ctx)
      : POSSIBLE_GLOBAL_OBJECTS.has(span.name) ? proxyGlobalRootName({ node: span, ...ctx }) : null;
    // a MUTATED realm slot holds the user's own object, so the run may not ride its ponyfill - the
    // hop stays spelled and the walk keeps looking below it
    const pure = spanName && POSSIBLE_GLOBAL_OBJECTS.has(spanName)
      && !isMutatedGlobalSlot(ctx.adapter, spanName, ctx.path && { node: span, path: ctx.path })
      && resolvePure({ kind: 'global', name: spanName });
    if (pure) return { span, pure };
    if (!isHop) return null;
    span = unwrapRuntimeExpr(peelReceiverSequenceTail(span.object));
  }
}

// does a DISPATCH consume this run? an instance claim above it renders one (`<run>.Array.prototype
// .flat` becomes a helper call), so an operator standing over that claim acts on what the helper
// returned - a `delete` there names no slot on the run and folds nothing. asked in both tenses,
// because the claim may already have rendered by the time a later channel walks this chain: an
// unrendered claim is a member whose key resolves to an instance polyfill, a rendered one is the
// call taking the run as its ARGUMENT
export function dispatchConsumesRun({ path, resolvePure, aliasCtx = null }) {
  for (let up = path; up?.node;) {
    const isMember = up.node.type === 'MemberExpression' || up.node.type === 'OptionalMemberExpression';
    const key = isMember ? staticMemberKeyName(up.node) : null;
    // ... and only where that claim RENDERS: a member the source writes to or deletes is the slot
    // the operator names, and the claim channel stands down there instead of dispatching
    if (key && !isMemberWriteHost(up)
      && resolvePure({ kind: 'property', key, placement: 'prototype' })?.kind === 'instance') return true;
    const parent = up.parentPath;
    if (!parent?.node) return false;
    if ((parent.node.type === 'CallExpression' || parent.node.type === 'OptionalCallExpression')
      && parent.node.arguments?.includes(up.node)) return true;
    // ... and a MEMO this pass minted is the rendered tense of the same answer: the render that
    // stored the run owns what reads it, and the dispatch consuming that ref stands in a branch
    // no upward walk crosses (`null == (_ref = <run>) ? void 0 : _flatMaybeArray(_ref.prototype)`)
    if (parent.node.type === 'AssignmentExpression' && parent.node.right === up.node
      && parent.node.left?.type === 'Identifier' && aliasCtx?.adapter
      && aliasCtx.adapter.getBinding({
        scope: aliasCtx.scope,
        name: parent.node.left.name,
        path: aliasCtx.path,
        read: parent.node.left,
      })?.polyfillHint) return true;
    const steps = (parent.node.type === 'MemberExpression' || parent.node.type === 'OptionalMemberExpression')
      && parent.node.object === up.node;
    if (!steps) return false;
    up = parent;
  }
  return false;
}

// WHERE a collapsed proxy run LANDS - one answer for every channel that collapses such a run (the
// receiver plan, the call-rooted plan, and each leg's own spine walk), so the two legs cannot land
// differently. the DEEPEST hop pure can back, because a hop standing over a ponyfill reads THROUGH
// it and folds onto it (`globalThis.window.self` is `_self`, not `_globalThis`); the run's own ROOT
// answers only where nothing above it is backed. a `delete` FOLDING the run is the one exception -
// the operator names a slot rather than reading a value, so its base is the run's root binding
// whatever the hops above spell. whether such a fold is what stands over the run is the consumer's
// own question (a dispatch between them makes the run an ordinary read), so it rides in as a flag
export function proxyRunLandingPure({ navNode, ctx, resolvePure, rootName = null, deleteFold = false }) {
  function rootPure() {
    return rootName && POSSIBLE_GLOBAL_OBJECTS.has(rootName)
      ? resolvePure({ kind: 'global', name: rootName }) || null : null;
  }
  let span = navNode ? deepestBackedProxySpan(navNode, ctx, resolvePure) : null;
  // ... and what the ROOT spells gates nothing above it (`realmRootIsSpellable`): a root this build
  // cannot name leaves the delete fold nothing to land, and the run rides the deepest span pure CAN
  // back instead of standing down raw (`delete window.self.a.b.x` lands `_self`, not a native read)
  if (deleteFold) return rootPure() ?? span?.pure ?? null;
  // a STORE at the run's base hands its value on, so the read rides THROUGH it: the walk follows
  // the stored value the same way (`(q = globalThis.self).window` lands `_self`), and the store
  // itself keeps whatever the source put in it
  if (!span && navNode) {
    const stored = peelChainAssignment(descendToChainRoot(navNode).root)?.value;
    span = stored ? deepestBackedProxySpan(stored, ctx, resolvePure) : null;
  }
  return span ? span.pure : rootPure();
}

// the landing SWAPPED IN PLACE, for every channel that keeps a run SPELLED instead of folding it -
// a guard test, a stored value. such a render performs the environment READ the source wrote, so
// only the deepest span pure can back substitutes and every hop above it stays, its `?.` included
// (`globalThis.self.window?.Array` spells `_self.window?.Array`): a root-only swap froze a native
// `.self` read the ponyfill exists to answer, and folding the tail tested a value the source never
// reads. the walk is this canon's, the mint each leg's own - the swapped node comes back so a
// whole-nav landing has a value to return. THREE answers, and the caller needs them apart: a node
// says the run is spelled here, `null` that this swap does not land it, and `false` that the
// guard-lowering COLLAPSE owns it instead - a distinction the caller cannot make up, and reading
// the second for the third is what left a backed hop raw where every other host of the same run
// folds it
export function landRunOnDeepestBackedSpan({ navNode, ctx, resolvePure, mintPure }) {
  // a kept chain-assign hands its VALUE on, so the run inside it lands exactly like its bare twin
  // and the write keeps the spelling the source wrote around it
  const store = navNode ? peelChainAssignment(navNode) : { outer: null, value: null };
  const run = navNode ? unwrapRuntimeExpr(peelReceiverSequenceTail(store.outer ? store.value : navNode)) : null;
  const found = run ? deepestBackedProxySpan(run, ctx, resolvePure) : null;
  if (!found) return null;
  // a `?.` the source wrote INSIDE the span is a branch THIS swap has no spelling for: swapped, the
  // run would answer the always-defined ponyfill exactly where the source short-circuits. the
  // collapse spells both at once - the probe lowered to the guard's test, the backed hop folded
  // onto its ponyfill (`(w = globalThis.window?.self.Array)?.from(x)` tests `w = null == _globalThis
  // .window ? void 0 : _self.Array`) - so the run goes there. above the landing a `?.` rides along
  // as ever: only what the swap DISCARDS is asked here. a BRANCH, though, not a `?.` - asked of the
  // value canon like every other short-circuit question, because one testing a value that cannot be
  // absent (`globalThis?.self`) is dead text and the run has no branch for the collapse to spell
  if (spineHasOptionalHop(found.span)
    && navValueCanShortCircuit(found.span, resolvePure, ctx, { throughChainAssign: true })) return false;
  // hops the landing leaves ABOVE it: an unbacked realm hop a member READS THROUGH is not a value
  // the source reads, so the read-through fold owns it here exactly as it owns it under a plain
  // claim (`(s = globalThis.self.window.Number)?.isInteger(1)` stores `_self.Number`). a TERMINAL
  // one keeps its slot - it IS the environment probe - and so does one the source's own `?.` reads
  const above = [];
  for (let cur = run; cur && cur !== found.span
    && (cur.type === 'MemberExpression' || cur.type === 'OptionalMemberExpression');
    cur = unwrapRuntimeExpr(peelReceiverSequenceTail(cur.object))) above.push(cur);
  // ... and none of them where the run's own TERMINAL is a realm hop THIS BUILD leaves raw: that
  // value IS the environment probe the source reads, so the run keeps every slot it spells over the
  // landing (`(p = globalThis.window.self)` stores `_globalThis.window.self` where `web.self` is
  // excluded - one build's spelling, not a defect). the fold owns a run a real member NAVIGATES,
  // which is the question `unbackedTailRidesAbove` answers for the claim channels, asked here of
  // the node this walk already holds. by the NAME, not by the fold verdict beside it: that one
  // answers whether core-js HAS an entry for the hop, and the walk above already proved every hop
  // standing here unbacked in this build
  // ... nor where a `?.` ABOVE the landing OBSERVES the run's absence: the value that `?.` tests is
  // the environment probe just as a terminal realm hop is, so the run under it keeps every slot it
  // spells. folding only up to the `?.` left the run one hop shorter than the source wrote it and
  // answered `undefined` where the read the test performs throws (`(w = globalThis.window.window
  // ?.Array)?.from(x)` tested `_globalThis.window?.Array`)
  const terminalHopName = above.length ? memberProxyHopName(above[0]) : null;
  const probeRunIsTheValue = above.slice(0, -1).some(reader => reader.optional)
    || (!!terminalHopName && isPristineProxyGlobal(ctx?.adapter, terminalHopName));
  for (let index = probeRunIsTheValue ? 0 : above.length - 1; index > 0; index--) {
    const reader = above[index - 1];
    if (!foldableRealmHop(above[index], { ...ctx, resolvePure })) break;
    // ... and never THROUGH a realm hop this fold may not take - a hop the name canon cannot name,
    // a mutated slot - so folding what stands under it leaves the run half spelled: either every
    // realm hop over the landing rides the binding or none of them does
    if (memberProxyHopName(reader) && !foldableRealmHop(reader, { ...ctx, resolvePure })) break;
    reader.object = above[index].object;
  }
  // ... and what the span spells BELOW its key is discarded with it - a sequence prefix, a kept
  // write, an SE-bearing computed key. those are acts the source performs, so the mint re-emits
  // them ahead of the binding, where the source ran them (`(c++, globalThis).self` -> `(c++, _self)`)
  const discarded = collectFoldedReceiverSideEffects(found.span, { ctx });
  if (found.span === run) {
    const minted = mintPure(found.pure, discarded);
    if (!store.outer) return minted;
    // only where the write spells the run DIRECTLY: a wrapper or a sequence in the slot has a
    // spelling of its own this swap has no place for
    if (store.outer.right !== run) return null;
    store.outer.right = minted;
    return navNode;
  }
  // the host hop whose `.object` IS the span - again only the direct slot
  for (let host = run; host?.type === 'MemberExpression' || host?.type === 'OptionalMemberExpression';
    host = unwrapRuntimeExpr(peelReceiverSequenceTail(host.object))) {
    if (unwrapRuntimeExpr(peelReceiverSequenceTail(host.object)) !== found.span) continue;
    if (host.object !== found.span) return null;
    host.object = mintPure(found.pure, discarded);
    // the hop standing directly on the landed binding reads a value that cannot be absent, so its
    // own `?.` is dead text (`globalThis.self?.window` lands `_self.window`) - the shared vestigial
    // verdict, applied where the landing creates it
    host.optional = false;
    return navNode;
  }
  return null;
}

// an inline-resolvable call at the root of a FOLDED chain (receiver collapsed into a static
// import, folded computed symbol key, folded `in` operand) carries observable setup the fold would
// silently drop - the parens/sequence walks only collect wrapper prefixes, not a folded call.
// harvest the call so the emit re-runs it in source order ahead of the polyfill value
function collectChainRootCallEffect({ node, sideEffects, scope, adapter, path }) {
  const rootCall = seBearingChainRootCall({ node, scope, adapter, path });
  if (rootCall) sideEffects.push(rootCall);
}

// seed a `rescue` Set with the chain-root call so an object-first fold walk emits it at the chain's source
// TERMINUS (deepest object, evaluated first) - interleaved ahead of shallower hop-key SE in a single pass.
// a two-step harvest-then-append would put the deep call LAST, reversing source `(call, key)` to `(key, call)`
function seedChainRootCallRescue({ node, scope, adapter, path }) {
  const rootCall = seBearingChainRootCall({ node, scope, adapter, path });
  return new Set(rootCall ? [rootCall] : []);
}

// resolve the ROOT proxy-global NAME of a member chain - the collapse substitutes the ROOT (`_globalThis`),
// not the leaf hop. descend to the root (call roots are kept so `resolveObjectName` can inline a chain-root
// IIFE), then resolve its name through the canonical resolver. returns null when the root isn't a proxy global
function proxyGlobalChainRootName({ node, scope, adapter, path }) {
  const { root } = descendToChainRoot(node);
  if (!root) return null;
  return asProxyGlobalName(resolveObjectName({ objectNode: root, scope, adapter, path }));
}

// a rescued synth-swap receiver whose VALUE is discarded but whose verbatim re-emit would read an
// undefined INTERMEDIATE proxy hop off-browser (`globalThis[(eff(), 'self')].Array` ->
// `_globalThis.self...` or a collapsed leaf `_self`, undefined on ie:11 / Node) must be DROPPED - re-emit
// ONLY the harvested side effects, the value is unused. true for a MULTI-hop member receiver (its
// `.object` is itself a member). the CALLER has already confirmed a rescue node exists (`rescueSe`: a
// folded-key effect OR an SE-bearing chain-root CALL / chain-assignment), so the drop keys on the SHAPE
// alone - the prior `collectFoldedReceiverSideEffects(inner).length` gate re-derived the rescue rescue-less
// and so re-EXCLUDED a chain-root-CALL receiver the caller's `rescueSe` already covered, leaving the
// `.self` hop verbatim (babel kept raw `.self`->throw, unplugin re-rooted `_self` + extra import).
// single-hop (`globalThis[(eff(), 'Array')]`) has no undefined intermediate -> keep the verbatim re-emit.
// a nav rooted at a KEPT STORE whose value can be ABSENT keeps its read whatever the hop count: the
// source reads off that store and THROWS where the value is void, and the discard owes that throw -
// dropping to the bare write answers `undefined` for a program that threw. asked only where a resolve
// context reaches this canon (`ctx`), since the shape alone cannot see a VALUE; both emitters' discard
// paths read the verdict from here rather than each weighing the store on its own
// shared so both emitters make the SAME drop decision (else they desync)
export function shouldDropRescueReceiver(inner, ctx = null) {
  if (!inner) return false;
  if (ctx?.resolvePure ? readStandsOverAbsentableStore(inner, ctx)
    : descendToChainRoot(inner).root?.type === 'AssignmentExpression') return false;
  // unwrap the object through transparent wrappers / a SE-sequence tail before the type check - parsers
  // differ on keeping paren nodes (babel strips `((e(), gt).self)`, oxc keeps it as a wrapper)
  let obj = inner.object;
  for (let guard = 0; obj && guard < 32; guard++) {
    if (SKIPPABLE_WRAPPER_TYPES.has(obj.type)) {
      obj = obj.expression;
    } else if (obj.type === 'SequenceExpression') {
      obj = obj.expressions.at(-1);
    } else break;
  }
  if (obj?.type === 'MemberExpression' || obj?.type === 'OptionalMemberExpression') return true;
  // a kept STORE stands where a hop would: the read over it is the one the discard drops, and
  // re-emitting it verbatim hands the collapse a nav to fold into a ponyfill read nothing uses
  // (a dead import with it). the ctx arm above is what keeps the read where its throw is owed,
  // and a KEY carrying effects keeps it too - that read is what evaluates the key, so it is not
  // the dead weight this drop exists for
  return obj?.type === 'AssignmentExpression' && obj.operator === '='
    && !(inner.computed && mayHaveSideEffects(inner.property));
}

// does a READ stand over a kept store the realm may leave void - the shape whose discard owes a
// throw? the run's ROOT is the store, so the walk is the chain descent every receiver question here
// takes. a read a COLLAPSE would fold away buys nothing by being kept - it reaches the output as a
// ponyfill read (and a dead import with it), never as the throw - so only a key the fold leaves
// standing counts
function readStandsOverAbsentableStore(inner, { scope, adapter, path, resolvePure }) {
  // through a SEQUENCE the source wrote around the read: it hands its TAIL on, and a peel of the
  // runtime wrappers alone reads the wrapper as a non-member and answers no.
  // the READ ITSELF comes back, not a flag: a leg whose collapse has already eaten the key by the
  // time it lifts cannot spell that read from its own tree, and the source node is what says it
  const read = unwrapRuntimeExpr(peelReceiverSequenceTail(inner));
  if (!resolvePure || (read?.type !== 'MemberExpression' && read?.type !== 'OptionalMemberExpression')) return null;
  if (!read.computed && isPristineProxyGlobal(adapter, memberKeyName(read))) return null;
  const { root } = descendToChainRoot(read);
  const store = root?.type === 'AssignmentExpression' && root.operator === '=' ? root : null;
  if (!store || !proxyReceiverValueCanBeUndefined(
    store.right,
    resolvePure,
    { scope, adapter, path },
    { observableRead: true },
  )) return null;
  // A continuous optional chain skips the read on absence. Its kept write is an
  // effect, but it does not require replaying the replaced constructor's value.
  return !chainReadsThroughSeal(read, resolvePure, { scope, adapter, path })
    && navValueCanShortCircuit(read, resolvePure, { scope, adapter, path }, { throughChainAssign: true }) ? null : read;
}

// COMPLETE side-effect harvest of a fully-discarded receiver, in source eval order: sequence
// prefixes + buried hop-key effects + chain-root calls (via the canonical `collectFoldedReceiverSideEffects`
// receiver walk) AND the chain-assignment spliced at its eval position. this is the EXACT set the
// static-collapse re-emits, so a destructure that DROPS this receiver's navigation preserves every
// effect the value-read would have run. passes `chainAssignAt` so the walk EXCLUDES the chain-assign
// (the emit re-emits it via `prependChainAssignmentEffect`) and records its eval slot for the splice
export function harvestDiscardedReceiverSE(node, { scope, adapter, path }) {
  const effects = [];
  const rescue = seedChainRootCallRescue({ node, scope, adapter, path });
  const chainAssignAt = { at: null };
  collectFoldedReceiverSideEffects(node, {
    out: effects,
    rescue,
    chainAssignAt,
    ctx: { scope, adapter, path },
    observePrefix: observablePrefixOperand,
  });
  return prependChainAssignmentEffect(node, effects, chainAssignAt.at ?? effects.length);
}

// Supplied arguments and defaults describe the same parameter identifier.
function parameterStaticSources(binding, path) {
  const parameter = (binding.path ?? binding.declarationPath)?.node;
  return sourceCensusFact(PARAMETER_STATIC_SOURCES, parameter?.type === 'AssignmentPattern' ? parameter.left : parameter, path);
}

// the meta of a MEMBER read: the resolved receiver (a global, a proxy chain, a static container, a
// prototype navigation) crossed with the resolved key, its harvested side effects, and - for
// usage-global - the reachable union of every other receiver x key pair the aliases can hold
// eslint-disable-next-line max-statements -- member classification and guarded candidate selection
export function buildMemberMeta({ node, scope, adapter, path, resolveStaticKey = null, resolvePure = null, proxySegments = null }) {
  // `this.#foo` / `obj.#field` - private field access; not a candidate for any polyfill
  // table (keys never carry `#` prefix). skip explicitly so downstream resolver scans
  // don't chase a doomed key lookup. the canon recognises the private-name node under either
  // parser spelling, so the babel side no longer runs the doomed scan
  if (!node.computed && privateNameSpelling(node.property) !== null) return null;
  // computed keys may arrive wrapped in TS constructs (`obj[(k) as any]`, `obj[k!]`) -
  // resolveKey can't walk identifier-alias chain through a TS expression wrapper root.
  // the outer key SE goes into a separate list so receiver-chain SE (collected below once the
  // receiver classifies as a collapsing static) can be ordered before it - source eval runs the
  // receiver, including its nested computed keys, before this property key
  const keyEffects = [];
  // peel the computed key to its sequence tail (reused below to enumerate the usage-global key union
  // when it is a conditionally reassigned alias). harvest the key SE through the fold-descending
  // collector - a folded-away key (`[(eff(), 'fr') + 'om']`, `` [`fr${(eff(),'o')}m`] ``) collapses
  // with the member, so a SE buried in a `+` / template operand must re-emit too, not just a top-level
  // sequence prefix. peel + collect are split so the side channel still collects exactly once
  const computedKeyNode = node.computed ? peelReceiverSequenceTail(node.property) : null;
  if (node.computed) collectFoldedReceiverSideEffects(node.property, {
    out: keyEffects,
    ctx: { scope, adapter, path },
    preserveSourceReads: adapter.method !== 'usage-global',
  });
  // A source key keeps its initialization obligation after lowering. A host-minted key
  // temporary has no source read to erase and retains the existing generated-binding proof.
  let key = node.computed
    ? resolveKey({
      scope,
      adapter,
      path,
      resolveStaticKey,
      node: computedKeyNode,
      computed: true,
      requireInitialized: nodeCarriesSourceSpan(computedKeyNode),
    })
    : memberKeyName(node);
  // ... and an effectful IDENTITY call key names its argument's key where the replacement replays
  // the call itself - the key-effect channel keeps the key node's evaluation in its slot
  if (!key && node.computed && isCallShape(unwrapRuntimeExpr(computedKeyNode)) && mayHaveSideEffects(computedKeyNode)) {
    key = resolveKey({
      scope,
      adapter,
      path,
      resolveStaticKey,
      node: computedKeyNode,
      computed: true,
      keepsKeyNode: true,
      requireInitialized: nodeCarriesSourceSpan(computedKeyNode),
    });
    if (key) keyEffects.push(computedKeyNode);
  }
  // a computed key with no single dominating name - a BRANCHING literal (`arr[cond ? "flat" :
  // "at"]()`), or a REASSIGNED alias whose only value sits in a pattern slot default - still reaches
  // every written name at runtime: fall through with the null key so the union choke enumerates
  // them as usage-global injection extras (the null-key primary resolves to no module in every mode,
  // and the carrier is dropped below when the enumeration produces nothing). the destructure
  // producer asks the same question; pure keeps the plain bail - it cannot substitute a
  // multi-valued key, and its union enumeration is empty by mode gate anyway
  const branchKeyedOnly = !key && node.computed && unionKeyedCarrierRides({ computedKeyNode, scope, adapter, path });
  if ((!key && !branchKeyedOnly) || key === 'prototype') return null;
  // Effectful realm keys remain source reads in pure mode. Their independent key claims
  // still run through the ordinary traversal; static and instance leaf keys keep this channel.
  if (adapter.method === 'usage-pure' && POSSIBLE_GLOBAL_OBJECTS.has(key) && keyEffects.length) return null;
  // Classify the receiver only after the key survives. The caller still owns import
  // and guarded-receiver fallbacks for a rejected key. Keep receiver/key effects
  // separate until they are combined in source order for a replacement.
  const sideEffects = [];
  // a sequence-prefix element the receiver owes: one whose discard keeps anything
  function keepsEffect(element) {
    return (adapter.method !== 'usage-global' && observablePrefixOperand(element, { scope, adapter, path }))
      || discardRescueNodesWithReads({ node: element, scope, adapter, path }).length > 0;
  }
  // `obj` is then passed to `resolveObjectName` which calls `unwrapTransparentSeq` again - idempotent
  // for already-unwrapped Identifier / MemberExpression (O(1) no-op), so the apparent duplicate
  // walk is cheap; avoids threading an "already-unwrapped" flag through every caller.
  // receiver-SE comes first (source eval order). the emit decides how to replay it: peel +
  // prepend (non-optional) vs the null-guard memoize (optional, where it re-runs) - in the
  // memoize case the suppress path drops this prefix and folds only the trailing key-SE
  let obj = unwrapParensCollectingEffects(node.object, sideEffects, keepsEffect);
  // a `||` / `??` its LEFT always decides never runs its right: where that left names a constructor - a static
  // container's slot the one it holds (`box.U`) - the claim reads the static off it and the receiver owes the
  // left's effects alone (`(Map || Set).groupBy` reads `Map.groupBy`), and so does a for-of head binding every element of
  // which is such a left (`forOfHeadLeftAlwaysYields`), read as the head spelled alone - the guard
  // over its elements tests the left too (`decidedReceiver`). any other left keeps the selection
  // whole, and so does a stored one, whose write the chain-assignment channel replays off the
  // receiver it spells
  const decided = decidingFallbackLeft(obj, { scope, adapter, path });
  const decidedValue = decided && peelReceiverSequenceTail(decided);
  let decidedReceiver = null;
  if (decidedValue && !peelChainAssignment(decidedValue).outer
    && (isKnownStaticGlobal(resolveObjectName({ objectNode: decidedValue, scope, adapter, path })
      ?? staticContainerReceiverName({ node: decidedValue, scope, adapter, path }) ?? '', adapter)
      || forOfHeadLeftAlwaysYields(decidedValue, { scope, adapter, path }))) {
    obj = unwrapParensCollectingEffects(decided, sideEffects, keepsEffect);
    decidedReceiver = decided;
  }
  let meta = key ? tryBuildPrototypeMeta({ obj, key, scope, adapter, path }) : null;
  // an effect-bearing ctor sub-receiver of a prototype-method read (`(c++, globalThis.self).Map.prototype
  // .has`, the deeper `(c++, globalThis).self.Map.prototype.has`, or a computed-KEY effect
  // `globalThis.self[(c++, 'Map')].prototype.has`) buries that effect below `node.object` (which is
  // `X.Map.prototype`, a member - the top-level collect above saw none). harvest the folded SE into a
  // SEPARATE field so ONLY the prototype-FALLBACK ctor swap re-emits it (`(c++, _Map).prototype.has`).
  // the instance path (`X.Array.prototype.flat`) also builds a prototype meta but already harvests its
  // receiver SE via its own collapse - putting this in `sideEffects` would double-count there and
  // spuriously memoize. an IIFE-call nav root is owned elsewhere; mirrors the resolver's matching gate
  if (meta && proxyNavEffectsHarvestable(obj.object)) {
    const protoCtorReceiverSE = [];
    // a chain-assign ROOT re-emits through the claim's own receiver absorber, so the harvest must
    // EXCLUDE it - through the collector's own position box, which also records the slot it evaluates
    // in. filtering it out afterwards dropped that slot, and the absorber then appended it at the END:
    // `(a = globalThis).self[(c++, 'Map')].prototype.has` ran `c++` before the assignment where the
    // source runs it after (both emitters, so only a runtime oracle sees it)
    const chainAssignAt = { at: null };
    collectFoldedReceiverSideEffects(obj.object, { out: protoCtorReceiverSE, chainAssignAt, ctx: { scope, adapter, path } });
    if (protoCtorReceiverSE.length) meta.protoCtorReceiverSE = protoCtorReceiverSE;
    if (chainAssignAt.at !== null) meta.protoCtorChainAssignAt = chainAssignAt.at;
  }
  // a prototype-navigated read (`C.prototype[k]`) unions its reachable keys like every other
  // member: each alternative dispatches as a typeless prototype meta (over-inject-safe), with the
  // primary pair excluded the usual way. the ctor is fixed only for a literal `Array.prototype` -
  // an ALIASED `C.prototype` where `C` is a reassigned let/var reaches every reassignment target,
  // so the receiver axis enumerates too; each reachable ctor dispatches the key as ITS prototype
  // method (`let C = Array; if (x) C = String; C.prototype.includes` needs es.string.includes
  // beside the dominating es.array.includes). primaryObject stays null so the dominating ctor
  // keeps its typeless key extras and only genuine reassignment values add typed rows
  if (meta) {
    attachMemberUnionExtras(meta, {
      objectNode: obj.object,
      computedKeyNode,
      primaryObject: null,
      primaryKey: key,
      placement: 'prototype',
      scope,
      adapter,
      path,
    });
  }
  if (!meta) {
    // chain-assignment receiver `(a = Array).from(...)`: peel `=` chain so receiver
    // classification sees the rhs-most constructor (`Array`). don't push to sideEffects
    // here - instance dispatch captures the assignment via memoize `_ref = (a = Array)`,
    // and static dispatch picks up the outermost assignment separately at emission time.
    // a chain-assign VALUE classifies through its SE-bearing sequence too (`(q = (se(),
    // globalThis.self)).Map` resolves like the SE-free spelling) - the assignment above is
    // kept / re-emitted whole, effects included, so the SE-bailing peel only under-resolved;
    // a bare receiver keeps that peel (its callers may drop the peeled wrapper)
    const { value: peeledValue, outer: chainAssignOuter } = peelChainAssignment(obj);
    const classifyTarget = chainAssignOuter ? peelChainRootValue(obj) : peeledValue;
    // the container walk collects the slot's OTHER reaching values (written / repositioned)
    // beside its primary answer - they join the usage-global union axis below
    const containerUnion = [];
    const conditionalCalls = [];
    const selectionArms = [];
    // the alias READ sits at the classify target, not at the claim above it: a kept write in the
    // same expression completes before it (`(g = globalThis, v = g.window.self).Promise`). the
    // anchor rides its OWN parameter - `usageNode` is a dominance ANCHOR PATH for the walks below,
    // and handing them a node silently passed the gate a conditional write must fail
    const primary = resolveObjectName({
      objectNode: classifyTarget,
      scope,
      adapter,
      path,
      readNode: classifyTarget,
      repeatedReceiver: adapter.method === 'usage-pure' && hasStaticDefinitionKey(key),
      resolveStaticKey,
      proxySegments,
    }) ?? (adapter.method === 'usage-pure' && isMemberAccessNode(classifyTarget)
      ? globalProxyMemberName({ node: classifyTarget, scope, adapter, path, resolveStaticKey, repeatedReceiver: true }) : null);
    // A constant alias can capture the original constructor or its replacement on a later call.
    // The static fallback keeps the actual alias as its receiver and compares its identity.
    let repeatedAlias = adapter.originalRealmCapture?.(classifyTarget);
    if (!repeatedAlias && primary !== classifyTarget.name
      && (classifyTarget.type === 'Identifier' || classifyTarget.type === 'LogicalExpression')
      && adapter.method === 'usage-pure' && hasStaticDefinitionKey(key) && adapter.mutatedStatics?.size
      && (!primary || isMutatedStaticPair('globalThis', primary, adapter.mutatedStatics))) {
      repeatedAlias = capturedRealmConstructor(classifyTarget, { scope, path, adapter, resolveStaticKey });
    }
    if (repeatedAlias?.conditional && !repeatedAlias.realm
      && !isDeoptedStaticRead({ meta: { kind: 'property', object: repeatedAlias.name, key, placement: 'static' }, adapter, path })) {
      repeatedAlias = null;
    }
    let objectName = containerReceiverWithPrimary(primary, {
      node: classifyTarget,
      scope,
      adapter,
      path,
      unionSink: containerUnion,
      conditionalSink: conditionalCalls,
      selectionSink: selectionArms,
    }, proxySegments) ?? repeatedAlias?.name ?? null;
    // Lowering spells an optional value as a conditional. A plain realm read above
    // it still names the defined arm, but owes the nullable source's throw probe.
    if (!objectName && classifyTarget.type === 'ConditionalExpression' && isPristineProxyGlobal(adapter, key)
      && !isMemberWriteHost(path)) {
      const branch = definedBranchOfGuardConditional(classifyTarget, { scope, adapter, path });
      const name = branch && resolveObjectName({ objectNode: branch, scope, adapter, path: pathOfNode(path, branch) ?? path });
      if (POSSIBLE_GLOBAL_OBJECTS.has(name)) objectName = name;
    }
    // ... and a `||` / `??` selection of a plain realm read and a right naming no global takes the decision of its
    // destructure twin (`const { groupBy } = globalThis.Map || Fallback`): a left naming a constructor whose
    // static the build serves names the read whatever that constructor's own entry. a selection the member
    // canon reads on its own terms keeps them - a probed left, or a right naming a global (an agreeing
    // operand, an alias of one, an `Object` arm's identity guard)
    const selection = !objectName && unwrapRuntimeExpr(classifyTarget);
    if (selection?.type === 'LogicalExpression' && selection.operator !== '&&' && !spineHasOptionalHop(unwrapRuntimeExpr(selection.left))
      && globalProxyMemberName({ node: selection.left, scope, adapter, path, resolveStaticKey }) !== null
      && !isKnownGlobalName(resolveObjectName({ objectNode: selection.right, scope, adapter, path }) ?? '')) {
      const twin = buildDestructuringInitMeta({ initNode: selection, key, scope, adapter, path, resolveStaticKey });
      if (twin?.object && twin.placement === 'static' && !twin.fromFallback) objectName = twin.object;
    }
    // A conditional forwarder names the live result but cannot erase the source receiver:
    // a continuous chain may short-circuit, and a sealed chain may throw before the static read.
    const conditionalReceiver = objectName && conditionalCalls.length && adapter.method === 'usage-pure' ? objectName : null;
    if (conditionalReceiver) objectName = null;
    // bail for plugin-injected polyfill bindings (`_flatMaybeArray`, `_Map`, ...) - they carry
    // `polyfillHint` and re-detection would chase the polyfill itself. user imports
    // (`import { items } from './data'`) have NO polyfillHint and must fall through so the
    // Maybe-variant `instance/X` polyfill emits for unknown receiver types
    if (!objectName && classifyTarget.type === 'Identifier') {
      const binding = adapter.getBinding({ scope, name: classifyTarget.name });
      if (binding?.polyfillHint) return null;
    }
    const placement = objectName ? isStaticPlacement(objectName) : 'prototype';
    // static-position access on a known global: tag the receiver type so the resolver gates the
    // instance-method fallback (`Array.concat` bails - concat is `Array.prototype`, not on the
    // `Array` constructor; `Array.name` resolves via the function variant). same gate the
    // destructure path already applies to `const { concat } = Array`
    meta = { kind: 'property', object: objectName, key, placement, receiverHint: staticReceiverHint(placement, objectName) };
    if (repeatedAlias && repeatedAlias.name === objectName) meta.capturedStaticAlias = repeatedAlias;
    // ... and a container read the pure proof declines only because the var holding the container may
    // not be initialized by then (`if (c) { var box = { A: Array } } box.A.from`) - a plain chain, whose read throws on
    // that path, so what it names where it completes is the identity guard's candidate - the guard keeps
    // the read, and the pure proof it lacks is the one the receiver-dropping rewrite owes. a REALM hop is
    // not one: the realm guard below swaps the pure ctor in for it
    const keptReadReceiver = !objectName && !conditionalReceiver && adapter.method === 'usage-pure'
      && unwrapRuntimeExpr(classifyTarget)?.type === 'MemberExpression' && !ownChainOptionalObjects(classifyTarget).length
      && !resolveObjectName({ objectNode: classifyTarget, scope, adapter: readKeepingAdapter(adapter), path })
      ? staticContainerReceiverName({ node: classifyTarget, scope, adapter: readKeepingAdapter(adapter), path }) : null;
    // Unproven call returns still name possible constructors. Keep the receiver and let
    // the existing identity guard choose its static only when that value actually arrived.
    // ... and so does a SELECTION's native-owner arm (`(shim || Array).from`): core-js ships no
    // replacement of that constructor, so the arm stays raw and its static has no channel but the guard -
    // the one the destructure form puts over the same selection; an arm swapped whole reads its own statics
    const guardedConstructors = conditionalReceiver ? [conditionalReceiver]
      : keptReadReceiver && !POSSIBLE_GLOBAL_OBJECTS.has(keptReadReceiver) && isStaticPlacement(keptReadReceiver) === 'static'
        && !isMutatedGlobalSlot(adapter, keptReadReceiver) && !adapter.isMutatedStatic?.(keptReadReceiver, key) ? [keptReadReceiver]
      : objectName || adapter.method !== 'usage-pure' ? []
      : conditionalCalls.length || isCallShape(unwrapRuntimeExpr(classifyTarget))
        ? containerUnion.filter(name => !POSSIBLE_GLOBAL_OBJECTS.has(name) && isStaticPlacement(name) === 'static'
          && !isMutatedGlobalSlot(adapter, name) && !adapter.isMutatedStatic?.(name, key))
      // ... and so do the arms of a selection of containers a member chain reads its slot through (`c ? { C:
      // Map } : { C: Object }`), on the terms of a selection read directly; a bare alias has its own guard
      : selectionArms.length && (isMemberAccessNode(unwrapRuntimeExpr(classifyTarget))
        || classifyTarget.type === 'Identifier' && adapter.mutatedStatics?.size)
        ? guardableSelectionArms(selectionArms, adapter)
      : getFallbackBranchSlots(peelFallbackReceiver(classifyTarget, adapter.isMutatedStaticSlot ?? adapter.isMutatedStatic))
        ? guardableSelectionArms([...new Set([
          ...adapter.mutatedStatics?.size ? selectionArms.filter(name => !adapter.isMutatedStatic?.(name, key)) : [],
          ...flattenFallbackBranches({ node: classifyTarget, key, scope, adapter, path }).map(branch => branch.object),
        ])], adapter)
        : [];
    if (!objectName && !guardedConstructors.length) {
      guardedConstructors.push(...repeatedSelectionOwners([...containerUnion, ...selectionArms], key, path, adapter));
    }
    // ... none for a member the source WRITES through (`box.C.groupBy ||= f`, `++`, `delete`): the write needs
    // the member as its target, and a guard would split it into a read
    const host = path && peelTransparentExprAncestorPath(path);
    const written = !!host && isMemberMutationContext(host.node, host.parentPath?.node, host.parentPath?.parentPath?.node);
    if (guardedConstructors.length && !keyEffects.length && !written) Object.assign(meta, {
      guardedAliasHint: guardedConstructors[0],
      guardedWriteObjects: guardedConstructors,
      captureGuardReceiver: true,
      definedGuardReceiver: Boolean(conditionalReceiver),
    });
    // The container walk already collects getter returns as guarded candidates. Keep the
    // actual read: a getter, spread or later write can supply a different realm at runtime.
    const guardedRealms = containerUnion.filter(name => POSSIBLE_GLOBAL_OBJECTS.has(name));
    let heldRealm;
    if (classifyTarget.type === 'Identifier'
      && (!guardedRealms.length && selectionArms.length || adapter.mutatedStatics?.size && isKnownGlobalName(key))) {
      const binding = adapter.getBinding({ name: classifyTarget.name, scope, path });
      heldRealm = adapter.originalRealmBinding?.(binding);
      if (heldRealm && !guardedRealms.length) guardedRealms.push('globalThis');
      const init = unwrapRuntimeExpr(bindingDeclaratorNode(binding)?.init);
      const name = init?.alternate?.name;
      const peeledInit = peelChainRootValue(init);
      const initTail = peeledInit?.type === 'Identifier'
        ? peelChainRootValue(followConstIdentifierInit({
          node: peeledInit,
          readNode: peeledInit,
          ctx: { scope: binding?.scope ?? scope, adapter, path },
        }).node)
        : peeledInit;
      if (POSSIBLE_GLOBAL_OBJECTS.has(name)
        && (testsStaticWriteFlag(init.test, 'globalThis', name) || testsOriginalStatic(init.test, name))) {
        guardedRealms.push(...selectionArms.filter(arm => POSSIBLE_GLOBAL_OBJECTS.has(arm)));
      } else if (!guardedRealms.length && initTail?.type === 'ConditionalExpression'
        && binding && !reassignmentBlocksGlobalResolve({ binding, adapter, path })
        && resolvePure && resolveBuiltIn({ kind: 'global', name: key })) {
        const readAt = path && { node: path.node, path };
        const backed = selectionArms.find(arm => POSSIBLE_GLOBAL_OBJECTS.has(arm)
          && !insideEmittedCtorGuardBranch(path, adapter, classifyTarget, arm)
          && isPristineProxyGlobal(adapter, arm, readAt)
          && resolvePure({ kind: 'global', name: arm }, null));
        if (backed) guardedRealms.push(backed);
      }
    }
    // A branch can name the realm without proving the whole selection is one. Capture the
    // selection unchanged and compare with ONE backed realm; an unbacked window comparator
    // would introduce a ReferenceError even when another arm supplied a valid receiver.
    // the member is the read of the global's slot it names - and of the realm an arm of its receiver
    // names - ahead of a write of it or not
    const slotRead = path && { node: path.node, path };
    if (!objectName && !guardedRealms.length && !keyEffects.length && resolvePure
      && !isMutatedGlobalSlot(adapter, key, slotRead) && resolveBuiltIn({ kind: 'global', name: key })
      && getFallbackBranchSlots(peelFallbackReceiver(classifyTarget, adapter.isMutatedStaticSlot ?? adapter.isMutatedStatic))) {
      const realm = flattenFallbackBranches({ node: classifyTarget, key, scope, adapter, path })
        .find(branch => isPristineProxyGlobal(adapter, branch.object, slotRead)
          && resolvePure({ kind: 'global', name: branch.object }, null));
      if (realm) guardedRealms.push(realm.object);
    }
    if (!objectName && guardedRealms.length && !keyEffects.length
      && (!isMutatedGlobalSlot(adapter, key, slotRead) || heldRealm && adapter.repeatedGlobalWriter?.(key, path))) {
      Object.assign(meta, {
        guardedAliasHint: guardedRealms[0],
        guardedAliasHints: guardedRealms,
        captureGuardReceiver: true,
      });
    }
    // A caller can supply the realm to a parameter. usage-pure keeps the actual constructor read, as another argument may have its own
    // static, and leaves a computed owner of a paired host that stores as written. usage-global adds the static beside the receiver's own.
    if (!objectName && !written && isMemberAccessNode(classifyTarget) && hasStaticDefinitionKey(key)) {
      const root = unwrapRuntimeExpr(classifyTarget.object);
      const keyCtx = { scope, adapter, path, resolveStaticKey, requireInitialized: true };
      const owner = root?.type === 'Identifier'
        && (staticMemberKeyName(classifyTarget) ?? realmHopKeyName(classifyTarget, keyCtx, { allowSideEffectKeys: true }));
      if (owner && hasOwnStaticDefinition(owner, key) && !isMutatedGlobalSlot(adapter, owner)) {
        const binding = adapter.getBinding({ name: root.name, scope, path, read: root });
        const realm = binding?.kind === 'param' && parameterStaticSources(binding, path)?.realmArgument;
        if (realm && adapter.method === 'usage-global') containerUnion.push(owner);
        else if ((staticMemberKeyName(classifyTarget) ? realm : realm === true) && NATIVE_STATIC_OWNERS.has(owner)) Object.assign(meta, {
          guardedAliasHint: owner,
          captureGuardReceiver: true,
          guardedKeyEffects: keyEffects,
        });
      }
    }
    // A native constructor has no whole-value pure replacement. Keep the realm member read
    // and guard its static separately when the realm alias only has candidate values. the
    // root the alias question names is the receiver's VALUE - a sequence's tail, its prefix
    // running once inside the captured receiver (`(eff(), realm).Array.of` reads `realm`)
    // A prototype-only key cannot produce this static guard, whatever the alias chain names.
    const receiver = !objectName && !keyEffects.length && hasStaticDefinitionKey(key) && unwrapRuntimeExpr(classifyTarget);
    const receiverRoot = peelReceiverSequenceTail(receiver?.object);
    // ... a chain ROOTED AT A SELECTION (`(c ? realm() : opaque()).Array.of`), read directly or through
    // a const alias of the chain (`const h = (...).Array; h.of`), names its candidates by the ARMS: an
    // arm that resolves to a pristine proxy global - spelled, or reached through a call the census
    // resolves - is a realm the captured receiver is tested against, and an opaque arm falls through
    // to the raw read the guard keeps (the whole selection is captured once, so nothing runs twice).
    // the ctor the static hangs off is then the chain's own last key
    const navigated = receiver ? navigatedSelectionArms(receiver, { scope, adapter, path }) : null;
    // ... and a chain with a PLAIN root reads through a const alias the same way (`const h = realm
    // .Array; h.of`): the alias hands the walk its init, and the root's own writes name the candidates
    const chain = receiver && !navigated ? navigatedChainKeys(receiver, { scope, adapter, path }) : null;
    const chainRoot = chain?.root ?? receiverRoot;
    const receiverKey = staticMemberKeyName(receiver) ?? navigated?.keys.at(-1) ?? chain?.keys.at(-1) ?? null;
    const rootRealmNames = !receiverKey ? []
      : navigated ? navigated.arms.map(arm => resolveObjectName({ objectNode: arm, scope, adapter, path, usageNode: arm }))
        : chainRoot?.type === 'Identifier' ? aliasWriteCtorNames({ name: chainRoot.name, scope, adapter, path, read: chainRoot }) : [];
    if (!objectName && !keyEffects.length && (chainRoot || navigated)
      && receiverKey && !POSSIBLE_GLOBAL_OBJECTS.has(receiverKey) && isStaticPlacement(receiverKey)
      // ... or none these targets need, where an ALIAS spells the hop (the direct hop is the hop guard's)
      && (!resolveBuiltIn({ kind: 'global', name: receiverKey })
        || (unwrapRuntimeExpr(receiver)?.type === 'Identifier' && resolvePure
          && !resolvePure({ kind: 'global', name: receiverKey }, null)))
      && resolveBuiltIn({ kind: 'property', object: receiverKey, key, placement: 'static' })
      && !isMutatedGlobalSlot(adapter, receiverKey)
      && rootRealmNames.some(name => isPristineProxyGlobal(adapter, name))) {
      Object.assign(meta, { guardedAliasHint: receiverKey, captureGuardReceiver: true });
    }
    // usage-global: a conditionally reassigned receiver / computed-key reaches more than the
    // declarator-init primary - emit a side-effect import for each reachable target too
    attachMemberUnionExtras(meta, {
      objectNode: classifyTarget,
      computedKeyNode,
      primaryObject: objectName,
      primaryKey: key,
      scope,
      adapter,
      path,
      containerWalkObjects: containerUnion,
    });
    // the branch-keyed carrier exists only for its arm-key extras - with none resolvable
    // (every arm dynamic) there is nothing to inject and the null-key meta is pure noise
    if (branchKeyedOnly && !meta.extraCandidates?.length) return null;
    // gated on `!chainAssignOuter` because a chain-assign receiver already re-emits its whole rhs
    // (including these nested keys) via the preserved assignment - collecting here too double-runs it.
    // a static dispatch collapses the WHOLE receiver into one polyfill read, so an effect buried in its
    // nested computed keys (incl `+` / template folds) or its chain-root CALL would be silently dropped.
    // the walk goes object-first, in source eval order: the deepest object - a chain-root call seeded in
    // `rescue` - is pushed FIRST, ahead of the shallower hop-key SE, so a harvest-then-append cannot
    // reverse source `(call, key)` into `(key, call)`. an instance dispatch memoizes its receiver and
    // keeps source + SE, so only the static path needs this
    // Global injection leaves the source receiver intact; only substitution needs to harvest it.
    if (adapter.method !== 'usage-global' && placement === 'static' && !chainAssignOuter) {
      const rescue = seedChainRootCallRescue({ node: classifyTarget, scope, adapter, path });
      // a DEEP chain-assign (`(r = gt)[key(...)].X` - not the peeled outer) is skipped by the harvest and
      // spliced back by the emitter, so record where it EVALUATES: the assignment is the object being
      // read, so it runs before any key above it, and `chainAssignInsertAt` puts the splice there rather
      // than at the receiver/key boundary. a READ needs that slot exactly as much as a terminal call
      const chainAssignAt = { at: null };
      collectFoldedReceiverSideEffects(classifyTarget, {
        out: sideEffects,
        rescue,
        chainAssignAt,
        ctx: { scope, adapter, path, readIdentifier: discardedIdentifierMayThrow },
      });
      if (chainAssignAt.at !== null) meta.chainAssignInsertAt = chainAssignAt.at;
    }
    // inline-resolved receiver call (`(() => Promise)()`, `f()` where `const f = () => Promise`)
    // carries through to the polyfill emit if the body block has a prefix expression statement
    // (`() => { calls++; return Promise; }`). without preserving the original call here, emit
    // would replace `k().resolve(3)` with `_Promise$resolve(3)` and silently drop `calls++`.
    // the original call node is pushed to sideEffects so the SequenceExpression wrap re-emits
    // it: `(k(), _Promise$resolve(3))`. only fires when objectName resolved (i.e. the receiver
    // really is a recognised constructor); unresolved calls fall through unchanged.
    // IIFE-rooted MemberExpression chain (`(() => globalThis)().Array.from(x)`): walk the
    // chain down to the root CallExpression and probe its prefix-SE the same way - without
    // the chain walk, IIFE-with-prefix inside a proxy-global chain silently drops its setup
    // when the receiver IS a chain-assignment (`(a = IIFE()).resolve(1)`), the emitter's
    // `prependChainAssignmentEffect` already preserves the whole rhs (including any inline
    // call) by re-emitting the outermost `=` expression. pushing the inner root-call into
    // sideEffects here would duplicate it - the SequenceExpression wrap would emit the
    // IIFE both as part of `(a = IIFE())` and as a standalone receiver re-eval. only
    // probe the chain root when there's no chain-assign wrapper. the STATIC case already harvested its
    // chain-root call (interleaved via the rescue above), so only NON-static dispatch reaches here - its
    // memoized receiver keeps the hop SE in place, leaving just the chain-root call to preserve
    if (adapter.method !== 'usage-global' && objectName && placement !== 'static' && !chainAssignOuter) {
      collectChainRootCallEffect({ node: classifyTarget, sideEffects, scope, adapter, path });
    }
  }
  // a computed key that FOLDS to a `Symbol.X` string may come from a real symbol reference
  // (member / alias / destructured slot - the shapes `resolveComputedSymbolKey` doesn't chase)
  // or from a mere string spelling ('Symbol.iterator' literal / template / `+`-concat). tag the
  // provenance so symbol-routed consumers don't rewrite a plain string-keyed property access
  tagSymbolSourcedMeta({ meta, keyNode: computedKeyNode, computed: node.computed, scope, adapter, path });
  // record where the receiver-SE ends (everything collected above: parens/sequence + chain-collapse +
  // inline-call root) so the emit-side receiver/key split uses the SAME boundary the build collected,
  // not a narrower recompute that undercounts a member-chain / inline-call receiver to 0
  meta.receiverEffectCount = sideEffects.length;
  // outer key SE runs after the receiver (including any nested key SE collected above)
  sideEffects.push(...keyEffects);
  if (sideEffects.length) meta.sideEffects = sideEffects;
  if (decidedReceiver) meta.decidedReceiver = decidedReceiver;
  return meta;
}

function canRepeatCallArguments(call) {
  function plain(arg) { return arg?.type === 'Identifier' || isQuietLiteralOperand(arg); }
  return call.end - call.start <= 64 && call.arguments.every(arg => plain(arg)
    || arg.type === 'ArrayExpression' && arg.elements.every(plain)
    || arg.type === 'ArrowFunctionExpression' && arg.params.every(param => param.type === 'Identifier')
    && (plain(arg.body) || arg.body.type === 'BinaryExpression' && plain(arg.body.left) && plain(arg.body.right)
      || arg.body.type === 'MemberExpression' && !arg.body.computed && plain(arg.body.object)));
}

// the continuation an optional hop's hoisted guard absorbs: the steps the source wrote above the
// hop, innermost first, in the ONE spelling both emitters rebuild. a plain member rides inside the
// live branch; a call rides with it (left outside, it would read its callee off the guard's value
// and lose `this`), keeping its own `?.`; an optional MEMBER stops the walk - its short-circuit
// reads the guard's own value and belongs outside it - and so does a SEAL, where the source's own
// read of the short-circuited value throws and a guard would answer `void 0` instead.
// A seal directly below an absorbed call is handled by that call's absent branch;
// it does not also separate the call from its following continuation.
// A delete of the complete continuation is returned with it: the operator belongs in the
// live branch and its short-circuit returns true, including parentheses around the operand.
function guardedNarrowChainTail(path, memberNode, absorbedCall = null) {
  const tail = [];
  let beforeCall = !!absorbedCall;
  let lastStep = path;
  let nextUp = path?.parentPath;
  for (let step = path, up = path?.parentPath; up?.node; step = up, up = up.parentPath) {
    lastStep = step;
    nextUp = up;
    const { node } = up;
    if ((CHAIN_HOP_WRAPPER_TYPES.has(node.type) || beforeCall && node.type === 'ParenthesizedExpression')
      && node.expression === step.node) continue;
    const isCall = node.type === 'CallExpression' || node.type === 'OptionalCallExpression';
    const isMember = node.type === 'MemberExpression' || node.type === 'OptionalMemberExpression';
    let slot = null;
    if (isMember && node.object === step.node) slot = node.object;
    else if (isCall && node.callee === step.node) slot = node.callee;
    if (slot === null) {
      const deleteHost = deleteOverOpenContinuation(step.node, up);
      if (deleteHost) return { tail, deleteHost, bindTail: false };
      break;
    }
    if (!isCall && node.optional) break;
    if (isCall && node !== absorbedCall && !tail.length) break;
    // the absorbed call is spelled by the BRANCHES, each with its own invocation - it is a step the
    // walk climbs over, never one the tail rebuilds above the guard
    if (node === absorbedCall) {
      beforeCall = false;
      continue;
    }
    if (sealedLayerBetween(slot, step.node) || sealedLayerBetween(slot, memberNode)) break;
    tail.push(node);
  }
  let bindTail = false;
  if (tail.length && isMemberAccessNode(tail.at(-1))) {
    // Parentheses around a member tail seal the optional chain while preserving `this` for an
    // outer call or tagged template. Bind the final member instead of absorbing outer arguments.
    let step = lastStep;
    let up = nextUp;
    while (up?.node && (CHAIN_HOP_WRAPPER_TYPES.has(up.node.type) || up.node.type === 'ParenthesizedExpression')
      && up.node.expression === step.node) {
      step = up;
      up = up.parentPath;
    }
    const outer = up?.node;
    bindTail = Boolean(outer && (
      (outer.type === 'CallExpression' || outer.type === 'OptionalCallExpression') && outer.callee === step.node
      || outer.type === 'TaggedTemplateExpression' && outer.tag === step.node
    ));
  }
  return { tail, deleteHost: null, bindTail };
}

// the binding a guard tests under a run of backed realm hops (`root.self` -> `root`): where the binding holds the
// realm, every hop of the run names that realm again, so `root === _globalThis` decides the static read off the
// whole run, and the raw branch re-reads the run as written. each hop asked where it is read; a hop pure cannot back
// (`window`), a live `?.`, a key with effects or one only a binding names ends the run - the peel runs on every
// member over an unresolved receiver, so it reads keys structurally. null where no hop was peeled or no binding is
// reached
export function realmHopRunBase(node, { adapter, path, resolvePure }) {
  let base = node;
  while (base?.type === 'MemberExpression' && !base.optional) {
    const key = realmHopKeyName(base);
    if (!key || !POSSIBLE_GLOBAL_OBJECTS.has(key) || !resolvePure?.({ kind: 'global', name: key }, null)
      || !isPristineProxyGlobal(adapter, key, path && { node: base, path })) break;
    base = unwrapRuntimeExpr(base.object);
  }
  return base !== node && base?.type === 'Identifier' ? base : null;
}

// does the identity guard render over a member read off a bare receiver (a name holding several values)? the
// escape census asks it of the source, before any meta exists, mirroring what `planGuardedStaticNarrow` below
// bails on: a deeper optional receiver without a capture, or an effect in a computed key.
// Own optional members and sealed callees have explicit call branches.
// Writes are handled by the mutation census separately.
export function bareReceiverGuardRenders(memberNode, invocation = null) {
  if (invocation && ownChainOptionalObjects(memberNode).length && !memberNode.optional) return false;
  return !(memberNode.computed && mayHaveSideEffects(memberNode.property));
}

// decision plan for the RUNTIME ctor guard - single-sourced so both emitters render the same
// judgment. `parent` is the emitter-peeled semantic parent (each substrate peels its own
// wrappers). returns: null = not a guard read (fall through to normal dispatch); { bail: true }
// = handled, intentionally RAW (an unsupported receiver or invocation shape, whose short-circuit the callee slot
// cannot reproduce, or a synthesized guard-only meta with no resolvable static); else the
// render inputs - the unwrapped receiver identifier (or, for a meta asking `captureGuardReceiver`,
// the receiver NODE the emitter captures into a ref of its own - `captureReceiver`), the static's
// pure entry, callee-ness (the raw branch preserves `this`), and the ctor comparator (the swapped
// pure binding - never equal to a native the receiver read off the realm where pure wraps that
// constructor, a dead branch accepted since no data tells which wrap; its raw global name when the
// ctor does not polyfill for the targets; a member of the realm entry when that raw name is shadowed
// or the configured set does not carry it; realm proxies share the realm root's comparator)
export function planGuardedStaticNarrow({
  memberNode,
  parent,
  meta,
  path,
  resolvePure,
  adapter = null,
  pattern = null,
  injectorState = null,
}) {
  if (!isMemberAccessNode(memberNode) || parent?.operator === 'delete') return null;
  // A lowered optional still observes the environment probe; substituting a backed
  // realm hop here would let the following unguarded reads run on an absent host.
  if (POSSIBLE_GLOBAL_OBJECTS.has(meta.key) && runStandsInLoweredGuardTest(path, unwrapRuntimeExpr)) return { bail: true };
  // an EFFECTFUL sequence prefix on the receiver (`(n++, M).groupBy`) keeps the guard: the value
  // tested is the sequence's tail, and the prefix runs once ahead of the whole render (the emitters
  // re-emit it there). Harvest every nested sequence level that detection and the census peel,
  // including a prefix read whose accessor or exception is observable.
  // a selection the build decides for its left is read as that left spelled in its place
  // (`decidedReceiverSpelling`): the guard tests the left, and the emitters re-spell the raw read off it
  const receiver = decidedReceiverSpelling(memberNode.object, meta.decidedReceiver);
  // Keep every prefix, including a bare read that can throw before the identity test.
  const { prefix: seqPrefix, tail: recvCore } = peelNestedSequenceExpressions(receiver);
  const recvIdent = meta.guardsRealmHopRun ? realmHopRunBase(recvCore, { adapter, path, resolvePure }) : recvCore;
  const captureReceiver = meta.captureGuardReceiver ? memberNode.object : null;
  if (!captureReceiver && recvIdent?.type !== 'Identifier') return null;
  // the live `?.` hops of THIS access, seal-aware: a `?.` the source sealed behind parens guards only
  // the sealed value - the read above it throws where a hoisted guard would answer `void 0`. the
  // FLAG walk is the one answer both dialects give, babel promoting the node TYPES of a whole chain
  const optionalHops = ownChainOptionalObjects(memberNode);
  // A proven conditional return, or the member's own optional probe, permits testing the
  // captured value. Capture its entire spelling: sealed throws stay inside it.
  const captureChain = Boolean((meta.definedGuardReceiver || memberNode.optional) && captureReceiver && optionalHops.length);
  // The receiver's own last hop can be absorbed: the test reads its base while
  // re-spelling the receiver PLAIN (`realm?.Array.of` ->
  // `null == realm ? void 0 : (_ref = realm.Array, ...)`). An effectful base gets its own
  // memo before that test. Deeper live hops still require their separate probes.
  const captureCore = unwrapRuntimeExpr(captureReceiver);
  const receiverHop = !captureChain && !memberNode.optional && isMemberAccessNode(captureCore) && captureCore.optional
    && optionalHops[0] === captureCore.object ? captureCore : null;
  if (!captureChain && (optionalHops.length > 1 || (optionalHops.length === 1 && !memberNode.optional && !receiverHop))) {
    return { bail: true };
  }
  // every ctor this slot was written with is a candidate: the key may live on an EARLIER write's
  // ctor than the one the registration kept (`if (c) M = Map; if (!c) M = Promise` - `groupBy` is
  // Map's). the guard tests identity, so each candidate is one more branch that either matches at
  // runtime or falls through - never a wrong answer. ordered: the kept hint first, then the rest
  const candidates = [];
  // the STATIC keys the source goes on to read off the value a realm hop yields - a member above it
  // (`other.Promise.withResolvers`) or a pattern destructuring it (`{ withResolvers } = other.Promise`,
  // the `pattern` a destructured claim hands in): the swapped-in constructor has to carry them, whether
  // or not the targets need the constructor itself
  const readerPattern = pattern ?? (parent?.type === 'VariableDeclarator' && unwrapRuntimeExpr(parent.init) === memberNode ? parent.id
    : parent?.type === 'AssignmentExpression' && unwrapRuntimeExpr(parent.right) === memberNode ? parent.left : null);
  const readKeys = (parent?.type === 'MemberExpression' || parent?.type === 'OptionalMemberExpression')
    && unwrapRuntimeExpr(parent.object) === memberNode ? [staticMemberKeyName(parent)]
    : readerPattern?.type === 'ObjectPattern'
      ? readerPattern.properties.map(item => item.type === 'RestElement' ? null : propertyKeyName(item)) : [];
  for (const name of [meta.guardedAliasHint, ...meta.guardedAliasHints ?? [], ...meta.guardedWriteObjects ?? []]) {
    // Do not ask the type/target resolver about a candidate with no static or realm entry.
    const definition = name && resolveBuiltIn({ kind: 'property', object: name, key: meta.key, placement: 'static' });
    if (definition?.kind !== 'static' && definition?.kind !== 'global') continue;
    // every realm proxy (`window`, `self`, `globalThis`) names the ONE realm object, so they share
    // one comparator, spelled as the realm root: a bare `window` / `self` would throw where the
    // realm lacks it, while `globalThis` is the realm under every spelling
    const ctorName = guardComparatorName(name);
    // A constructor that an earlier pass already guards keeps the method its guard found.
    if (candidates.some(candidate => candidate.ctorName === ctorName)
      || injectorState && ownStaticWriteReceiver(memberNode, path, ownOutputTests(injectorState), meta.key) === name) continue;
    const readsStatic = POSSIBLE_GLOBAL_OBJECTS.has(name) ? readKeys.find(key => typeof key === 'string'
      && resolvePure({ kind: 'property', object: meta.key, key, placement: 'static' }, null)?.kind === 'static') : undefined;
    const carriesStatics = meta.carriesStatics || definition.kind === 'global' && memberNode.computed && !staticMemberKeyName(memberNode)
      && path && (parent?.operator === 'in' && unwrapRuntimeExpr(parent.right) === memberNode
        || isMemberAccessNode(parent) && unwrapRuntimeExpr(parent.object) === memberNode
        || positionDisposition(parent, memberNode, climbTransparentWrapperPath(path).parentPath) !== POSITION_CONSUMES);
    const lookup = { kind: 'property', object: name, key: meta.key, placement: 'static', readsStatic, carriesStatics };
    let pure = resolvePure(lookup, path);
    const fallback = {};
    const realmWriter = definition.kind === 'global' && path && adapter?.repeatedGlobalWriter?.(meta.key, path);
    const missing = realmWriter || !pure && path && definition.kind === 'static'
      && isMutatedStaticPair(name, meta.key, adapter?.mutatedStatics)
      && adapter.staticInstallMayBeMissing?.(name, meta.key, path, receiver, true, fallback);
    if (missing) pure = resolvePure({ ...lookup, inheritedFallbackOwner: receiver }, path);
    if (pure?.kind === 'static' || (pure?.kind === 'global' && POSSIBLE_GLOBAL_OBJECTS.has(name))) {
      candidates.push({ ctorName, staticPure: pure, missing: realmWriter || missing && (fallback.selectedWriter || true) });
    }
  }
  if (!candidates.length) return meta.guardOnly ? { bail: true } : null;
  // the callee slot may hold a this-PRESERVING wrapper over the member (`(M.groupBy as any)(...)`,
  // `(M.groupBy)(...)` - oxc keeps the paren node, babel only marks `extra.parenthesized`): peel
  // parens / TS / chain so the raw branch still binds `this`. sequences are NOT peeled - a
  // `(0, M.groupBy)(...)` callee detaches `this` natively, so it must NOT classify as a callee.
  // a tagged-template tag (M.groupBy`x`) is a this-carrying invocation the same way -
  // without callee-ness its raw branch would run with `this = undefined` instead of `M`
  const tagged = isTaggedTemplateTagPosition(parent, memberNode);
  const isCallee = ((parent?.type === 'CallExpression' || parent?.type === 'OptionalCallExpression')
    && unwrapRuntimeExpr(parent.callee) === memberNode)
    || tagged;
  // each candidate carries its own ctor reference - the guard chains them, innermost-last.
  // resolved BY NAME, like every other name-only ctor caller: this reference is SYNTHESIZED for an
  // identity test and the source spells no ctor at this position, so handing the member's path in
  // let the positional escape census answer for `M.groupBy` - the STATIC's value, not the ctor's -
  // and widened the comparator to the namespace entry beside the `*/constructor` the write already
  // holds. the comparator's value is never handed out, so no escape can oblige it to carry statics
  const branches = meta.importedReceiverRead ? candidates : candidates.flatMap(candidate => {
    const pure = resolvePure({ kind: 'global', name: candidate.ctorName }, null);
    const ctorPure = pure && pure.kind !== 'instance' ? pure : null;
    // A native constructor has no imported comparator. Under a local shadow its raw name means
    // the user's value, and one the build cannot spell (`available`: an excluded constructor, one
    // below the mode) would be a raw read the source does not make here, throwing where the engine
    // lacks it - so compare through the realm entry instead; without that entry no safe comparator
    // can be emitted at this site. the realm root itself needs none: with no entry every target
    // carries `globalThis` natively, and the raw name IS the realm
    const realmRead = !ctorPure && (adapter?.hasBinding?.({ scope: path?.scope, name: candidate.ctorName, path })
      || adapter?.available?.({ kind: 'global', name: candidate.ctorName }) === false);
    const ctorRealmPure = realmRead ? resolvePure({ kind: 'global', name: 'globalThis' }, null) : null;
    if (realmRead && (!ctorRealmPure || ctorRealmPure.kind === 'instance')) return [];
    // A computed global write may have replaced the very name we would compare against.
    const writer = !ctorPure && candidate.staticPure.kind === 'static'
      && adapter?.unknownRealmStaticWriter?.(candidate.ctorName, meta.key, path, candidate.missing);
    return { ...candidate, ctorPure, ctorRealmPure, absorbs: !!writer, missing: writer || candidate.missing };
  });
  if (!branches.length) return meta.guardOnly ? { bail: true } : null;
  // Absorb a captured call or an ordinary call whose arguments can be observed. Binding a
  // missing raw method would reject before its arguments. Quiet calls keep their bound spelling.
  // A tagged-template tag is not a call this render can absorb.
  // A sealed callee also invokes the short-circuited value. Its absent branch retains
  // that invocation, including argument evaluation before the non-callable throw.
  const absorbableCall = Boolean(isCallee
    && (parent.type === 'CallExpression' || parent.type === 'OptionalCallExpression')
    && (captureReceiver || parent.optional || memberNode.optional
      // Invoke a replacement with its receiver without looking up bind on the user's method.
      || !optionalHops.length && (branches.some(branch => branch.absorbs)
        || parent.arguments.some(argument => callArgumentMayBeObserved(
          argument,
          adapter && path ? { scope: path.scope, adapter, path } : null,
        )))));
  const sealedCall = absorbableCall && optionalHops.length && sealedLayerBetween(parent.callee, memberNode) ? parent : null;
  // a live `?.` has exactly one render each: at the member or in its receiver it rides the hoisted
  // guard above the whole continuation, and ON the call it rides the raw branch, which only the
  // absorbed-call spelling has. every other callee under a live `?.` keeps bailing - a bound raw
  // branch cannot reproduce a short-circuit its own callee slot never sees
  if (isCallee && (parent.optional || optionalHops.length) && !absorbableCall) return { bail: true };
  const instanceFallback = resolvePure({ kind: 'property', key: meta.key, placement: 'prototype' }, path);
  // Captured calls must preserve argument evaluation before a non-callable method throws, so only the
  // absorbed call renders - its raw branch invoking the instance dispatch's method through `.call` where
  // the key has one, as the ordinary dispatch invokes it. other invocation shapes keep that dispatch
  // alone, or stay raw under a live `?.`
  if (captureReceiver && isCallee && !absorbableCall) {
    return instanceFallback?.kind === 'instance' && !parent.optional && !optionalHops.length
      ? null : { bail: true };
  }
  const absorbedCall = absorbableCall ? parent : null;
  // an OPTIONAL hop the chain continues past: the member-level conditional cannot carry the `?.` to
  // the hops above it, so the short-circuit is spelled ONCE over the whole continuation instead
  // (`realm?.Map.groupBy` -> `null == realm ? void 0 : (realm === _globalThis ? _Map : realm.Map)
  // .groupBy`), with the raw branch spelled PLAIN - the guard already proved the receiver. the
  // continuation is the plan's, not each emitter's: the two climbs disagree on an optional step, and
  // a per-leg answer would print two spellings for one rule. an EMPTY tail keeps the member-level
  // narrow with its `?.`, which is exact where the chain ends, where the next step short-circuits
  // too, and where a seal makes the source's own read of the short-circuited value throw
  // An absorbed optional call carries its continuation in EACH branch, so a missing raw
  // method still skips the tail. An ordinary call can share the tail above the identity test.
  const { tail: chainTail, deleteHost, bindTail } = captureChain || memberNode.optional || receiverHop || absorbedCall?.optional
    ? guardedNarrowChainTail(path, memberNode, absorbedCall) : { tail: [], deleteHost: null, bindTail: false };
  const branchTail = Boolean(absorbedCall?.optional && chainTail.length);
  // WHERE the one short-circuit is spelled: over the whole render for a hop the RECEIVER's spelling
  // carries, and inside the capture for the member's own hop, whose test is the memo the branches
  // read. an empty tail over an uncaptured receiver needs none - the member-level narrow keeps the
  // source's `?.` in its raw branch, which is exact where the chain ends there
  const hoisted = Boolean(captureChain || receiverHop
    || (memberNode.optional && (captureReceiver || absorbedCall || chainTail.length || deleteHost)));
  // A getter can reassign the binding before a tag, bound call, method compare or instance fallback receives its this.
  const rawReceiver = captureReceiver
    ?? (tagged || isCallee && (!absorbableCall || instanceFallback?.kind === 'instance'
      || branches.some(branch => branch.missing?.initial || branch.missing?.method?.initial)) ? recvIdent : null);
  const plainCallMode = rawReceiver && !captureReceiver && !absorbableCall && isCallee && !tagged
    && !optionalHops.length && !meta.guardedKeyEffects?.length && !instanceFallback && branches.every(branch => !branch.missing)
    && (canRepeatCallArguments(parent) ? 'direct' : 'bound');
  const resolvedCapture = !(meta.importedReceiverRead === 'coerce' && meta.guardedKeyEffects?.length)
    && (!hoisted || !captureReceiver)
    && adapter && path && isReusableReceiver(rawReceiver, {
      interveningEffects: true,
      // Only a getter can intervene before binding a plain method with a static key.
      closedCalls: plainCallMode === 'bound' && recvIdent === recvCore
        && (!memberNode.computed || staticStringKey(unwrapRuntimeExpr(memberNode.property)) !== null),
      ctx: { scope: path.scope, adapter, path, injectorState, sourceMember: true },
    }) ? null : rawReceiver;
  return {
    // A non-hoisted narrow leaves the source operator around its value, including ?.().
    deleteHost: hoisted || branchTail ? deleteHost : null,
    branchTail,
    callInBranches: absorbableCall || plainCallMode === 'direct' && !!resolvedCapture,
    sealedCall,
    bindTail,
    hoisted,
    hoistInsideCapture: Boolean(hoisted && resolvedCapture && !receiverHop),
    receiverHop,
    captureHopBase: !!receiverHop && !isReusableReceiver(receiverHop.object, {
      interveningEffects: true,
      ctx: { scope: path?.scope, adapter, path, injectorState },
    }),
    recvIdent,
    captureReceiver: plainCallMode === 'direct' ? null : resolvedCapture,
    // the decided selection the left stands in for, where the receiver was re-spelled
    decidedSelection: receiver === memberNode.object ? null : peelReceiverSequenceTail(memberNode.object),
    seqPrefix: captureReceiver ? [] : seqPrefix,
    staticPure: branches[0].staticPure,
    importedReceiverRead: meta.importedReceiverRead,
    guardedKeyEffects: meta.guardedKeyEffects,
    key: meta.key,
    isCallee,
    tagSubstitutions: tagged && parent.quasi?.expressions?.length > 0,
    chainTail,
    branches,
    ctorPure: branches[0].ctorPure,
    ctorName: branches[0].ctorName,
    path,
    adapter,
    instanceFallback,
  };
}

// how the well-known-symbol strand renders the receiver it collapses. normally the whole proxy navigation
// folds to the pure ROOT, and the prefix SE of a sequence receiver re-emits via `droppedSe`
// (`(n++, globalThis.self)` -> `(n++, _globalThis)`) - the same fold both emitters apply to every other
// dispatch (`(n++, globalThis.self).Map` -> `(n++, _Map)`), where babel used to keep a leaf `_self` for
// symbol-iter alone.
// the exception is a chain-assignment: rooting through it proves the ROOT is a proxy global, not that the
// assignment STORED one. a value navigating a hop with no ponyfill entry
// (`(a = globalThis.window).self[Symbol.iterator]`) is not the global, so folding to the pure root would
// answer with OUR global's iterator and silently discard the object the source named. the assignment stays
// as the receiver (`keepRoot`); the redundant hop above it drops all the same, a proxy hop being a
// realm-local self-reference. this is the rule the shared receiver plan applies, so the two cannot drift
function resolveSymbolReceiverProxyRoot({ node, receiverChain, receiverValueName, scope, adapter, path, resolvePure }) {
  const keptAssign = resolvePure ? keptProbeStore(receiverChain, resolvePure, { scope, adapter, path }) : null;
  const isOptionalAccess = ownChainOptionalCount(node) > 0;
  if (keptAssign) {
    // the kept root re-emits ITSELF, so harvesting it too would run the assignment twice - but
    // only IT is exempt: sequence effects around it and dropped-hop KEY effects still have to
    // ride ahead in source order (the symbol strand has no surviving key slot to carry them) -
    // the same kept-root harvest rule the shared receiver plan applies
    return {
      keepRoot: keptAssign,
      droppedSe: collectFoldedReceiverSideEffects(node.object, {
        rescue: seedChainRootCallRescue({ node: node.object, scope, adapter, path }),
        ctx: { scope, adapter, path },
      })
        .filter(effect => effect !== keptAssign),
      isOptionalAccess,
    };
  }
  let rootName = proxyGlobalChainRootName({ node: receiverChain, scope, adapter, path });
  // the run lands where the shared landing canon says - on the deepest hop pure can back, which
  // for this strand is the nav's own VALUE (`globalThis.self[Symbol.iterator]` rides `_self`);
  // the ROOT answers only where the value is a name pure cannot back (`window`), and neither
  // resolvable (`window.window`) -> null, the receiver is the genuine argument
  const valuePure = resolvePure && receiverValueName
    && POSSIBLE_GLOBAL_OBJECTS.has(receiverValueName)
    && !isMutatedGlobalSlot(adapter, receiverValueName, path && { node: receiverChain, path })
    && resolvePure({ kind: 'global', name: receiverValueName });
  if (rootName && (!resolvePure || valuePure || !resolvePure({ kind: 'global', name: rootName }))) {
    rootName = valuePure ? receiverValueName : null;
  }
  if (!rootName) return null;
  const rescue = seedChainRootCallRescue({ node: node.object, scope, adapter, path });
  // "does this access sit under a `?.`" decides the emitters' droppedSe routing (inline in the
  // guard-memoized sequence vs the flat SE channel) - decide it ONCE here via the flag-based OWN-chain
  // walk so both emitters agree at ANY hop depth (babel's node TYPES promote whole chains while estree
  // flags only the introducing hop - emitter-local re-derivation from either shape diverges on a
  // mid-chain `?.`). the walk stops at SEALING wrappers: a paren / cast / sequence-terminated `?.` is not
  // live for this access, and the emitters' non-optional route is the one that preserves its hop SE
  const droppedSe = collectFoldedReceiverSideEffects(node.object, { rescue, ctx: { scope, adapter, path } });
  return { rootName, droppedSe, isOptionalAccess };
}

// `path` (optional) - the visitor path of `node`. threaded through to adapter.hasBinding so
// TS-runtime shadow detection (`enum X {}` / `namespace X {}` / `import X = require()`)
// inside a StaticBlock anchors at the actual visitor site instead of the enclosing
// scope owner. estree-toolkit reports `scope.path = ClassDeclaration` for code inside a
// StaticBlock since it doesn't register StaticBlock as a separate scope; without `path`,
// `findTSRuntimeBindingInPath` walks UP from ClassDeclaration and never enters the
// StaticBlock body, missing local enum/namespace shadows. babel's scope tracker does
// anchor at StaticBlock so it works without path - the threaded form is a no-op for it
// Build a member claim and mark only the receiver hops its eventual replacement consumes.
// Unknown receivers may carry guarded candidates without becoming proven static owners.
// eslint-disable-next-line max-statements -- per-form member dispatch sequence
export function handleMemberExpressionNode({
  node,
  scope,
  adapter,
  handledObjects,
  suppressProxyGlobals,
  path,
  resolveMeta,
  isEntryAvailable,
  resolvePure = null,
  keptProxyHops = null,
  resolveStaticKey = null,
  proxySegments = null,
}) {
  // Coercing numeric operators name no polyfillable key; neither key resolver folds them.
  // Their original member and children stay visitable, including effects and nested claims.
  // Keep literal/named keys on the full path: even an unsupported slot can carry a ctor fallback.
  const computedKey = node.computed && unwrapRuntimeExpr(node.property);
  const keyKind = computedKey?.type === 'BinaryExpression'
    ? binaryOperatorResultKind(computedKey.operator, () => null, () => null)
    : computedKey?.type === 'UnaryExpression'
      ? unaryOperatorResultKind(computedKey.operator, () => null) : null;
  if (keyKind === 'number' || keyKind === 'bigint') return null;
  // our own render read back on a SECOND pass stands down whole - not just its probe half
  if (claimAlreadyRendered(node, { scope, adapter, path })
    || (adapter.method === 'usage-pure' && isOwnSealedBindTagRead(node, path))) return null;
  const { object } = node;
  if (adapter.isOptedOut?.(object, true)) return null;
  const symbolKey = resolveComputedSymbolKey({ node, scope, adapter, path });
  if (symbolKey) {
    if (symbolKey.key === 'Symbol.iterator' && readsOwnIterator(object, { scope, adapter, path })) return null;
    // mark both positions so neither the member-visitor (outer MemberExpression.object) nor
    // the identifier-visitor (unwrapped Identifier) re-enters this node. `asSymbolRef`
    // already walked the `unwrapTransparentSeq` chain and confirmed the binding guard
    handledObjects.add(symbolKey.ref.raw);
    handledObjects.add(symbolKey.ref.unwrapped);
    // the receiver is KEPT as the polyfill argument (`_getIteratorMethod(<receiver>)`). a proxy-global hop
    // in it (`globalThis.self[Symbol.iterator]`) must collapse to the proxy ROOT the SAME way on both
    // emitters - a kept leaf hop diverges (babel `_self`, dead `_globalThis.self.window`; unplugin crash /
    // root). resolve the proxy ROOT + the SE its hop chain drops ONCE here so both emitters render
    // `_getIteratorMethod((droppedSe, _root))` identically; `_<root>` (`_globalThis`) is always defined,
    // unlike a leaf-hop pure import. gate on a proxy-global root so a real-object receiver
    // (`arr[Symbol.iterator]`) stays untouched (it is the genuine argument)
    let symbolReceiverProxyRoot = null;
    let keepSymbolReceiver = false;
    // the receiver subsume + proxy-root collapse serve exactly the ITERATOR strand: only the
    // emitters' `handleSymbolIterator` consumes `symbolReceiverProxyRoot`, and only when its
    // entry survives the include/exclude filter. a NON-iterator well-known key
    // (`self[Symbol.asyncIterator]`) or an EXCLUDED iterator entry leaves the receiver to the
    // identifier visitor's own proxy rewrite - subsuming it here stranded the raw proxy-global
    // (off-engine throw), asymmetric with `handleBinaryIn`'s availability gate
    // asked with the pair the EMITTERS ask with - the member and the caller above any seal. from the
    // bare parent this gate reads `(recv[Symbol.iterator])()` as the method form while the emitter
    // renders the direct one, so the availability question would be about an entry that is not the
    // one rendered; no target set has been found where the two answers differ observably, so this is
    // alignment of one rule's inputs, not a repair
    const iteratorEntry = resolveSymbolIteratorEntry(node, peelParenAndTSParentPath(path, SKIPPABLE_WRAPPER_TYPES)?.node);
    const iteratorStrandLive = symbolKey.key === 'Symbol.iterator'
      && (!isEntryAvailable || isEntryAvailable(iteratorEntry));
    if (suppressProxyGlobals && resolveMeta?.({
      kind: 'property',
      object: 'Symbol',
      key: symbolKey.key.slice(7),
      placement: 'static',
    }, path)) {
      // A helper retires its key only when it renders; super and tags can still decline it.
      // Only the key's own Symbol entry may consume its realm root here. A native symbol
      // leaves that root to its independent global claim, as usage-global does.
      markSubsumedProxyChain({ node: symbolKey.ref.unwrapped, handledObjects, scope, adapter, path });
    }
    // the ROOT RESOLUTION below is substrate-neutral (it reads the chain, it does not touch the
    // tree), so it runs for every emitter; only the SUBSUME - a text-compose race guard - rides
    // `suppressProxyGlobals`
    if (!isMemberWriteHost(path) && !isForXWriteTarget(path, adapter)) {
      // the write-position gate, matching the emitters' own symbol-dispatch bails: a member that
      // IS the write target (`= v` / `++` / `delete` / destructuring / for-x head) - or a body
      // read aliasing a for-x per-iteration write - survives with a key-only rewrite, so its
      // receiver stays with the natural member machinery (`globalThis.self[Symbol.iterator]++` ->
      // `_self[...]++`, the plain-key canon); subsuming it here stranded the raw proxy nav with
      // no renderer left (off-engine ReferenceError)
      // peel a SEQUENCE / paren wrapper to the receiver's actual proxy chain (`(n++, globalThis.self)` ->
      // `globalThis.self`) before resolving + subsuming it. its proxy tail MUST be subsumed too - else the
      // member visitor's `globalThis.self -> _self` rewrite collides with the collapsed receiver
      // and renders inside a span the collapse already replaced
      const receiverObj = unwrapTransparentSeq(object);
      const receiverChain = peelReceiverSequenceTail(receiverObj);
      const receiverName = resolveObjectName({ objectNode: receiverChain, scope, adapter, path });
      // a tagged-template tag is a this-CARRYING invocation the prototype-shaped get-iterator
      // helper would mis-bind, so both emitters bail their symbol dispatch and the member
      // survives with a key-only rewrite - route it through the NON-collapsing branch below:
      // its hop-subsume + live root drive render the receiver like the plain-key tagged canon
      // (`_globalThis[_Symbol$iterator]` off the substituted root); the whole-chain subsume
      // stranded the raw nav (no renderer left after the emitters' bail, off-engine throw)
      const taggedAnchor = climbTransparentWrapperPath(path);
      const isTaggedTag = isTaggedTemplateTagPosition(taggedAnchor.parentPath?.node, taggedAnchor.node);
      if (iteratorStrandLive && resolvePure && POSSIBLE_GLOBAL_OBJECTS.has(receiverName)
        && spineHasOptionalHop(receiverChain) && navValueCanShortCircuit(receiverChain, resolvePure, { scope, adapter, path })) {
        // An open chain owns the key and call in its live arm. A sealed one passes its
        // possibly undefined result to the helper, which performs the mandatory read.
        if (!sealedLayerBetween(node.object, receiverChain)) return;
        keepSymbolReceiver = true;
      } else if (iteratorStrandLive && !isTaggedTag && receiverName && POSSIBLE_GLOBAL_OBJECTS.has(receiverName)) {
        // subsume the chain so the identifier visitor does not queue a parallel rewrite (unplugin crash)
        if (suppressProxyGlobals) markSubsumedProxyChain({ node: receiverChain, handledObjects, scope, adapter, path });
        symbolReceiverProxyRoot = resolveSymbolReceiverProxyRoot({
          node,
          receiverChain,
          receiverValueName: receiverName,
          scope,
          adapter,
          path,
          resolvePure,
        });
      } else if (suppressProxyGlobals && receiverName && POSSIBLE_GLOBAL_OBJECTS.has(receiverName)
        && (!resolvePure || realmRootIsSpellable(receiverChain, resolvePure))
        && (receiverChain.type === 'MemberExpression' || receiverChain.type === 'OptionalMemberExpression')) {
        // NON-collapsing strand (a non-iterator well-known key): the member-chain receiver stays
        // in the output, and its redundant hop collapses through the ROOT identifier's hop-collapse
        // drive like every other continued navigation (`globalThis.self[Symbol.toStringTag]` ->
        // `_globalThis[...]`). subsume the HOP MEMBERS only - the leaf-static rewrite
        // (`globalThis.self` -> `_self`) would otherwise land its own leaf swap inside the
        // root collapse's span - while the ROOT identifier stays live to fire
        // the drive (a whole-chain subsume stranded the raw proxy-global)
        let hop = receiverChain;
        while (hop && (hop.type === 'MemberExpression' || hop.type === 'OptionalMemberExpression')) {
          handledObjects.add(hop);
          hop = unwrapRuntimeExpr(hop.object);
        }
      }
    }
    // re-emit side effects in source eval order: receiver first, then computed-key
    // (`(recv(), arr)[Symbol[(key(), 'iterator')]]`). the emit replays the receiver-SE by either
    // peeling + prepending (non-optional) or via the null-guard memoize (optional - where the
    // suppress path drops this prefix and folds only the key-SE), so collect both here in order.
    // `asSymbolRef` proved the key is a real well-known-symbol reference - carry the provenance
    const meta = { kind: 'property', object: null, key: symbolKey.key, placement: 'prototype', symbolSourced: true };
    const sideEffects = [];
    // a collapsed proxy receiver carries its OWN SE in `droppedSe` (embedded in `(droppedSe, _root)`), so
    // the receiver SE must NOT also enter meta.sideEffects (would double-run). otherwise collect it here
    if (keepSymbolReceiver) meta.keepSymbolReceiver = true;
    if (symbolReceiverProxyRoot) meta.symbolReceiverProxyRoot = symbolReceiverProxyRoot;
    else unwrapParensCollectingEffects(node.object, sideEffects);
    meta.receiverEffectCount = sideEffects.length;
    sideEffects.push(...symbolKey.sideEffects);
    if (sideEffects.length) meta.sideEffects = sideEffects;
    return meta;
  }
  const builtMeta = buildMemberMeta({ node, scope, adapter, path, resolveStaticKey, resolvePure, proxySegments });
  if (builtMeta && isSourcedSymbolIteratorMeta(builtMeta) && readsOwnIterator(object, { scope, adapter, path })) return null;
  const meta = importedStaticReadMeta({ node: object, scope, adapter, path, meta: builtMeta });
  // a static the user monkey-patches in this file is NOT a polyfillable static: binding the
  // read to the frozen receiver-less import would bypass the patch, and bailing whole leaves
  // code referencing a possibly-missing global. return no meta and leave the receiver
  // UNMARKED - the identifier machinery substitutes the CONSTRUCTOR itself, so the patch and
  // every read share the injected object (pure only; usage-global overlays the global slot)
  // ... except a receiver navigating a LIVE short-circuit (`(c++, globalThis).window?.self
  // .customUserSlot` with the slot written): the GUARD channels own that render, exactly as
  // they own the declined twin's, and leaving the hops unmarked hands each hop's own claim
  // the span instead - the legs then respell it each their own way. mark them with the same
  // still-live recording. a PLAIN nav keeps the bail unmarked: its leaf-adjacent hop still
  // earns the natural ponyfill swap (`globalThis.self.Set.prototype` with the `Set` slot
  // patched reads `_self.Set.prototype` - the plan's own rule), and the bare-identifier
  // receiver (the ctor the patch shares) stays unmarked as before
  function markMutatedNavHops() {
    // only a slot on the REALM SURFACE itself (`meta.object` a proxy name): a mutated CTOR
    // static keeps the bail unmarked - the identifier machinery substitutes the constructor,
    // and the patch and every read share that injected object (`delete ...Promise[k]` and the
    // `Promise.noSuchStatic` read both land on `_Promise`) - marking the hops would split them
    if (!POSSIBLE_GLOBAL_OBJECTS.has(meta.object)) return;
    const receiver = unwrapTransparentSeq(node.object);
    if (receiver?.type !== 'MemberExpression' && receiver?.type !== 'OptionalMemberExpression') return;
    // ... and never over a KEPT WRITE: a `?.` over a store is locked live with the guard
    // channels, and their render spells the whole navigation
    if (collectChainAssignsThroughMemberChain(node.object).length) return;
    if (!resolvePure || !navValueCanShortCircuit(node.object, spec => resolvePure(spec, path), { scope, adapter, path })) return;
    markHandledObjects({
      node,
      handledObjects,
      suppressProxyGlobals,
      scope,
      adapter,
      path,
      resolvePure,
      subsumesReceiver: false,
      collapsesReceiver: false,
      keptProxyHops,
    });
  }
  // ... and the reads the mutation does NOT speak for are the detect the write itself computes from and a read
  // that runs before every write of the pair (`isDeoptedStaticRead`)
  if (meta?.object && meta.placement === 'static' && (meta.capturedStaticAlias?.realm || isDeoptedStaticRead({ meta, adapter, path }))) {
    markMutatedNavHops();
    const receiver = unwrapRuntimeExpr(node.object);
    const fallback = {};
    if (!meta.fromFallback
      && adapter.staticInstallMayBeMissing?.(meta.object, meta.key, path, receiver, false, fallback, meta.capturedStaticAlias)
      && (!spineHasOptionalHop(receiver) || resolvePure
        && !navValueCanShortCircuit(receiver, spec => resolvePure(spec, path), { scope, adapter, path }))) {
      // Splitting a continued ?. at its guard replaces the source receiver with a
      // temporary. Resolve that hop here, while it still names a polyfillable realm.
      let hop = receiver;
      while (isMemberAccessNode(hop) && !hop.optional) hop = unwrapRuntimeExpr(hop.object);
      const name = hop?.optional && globalProxyMemberName({ node: hop, scope, adapter, path, resolveStaticKey, repeatedReceiver: true });
      const writer = name && adapter.repeatedGlobalWriter?.(name, path, hop);
      const pure = (writer || POSSIBLE_GLOBAL_OBJECTS.has(name)) && resolvePure?.({ kind: 'global', name }, path);
      const realmHop = pure && { ...pure, name, writer };
      return {
        ...meta,
        inheritedFallbackOwner: receiver,
        ...fallback,
        guardRealmReceiver: Boolean(fallback.selectedWriter && POSSIBLE_GLOBAL_OBJECTS.has(meta.object)
          && !resolveBuiltIn({ kind: 'global', name: meta.object })),
        realmHop,
        inheritedKeyEffect: node.computed && callArgumentMayBeObserved(node.property),
      };
    }
    if (resolveBuiltIn(meta)?.kind === 'instance' && adapter.repeatedGlobalWriter?.(meta.object, path)
      && resolvePure?.({ ...meta, inheritedFallbackOwner: receiver }, path)?.kind === 'instance') {
      return { kind: 'property', object: null, key: meta.key, placement: null };
    }
    return null;
  }
  // the PROTOTYPE twin of the static gate: a whole-constructor slot replacement
  // (`globalThis.Promise = shim`) owns `Ctor.prototype` reads too - handling the member would
  // swap the sub-receiver to the pristine pure ctor (`_Promise.prototype.<key>`), silently
  // bypassing the user's shim, while the semantically identical through-proxy form
  // (`globalThis.Promise.prototype.<key>`) already reads the live slot. member metas carry
  // only static|prototype placements, so the two gates are the complete surface - and the
  // reads the replacement does not speak for are the static gate's too, asked with the read
  const slotRead = path && { node: path.node, path };
  if (meta?.object && meta.placement === 'prototype' && isMutatedGlobalSlot(adapter, meta.object, slotRead)) {
    const writer = adapter.repeatedGlobalWriter?.(meta.object, path);
    if (!writer?.flag || resolvePure?.(meta, path)?.kind !== 'instance') {
      markMutatedNavHops();
      return null;
    }
    meta.prototypeWriter = writer;
  }
  // a receiver binding whose ctor-alias hint could not drive a STATIC narrow (a REFUSED
  // registration, or a use textually before its trusted write): the member read of a known
  // separate static gets a RUNTIME ctor guard instead - `(M === _Map ? _Map$groupBy : M.groupBy)`.
  // the guard compares the LIVE value against the swapped ctor, so it is exact under any flow:
  // the taken alias path reads the pure static, a user value (or an ambiguous multi-write) falls
  // to the raw read, and an unassigned binding throws exactly like native
  {
    // an EFFECTFUL sequence prefix is the caller's to place, not a reason to lose the guard: the
    // value read is the sequence's tail, and the render re-emits the prefix once ahead of the test.
    // the transparent peel stops there by design, so peel the tail explicitly (the plan does the same).
    // a selection the member meta read as its decided left (`decidedReceiver`) is that left here too
    const recvSource = peelReceiverSequenceTail(decidedReceiverSpelling(node.object, meta?.decidedReceiver));
    const recvIdent = peelChainRootValue(recvSource);
    const keptWrite = recvIdent !== recvSource;
    // a local whose name COINCIDES with the global it aliases (`const { Map } = globalThis`)
    // only LOOKS like an echo: the object came from the registered alias, and the binding
    // proves it by hinting that very ctor. guarding there loses the resolved static
    const echoesLocalName = meta?.object && meta.object === recvIdent?.name
      && adapter.getBinding({ scope, name: recvIdent.name, path, read: recvIdent })?.polyfillHint !== meta.object;
    // a read the explicit-import canon above declined is no guard candidate: its receiver holds a pure
    // namespace import carrying the static, so the read stays as written, direct or through an alias
    const declinedImportedRead = !!builtMeta && !meta;
    // the receiver resolved to NOTHING (`meta` null / `object` null) or merely ECHOED the local
    // binding's own name (`object === recvIdent.name` - an unresolvable local): only those reads
    // are guard candidates; a receiver resolved to a real global keeps its normal dispatch
    const guardCandidate = !declinedImportedRead && (!meta || !meta.object || echoesLocalName);
    // Opaque iteration or selection may carry a namespace with no whole-value ponyfill (`NATIVE_STATIC_OWNERS`).
    // Its known families are guard candidates, never proof that this receiver is that constructor.
    const iteratedObjects = guardCandidate && adapter.method === 'usage-pure'
      && hasStaticDefinitionKey(meta?.key ?? staticMemberKeyName(node))
      ? guardableSelectionArms([...CENSUS_STATIC_RECEIVERS.get(rootProgramOf(path))?.(recvIdent) ?? []], adapter)
        .filter(name => !adapter.isMutatedStatic?.(name, meta?.key ?? staticMemberKeyName(node))) : [];
    // ... and a run of backed realm hops over such a binding (`root.self.WeakSet`) is guarded by the binding: only a
    // realm it may hold decides the run, so the guard takes no other candidate (`realmHopRunBase`). asked of a
    // candidate alone: the run walks every hop below the member, and a resolved read is visited at each of them
    const hopBase = guardCandidate && recvIdent?.type === 'MemberExpression'
      ? realmHopRunBase(recvIdent, { adapter, path, resolvePure }) : null;
    const guardIdent = hopBase ?? recvIdent;
    if (guardCandidate && (guardIdent?.type === 'Identifier' || iteratedObjects.length)) {
      // a write whose RHS is itself a resolvable global (`M = globalThis.Map`) is swapped by the
      // member channel and registers NO alias, so the registry cannot name its ctor. the binding's
      // own write enumeration can - and the guard tests identity, so a name that never matches at
      // runtime costs nothing
      const guardedBinding = guardIdent?.type === 'Identifier' ? adapter.getBinding({
        scope,
        name: guardIdent.name,
        path,
        read: guardIdent,
      }) : null;
      let writeObjects = (guardIdent?.type === 'Identifier'
        ? aliasWriteCtorNames({ name: guardIdent.name, scope, adapter, path, binding: guardedBinding, read: guardIdent }) : [])
        .filter(name => !hopBase || POSSIBLE_GLOBAL_OBJECTS.has(name));
      for (const name of [...meta?.guardedWriteObjects ?? [], ...iteratedObjects]) {
        if (!writeObjects.includes(name)) writeObjects.push(name);
      }
      const parameterOwners = guardedBinding?.kind === 'param' && !hopBase && adapter.method === 'usage-pure'
        ? parameterStaticSources(guardedBinding, path)?.guarded : null;
      if (parameterOwners) for (const name of parameterOwners) {
        if (!isMutatedGlobalSlot(adapter, name) && !writeObjects.includes(name)) writeObjects.push(name);
      }
      // ... and when NOTHING registered an alias at all (`let M; if (c) M = globalThis.Map` -
      // the write's RHS resolves on its own, so the member channel swaps it and the registry
      // never sees the binding), the enumeration IS the hint: without it the read went out raw
      // off a binding already swapped to the pure ctor, answering `undefined` where native has
      // the static - the miss usage-pure may never ship. NOT inside a guard this plugin already
      // emitted, where the same read is the raw branch and a second pass would guard it twice
      // A negative identity test rules out its own constructor. Another candidate may still match.
      if (writeObjects.length) writeObjects = writeObjects.filter(name => !insideEmittedCtorGuardBranch(path, adapter, guardIdent, name));
      const guardedHint = writeObjects.includes(guardedBinding?.guardedAliasHint)
        ? guardedBinding.guardedAliasHint : writeObjects[0] ?? null;
      // Parameter guards capture the receiver before replaying a folded key. Other alias
      // guards keep an effectful key in the source member.
      // ... and a member the source WRITES through (`A.from += x`, `A.from++`, `delete A.from`) is
      // no read the guard may split: its alternate would hold the write while the consequent drops it
      const hasKeyEffects = (meta?.sideEffects?.length ?? 0) > (meta?.receiverEffectCount ?? 0);
      if (guardedHint && (!hasKeyEffects || parameterOwners?.size)
        && !isMemberMutationContext(node, path.parentPath?.node, path.parentPath?.parentPath?.node)) {
        // an OPTIONAL member on an unknown receiver builds no meta at all - synthesize a
        // guard-only one so the pure callbacks still see the read (they render and return).
        // `bailOnSideEffectKey` keeps the same raw canon for the synthesized shape
        const key = meta?.key ?? resolveKey({
          node: node.property,
          computed: node.computed,
          scope,
          adapter,
          path,
          bailOnSideEffectKey: true,
          requireInitialized: true,
        });
        // A caller can override a default with a getter that reassigns the parameter.
        const capture = keptWrite || guardIdent?.type !== 'Identifier' || hasKeyEffects
          || guardedBinding?.node?.type === 'AssignmentPattern' && !!parameterOwners?.size;
        if (key && meta) {
          if (hasKeyEffects) meta.guardedKeyEffects = keySideEffectsOnly(meta.receiverEffectCount, meta.sideEffects);
          Object.assign(meta, {
            guardedAliasHint: guardedHint,
            guardedWriteObjects: writeObjects,
            captureGuardReceiver: meta.captureGuardReceiver || capture,
            ...hopBase ? { guardsRealmHopRun: true } : {},
          });
        } else if (key) {
          return {
            kind: 'property',
            object: null,
            key,
            placement: 'static',
            guardedAliasHint: guardedHint,
            guardedWriteObjects: writeObjects,
            captureGuardReceiver: capture,
            ...hopBase ? { guardsRealmHopRun: true } : {},
            guardOnly: true,
          };
        }
      }
    }
  }
  // only mark when we actually resolved a receiver: meta.object === null means
  // `resolveObjectName` couldn't classify the receiver (unknown local, complex expression)
  // and the receiver identifier-visitor may still need to polyfill it as a standalone global
  if (meta?.object) {
    // A native prototype tag keeps its receiver. Let the constructor inside it
    // receive its own polyfill even when the surrounding reference stays intact.
    if (meta.placement === 'prototype' && adapter.method === 'usage-pure' && path
      && isTaggedTemplateTagPosition(climbTransparentWrapperPath(path).parentPath?.node, node)) return meta;
    // suppress the receiver's identifier / member visitors only when the member actually subsumes
    // the receiver. a "static" on a proxy-global itself (`globalThis.foo`, `(() => globalThis)().flat`)
    // resolves to a real polyfill ONLY when the key names a global (`self.Map` -> `_Map`); an
    // unresolved key emits no replacement (and proxy-globals never take the static fallback), so the
    // receiver survives and its inner proxy-global must keep its own substitution - marking it handled
    // would strand a raw `globalThis` / `self` (ReferenceError ie:11). a constructor-rooted chain collapses
    // via its ctor member ONLY when that ctor is pure-resolvable (`globalThis.Map.prototype.has` -> `_Map`);
    // a NON-pure ctor (`globalThis.self.Headers.prototype.append`, no `_Headers`) does NOT collapse, so it
    // must drop to the leaf-resolves check - which keeps an instance-method chain (`.Array.prototype.flat`,
    // method resolves) but un-subsumes a dead ctor whose SE-wrapped proxy root would otherwise strand raw
    const subsumesReceiver = (!POSSIBLE_GLOBAL_OBJECTS.has(meta.object)
        && !!resolveMeta?.({ kind: 'global', name: meta.object }, path))
      || !resolveMeta || !!resolveMeta(meta, path);
    // the LEAF at the bottom of a SEQUENCE receiver asks a narrower question than the hops above
    // it: a hop is swallowed by whichever render owns the span, but the proxy global itself only
    // disappears when the chain really collapses - at a pure-resolvable ctor hop (`(e(), globalThis)
    // .Map.prototype.has` -> `_Map.prototype.has`) or into a receiver-less static (`(e(), globalThis
    // .Array).from` -> `_Array$from`). an INSTANCE claim re-emits its receiver as the helper's
    // argument, so the leaf is still a live read there: marking it handled strands a raw
    // `globalThis` / `self` (ie11 ReferenceError) in every render that keeps node identity
    // ... and the question is the RESOLUTION's, not the detection placement's: a `static`-placement
    // key can still resolve to an INSTANCE helper (`Array.name` -> `function/instance/name`), whose
    // render takes the receiver as its argument. the call-rooted twin below already asks it this way
    const collapsesReceiver = subsumesReceiver && resolveMeta?.(meta, path)?.kind !== 'instance'
      && (!resolveMeta || meta.placement === 'static'
        || !!resolveMeta({ kind: 'global', name: meta.object }, path));
    // a hop suppressed under a meta whose own OBJECT is an ordinary name (`bx.arr`) belongs to the
    // receiver PATH, not to the claim - it survives into the output and an emitter that can rewrite
    // it without colliding with the outer span records it as still-live for the suppressed-hop
    // callback. a SUBSUMING meta rooted at a proxy global (`self.Array`) IS the chain's claim,
    // and its render owns the hop; a DECLINED proxy-rooted claim leaves its hops to their own
    // channels - recording them would detach nodes the rebuilt-subtree renders still read
    // a claim whose own member is a WRITE TARGET (`=`, an update, a `delete`) renders NOTHING on
    // either leg - every route stands down on it - so no span swallows its receiver: the members
    // BELOW it are read on the way there and keep their claims, and marking them here is the
    // marking outrunning a render that never comes
    // ... and a declined ENVIRONMENT PROBE read - a proxy hop pure cannot back, off a proxy
    // surface - leaves the hops below it claimable: what the probe rides is the deepest hop pure
    // CAN back (`globalThis.self.window` is `_self.window`), and marking them handled stranded a
    // native `self` read off the ponyfill root on the leg that honors the mark, while the other
    // leg's visitor reached the hops anyway - the marking was the asymmetry itself. a STORED value
    // keeps it: there the store canon lands the ponyfill in the assignment and owns the whole
    // navigation (`(k = globalThis.self.window)` -> `k = _self`)
    // ... and the STORE exemption reaches exactly as far as the store channel does: it spells the
    // whole value only for a run with nothing to re-emit. with an effect inside the run the channel
    // declines, and the marking then suppressed a claim NOBODY renders - the hop stayed a native
    // `self` read off the ponyfill (`v = (c++, globalThis.self).window`)
    const declinedProbeRead = !subsumesReceiver && POSSIBLE_GLOBAL_OBJECTS.has(meta.object)
      && !!resolvePure && proxyHopLacksPureEntry(meta.key, resolvePure)
      && !(storedUserAssignmentOf(path) && !collectFoldedReceiverSideEffects(node.object, { ctx: { scope, adapter, path } }).length);
    // ... and the same rule for the OTHER render that may never come: the hops of a DECLINED claim
    // are folded by the ROOT's own substitution, so a root this build cannot spell (an excluded
    // entry) leaves nobody to own them - marking them handled stranded the whole run raw, where it
    // still rides the deepest hop pure CAN back (`globalThis.self.Array` is `_self.Array` there)
    const rootRendersTheSpan = !resolvePure || subsumesReceiver || !POSSIBLE_GLOBAL_OBJECTS.has(meta.object)
      || realmRootIsSpellable(node, resolvePure);
    if (!declinedProbeRead && rootRendersTheSpan
      && !(path && (node.type === 'MemberExpression' || node.type === 'OptionalMemberExpression') && isMemberWriteHost(path))) {
      markHandledObjects({
        node,
        handledObjects,
        suppressProxyGlobals,
        scope,
        adapter,
        path,
        resolvePure,
        subsumesReceiver,
        collapsesReceiver,
        keptProxyHops: !subsumesReceiver && !POSSIBLE_GLOBAL_OBJECTS.has(meta.object)
          ? keptProxyHops : null,
      });
    }
    // a static-placement member collapses the WHOLE `X.prop` to one import (`Symbol.iterator` ->
    // `_Symbol$iterator`, `Promise.resolve` -> `_Promise$resolve`), so the receiver chain is SUBSUMED -
    // unlike a prototype-method receiver (`_Map.prototype.has`) whose constructor member stays the
    // single source of the receiver replacement. when the chain roots in an inline-resolvable call
    // (`(() => globalThis)().self.Symbol.iterator`, `(a = IIFE()).Promise.resolve(1)`), the hops are
    // invisible to `markHandledObjects` (its predicates only recognise Identifier-rooted chains), so
    // each hop would fire its own rewrite overlapping the outer collapse (a crash
    // before). delegate to the same chain subsumption the symbol-key / `in` paths use: it marks every
    // hop + wrapper, and its root marking skips the inner proxy-global leaf when the call carries
    // observable effects (the re-emitted body keeps a live reference that still needs `_globalThis`)
    if (suppressProxyGlobals && subsumesReceiver && meta.placement === 'static'
      && findChainRootCallExpression(node.object, true)) {
      // the chain-root call stays LIVE (its inner must be visitor-rewritten) when a receiver-WRAPPING
      // `instance` polyfill keeps the chain as a runtime receiver - either THIS member is itself that
      // wrapper leaf (`...Map.name` -> `_nameMaybeFunction(_ref.self.Map)`), which is exactly what
      // `collapsesReceiver` answers, or one sits above it in the chain. otherwise the chain collapses to a
      // receiver-less import (ctor / static / a polyfilled ctor's `.prototype.method`, whose leaf resolves
      // to null), dropping the call - subsume the inner. keying this on the `?.` SHAPE instead asked a
      // different question and stranded a raw `globalThis` wherever the guard memoized the call one hop
      // down (`(() => globalThis)().window?.window.Array.name`)
      const keepCallInner = !collapsesReceiver || hasInstanceWrapperAbove({ path, scope, adapter, resolveMeta });
      markSubsumedProxyChain({ node: node.object, handledObjects, scope, adapter, path, keepCallInner });
    }
  }
  return meta;
}

const ITERATOR_BINDING_USES = new WeakMap();

function isIteratorMethodLookup(node, ctx) {
  const callee = node?.type === 'CallExpression' && node.callee;
  if (callee?.type !== 'Identifier') return false;
  const binding = ctx.adapter.getBinding({ ...ctx, name: callee.name, read: callee });
  return pureImportSourceEntry(pureImportSubpath(binding?.importSource, ctx.adapter.packages)) === 'get-iterator-method';
}

// A user-defined iterator is an ordinary property, including when its value is falsy.
// Leave the read or call intact so the symbol key itself still gets its polyfill.
export function readsOwnIterator(receiver, ctx) {
  if (ctx.adapter.method !== 'usage-pure') return false;
  let source = peelReceiverSequenceTail(receiver);
  while (source?.type === 'AssignmentExpression' && source.operator === '=' && source.left.type === 'Identifier'
    && ctx.adapter.hasBinding({ ...ctx, name: source.left.name })) source = peelReceiverSequenceTail(source.right);
  const local = source?.type === 'Identifier';
  const origin = local ? followConstIdentifierInit({ node: source, readNode: source, ctx }) : { node: source, ctx };
  if (origin.node?.type !== 'ObjectExpression' && origin.node?.type !== 'ArrayExpression') return false;
  // Keep the existing extraction when a mirror already holds the helper's result.
  const declares = origin.node.properties?.some(prop => prop.computed
    && computedKeyWellKnownSymbolName({ ...origin.ctx, keyNode: prop.key }) === 'iterator'
    && !isIteratorMethodLookup(prop.value, origin.ctx)) ?? false;
  if (!local || !containerSlotWritten(source, [Symbol.iterator], ctx, ctx.path.node)) return declares;
  // An alias may share the object with a writer outside this binding's references.
  const declaration = origin.readNode;
  if (declaration?.id?.name !== source.name) return false;
  let uses = ITERATOR_BINDING_USES.get(declaration);
  if (uses?.adapter !== ctx.adapter) {
    uses = localIteratorUses(source, ctx);
    ITERATOR_BINDING_USES.set(declaration, uses);
  }
  if (!uses.opaque || uses.opaque.size && !(uses.opaque.size === 1 && uses.opaque.has(nodePositionKey(source) ?? source))) return false;
  if (declares) return true;
  if (origin.node.type === 'ObjectExpression' && origin.node.properties.length
    || ctx.adapter.isMutatedStaticSlot?.('Object.prototype', 'Symbol.iterator')
    || origin.node.type === 'ArrayExpression' && ctx.adapter.isMutatedStaticSlot?.('Array.prototype', 'Symbol.iterator')) return false;
  // A preceding store in the same statement list ran on every path to this read.
  // Walk out through branches and loops, but never out of the executing function.
  const owner = findNearestVarScopeOwner(ctx.path);
  for (let { path } = ctx; path && path.node !== owner?.node; path = path.parentPath) {
    if (provablyPrecedes(uses.firstWrite.get(path.container), path.node)) return true;
  }
  return false;
}

function localIteratorUses(source, { path, adapter }) {
  const refs = adapter.collectBindingReferences?.(path, source.name, { closed: true });
  const firstWrite = new Map();
  const opaque = refs && new Set();
  if (!refs) return { adapter, firstWrite, opaque };
  for (const ref of refs) {
    const member = ref.parentPath;
    // A preceding read can already be lowered when the write and its later reader are visited.
    if (member?.node.arguments?.length === 1 && member.node.arguments[0].type === 'Identifier'
      && member.node.arguments[0].name === source.name
      && isIteratorMethodLookup(member.node, { path: member, scope: ref.scope, adapter })) continue;
    const use = member?.parentPath?.node;
    if (isMemberAccessNode(member?.node) && member.node.object === ref.node && member.node.computed
      && computedKeyWellKnownSymbolName({ keyNode: member.node.property, scope: ref.scope, adapter, path: member }) === 'iterator') {
      if (use?.type === 'AssignmentExpression' && use.operator === '=' && use.left === member.node) {
        const statement = member.parentPath.parentPath;
        if (statement?.node.type === 'ExpressionStatement' && Number.isInteger(statement.key)) {
          const previous = firstWrite.get(statement.container);
          if (!previous || provablyPrecedes(statement.node, previous)) firstWrite.set(statement.container, statement.node);
        }
        continue;
      }
      if (!isMemberMutationContext(member.node, use, member.parentPath.parentPath?.node)
        && use?.callee !== member.node && use?.tag !== member.node) continue;
    }
    // The emitter can rebuild the current read inside a surrounding call.
    opaque.add(nodePositionKey(ref.node) ?? ref.node);
  }
  return { adapter, firstWrite, opaque };
}

// tag a meta whose computed key folded to `Symbol.X` with symbol provenance - the same contract
// the `in`-meta producers follow: consumers gate symbol-routed dispatch (`get-iterator-method`
// extraction, catch-passthrough) on `meta.symbolSourced`, so a string spelling of the key stays
// a plain property read with native semantics. the single tagger behind the member-meta builder
// and both emitters' destructure funnels
export function tagSymbolSourcedMeta({ meta, keyNode, computed, scope, adapter, path }) {
  if (meta?.kind === 'property' && computed
    && symbolSourcedFoldedKey({ key: meta.key, keyNode, scope, adapter, path })) {
    meta.symbolSourced = true;
  }
  return meta;
}

// a computed destructure-prop key "hosts machinery" when the rewrite pipeline has work bound
// to it: a real well-known-symbol reference (iterator-method / catch-passthrough handling) or a
// fold to a pure-resolvable name (incl. through an SE prefix - the fold peels to the tail, and
// the extraction shape keeps the effect running exactly once). a plain string spelling
// ('Symbol.iterator' literal), an unresolvable fold, or a dynamic key hosts nothing - the
// pattern can stay verbatim, key evaluation stays in place. drives the babel emitter's
// pattern-level CatchClause extraction gate; the unplugin emitter reaches the same per-prop
// decision through its claim flow (resolved / symbol-provenance / passthrough), so the two
// restructure the same patterns
export function computedPropKeyHostsMachinery({ propNode, scope, adapter, path, resolvePure }) {
  if (!propNode.computed) return false;
  const key = resolveKey({ node: propNode.key, computed: true, scope, adapter, path });
  if (!key) return false;
  if (key.startsWith('Symbol.')) {
    return symbolKeyToEntry(key) !== null
      && symbolSourcedFoldedKey({ key, keyNode: propNode.key, scope, adapter, path });
  }
  return !!resolvePure({ kind: 'property', object: null, key, placement: null }, path);
}

// Symbol.iterator -> is-iterable (replaces the whole BinaryExpression); others -> symbol/X (LHS only)
export function resolveSymbolInEntry(key) {
  if (key === 'Symbol.iterator') return { entry: IS_ITERABLE_ENTRY, hint: 'isIterable' };
  const entry = symbolKeyToEntry(key);
  if (!entry) return null;
  return { entry, hint: key.replace('.', '$') };
}

// `node[Symbol.iterator]` fetches the iterator directly (`get-iterator`) only when it is
// immediately and plainly called with zero args and no optional - `node[Symbol.iterator]()`. Any
// other shape (no call, args, optional, `new`) needs the method form so the call / optional / args
// stay on the caller's side. `parent` is the node ABOVE any transparent wrapper (each binding
// climbs its own dialect's spelling of that: babel has no parenthesis nodes, oxc keeps them), and
// the callee is peeled here - a SEAL over the lookup (`(arr?.[S])()`) still calls it directly.
// every caller that compensated for an unpeeled callee AFTERWARDS was this rule spelled twice
export function resolveSymbolIteratorEntry(node, parent) {
  return isCallShape(parent) && unwrapRuntimeExpr(parent.callee) === node
    && parent.arguments.length === 0 && !parent.optional ? GET_ITERATOR_ENTRY : SYMBOL_ITERATOR_PURE_RESULT.entry;
}

// the import-hint half of the iterator-form entry pair - single-sourced so the emitters'
// injectors cannot drift on the entry -> hint mapping
export function symbolIteratorHint(entry) {
  return entry === GET_ITERATOR_ENTRY ? 'getIterator' : SYMBOL_ITERATOR_PURE_RESULT.hintName;
}

// the value test read off a REALM the source holds only in some branch (`if (c) { var realm =
// globalThis; } ... realm.Symbol.iterator in x`): no unconditional symbol ref names that receiver,
// and the member route alone would swap the `Symbol` read (`(realm === _globalThis ? _Symbol :
// realm.Symbol).iterator in x`), whose membership test answers `false` for an iterable under sham
// symbols. the test travels with the realm guard instead: the pristine proxy globals the binding
// was WRITTEN with name the one realm, so one identity branch against the realm root answers the
// is-iterable helper. Sequence prefixes before the receiver run before the guard. The raw branch
// reads the Symbol and iterator properties from that receiver once. The iterator entry uses a
// call shape and requires an unmutated Symbol. Otherwise the member route keeps it. The raw
// branch of an emitted guard re-enters here on the next pass (both legs re-queue their output)
// and is recognised by that shape, like the member route's own raw branch
function guardedRealmSymbolIn({ left, scope, adapter, path, resolvePure, resolveStaticKey }) {
  // The RHS stays in mutually exclusive branches, each after the source key read.
  if (left.type !== 'MemberExpression' || left.optional) return null;
  const symbolNode = peelReceiverSequenceTail(left.object);
  if (symbolNode?.type !== 'MemberExpression' || symbolNode.optional || memberKeyName(symbolNode) !== 'Symbol') return null;
  const receiver = peelReceiverSequenceTail(symbolNode.object);
  if (receiver?.type !== 'Identifier' || insideEmittedCtorGuardBranch(path, adapter, receiver)
    || isMutatedGlobalSlot(adapter, 'Symbol', path && { node: symbolNode, path })) return null;
  const name = resolveKey({
    node: left.property,
    computed: left.computed,
    scope,
    adapter,
    path,
    resolveStaticKey,
    bailOnSideEffectKey: true,
  });
  if (name !== 'iterator') return null;
  // every pristine realm proxy the binding was written with names the ONE realm object, so the
  // guard carries one identity branch, spelled as the realm root's entry (the rule the ctor-identity
  // narrow applies to its realm candidates); a build without that entry keeps the member route
  const realm = aliasWriteCtorNames({ name: receiver.name, scope, adapter, path, read: receiver, includeRealmImports: true })
    .some(candidate => isPristineProxyGlobal(adapter, candidate))
    ? resolvePure({ kind: 'global', name: 'globalThis' }, null) : null;
  const realms = realm && realm.kind !== 'instance' ? [realm] : [];
  if (!realms.length) return null;
  return {
    symbolNode,
    meta: {
      kind: 'in',
      key: 'Symbol.iterator',
      object: null,
      placement: null,
      symbolSourced: true,
      sideEffects: [],
      realmGuard: { receiver, realms },
    },
  };
}

// the receiver an `in` test probes. 'key' in Object - string key in static/global object. fresh
// `seen` Set because this is a top-level entry point; downstream recursion through
// `resolveObjectName` reuses it. peel a SequenceExpression tail off the RHS (`'k' in (fn(), Object)`):
// the `in` detection only decides whether to inject (the expression is never rewritten), so the SE
// prefix runs as written at runtime and the tail names the object to classify. ... through the
// container walk a member read falls back to (`buildMemberMeta`), on its terms: a conditional
// forwarder names a live result the pure fold would erase with its receiver. a selection the build
// decides is the operand of it that runs (`decidedRunningOperand`), probed as that operand alone
function inOperandReceiver({ node, scope, adapter, path }) {
  const rightObject = peelReceiverSequenceTail(decidedRunningOperand(peelReceiverSequenceTail(node.right), { scope, adapter, path }));
  const containerUnion = [];
  const conditionalCalls = [];
  const primary = resolveObjectName({ objectNode: rightObject, scope, adapter, seen: new Set(), path });
  const objectName = containerReceiverWithPrimary(primary, {
    node: rightObject,
    scope,
    adapter,
    path,
    unionSink: containerUnion,
    conditionalSink: conditionalCalls,
  });
  return { rightObject, objectName: conditionalCalls.length && adapter.method === 'usage-pure' ? null : objectName, containerUnion };
}

// Before the first observed store a missing global is supplied by its pure entry.
function repeatedGlobalPresence(object, key, placement, node, adapter, path, resolvePure) {
  if (!path || !POSSIBLE_GLOBAL_OBJECTS.has(object) || !resolvePure?.({ kind: 'global', name: key }, path)) return null;
  const parent = path.parentPath?.node;
  if (parent?.operator === '||' && parent.left === node && testsStaticWriteFlag(parent.right, 'globalThis', key)) return null;
  const writer = adapter.repeatedGlobalWriter?.(key, path);
  return writer?.flag ? { kind: 'in', key, object, placement, presenceFlag: writer.flag } : null;
}

// seeds `handledObjects` only for polyfillable Symbol.X. `isEntryAvailable`, when
// provided by the caller (plugin's `isEntryNeeded`), gates seeding on the actual entries
// map - non-existent entries (`Symbol.foo` -> synthetic `symbol/foo`) leave the `Symbol`
// identifier in place so it can still receive its constructor polyfill via the regular
// MemberExpression-fallback path. without the predicate (legacy callers), seed on the
// pure-string `symbolKeyToEntry` shape - older callers lose the fallback but stay
// behaviour-compatible. `resolvePure` (usage-pure only) lets the realm-guarded form above spell
// its comparators; without it that form keeps the member route
export function handleBinaryIn({
  node,
  scope,
  adapter,
  handledObjects,
  isEntryAvailable,
  suppressProxyGlobals,
  path,
  resolveStaticKey = null,
  resolvePure = null,
}) {
  if (node.operator !== 'in' || adapter.isOptedOut?.(node.left, true) || adapter.isOptedOut?.(node.right, true)) return null;
  const left = peelReceiverSequenceTail(node.left);
  // peel SequenceExpression-tail on the receiver: `(fn(), Symbol).iterator in obj`
  // should resolve to the symbol-in polyfill path same as bare `Symbol.iterator in obj`.
  // SE preceding-elements are preserved at emit time by the structural harvest
  // (`collectFoldedReceiverSideEffects`) walking the original LHS subtree, so peeling here
  // doesn't drop side-effects
  const refCtx = (left.type === 'MemberExpression' || left.type === 'OptionalMemberExpression')
    ? { node: peelReceiverSequenceTail(left.object), scope, adapter, path } : null;
  const quietRef = refCtx && asSymbolRef(refCtx);
  // A sealed optional can throw before yielding Symbol. Keep that entire key read;
  // ordinary key replacement is only allowed to use the stricter reference proof.
  const ref = quietRef || refCtx && asSymbolRef({ ...refCtx, preserveSourceReads: true });
  if (ref) {
    const name = resolveKey({ node: left.property, computed: left.computed, scope, adapter, path });
    // nested `Symbol[Symbol.X]` - `resolveKey` already returns `Symbol.X`; double-prefixing
    // would build invalid `Symbol.Symbol.X`. user code (`Symbol[Symbol.iterator]` evaluates
    // to undefined regardless) is runtime-broken; bail rather than carry an invalid key
    if (name && !name.includes('.')) {
      const key = `Symbol.${ name }`;
      const inEntry = resolveSymbolInEntry(key);
      // harvest the chain-root receiver call here rather than at emit - scope/adapter are live at
      // detection (a provably-pure inline receiver call is dropped); the emit-time structural harvest
      // threads it back in via `rescue` so it interleaves at its true source position
      const sideEffects = [];
      collectChainRootCallEffect({ node: left, sideEffects, scope, adapter, path });
      // gate seeding on actual rewrite viability. `resolveSymbolInEntry` only checks
      // string shape (`Symbol.foo` -> `symbol/foo`); `isEntryAvailable` consults the
      // resolved per-namespace entries map and rejects synthetic paths
      if (inEntry && (!isEntryAvailable || isEntryAvailable(inEntry.entry))) {
        handledObjects.add(node.left);
        handledObjects.add(left);
        handledObjects.add(ref.raw);
        handledObjects.add(ref.unwrapped);
        // proxy-global LHS (`globalThis.Symbol.iterator in x`): usage-pure rewrites the whole
        // BinaryExpression to `_isIterable(x)`, subsuming the chain, so the leaf `globalThis`
        // identifier must not trigger its own polyfill - the outer rewrite already consumed
        // the span it would land in. usage-global keeps the `in` spelling verbatim, so the
        // proxy-global leaf survives at runtime
        // and must still earn its own polyfill (`es.global-this` / `web.self` / `web.window`);
        // suppressing it there would UNDER-inject and ReferenceError in strict-env / IE11. same
        // mode split as `handleMemberExpressionNode`
        if (suppressProxyGlobals) markSubsumedProxyChain({ node: ref.unwrapped, handledObjects, scope, adapter, path });
      }
      return {
        kind: 'in',
        key,
        object: null,
        placement: null,
        symbolSourced: true,
        sideEffects,
        ...!quietRef ? { symbolRead: node.left } : {},
      };
    }
  }
  const guarded = !ref && resolvePure
    ? guardedRealmSymbolIn({ left, scope, adapter, path, resolvePure, resolveStaticKey }) : null;
  if (guarded) {
    // the rewrite replaces the whole test; the LHS and its `Symbol` read are its own, like the
    // unconditional ref's above
    handledObjects.add(node.left);
    handledObjects.add(left);
    handledObjects.add(guarded.symbolNode);
    return guarded.meta;
  }
  // identifier bound to Symbol.X - `const k = Symbol.iterator; k in obj` works regardless of
  // object type. literal-string sources that happen to spell `Symbol.X` (`'Symbol.iterator'`,
  // `` `Symbol.iterator` ``, `'Symbol.' + 'iterator'`) are NOT symbol refs - `isSymbolSourcedKey`
  // filters them out; they fall through to the string-key branch below.
  // single-`.` shape filters out double-prefixed `Symbol.Symbol.X` from nested `Symbol[Symbol.X]`
  const resolvedLeft = resolveKey({ node: node.left, computed: true, scope, adapter, path, resolveStaticKey });
  if (resolvedLeft?.startsWith('Symbol.') && !resolvedLeft.includes('.', 7)
    && isSymbolSourcedKey({ node: node.left, scope, adapter, path })) {
    return { kind: 'in', key: resolvedLeft, object: null, placement: null, symbolSourced: true };
  }
  const { rightObject, objectName, containerUnion } = inOperandReceiver({ node, scope, adapter, path });
  const placement = objectName ? isStaticPlacement(objectName) : null;
  if (resolvedLeft && objectName && placement) {
    // a monkey-patched static must not FOLD: the fold's `true` assumes the polyfill key,
    // but the user's patch (or delete) owns the slot. no meta + no marking - the RHS
    // receiver substitutes through the identifier machinery and `in` evaluates live
    if (adapter.isMutatedStatic?.(objectName, resolvedLeft)) {
      return repeatedGlobalPresence(objectName, resolvedLeft, placement, node, adapter, path, resolvePure);
    }
    const meta = { kind: 'in', key: resolvedLeft, object: objectName, placement };
    if (adapter.method === 'usage-pure' && placement === 'static'
      && adapter.isWrittenImportedSlot?.(null, resolvedLeft, path, rightObject)) return null;
    // usage-global reachable union: a reassigned LHS key alias / RHS receiver alias reaches
    // each candidate at runtime, and the `in` RESULT depends on the injected polyfill - each
    // extra target earns its side-effect import (property-shaped extras inject identically)
    attachMemberUnionExtras(meta, {
      objectNode: rightObject,
      computedKeyNode: node.left,
      primaryObject: objectName,
      primaryKey: resolvedLeft,
      scope,
      adapter,
      path,
      containerWalkObjects: containerUnion,
    });
    // usage-pure FOLDS this meta to `true`, discarding the RHS. the planner harvests the
    // discarded operand's STRUCTURAL effects (sequence prefixes + tails, computed keys, buried
    // assignments rescued WHOLE) off `node.right`. detection adds only the scope-aware bit the
    // structural walk can't decide: a provably-IMPURE inline receiver call at the chain root
    // (`'from' in mk().Array` keeps `mk()`; a pure `(() => Map)()` is dropped to bare `true`).
    // a chain-ASSIGNMENT root is NOT probed here - the planner rescues the whole assignment,
    // which already reruns any call inside it, so harvesting both would double-run the setup
    const sideEffects = [];
    collectChainRootCallEffect({ node: rightObject, sideEffects, scope, adapter, path });
    // everything collected here sits on the RHS RECEIVER, so the receiver/key split point is the
    // whole list - record it with the list, never leave the pair half-written
    if (sideEffects.length) {
      meta.sideEffects = sideEffects;
      meta.receiverEffectCount = sideEffects.length;
    }
    return meta;
  }
  // the dominating pair did not resolve to an injectable static: either a NON-static receiver
  // (`'flat' in []` / `'at' in arr` - an instance presence probe) or a dominating key that does
  // not fold (`let O = {}; if (c) O = Array; 'from' in O`). a plain constant string key upgrades
  // the carrier to prototype placement: the resolver then consults the method-keyed instance map
  // and usage-global injects, so post-polyfill the probe yields the native-parity result.
  // usage-pure folds the instance presence probe too (`'flat' in []` -> `true`): the ponyfill
  // import backs the method for every read the plugin rewrites. a `'Symbol.X'` STRING
  // spelling probes a plain string prop no module defines - stays inert, same as the static
  // branch. reachable reassignment alternatives ride the carrier's extras as before
  const instanceProbeKey = resolvedLeft && !resolvedLeft.startsWith('Symbol.') ? resolvedLeft : null;
  const carrier = attachMemberUnionExtras({
    kind: 'in',
    key: resolvedLeft ?? null,
    object: null,
    placement: instanceProbeKey ? 'prototype' : null,
  }, {
    objectNode: rightObject,
    computedKeyNode: node.left,
    primaryObject: objectName && placement ? objectName : null,
    primaryKey: resolvedLeft ?? null,
    scope,
    adapter,
    path,
    containerWalkObjects: containerUnion,
  });
  // the instance probe FOLDS the same way the static one does, so it owes the same scope-aware
  // bit the structural harvest cannot decide: a provably-IMPURE receiver call at the chain root
  // (`'flat' in mk()` keeps `mk()`; a pure `(() => [1])()` still folds to bare `true`)
  const probeSideEffects = [];
  collectChainRootCallEffect({ node: rightObject, sideEffects: probeSideEffects, scope, adapter, path });
  if (probeSideEffects.length) {
    carrier.sideEffects = probeSideEffects;
    carrier.receiverEffectCount = probeSideEffects.length;
  }
  return carrier.extraCandidates || instanceProbeKey ? carrier : null;
}

// returns { key: 'Symbol.xxx', ref: { raw, unwrapped }, sideEffects } so the caller can mark
// handledObjects without re-walking the unwrap chain. `sideEffects` aggregates SE-preceding
// elements peeled from `node.property` outer wrappers and the Symbol[X] computed-key argument -
// without that channel `recv[(fn(), Symbol)[(g(), 'iterator')]]` would silently drop both calls
// after the polyfill rewrite subsumes the member expression
function resolveComputedSymbolKey({ node, scope, adapter, path }) {
  if (!node.computed) return null;
  const sideEffects = [];
  const prop = unwrapParensCollectingEffects(
    node.property,
    sideEffects,
    element => discardRescueNodesWithReads({ node: element, scope, adapter, path }).length > 0,
  );
  if (prop?.type !== 'MemberExpression' && prop?.type !== 'OptionalMemberExpression') return null;
  const ref = asSymbolRef({ node: peelReceiverSequenceTail(prop.object), scope, adapter, path });
  if (!ref) return null;
  // Recognition peels every sequence level. Harvest the same receiver, including a member
  // tail and an observable root call, once and in source order before the computed key.
  const rescue = seedChainRootCallRescue({ node: prop, scope, adapter, path });
  collectFoldedReceiverSideEffects(prop.object, {
    out: sideEffects,
    rescue,
    ctx: { scope, adapter, path },
    preserveSourceReads: true,
  });
  const keyNode = prop.computed
    ? unwrapParensCollectingEffects(prop.property, sideEffects) : prop.property;
  const name = resolveKey({ node: keyNode, computed: prop.computed, scope, adapter, path });
  // reject `arr[Symbol[Symbol.X]]`: resolveKey returns `'Symbol.X'` when the inner key is
  // itself a Symbol.X form (well-known symbol VALUE used as bracket key). at runtime this
  // is `arr[<well-known-symbol-value>]` which doesn't match the `Symbol.X` polyfill dispatch
  // shape - Symbol constructor itself doesn't carry well-known-symbol-valued properties
  if (!name || name.startsWith('Symbol.')) return null;
  return { key: `Symbol.${ name }`, ref: { ...ref, raw: prop.object }, sideEffects };
}

// walk the proxy-global chain at `node`, seeding every intermediate MemberExpression AND the
// leaf `globalThis`/`self`/`window` Identifier. used when an outer rewrite fully subsumes the
// chain (`handleBinaryIn`'s Symbol.X case) - without the leaf, the identifier visitor fires a
// parallel polyfill for `globalThis` inside a span the outer rewrite already replaced
// peel transparent wrappers (TS casts, parens) on the way down. the wrappers themselves are NOT
// recorded: every `handledObjects` reader is a visitor that asks about an Identifier or a member
// node, so a wrapper entry can never be consulted. a buried SequenceExpression is peeled to its
// TAIL (the chain value resolves through the last element) and likewise not recorded: its prefix
// effects survive and are re-emitted. without the SE peel a chain buried in a sequence tail
// (`(0, (() => globalThis)().self).Array`) left its inner proxy / IIFE root unmarked -> unplugin
// queued a parallel rewrite overlapping the outer subsumption -> crash
function peelChainWrappers(node) {
  while (node) {
    if (isTransparentWrapper(node)) {
      node = node.expression;
    } else if (node.type === 'SequenceExpression') {
      node = node.expressions.at(-1);
    } else break;
  }
  return node;
}

// mark a proxy-global leaf identifier as handled so the inner visitor doesn't queue a parallel
// `globalThis -> _globalThis` rewrite overlapping the outer subsumption. shadow detection via
// `adapter.hasBinding({ scope, name, path })` (not raw `scope.getBinding`) honors runtime
// bindings, including TS enums/namespaces, but ignores erased ambient declarations such as
// `declare const globalThis`: those describe the external global rather than shadowing it
function markProxyGlobalLeaf({ node, handledObjects, scope, adapter, path }) {
  if (node?.type === 'Identifier' && POSSIBLE_GLOBAL_OBJECTS.has(node.name)
    && !(adapter ? adapter.hasBinding({ scope, name: node.name, path }) : scope?.getBinding?.(node.name))) {
    handledObjects.add(node);
  }
}

// record the full proxy-global chain so the outer rewrite that subsumes it doesn't re-fire on the
// leaves. handles `(globalThis as any).Symbol.iterator` and deeper nests like `(self as any)[(...)]`
// uniformly through `peelChainWrappers`.
// scope-aware leaf check: a user binding that shadows a known global (`function f(globalThis)
// { globalThis.Symbol.iterator in arr }`) must NOT be marked as handled - the local binding
// has its own value, and suppressing the polyfill here would silently drop a legitimate emit
function markSubsumedProxyChain({ node, handledObjects, scope, adapter, path, keepCallInner = false }) {
  let current = peelChainWrappers(node);
  while (current && (current.type === 'MemberExpression' || current.type === 'OptionalMemberExpression')) {
    handledObjects.add(current);
    current = peelChainWrappers(current.object);
  }
  if (current?.type === 'Identifier') {
    markProxyGlobalLeaf({ node: current, handledObjects, scope, adapter, path });
  } else if (scope && adapter && isCallShape(current)) {
    // IIFE-rooted proxy-global receiver (`(() => globalThis)().Symbol.iterator in obj`): the
    // chain bottoms on a CallExpression that inlines to a proxy global. mark the call + its
    // inner identifier so the inner visitor doesn't queue a parallel `globalThis -> _globalThis`
    // rewrite overlapping the outer subsumption, the same way markHandledObjects treats an
    // IIFE-rooted constructor chain. without it the parallel rewrite lands inside the outer one.
    // `keepCallInner`: the call is held LIVE by an optional `?.` guard, so leave its inner alone
    markInlinedProxyGlobalRoot({ callNode: current, scope, adapter, path, handledObjects, keepCallInner });
  }
}

// walk a proxy-global MemberExpression chain down to its leaf identifier, marking every
// link AND the leaf so no parallel rewrites fire inside
// an outer polyfill replacement. returns the unwalked node (typically a CallExpression
// for IIFE-rooted chains, terminator otherwise) so callers can chain further marking
function markChainLinksAndProxyLeaf(node, handledObjects) {
  let cur = unwrapTransparentSeq(node);
  while (cur?.type === 'MemberExpression' || cur?.type === 'OptionalMemberExpression') {
    handledObjects.add(cur);
    cur = unwrapTransparentSeq(cur.object);
  }
  if (cur?.type === 'Identifier' && POSSIBLE_GLOBAL_OBJECTS.has(cur.name)) handledObjects.add(cur);
  return cur;
}

// IIFE-rooted receiver - mark the call node and the inner proxy-global identifier so
// the inner visit doesn't fire a parallel `globalThis -> _globalThis` rewrite inside
// the outer polyfill replacement (`_Array$from([...])`); the suppression is symmetric
// on both adapters. fresh `seen` Set is required by `resolveInlineCalleeFunction` for cycle
// protection even though no recursion is possible at this call site.
// observable-SE bail: when the IIFE has prefix statements (`() => { setup++; return X; }`),
// `buildMemberMeta` pushes the IIFE call into `meta.sideEffects` and the outer polyfill
// emit re-emits the call source via a SequenceExpression wrap. the inner identifier
// SURVIVES in the output text, so its own polyfill (e.g. `globalThis -> _globalThis`)
// must still fire. skip marking in this case so the Identifier visit goes through.
// loop unrolls nested IIFE (`(() => (() => globalThis)())()`): when the inlined return is
// itself a CallExpression, continue marking the inner IIFE the same way. ONE `seen` spans the
// whole unroll - a fresh set per hop would let a cycle across two hops walk forever. the call
// nodes themselves are not recorded: every `handledObjects` reader asks about an Identifier or a
// member node, so a CallExpression entry can never be consulted
function markInlinedProxyGlobalRoot({ callNode, scope, adapter, path, handledObjects, keepCallInner = false }) {
  // an optional `?.` guard memoizes the call and keeps it live (`_ref = call`), so its inner survives in
  // the output and must still be visitor-rewritten - same reasoning as the observable-effects bail below
  if (keepCallInner) return;
  let hop = { node: callNode, seen: new Set(), ctx: { scope, adapter, path } };
  while (isCallShape(hop.node)) {
    if (inlineCallHasObservableEffects({ callNode: hop.node, ...hop.ctx })) return;
    const inlined = inlineCallReturnExpression(hop);
    if (!inlined) return;
    // the nested call sits in the callee's body - the next unroll step resolves there
    hop = { ...inlined, node: markChainLinksAndProxyLeaf(inlined.node, handledObjects) };
  }
}

// findProxyGlobal only matches a LITERAL proxy-global root (`globalThis.Map`). a root bound to a
// proxy-global through an alias (`var g = globalThis; g.Map`) is NOT matched, so the intermediate
// `g.Map` constructor member stays unmarked and unplugin lands a `g.Map -> _Map` rewrite that
// overlaps the outer `_Map$groupBy` substitution. resolve the
// chain root's binding so an aliased proxy-global root is recognised like a literal one
function chainRootResolvesToProxyGlobal({ node, scope, adapter, path }) {
  if (!scope || !adapter) return false;
  // descend WITH chain-assignment peeling: a chain-assignment root (`(a = globalThis).Promise.resolve`) or an
  // SE-prefix root (`(n++, g).Map` with `const g = globalThis`) hides the proxy-global behind an
  // AssignmentExpression / SequenceExpression - without the peel the mid-chain ctor stays unmarked and
  // unplugin queues an overlapping rewrite. only an IDENTIFIER root classifies here (no call inlining)
  const { root, firstHop } = descendToChainRoot(node, true);
  if (root?.type !== 'Identifier') return false;
  // null / undefined resolved name is not in the set, so no explicit nullish guard needed
  if (POSSIBLE_GLOBAL_OBJECTS.has(resolveObjectName({ objectNode: root, scope, adapter, path }))) return true;
  // the CJS spellings of a pure global-proxy require root the chain differently - `X.default`
  // one hop up (babel-lowered interop), a bare require-bound binding at the root itself (the
  // injector's own `importStyle: 'require'` output) - and the classify walk recognizes both, so
  // the marking walk must too: otherwise the mid-chain proxy hops stay live and a SECOND
  // detection pass over the already substituted text re-claims one of them, folding a hop the
  // first pass deliberately left and diverging from the single-pass spelling
  if (staticMemberKeyName(firstHop) === 'default'
    && interopDefaultProxyName({ objectNode: root, scope, adapter, path })) return true;
  return !!requireBoundProxyGlobalName({ node: root, scope, adapter, path });
}

// mark handled objects after processing a MemberExpression meta - suppresses duplicate Identifier
// visitor firing for the object part. called when `buildMemberMeta` returned truthy meta (receiver +
// key resolved). even when `meta.object === null` (receiver Identifier didn't match
// `isStaticPlacement` - bound local variable), marking the receiver is correct: a local binding
// shouldn't produce a polyfill import via the identifier visitor, so suppression is the right behaviour
// `collapsesReceiver` narrows `subsumesReceiver` for the LEAF alone: realm hops may be
// reserved for a kept-navigation render, while ordinary member values remain live if no
// replacement owns them. The proxy leaf disappears only when the chain really collapses.
function markHandledObjects({
  node,
  handledObjects,
  suppressProxyGlobals,
  scope,
  adapter,
  path,
  resolvePure = null,
  subsumesReceiver = true,
  collapsesReceiver = subsumesReceiver,
  keptProxyHops = null,
}) {
  let obj = unwrapTransparentSeq(node.object);
  // a sequence receiver `(eff(), globalThis.Array).from` resolves through its LAST element; the
  // prefix expressions survive in the output (their own polyfills must still fire), so descend to
  // the tail without marking the prefix. without this the proxy-global leaf stays unmarked and
  // unplugin lands a parallel `globalThis -> _globalThis` rewrite overlapping the outer
  // subsumption (`_Array$from`)
  const wasSequence = obj.type === 'SequenceExpression';
  obj = peelSequenceTail(obj, { step: unwrapTransparentSeq });
  if (obj.type === 'Identifier' && !POSSIBLE_GLOBAL_OBJECTS.has(obj.name)) {
    handledObjects.add(obj);
    return;
  }
  if (!suppressProxyGlobals) {
    // An unbacked read on a sequence-carried alias keeps its source hops. A child
    // claim replacing one of them would also erase the read on an absent host.
    if (subsumesReceiver || adapter?.method !== 'usage-pure' || !resolvePure
      || !unbackedProxyHopKey(obj, meta => resolvePure(meta, path))) return;
    let source = obj;
    while (isMemberAccessNode(source)) source = unwrapRuntimeExpr(source.object);
    const ctx = { scope, adapter, path };
    if (source.type !== 'SequenceExpression' || !isAliasProxyRoot(findProxyGlobal(source, ctx), ctx)) return;
  }
  // a CHAIN-ASSIGN receiver hides the navigation in its VALUE: when that value carries an
  // UNRESOLVABLE hop, its own leaf claim would either swallow the read below (`(k = globalThis
  // .window.self)` -> `k = _self`) or detach the nodes an owning render reads - dig with the
  // SE-keeping classify peel and mark the value's hops so the kept-nav channels own them. a
  // fully-resolvable value keeps its natural claims (they compose into the re-emitted slices)
  function keptStoredNavValue(candidate) {
    if (candidate.type !== 'AssignmentExpression') return null;
    const value = peelChainRootValue(candidate);
    return value !== candidate && navHasUnresolvableProxyHop(value, spec => resolvePure?.(spec, path), { scope, adapter, path })
      ? value : null;
  }
  // walk down the proxy chain (`globalThis.Object`, `globalThis.self.Promise`, ...) and mark
  // every intermediate MemberExpression so the inner visitor doesn't re-process it. stop at
  // the proxy global leaf itself - it may need its own polyfill when the outer is not polyfilled.
  // usage-global intentionally does NOT suppress intermediate visits: chains like
  // `globalThis.self.Object.keys` rely on the `self` member visit to register `web.self`, which
  // is a real runtime dependency (bare `self` is undefined in workers / strict envs otherwise)
  let current = keptStoredNavValue(obj) ?? obj;
  let buriedSequence = false;
  while ((current.type === 'MemberExpression' || current.type === 'OptionalMemberExpression')
    && (findProxyGlobal(current) || chainRootResolvesToProxyGlobal({ node: current, scope, adapter, path }))) {
    // A declined outer claim owns no replacement for an ordinary member value.
    // Leave that value live so its own static claim can run; only realm hops have
    // a separate kept-navigation render that may still reserve their source slots.
    if (!subsumesReceiver && !POSSIBLE_GLOBAL_OBJECTS.has(staticMemberKeyName(current))) break;
    // A retained unbacked hop still reads the surface below it. A declined
    // consumer cannot reserve the backed claim on a carried alias for itself.
    if (!subsumesReceiver && resolvePure && current !== obj && carriesRealmAlias(current.object, { scope, adapter, path })
      && proxyHopLacksPureEntry(realmHopKeyName(obj, { scope, adapter, path }), resolvePure)) break;
    // FIRST marker owns the hop: a SUBSUMING claim that already marked it (its render carries
    // the whole span) must not have a later DECLINED sibling meta re-record it as still-live -
    // the kept-nav render would race the claim's own receiver spelling
    const freshlyMarked = !handledObjects.has(current);
    handledObjects.add(current);
    // the marking itself always stays - no emitter may land a second rewrite inside the
    // span that swallowed this hop; the set only records that the hop is still live
    if (freshlyMarked && keptProxyHops && POSSIBLE_GLOBAL_OBJECTS.has(staticMemberKeyName(current))) keptProxyHops.add(current);
    // descend into an SE-BEARING sequence buried below a static hop (`(eff(), globalThis.self).Array`,
    // where the top-level receiver is NOT itself a sequence): `unwrapTransparentSeq` stops at such a
    // sequence, leaving its inner proxy leaf unmarked -> the member visitor landed a parallel
    // rewrite inside the outer collapse's span. an SE-FREE buried sequence never reaches here as a
    // sequence at all - the same peel walks straight through it - so the detector is SE-shaped by
    // construction, not by choice. a TOP-LEVEL sequence (wasSequence) is already peeled to its tail, and
    // its OWN nested sequence stays SE-blind here: peeling it would over-suppress a forwarder's inner
    // global (`(p(), (p(), globalThis).globalThis).Array`) into a dead `_globalThis` import
    if (!wasSequence && unwrapTransparentSeq(current.object).type === 'SequenceExpression') buriedSequence = true;
    current = wasSequence ? unwrapTransparentSeq(current.object) : peelReceiverSequenceTail(current.object);
    // the descent may land ON the kept assignment mid-chain (`(b = nav).Map.length` - the
    // instance channel's receiver walk): dig into its value like the top-level arm above
    current = keptStoredNavValue(current) ?? current;
  }
  // a sequence-tail proxy-global leaf is independently visited (the tail sits inside a separately
  // walked SequenceExpression), unlike a direct receiver whose nested leaf the member visitor's
  // subtree-skip suppresses. mark it when the chain descended through proxy-global member(s)
  // (`current !== obj`) and the tail sat inside a sequence - a top-level one (`(eff(), globalThis.Array)
  // .from` -> `_Array$from`) or one buried below a static hop. a BARE tail global (`(eff(), globalThis)
  // .flat`, `.flat` gated off the global) is the receiver itself and keeps its own `_globalThis` polyfill
  // gated on `subsumesReceiver` (like the IIFE path below): when the static does NOT resolve to a collapse
  // (`(eff(), globalThis.self).Array` - Array native, `.foo` non-global, a class-extends superclass), the SE
  // receiver survives and its proxy-global leaf keeps its own substitution - marking it strands a raw global
  if ((wasSequence || buriedSequence) && current !== obj && collapsesReceiver) {
    markProxyGlobalLeaf({ node: current, handledObjects, scope, adapter, path });
  }
  // IIFE-rooted chain (`(() => globalThis)().self.Map.prototype.has`): the chain bottoms
  // out on a CallExpression that `resolveProxyGlobalRoot` inlines to a proxy-global identifier.
  // `findProxyGlobal` returns null for IIFE roots (it only validates bare-Identifier roots),
  // so the loop above doesn't enter. walk down the remaining MemberExpression links, marking
  // each whose property is a proxy-global key (`.self`, `.window`) - those intermediate hops
  // would otherwise queue parallel substitutions overlapping the outer constructor rewrite.
  // non-proxy keys (`.Map`, `.prototype`) deliberately stay unmarked so the constructor
  // member visit fires its own substitution and stays the single source of the receiver
  // replacement. then delegate to `markInlinedProxyGlobalRoot` for the IIFE + inner identifier.
  // gated on `subsumesReceiver`: an IIFE-rooted chain whose member does NOT resolve to a real
  // collapse (`(() => globalThis)().foo`, `(() => globalThis)().Array` where Array is native on
  // the target) keeps the IIFE in the output, so its inner proxy-global is a LIVE reference that
  // the identifier visitor must still substitute - marking it handled would strand a raw global.
  // a bare / SE-tail-rooted chain (handled above) always collapses, so it stays ungated
  if (scope && adapter && subsumesReceiver) {
    // an OPTIONAL hop keeps the chain-root call live in the null-guard (`_ref = call`) rather than inlining it
    // away, so its inner proxy-global stays a reference the identifier visitor must rewrite - subsuming it here
    // strands a raw `globalThis`. skip broadly on any optional hop; the static-leaf path (markSubsumedProxyChain
    // via the placement-static branch) re-subsumes the receiver-LESS collapse cases that genuinely drop the call
    let optionalToCall = node.type === 'OptionalMemberExpression' || node.optional;
    while (current?.type === 'MemberExpression' || current?.type === 'OptionalMemberExpression') {
      // fold a computed STRING key like the plain form (`g['self'].Map` === `g.self.Map`) - the
      // canonical member-name resolver, matching `markSubsumedProxyChain`'s peel; a bespoke
      // literal-only check left a computed proxy hop unmarked
      const propName = staticMemberKeyName(current);
      if (!propName || !POSSIBLE_GLOBAL_OBJECTS.has(propName)) break;
      if (current.type === 'OptionalMemberExpression' || current.optional) optionalToCall = true;
      handledObjects.add(current);
      current = unwrapTransparentSeq(current.object);
    }
    if (isCallShape(current) && !optionalToCall) {
      markInlinedProxyGlobalRoot({ callNode: current, scope, adapter, path, handledObjects });
    }
  }
}
