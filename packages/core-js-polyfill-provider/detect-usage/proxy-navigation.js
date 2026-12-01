import {
  isMemberAccessNode,
  assignmentValueDiscarded,
  isPristineProxyGlobal,
  POSSIBLE_GLOBAL_OBJECTS,
  receiverCarriesLiveOptional,
  unwrapRuntimeExpr,
  peelChainAssignmentDeep,
  climbTransparentWrapperPath,
  claimDeleteOperand,
  isMemberWriteHost,
  computedKeyStaticName,
  memberKeepsReceiverThrow,
  mayHaveSideEffects,
} from '../helpers/ast-patterns.js';
import {
  deleteGuardKeepingHop,
  effectfulRealmHop,
  navValueCanShortCircuit,
  navHasUnresolvableProxyHop,
  peelReceiverSequenceTail,
  peelChainRootValue,
  mutationGuardKeepingHop,
  unbackedProxyHopKey,
  pristineRealmHopKey,
  unbackedTailRidesAbove,
  writtenRunKeptProbeStore,
  proxyCollapseConsumer,
  proxyCollapseBase,
  maximalProxyGlobalHop,
  runSwallowsStoreProbe,
  findProxyGlobal,
  keptProbeStore,
  collectChainAssignsThroughMemberChain,
  sealedChainBoundary,
  proxyReceiverValueCanBeUndefined,
  realmRootIsSpellable,
  realmHopKeyName,
  directClaimProbePlan,
  effectfulClaimReadProbe,
  carriesRealmAlias,
  directClaimProbeEffects,
  aliasRootedReadMayThrow,
  undefinableOptionalGuard,
  prependChainAssignmentEffect,
  probeRunIsTheSourceValue,
  deleteHostAboveCarriedChain,
} from './resolve.js';
import {
  dispatchConsumesRun,
  planInnerProxyCollapse,
  proxyRunLandingPure,
  planProxyReceiver,
  planKeptSequenceReceiver,
  planDeletedProxyClaim,
} from './members.js';
import { erasedReceiverRescueNodes } from './destructure.js';
import { optionalMemberStaysGuarded, planOptionalProbe } from './guard-preparation.js';

// A root-driven fold has found its receiving slot, but has no claim owning that slot.
// Source consumers decide whether it folds whole or reads through a retained store.
// A refresh keeps the store's identity while native bookkeeping renews its children;
// ask the receiver plan only after that step, and the sequence fallback after a refusal.
export function * proxyRootCollapseRoutes({
  path,
  aliasCtx,
  resolvePure,
  writeTarget,
  deleteHosted,
  valueConsumer = null,
  keptSequence = false,
}) {
  const { node } = path;
  if (!maximalProxyGlobalHop(node, aliasCtx, { throughChainAssign: true })) return;
  // A kept probe remains the base of the receiver plan, which transfers its optional
  // onto the surviving leaf. A different carrier has no such landing for a live guard.
  const keptStore = keptProbeStore(node.object, resolvePure, aliasCtx);
  if ((!deleteHosted && navValueCanShortCircuit(node, resolvePure, aliasCtx, { throughChainAssign: !keptStore }))
    || deleteHosted && !keptStore && deleteGuardKeepingHop(node, resolvePure, aliasCtx)
    || runSwallowsStoreProbe(node, resolvePure, aliasCtx)
    || sealedClaimDisposition(node, resolvePure, aliasCtx, node)?.kind === 'throw') return;
  if (valueConsumer) {
    const source = planInnerProxyCollapse(node, {
      aliasCtx,
      resolvePure,
      root: findProxyGlobal(node, aliasCtx, true),
      allowOptional: true,
      valueConsumer,
    });
    if (source?.entry) yield { kind: 'whole', source };
    return;
  }
  const deleteRoot = deleteHosted && !collectChainAssignsThroughMemberChain(node, { throughEffects: false }).length;
  if (writeTarget && !deleteRoot && !proxyCollapseConsumer({
    node: node.object,
    host: node,
    writeTarget: true,
    hasKeptTail: navHasUnresolvableProxyHop(node.object, resolvePure, aliasCtx),
    storeHoldsProbe: !deleteHosted && !!keptStore,
  }, { adapter: aliasCtx?.adapter, resolvePure }).writeThrough) return;
  if (keptStore) yield { kind: 'refresh', store: keptStore };
  const plan = planProxyReceiver(path.node, {
    aliasCtx,
    isWriteTarget: writeTarget,
    throughChainAssign: true,
    resolvePure,
  });
  if (plan) yield { kind: 'receiver', plan };
  if (keptSequence && !writeTarget && !deleteRoot) {
    const tail = planKeptSequenceReceiver(path, { aliasCtx, resolvePure });
    if (tail) yield { kind: 'sequence', tail };
  }
}

// a KEPT WRITE anywhere down the member spine (`((dw = gw) as any)?.self` - the write
// anchors the kept-root canon even buried under hops)
// `throughHops: false` asks the narrower question - is the write the value this spine READS, with
// only wrappers and sequence tails between? a write buried under a HOP is not: what the read holds
// is an environment value taken ABOVE the store, and a caller keying on the store's own surface
// must not answer yes for it
export function spineHoldsKeptWrite(objectNode, { throughHops = true } = {}) {
  // ... and through a SEQUENCE tail: the write is the value the spine reads either way
  // (`(c++, e = globalThis.window)?.[k]` anchors on the same kept write as the bare twin)
  let value = unwrapRuntimeExpr(objectNode);
  for (;;) {
    if (throughHops && isMemberAccessNode(value)) {
      value = unwrapRuntimeExpr(value.object);
      continue;
    }
    if (value?.type === 'SequenceExpression') {
      value = unwrapRuntimeExpr(value.expressions.at(-1));
      continue;
    }
    break;
  }
  return value?.type === 'AssignmentExpression';
}

// is the PLAIN proxy run above this hop claim read OPTIONALLY by a consumer of its own?
// that `?.` is the only survivor of the source read, and the run's collapse would answer the
// always-defined ponyfill where the source throws - the claim's guard render owns the shape.
// a consumer that is itself a proxy hop is the probe-LEAF shape instead: pure cannot back it,
// so the whole run stays spelled and nothing here renders
function plainRunReadOptionally(path, node, aliasCtx) {
  let child = node;
  let up = path.parentPath;
  while (up?.node?.type === 'MemberExpression' && up.node.object === child && !up.node.optional
    && pristineRealmHopKey(up.node, aliasCtx)) {
    child = up.node;
    up = up.parentPath;
  }
  const consumer = up?.node;
  if (consumer?.type !== 'MemberExpression' || consumer.object !== child || !consumer.optional) return false;
  return !pristineRealmHopKey(consumer, aliasCtx, { allowOptional: true });
}

// The receiver route also preserves a syntactic optional over an unbacked call-root
// hop. A delete asks only `deleteGuardKeepingHop`: applying this union there would
// choose two different bindings for a proven, dead optional.
function callRootProbeStaysGuarded(node, resolvePure, aliasCtx) {
  let root = unwrapRuntimeExpr(node);
  while (isMemberAccessNode(root)) root = unwrapRuntimeExpr(peelReceiverSequenceTail(root.object));
  if (root?.type !== 'CallExpression' && root?.type !== 'OptionalCallExpression') return false;
  for (let cur = unwrapRuntimeExpr(node); isMemberAccessNode(cur);
    cur = unwrapRuntimeExpr(peelReceiverSequenceTail(cur.object))) {
    if (cur.optional && unbackedProxyHopKey(cur, resolvePure)) return true;
  }
  return !!deleteGuardKeepingHop(node, resolvePure, aliasCtx);
}

// Ordered source decisions for a possible-global hop claim. Yielding is deliberate:
// a declined native guard can settle optional markers, so later proofs read the live
// source after that attempt. The binding supplies provenance, never route predicates.
export function * proxyHopClaimRoutes({
  node,
  above,
  aliasCtx,
  resolvePure,
  hintName,
  sealed,
  stored,
  probeTest,
  deleteHosted,
  deleteFold,
  deleteClaimFold,
  deleteRunFold,
}) {
  const { path, adapter } = aliasCtx;
  function aboveReads() { return isMemberAccessNode(above) && unwrapRuntimeExpr(above.object) === node; }
  const aboveKey = aboveReads() ? realmHopKeyName(above, aliasCtx) : null;
  const sealedAbove = !!aboveKey && POSSIBLE_GLOBAL_OBJECTS.has(aboveKey)
    && !isPristineProxyGlobal(adapter, aboveKey, { node: above, path });
  const sealedRead = (sealed && navValueCanShortCircuit(node, resolvePure, aliasCtx)) || stored;
  const probeIsKeptWrite = unwrapRuntimeExpr(node.object)?.type === 'AssignmentExpression';
  const mutationGuard = !!mutationGuardKeepingHop(node, resolvePure, aliasCtx);
  const deadOwnOptional = node.optional && !mutationGuard
    && (probeIsKeptWrite || !spineHoldsKeptWrite(node.object))
    && !optionalMemberStaysGuarded(node, { ...aliasCtx, resolvePure, observableRead: sealedRead });
  if (probeTest && navHasUnresolvableProxyHop(node.object, resolvePure, aliasCtx)) {
    yield { kind: 'static-guard' };
  }
  const deadSpineOptionals = !navValueCanShortCircuit(node, resolvePure, aliasCtx, { throughChainAssign: true });
  let collapsed = sealedAbove || mutationGuard ? null : planInnerProxyCollapse(node, {
    aliasCtx,
    resolvePure,
    allowOptional: deleteFold || deadOwnOptional || deadSpineOptionals,
    reader: above,
    provenCallRoot: deleteClaimFold() || !deleteHosted,
    deleteFold: deleteRunFold() && !dispatchConsumesRun({ path, resolvePure, aliasCtx }),
  });
  if (collapsed?.unbackedRoot) collapsed = null;
  const probedReceiver = !deleteFold && receiverCarriesLiveOptional(node.object)
    && navHasUnresolvableProxyHop(node.object, resolvePure, aliasCtx);
  const optionalAbove = aboveReads() && above.optional && !probedReceiver;
  const guardOwnClaim = !collapsed && !sealedAbove && !optionalAbove && !deleteFold;
  if (guardOwnClaim && node.optional && POSSIBLE_GLOBAL_OBJECTS.has(hintName)
    && resolvePure({ kind: 'global', name: hintName }) && aboveReads()) {
    let probeStore = unwrapRuntimeExpr(node.object);
    if (probeStore?.type === 'SequenceExpression') probeStore = unwrapRuntimeExpr(probeStore.expressions.at(-1));
    const assignedValue = peelChainAssignmentDeep(probeStore);
    const storeValue = peelChainRootValue(assignedValue);
    const storeKey = isMemberAccessNode(storeValue) && realmHopKeyName(storeValue, aliasCtx);
    if (assignedValue !== probeStore && isMemberAccessNode(storeValue)
      && POSSIBLE_GLOBAL_OBJECTS.has(storeKey)
      && !resolvePure({ kind: 'global', name: storeKey })) yield { kind: 'stored-probe' };
  }
  const guardedReceiver = (node.optional && !deadOwnOptional)
    || callRootProbeStaysGuarded(node.object, resolvePure, aliasCtx)
    || (receiverCarriesLiveOptional(node.object) && navValueCanShortCircuit(node.object, resolvePure, aliasCtx));
  if (guardOwnClaim && guardedReceiver) {
    if (unbackedTailRidesAbove(path, resolvePure)) yield { kind: 'root-guard' };
    yield { kind: 'static-guard', declineValueProbe: true, sealedRead };
  }
  if (collapsed && !deleteFold && !sealedAbove
    && navValueCanShortCircuit(path.parentPath?.node ?? node, resolvePure, aliasCtx)
    && plainRunReadOptionally(path, node, aliasCtx)) yield { kind: 'static-guard' };
  if (collapsed) yield { kind: 'collapse', collapsed, deleteFold };
}

// A sealed source read owns its throw before any outer key or optional reader.
// The caller admits only plans that need a guard: plain-call and erasable-delete
// navigation belongs to the ordinary collapse route before this query.
export function * navGuardCollapseRoutes(plan, { source, reader = null, aliasCtx }) {
  if (sealedChainBoundary(aliasCtx.path.node)
    && sealedClaimDisposition(source(), plan.resolvePure, aliasCtx, reader?.())?.kind === 'throw') {
    const probe = directClaimProbePlan(source(), plan.resolvePure, aliasCtx);
    const tail = plan.hops[plan.collapseIdx + 1];
    // A retained plain tail can own the read, but must stay OUTSIDE the guard.
    // A live optional or effectful key instead needs the earlier throw probe.
    if (probe && tail && !tail.liveOptional
      && sealedClaimDisposition(source(), plan.resolvePure, aliasCtx, tail.node)?.kind !== 'throw') {
      yield { kind: 'sealed-tail', probe: { ...probe, boundary: { ...probe.boundary, member: null } } };
    } else yield probe ? { kind: 'sealed-probe', probe, defined: !tail } : { kind: 'stand-down' };
    return;
  }
  yield { kind: 'guard' };
}

// A plain read through an absent sealed value owns the throw, unless it names the
// same pristine realm surface. That hop may disappear only under a plain reader
// with a quiet static key and onto a spellable root: that reader owns the same throw.
// A whole-run replacement supplies its retained reader, since inner readers disappear.
// A boundary retained by that caller still performs its own read and needs no probe.
// Source slots belong to this query only; it never edits the tree or allocates host state.
export function sealedClaimDisposition(node, resolvePure, aliasCtx, retainedReader = null) {
  const boundary = sealedChainBoundary(node);
  const key = boundary && realmHopKeyName(boundary.member, aliasCtx, {
    allowSideEffectKeys: true,
    keepsKeyNode: true,
  });
  if (!boundary || key === null || retainedReader === boundary.member) return null;
  const realmHop = POSSIBLE_GLOBAL_OBJECTS.has(key) && isPristineProxyGlobal(aliasCtx?.adapter, key);
  const above = retainedReader ?? boundary.reader ?? aliasCtx?.path?.parentPath?.node;
  const dropsHop = realmHop && boundary.member === node && !node.optional
    && isMemberAccessNode(above) && unwrapRuntimeExpr(above.object) === node;
  const heldRead = realmHop && aliasRootedReadMayThrow(boundary.inner, resolvePure, aliasCtx);
  // Plain realm navigation keeps its established pure collapse. A live short
  // circuit or an absent value held by an alias makes the erased read mandatory.
  const unsafeReader = (boundary.member === node || retainedReader !== null) && isMemberAccessNode(above)
    && !memberKeepsReceiverThrow(above)
    && (heldRead || navValueCanShortCircuit(boundary.inner, resolvePure, aliasCtx, { throughChainAssign: true }));
  // A pristine hop with no surviving reader needs neither a throw nor a collapse.
  // Keep that cheap refusal ahead of the value proof on every speculative query.
  if (realmHop && !dropsHop && !unsafeReader
    || !proxyReceiverValueCanBeUndefined(boundary.inner, resolvePure, aliasCtx, { throughChainAssign: true })) {
    return null;
  }
  // An optional reader can skip the throw, and an unknown computed key runs before
  // its read. Neither can inherit the sealed member's earlier exception.
  if (!realmHop || unsafeReader) return { kind: 'throw' };
  return realmRootIsSpellable(node, resolvePure) ? { kind: 'collapse', node: node.object } : null;
}

// The claim guard owns a live optional unless a sealed read already owns the throw.
// Delete admission is separate: the last probe fallback may still have work after
// a structural guard declined, even when the navigation itself can fold.
export function staticClaimNeedsGuard(node, resolvePure, aliasCtx) {
  return isMemberAccessNode(node) && (node.optional || receiverCarriesLiveOptional(node.object))
    && sealedClaimDisposition(node, resolvePure, aliasCtx)?.kind !== 'throw';
}

// The erased receiver owns its writes before the computed key. With no harvested
// effects, rescue observable source evaluation rather than inventing a replay.
function resolvedClaimEffects(node, meta, aliasCtx) {
  if (!isMemberAccessNode(node)) return meta.sideEffects ?? [];
  return meta.sideEffects?.length
    ? prependChainAssignmentEffect(node.object, meta.sideEffects, meta.chainAssignInsertAt ?? meta.receiverEffectCount)
    : erasedReceiverRescueNodes({ node: node.object, ...aliasCtx });
}

// A later key prevents landing on a store; its early read belongs to the base product.
function resolvedClaimStore(node, meta, aliasCtx, resolvePure) {
  const store = writtenRunKeptProbeStore(aliasCtx.path, { resolvePure, aliasCtx, unwrap: unwrapRuntimeExpr });
  if (!store) return null;
  const effects = resolvedClaimEffects(node, meta, aliasCtx);
  const base = proxyCollapseBase({ keptStore: store, earlyReadReceiver: node, aliasCtx });
  // A member target cannot be read back; the base coerces the assignment's value.
  const lands = effects.at(-1) === store && (store.left.type === 'Identifier' || base.read);
  return { kind: 'written-store', store, effects: lands ? effects.slice(0, -1) : null, base };
}

// Finish a resolved claim before registering imports. A native guard can decline
// an attachment; the sealed read then owns the throw. Settling a kept receiver can
// change source slots, so effects and probes are queried only after that yield.
// Every result is read-local: discarding this iterator must not prime later queries.
export function * resolvedStaticClaimRoutes({ kind, hintName, entry, meta, aliasCtx, resolvePure, deletion }) {
  const { path } = aliasCtx;
  if (kind === 'static') {
    const ordered = groupedStaticRead(path, aliasCtx);
    // A backed constructor (including an alias) is replaced as a whole in pure.
    // Only native receivers retain these Gets; ask after the cheap group filter.
    if (ordered && !resolvePure({ kind: 'global', name: meta.object })) {
      if (ordered === 'read') yield {
        kind: 'replace',
        base: { pure: { entry, hintName } },
        effects: [path.node],
        live: [path.node],
      };
      return;
    }
  }
  const guard = undefinableOptionalGuard(path.node, resolvePure, aliasCtx);
  const realm = kind === 'global' && POSSIBLE_GLOBAL_OBJECTS.has(hintName);
  if (realm && isMemberAccessNode(path.node)) {
    const store = resolvedClaimStore(path.node, meta, aliasCtx, resolvePure);
    if (store) {
      yield store;
      return;
    }
  }
  if (staticClaimNeedsGuard(path.node, resolvePure, aliasCtx)) {
    const probe = planOptionalProbe(path.node, { ...aliasCtx, resolvePure }, {
      hintName,
      reader: path.parentPath?.node,
      effects: meta.sideEffects,
      receiverEffectCount: meta.receiverEffectCount,
      guard,
    });
    // The fold of an optional computed key still owes its effects to the live
    // arm, including under delete. The probe carries their original source slot.
    if ((probe || guard.object) && (probe?.keySe?.length || !deletion?.())) {
      yield { kind: 'guard', object: guard.object ?? probe.probe, proxyRoot: realm, probe };
    }
  }
  const sealed = realm && !meta.sideEffects?.length && sealedClaimDisposition(path.node, resolvePure, aliasCtx);
  if (sealed?.kind === 'collapse') {
    yield sealed;
    return;
  }
  if (path.node.object) yield { kind: 'settle', receiver: path.node.object };
  const { node } = path;
  const deleted = realm && planDeletedProxyClaim(node, {
    aliasCtx,
    resolvePure,
    claimName: hintName,
    deleteFold: !!deletion(),
  });
  if (deleted?.keep) {
    yield { kind: 'replace', base: deleted, effects: deleted.effects, live: [deleted.keep, ...deleted.effects] };
    return;
  }
  const effects = resolvedClaimEffects(node, meta, aliasCtx);
  const member = isMemberAccessNode(node);
  let probe = member && directClaimProbePlan(node, resolvePure, aliasCtx);
  const aliasRead = !probe && member && !node.optional
    && aliasRootedReadMayThrow(node.object, resolvePure, aliasCtx);
  // A non-realm claim consumes its nullable alias receiver, including its store.
  // Keep an existing sealed probe first: the read above its holder must still throw.
  // Inline realm probes retain their ordinary collapse and effect ownership.
  if (aliasRead && !realm) probe = directClaimProbePlan(node, resolvePure, aliasCtx, { allowStoreHolder: true });
  probe ||= member && !realm && effects.length && effectfulClaimReadProbe(node, effects, resolvePure, aliasCtx);
  if (!probe && aliasRead) return;
  // The alias read itself is the throw probe. With no value consumer it needs
  // neither a replacement nor an import; its receiver's child claims stay live.
  // A longer run still substitutes backed intermediate hops before the retained read.
  if (realm && probe?.kind === 'alias'
    && peelReceiverSequenceTail(node.object) === probe.aliasProbe.object) {
    let slot = climbTransparentWrapperPath(path);
    while (slot.parentPath?.node.type === 'SequenceExpression') slot = climbTransparentWrapperPath(slot.parentPath);
    const parent = slot.parentPath?.node;
    if (assignmentValueDiscarded(path) || parent?.type === 'UnaryExpression' && parent.operator === 'void') return;
  }
  const base = deleted || { pure: { entry, hintName } };
  const proxyRoot = kind === 'global' && POSSIBLE_GLOBAL_OBJECTS.has(base.pure?.hintName ?? hintName);
  const deletedRun = proxyRoot && !isMemberAccessNode(node) && !!deleteHostAboveCarriedChain(path);
  yield {
    kind: 'replace',
    base,
    probe,
    effects: probe ? directClaimProbeEffects({ decision: probe, node: probe }, effects) : effects,
    proxyRoot,
    deletedRun,
    foldAbove: proxyRoot && (deletedRun || isMemberAccessNode(node)
      && !(effects.length && carriesRealmAlias(node.object, aliasCtx)) && !probeRunIsTheSourceValue(path, { resolvePure })),
    reread: !POSSIBLE_GLOBAL_OBJECTS.has(base.pure?.hintName ?? hintName),
  };
}

const orderedStaticReceivers = new WeakMap();

// After destructuring is lowered, one declaration still reads the same receiver in
// source order. An effectful key makes these Gets observable even for served statics.
// On a later pass the discarded read before the imported value already performs its Get.
function groupedStaticRead(path, ctx) {
  const { node } = path;
  if (node.type !== 'MemberExpression' || node.optional || node.object.type !== 'Identifier') return null;
  const slot = climbTransparentWrapperPath(path);
  const { parentPath } = slot;
  const parent = parentPath?.node;
  const kept = parent?.type === 'SequenceExpression' && parent.expressions.length === 2
    && parent.expressions[0] === slot.node && parent.expressions[1].type === 'Identifier';
  const initPath = kept ? climbTransparentWrapperPath(parentPath) : slot;
  const binding = initPath.parentPath;
  if (binding?.node.type !== 'VariableDeclarator' || binding.node.id.type !== 'Identifier'
    || binding.node.init !== initPath.node) return null;
  const declaration = binding.parentPath.node;
  if (declaration.declarations.length < 2) return null;
  let names = orderedStaticReceivers.get(declaration);
  if (!names) {
    names = new Set();
    const seen = new Set();
    const shared = new Set();
    for (const { id, init } of declaration.declarations) {
      const initializer = unwrapRuntimeExpr(init);
      const read = initializer?.type === 'SequenceExpression' ? unwrapRuntimeExpr(initializer.expressions[0]) : initializer;
      if (id.type !== 'Identifier' || read?.type !== 'MemberExpression' || read.optional || read.object.type !== 'Identifier') continue;
      const { name } = read.object;
      if (seen.has(name)) shared.add(name);
      else seen.add(name);
      if (read.computed && computedKeyStaticName(read.property) !== null && mayHaveSideEffects(read.property, ctx)) names.add(name);
    }
    for (const name of names) if (!shared.has(name)) names.delete(name);
    orderedStaticReceivers.set(declaration, names);
  }
  return names.has(node.object.name) ? kept ? 'kept' : 'read' : null;
}

// Source-claim priorities shared by the root and hop entry points. Native callbacks
// expose current span facts after each attempt, since a failed attempt may settle
// the AST. A kept write is a terminal decision even when its effects forbid erasure.
export function * staticClaimNavigationRoutes({ node, kind, hintName, meta, aliasCtx, resolvePure, deletion, rootRun }) {
  const deleteFold = deletion();
  if (isMemberAccessNode(node) && kind === 'global' && POSSIBLE_GLOBAL_OBJECTS.has(hintName)) {
    const store = resolvedClaimStore(node, meta, aliasCtx, resolvePure);
    if (store) {
      yield store;
      return;
    }
    if (sealedClaimDisposition(node, resolvePure, aliasCtx)?.kind !== 'throw') {
      yield { kind: 'hop' };
    }
  }
  if (staticClaimNeedsGuard(node, resolvePure, aliasCtx) && !deleteFold) yield { kind: 'static-guard' };
  if (node.type === 'Identifier' && kind === 'global' && POSSIBLE_GLOBAL_OBJECTS.has(node.name)
    && !meta.sideEffects?.length) {
    yield { kind: 'root-host' };
    const rootDelete = deletion();
    if (!rootDelete) yield { kind: 'root-guard' };
    const { run, deadOptionalHop } = rootRun(rootDelete);
    const pure = run && proxyRunLandingPure({
      navNode: run.child,
      ctx: aliasCtx,
      resolvePure,
      rootName: node.name,
      deleteFold: rootDelete,
    });
    if (run && (rootDelete || !unbackedTailRidesAbove(aliasCtx.path, resolvePure, deadOptionalHop))) {
      yield { kind: 'root-collapse', run, pure, deleteFold: rootDelete, deadOptionalHop };
    }
  }
}

// is the plan's probe hop INSIDE the kept write's value (`(r = globalThis.window)?.self`:
// the undefinability is the held VALUE, not a nav hop)
export function probeHopInValue(plan, probeHop) {
  return !!plan.rootAssign && Number.isInteger(probeHop.node.start)
    && probeHop.node.start >= plan.rootAssign.start && probeHop.node.end <= plan.rootAssign.end;
}

// An invocation or an effectful realm key reads the backed surface of a live probe.
// An ordinary read consumes the stored value, even when a later slot is deleted. The outer-consumer
// proof distinguishes `delete stored?.self.key` from `delete stored?.self.box.key`.
export function navGuardKeepsStoredProbe(plan, { path, aliasCtx, invoked, deleteHosted }) {
  if (!probeHopInValue(plan, plan.hops[plan.lastUnresolvableIdx]) || invoked) return false;
  const slot = climbTransparentWrapperPath(path);
  const host = slot.parentPath;
  if (host?.node.object === slot.node && effectfulRealmHop(host.node, aliasCtx)) return false;
  if (!deleteHosted || navHasUnresolvableProxyHop(path.node, plan.resolvePure, aliasCtx)) return true;
  return navHasUnresolvableProxyHop(plan.rootAssign.right, plan.resolvePure, aliasCtx)
    && proxyCollapseConsumer({
      node: slot.node,
      host: host?.node,
      keptWrite: plan.rootAssign,
      deleted: claimDeleteOperand(host),
      deleteAbove: deleteHosted,
      writeTarget: isMemberWriteHost(host),
    }, { adapter: aliasCtx.adapter, resolvePure: plan.resolvePure }).navigated;
}
