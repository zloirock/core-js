// destructure rewrite pipeline. covers parameter-default synth-swap entry, top-level
// VariableDeclarator extraction (instance / static / global kinds), AssignmentExpression
// destructure flatten, nested proxy-global flatten (`{Array:{from}} = globalThis` ->
// `const from = _Array$from`), and CatchClause receiver extraction. also owns the per-prop
// AST-mutation pipeline `handleDestructuredProperty` (strategy decided by `planDestructureEmission`,
// executed via babel `replaceWith` / `insertBefore` / `splice`) plus the side-effect lift
// (`plantSideEffect` plants what a discarded init owes ahead of its host).
// The returned callbacks serve traversal, deferred captures and the final program drains.
// instantiated per-file in `initFile` so closure-captured per-file state (`skippedNodes` /
// `synthSwap` / `injector` / `debugOutput`) stays in sync with the freshly-allocated values
import { pushMultimap } from '@core-js/polyfill-provider/helpers/pattern-matching';
import {
  ownEmittedPatternClaim,
  ownOutputTests,
  patternAlreadyProcessed,
  sentinelAlreadyProcessed,
} from '@core-js/polyfill-provider/detect-usage/own-output';
import {
  renderAliasHeldProbeRead,
  renderSynthEntryKey,
  renderResidualProbeWrites,
  hostSlot,
  hostSlotNode,
  renderInstanceDefaultGuard,
  renderAssignmentOverwrite,
  renderNestedExtractionReceiver,
  renderNestedDeclarationReceiver,
  renderParameterInstanceCapture,
  renderKeyedDestructureRead,
  renderMirrorTarget,
  renderLiftedPrefix,
  exportDeclaration,
  renderDestructureStatements,
  renderDestructureDeclarators,
  renderDestructureKeySegments,
  renderDestructureHeadCapture,
  renderMemoReadTarget,
  renderForInitSink,
  renderResidualAnchor,
  sequenceExpression,
} from '@core-js/polyfill-provider/render';
import { brand } from '@core-js/polyfill-provider/helpers/error-tag';
import {
  firstSpelledOffset,
  babelSourceBaseOffset,
  isCallPurityPragma,
  isStatementPragma,
  ownedLeadingComments,
} from '@core-js/polyfill-provider/helpers/source-scan';
import estreeToBabel from './estree-to-babel.js';
import { freshPathOfNode } from './detect-usage.js';
import {
  POSSIBLE_GLOBAL_OBJECTS,
  ancestorChainDetached,
  assignmentInStatementPosition,
  assignmentValueDiscarded,
  collectPatternDefaultValues,
  computedKeyHasSideEffects,
  destructureReceiverNode,
  discardedSequenceElement,
  discardedSequenceElementPath,
  exportedSentinelSplit,
  forOfHeadIterableElements,
  getTypeArgs,
  hasRestSiblingExcept,
  hostsExportList,
  patternBindsOnlyGeneratedNames,
  invalidateScopeVarIndex,
  invocationCalleeOf,
  isChainAssignment,
  isFunctionParamDestructureParent,
  isDestructurePattern,
  isInitlessVarDecl,
  isReplayableSynthKey,
  isRestProperty,
  isSynthSimpleObjectPattern,
  isTransparentDestructureWrapper,
  isValidIdentifierName,
  mayHaveSideEffects,
  memberKeyName,
  nodeSpan,
  noteRenderRetiredWrites,
  paramsHaveInvisibleCallers,
  patternBindingCount,
  patternHasSeveralSeKeys,
  patternKeepsEffectfulKey,
  patternLevelKeepsEffectfulHop,
  patternLevelKeepsSentinels,
  patternSlotTarget,
  peelNestedSequenceExpressions,
  peelParenAndTSParentPath,
  peelProxyGlobalObject,
  noteRelocatedHeadName,
  peelToExpressionStatement,
  peelTransparentWrapperPath,
  prologueEndIndex,
  propBindingIdentifier,
  propertyKeyName,
  pruneEmptiedHopProps,
  relocatedCatchPropUnobservable,
  resolveFallbackReceiverPath,
  statementListOf,
  subtreeContainsNode,
  TRANSPARENT_EXPR_WRAPPER_TYPES,
  unwrapRuntimeExpr,
  walkPatternIdentifiers,
  peelChainAssignment,
} from '@core-js/polyfill-provider/helpers/ast-patterns';
import {
  applyNestedParamSynthPlan,
  assignmentLeafReadsPositionally,
  buildNestedParamSynthPlan,
  canTransformDestructuring as sharedCanTransformDestructuring,
  classifyCallBranchForSynth,
  computedRootMemoChain,
  conditionalDestructureLeftUntouchedWarning,
  consumedAssignmentSlotDropsHost,
  dispatchMayReadNav,
  descendReceiverPathByKeys,
  destructureAssignmentValueIsCaptured,
  destructureKeyReadPlan,
  discardRescueNodesWithReads,
  observablePrefixElements,
  destructurePatternHostPath,
  canExtractDestructureExport,
  fallbackDestructureHasPolyfillableBranch,
  destructureDefaultAfterResidual,
  prepareDestructureLiteralWrapper,
  noteRelocation,
  initRunsCode,
  isBuiltInSurfaceNav,
  isInstanceSurfaceNav,
  isReReferenceableReceiver,
  provenRealmCallRoot,
  nestedAssignmentStatementOf,
  outerDestructureReceiver,
  patternComputedKeysSynthSafe,
  patternHopKeysToHost,
  planSideEffectKeyStrategy,
  pruneHopFromLevels,
  parameterDefaultStaticFallback,
  restArrayMethodFallback,
  qualifiesForParamBodyExtract,
  planParameterInstanceExtraction,
  receiverPerformsEveryInitEffect,
  renderSynthTree,
  destructureHostThroughWrappers,
  resolveDestructureReceiverPlan,
  resolveNestedNavDispatch,
  resolveNestedReceiverChain,
  seKeyStaticOwesTheMirror,
  resolveNestedReceiverNode,
  resolveNestedReceiverPlan,
  applyPatternClaimMirror,
  applyParameterClaimMirror,
  staticHopPure as sharedStaticHopPure,
  synthPropDedupKey,
  typedNavClaimChain,
  destructureHostInitNode,
  destructurePropLeafMeta,
  hopComposesSoleLeaf,
  residualHuskIsDead,
  decidedRunningOperand,
  decidedRunningOperandPath,
  liftedPrefixSplit,
  destructureResidualFirst,
} from '@core-js/polyfill-provider/detect-usage/destructure';
import {
  planKeyedClaimCapture,
  discardedReceiverEffects,
  planAssignmentOverwrite,
  planSelectingExtraction,
  planNestedDeclarationReceiver,
  planNestedLeafTwin,
  liveDestructureDefault,
  planDestructureInstanceSynth,
  planForInitSink,
  forInitSESinkParts,
  initializerEffectParts,
  planInitializerCarrier,
  planDiscardedInit,
  planDiscardedInitPlacement,
  consumedInitSink,
  buildNestedDestructurePlan,
  planDestructureKeySegments,
  forgetDestructurePlan,
  isSymbolIteratorPatternClaim,
  isSymbolIteratorPatternProp,
  descendArrayWrapperToSE,
  hopPatternLeafClaims,
  hopNamesMissingAbleCtor,
  planCatchClauseExtraction,
  planLoopHeadExtraction,
  planLiteralRoute,
  orderDestructureParts,
  releasedDestructureCaptureTail,
  probedNavProbeKey,
  resolvePolyfillableStaticProp,
  symbolIteratorInstanceLeaf,
  symbolIteratorMemberTarget,
} from '@core-js/polyfill-provider/detect-usage/destructure-plan';
import {
  harvestDiscardedReceiverSE,
  planGuardedStaticNarrow,
} from '@core-js/polyfill-provider/detect-usage/members';
import {
  anchoredResidualSymbolKeyName,
  descendToChainRoot,
  globalProxyMemberName,
  maximalProxyGlobalHop,
  memberTargetTakesExtraction,
  staticSlotTakesPonyfill,
  directClaimProbeEffects,
  patternBindingName,
  realmSelectingHostCollapses,
  realmSelectionCollapseOperand,
  resolveObjectName,
} from '@core-js/polyfill-provider/detect-usage/resolve';
import {
  maybeRegisterAssignmentAliasWrite,
  registerBindinglessCtorAlias,
  registerCtorAliasExtractions,
  registerDeclAliasIfSound,
} from '@core-js/polyfill-provider/helpers/class-walk';
import {
  isSourcedSymbolIteratorMeta,
  symbolStaticMeta,
  SYMBOL_ITERATOR_PURE_RESULT,
} from '@core-js/polyfill-provider/detect-usage/globals';
import {
  classifyVariableDeclarationHost,
  isBodylessStatementSlot,
  isForInitDeclaration,
  planRetainedObjectCapture,
  keyedReadEvaluation,
  keyedReadReceiverProven,
  renderRetainedObjectCapture,
  bodylessSlotReplacement,
  capturedLeafCtorAlias,
  capturedRealmCtorPure,
  renderArrayWrapperCapture,
  renderArrayDestructurePlan,
  renderNestedKeyedPatternCapture,
  renderOrderedRealmKeys,
} from '@core-js/polyfill-provider/destructure-host-shape';
import {
  cloneReceiverForEmit,
  cloneWriteTarget,
  inheritSpan,
  landInSequenceTail,
  rebindMovedBindings,
  releaseMovedBindings,
  removePatternSlot,
} from './babel-compat.js';
import { planDestructureEmission, groupNativeDeclarators, STRATEGIES } from './destructure-emission-plan.js';

// when a residual destructure keeps a proxy-global member-chain receiver in the output (a
// surviving sibling / ...rest still reads off it, or it stays as a param default), collapse
// the intermediate proxy hops to the polyfilled root so `globalThis.self.Array` emits
// `_globalThis.Array`, not the runtime-undefined `_globalThis.self.Array` (ie:11 / Node).
// gated on `maximalProxyGlobalHop` so only a real intermediate hop is collapsed - the bare-root
// `globalThis.Array` keeps its natural global-rewrite path. the actual AST rewrite is the shared
// `collapseProxyGlobalReceiver` (the same helper the synth-swap path uses via `buildSynthLiteral`)
function collapseRetainedProxyReceiver(synthSwap, hostNode, key, aliasCtx = null) {
  if (!hostNode) return;
  // peel SE-tail + Paren/TS wrappers to the inner member chain, tracking the slot it lives in so
  // the collapsed receiver writes back UNDER the wrapper - the `(se(), ...)` prefix and the `as`
  // cast must survive. without the peel, `maximalProxyGlobalHop` (it inspects MemberExpression
  // chains only) returns null on an SE/TS-wrapped multi-hop receiver and the collapse is skipped,
  // emitting `_globalThis.self.Array` whose `_globalThis.self` is runtime-undefined (ie:11 / Node)
  let slotParent = hostNode;
  let slotKey = key;
  for (;;) {
    const node = slotParent[slotKey];
    if (node?.type === 'SequenceExpression' && node.expressions.length) {
      slotParent = node.expressions;
      slotKey = node.expressions.length - 1;
    } else if (node && TRANSPARENT_EXPR_WRAPPER_TYPES.has(node.type)) {
      slotParent = node;
      slotKey = 'expression';
    } else break;
  }
  const receiver = slotParent[slotKey];
  // a retained LOGICAL receiver (`globalThis.self.Array || Set`) keeps its operands live; collapse
  // the proxy hop in EACH so an evaluated operand never reads `_globalThis.self` (undefined on
  // ie:11 / Node, which throws BEFORE the `||` short-circuit can save it). recursion also covers
  // nested logicals and SE/wrapper-wrapped operands via the same slot peel, forwarding the same
  // aliasCtx, which makes the operand recursion alias-AWARE (a `const g = globalThis` root
  // follows to the global and collapses). matches the unplugin's per-operand collapse of
  // logical inits; an operand that is itself a pure ctor is handled by
  // `collapseProxyGlobalReceiver`'s own plan
  if (receiver?.type === 'LogicalExpression') {
    collapseRetainedProxyReceiver(synthSwap, receiver, 'left', aliasCtx);
    collapseRetainedProxyReceiver(synthSwap, receiver, 'right', aliasCtx);
    return;
  }
  // through a kept chain-ASSIGN too: a residual reading off a store rides the same landing every
  // other run does - the shared plan keeps the store as its base where the stored value can be
  // absent, and drops the redundant hops off it
  if (!receiver || !maximalProxyGlobalHop(receiver, aliasCtx, { throughChainAssign: true })) return;
  const collapsed = synthSwap.collapseProxyGlobalReceiver(receiver, { aliasCtx, throughChainAssign: true });
  if (collapsed) slotParent[slotKey] = collapsed;
}

// per-SE-expr ExpressionStatements for `insertBefore` - the grouping this channel and the unplugin
// drain both print, filtered through the shared canon so an element with nothing to observe leaves
// no statement behind.
// cloning preserves sibling visitors' path references through AST sub-tree relocation
function buildSEPrefixStatements(t, prefix, ctx = null) {
  return observablePrefixElements(prefix, ctx)
    .map(expression => t.expressionStatement(t.cloneNode(expression)));
}

// the VariableDeclaration that hosts this prop, or null when the host is an assignment target
// (`({ y: { m } } = R)`) or a param - there is no declaration to extract a `const` into
function hostDeclarationOf(prop) {
  const host = destructurePatternHostPath(prop);
  return host?.isVariableDeclarator?.() ? host.parentPath : null;
}

// Adjacent nodes may share a source comment, and Babel clones can copy that comment.
function orderedComments(...groups) {
  const comments = new Map();
  for (const group of groups) {
    if (group) for (const comment of group) comments.set(nodeSpan(comment)?.start ?? comment, comment);
  }
  return comments.values().toArray().sort((a, b) => nodeSpan(a)?.start - nodeSpan(b)?.start);
}

// Collect comments safe to relocate out of a dropped subtree, skipping target-bound pragmas.
function collectPortableComments(t, root) {
  const comments = [];
  t.traverseFast(root, node => {
    for (const field of t.COMMENT_KEYS) {
      const fieldComments = node[field];
      if (fieldComments) for (const comment of fieldComments) {
        if (!isStatementPragma(comment.value, comment.type)) comments.push(comment);
      }
    }
  });
  return comments;
}

// Check whether the leftmost or rightmost source operand of `node` survives as a kept target.
function edgeOperandSurvives({ node, side, kept, tail, cache }) {
  const visited = [];
  let survives = false;
  for (let cur = node; cur;) {
    if (cache?.has(cur)) {
      survives = cache.get(cur);
      break;
    }
    if (cur === tail || kept.has(cur)) {
      survives = true;
      break;
    }
    visited.push(cur);
    switch (cur.type) {
      case 'SequenceExpression':
        cur = side === 'lead' ? cur.expressions[0] : cur.expressions.at(-1);
        break;
      case 'LogicalExpression':
        cur = side === 'lead' ? cur.left : cur.right;
        break;
      case 'ConditionalExpression':
        cur = side === 'lead' ? cur.test : cur.alternate;
        break;
      default:
        cur = cur.expression;
    }
  }
  if (cache) for (const step of visited) cache.set(step, survives);
  return survives;
}

// Keep wrapper comments safe to attach after peeling, never relocating call-purity pragmas.
function portableLayerComments({ comments, node, side, kept, tail, cache }) {
  if (!comments?.length) return null;
  const keepPragmas = comments.some(comment => isStatementPragma(comment.value, comment.type) && !isCallPurityPragma(comment.value))
    && edgeOperandSurvives({ node, side, kept, tail, cache });
  return comments.filter(
    comment => !isStatementPragma(comment.value, comment.type) || (keepPragmas && !isCallPurityPragma(comment.value)),
  );
}

// Walk each peeled layer once to record `node -> chosen child` along the path to `tail`.
function buildTailChoices(root, tail) {
  const parent = new Map();
  const stack = [root];
  while (stack.length) {
    const node = stack.pop();
    if (!node || node === tail) continue;
    let children;
    switch (node.type) {
      case 'SequenceExpression':
        children = [node.expressions.at(-1)];
        break;
      case 'LogicalExpression':
        children = [node.left, node.right];
        break;
      case 'ConditionalExpression':
        children = [node.consequent, node.alternate];
        break;
      default:
        children = node.expression ? [node.expression] : [];
    }
    for (const child of children) {
      if (!child) continue;
      parent.set(child, node);
      if (child === tail) {
        const choices = new Map();
        for (let cur = tail; cur !== root; cur = parent.get(cur)) choices.set(parent.get(cur), cur);
        return choices;
      }
      stack.push(child);
    }
  }
  return new Map();
}

// True when `code[from..to]` contains only whitespace and JS comments (no grouping `(`).
function isTriviaGap(code, from, to) {
  if (typeof from !== 'number' || typeof to !== 'number' || from < 0 || from > to || to > code.length) return false;
  let i = from;
  while (i < to) {
    const ch = code[i];
    if (/\s/u.test(ch)) {
      i++;
    } else if (ch === '/' && code[i + 1] === '*') {
      const close = code.indexOf('*/', i + 2);
      if (close === -1 || close + 2 > to) return false;
      i = close + 2;
    } else if (ch === '/' && code[i + 1] === '/') {
      i += 2;
      while (i < to && !/[\n\r\u{2028}\u{2029}]/u.test(code[i])) i++;
    } else {
      return false;
    }
  }
  return true;
}

function flushLeadingChunks(target, chunks) {
  if (!chunks.length) return;
  target.leadingComments = orderedComments(chunks.toReversed().flat(), target.leadingComments);
  chunks.length = 0;
}

function collectLayerSteps(original, tail) {
  const tailChoices = buildTailChoices(original, tail);
  const steps = [];
  for (let layer = original; layer && layer !== tail;) {
    let next, extraBefore, extraAfter;
    switch (layer.type) {
      case 'SequenceExpression':
        next = layer.expressions.at(-1);
        break;
      case 'LogicalExpression': {
        const leftChosen = tailChoices.get(layer) === layer.left;
        if (leftChosen) extraAfter = layer.right;
        else extraBefore = layer.left;
        next = leftChosen ? layer.left : layer.right;
        break;
      }
      case 'ConditionalExpression': {
        const consequentChosen = tailChoices.get(layer) === layer.consequent;
        extraBefore = consequentChosen ? [layer.test] : [layer.test, layer.consequent];
        if (consequentChosen) extraAfter = layer.alternate;
        next = consequentChosen ? layer.consequent : layer.alternate;
        break;
      }
      default: {
        const typeNode = layer.typeAnnotation ?? getTypeArgs(layer);
        if (typeNode) {
          if (layer.type === 'TSTypeAssertion') extraBefore = typeNode;
          else extraAfter = typeNode;
        }
        next = layer.expression;
      }
    }
    steps.push({ layer, extraBefore, extraAfter });
    layer = next;
  }
  return steps;
}

// Build ExpressionStatements for a peeled prefix, keeping comments from wrappers and dropped elements.
function buildLiftedPrefixStatements({ t, original, prefix, tail, ctx = null }) {
  const observable = observablePrefixElements(prefix, ctx);
  const statements = observable.map(expression => t.expressionStatement(t.cloneNode(expression)));
  const kept = new Map(observable.map((expr, index) => [expr, statements[index].expression]));
  const leadingByExpr = new Map();
  let nextTarget = tail;
  const pendingChunks = [];
  for (let i = prefix.length - 1; i >= 0; i--) {
    const expr = prefix[i];
    const retained = kept.get(expr);
    if (retained) {
      flushLeadingChunks(nextTarget, pendingChunks);
      nextTarget = retained;
    } else {
      const dropped = collectPortableComments(t, expr);
      if (dropped.length) pendingChunks.push(dropped);
    }
    leadingByExpr.set(expr, nextTarget);
  }
  flushLeadingChunks(nextTarget, pendingChunks);
  const steps = collectLayerSteps(original, tail);
  let layerTarget = tail;
  const pendingLead = [];
  const pendingTail = [];
  const edgeCache = { lead: new Map(), trail: new Map() };
  for (let i = steps.length - 1; i >= 0; i--) {
    const { layer, extraBefore, extraAfter } = steps[i];
    if (layer.type === 'SequenceExpression') {
      const nextLayerTarget = leadingByExpr.get(layer.expressions[0]) ?? layerTarget;
      if (nextLayerTarget !== layerTarget) {
        flushLeadingChunks(layerTarget, pendingLead);
        layerTarget = nextLayerTarget;
      }
    }
    if (extraBefore) {
      const dropped = (Array.isArray(extraBefore) ? extraBefore : [extraBefore]).flatMap(node => collectPortableComments(t, node));
      if (dropped.length) pendingLead.push(dropped);
    }
    if (extraAfter) {
      const dropped = collectPortableComments(t, extraAfter);
      if (dropped.length) pendingTail.push(dropped);
    }
    const lead = portableLayerComments({
      comments: layer.leadingComments,
      node: layer,
      side: 'lead',
      kept,
      tail,
      cache: edgeCache.lead,
    });
    if (lead?.length) pendingLead.push(lead);
    const trail = portableLayerComments({
      comments: layer.trailingComments,
      node: layer,
      side: 'trail',
      kept,
      tail,
      cache: edgeCache.trail,
    });
    if (trail?.length) pendingTail.push(trail);
  }
  flushLeadingChunks(layerTarget, pendingLead);
  if (pendingTail.length) tail.trailingComments = orderedComments(tail.trailingComments, pendingTail.flat());
  return statements;
}

// generic SE-prefix lift: peels prefix from `node[key]`, emits ExpressionStatements before
// `hostPath`, and collapses the slot to the bare tail. used for the AssignmentExpression
// (`right`) host and - via `liftDeclaratorInitSE` - the VariableDeclarator (`init`) host.
// mutating the slot is essential: multiple polyfilled props sharing one SE-bearing receiver
// each visit independently; without the swap, every visit re-peels the prefix, duplicating `se();`.
// with `adapter`, a prefix READ only a getter answers is work too (the rescue canon), not a dead value
function liftSEPrefixSwap(t, node, key, hostPath, adapter = null) {
  const original = node[key];
  const { prefix, tail } = peelNestedSequenceExpressions(original);
  if (!prefix.length) return;
  const ctx = adapter ? { scope: hostPath.scope, adapter, path: hostPath } : null;
  hostPath.insertBefore(buildLiftedPrefixStatements({ t, original, prefix, tail, ctx }));
  node[key] = tail;
}

// the instance default-fold guard SHAPE lives in the render canon
// (`renderInstanceDefaultGuard`); this binding half clones its host operands, wraps them in
// host slots, and converts the canonical shell at the boundary
function buildInstanceDefaultGuard(t, { call, defaultNode, ref, defaultName = null }) {
  return estreeToBabel(renderInstanceDefaultGuard({
    assignedRef: hostSlot(t.cloneNode(ref)),
    call: hostSlot(call),
    defaultValue: hostSlot(defaultNode),
    defaultName,
    reread: hostSlot(t.cloneNode(ref)),
  }));
}

// re-anchor onto the moved declaration after an SE lift block-wrapped a BODYLESS control-slot
// host (`if (c) var {...} = (se(), R);`): babel's insertBefore replaces the statement with a
// BlockStatement in place, leaving BOTH the declaration path and the declarator's cached
// parentPath pointed at the wrapper block (no `.kind` / `.declarations` - the downstream render
// built an invalid declaration and threw). nodes are stable across the wrap, so the fresh paths
// are recovered by node identity. null when the host was not block-wrapped
function reanchorBlockWrappedDeclaration(declaration, declaratorNode) {
  if (declaration.isVariableDeclaration()) return null;
  const movedDeclaration = declaration.get('body').find(stmt => stmt.node?.declarations?.includes(declaratorNode));
  if (!movedDeclaration) return null;
  return {
    declaration: movedDeclaration,
    declarator: movedDeclaration.get('declarations').find(d => d.node === declaratorNode),
  };
}

// inserted paths whose claims render on their re-visit go next: Babel queues an inserted path behind
// every sibling the traversal already holds, so a later sibling would read the moved binding before
// its claim registered what the read resolves by (a static's alias: `z = from(x).at(-1)` narrows off
// it). the other leg drains the moved claims in place, ahead of the siblings
function revisitNext(paths) {
  for (const path of paths) path.requeue();
}

// a SURVIVING residual keeps the receiver, so the extraction lands AHEAD of it - but the source
// ran the receiver's sequence prefix before either. lift the prefix to where the source ran it,
// or the effect observes the write the extraction has already made (`var { Map: m, other } =
// (eff(), globalThis)` had `eff` read the polyfilled `m`), the prefix of the live arm of a selection
// the build decides included (`liftedPrefixSplit`). the swap makes it idempotent: a
// sibling prop reaching the same host finds the slot already collapsed to its tail
function liftSurvivingResidualPrefix(t, node, key, hostPath, adapter = null) {
  // only a statement LIST takes the lift: a bodyless control slot would have to brace first (the
  // insert's own wrap lands the prefix in a block of its own, past the extraction), and a for-init
  // hosts no statement at all - both keep the shape they had
  if (!statementListOf(hostPath?.parentPath?.node)) return;
  const original = node[key];
  const { prefix, tail } = liftedPrefixSplit(original, { scope: hostPath.scope, adapter, path: hostPath });
  if (!prefix.length) return;
  const ctx = adapter ? { scope: hostPath.scope, adapter, path: hostPath } : null;
  const statements = buildLiftedPrefixStatements({ t, original, prefix, tail, ctx });
  if (statements.length) liftedResidualPrefixes.set(node, hostPath.insertBefore(statements));
  node[key] = tail;
}

// residual node -> the statements `liftSurvivingResidualPrefix` lifted out of its init, for a residual
// that later EMPTIES to hand back (`reclaimLiftedResidualPrefix`)
const liftedResidualPrefixes = new WeakMap();

// declarator-`init` SE lift that ALSO descends a transparent array wrapper hiding the receiver
// SE one ArrayExpression level down (`[{...}] = [(se(), R)]`), where the top-level peel can't
// see it. the wrapper is discarded by the flatten, so lift the nested-element SE and swap the
// element to its bare tail (stops a multi-prop host re-visit from re-lifting). no wrapper ->
// the plain top-level `liftSEPrefixSwap`.
// `wrapperDies` (a full consume): the neighbours a consumed wrapper level evaluates beside the
// element lift too, behind the element's own effects and `between` (a discarded write the plan
// harvested); a partial consume keeps them where they stand, in the residual's array
// `collapse` is applied to every expression the lift takes out of the init: a node that leaves the
// slot the visitor was going to reach keeps whatever spelling it had, so the caller re-derives the
// polyfill on it there
function liftDeclaratorInitSE(t, declaratorNode, hostPath, { wrapperDies = false, between = [], collapse = null, adapter = null } = {}) {
  function lifted(list) {
    return collapse ? list.map(collapse) : list;
  }
  const descended = descendArrayWrapperToSE(declaratorNode, { liftTrailing: true, includeTrailing: wrapperDies, between, strip: true });
  if (!descended) {
    // a FLAT init has no wrapper to descend, and the setup handed back for the lift lands ahead of it
    // the same way (`kw = (eff(), _globalThis);` ahead of the extractions it fed) - behind the init's own
    // prefix, which runs before the tail performing that setup (`(eff(), s = { C: Map })`)
    // ... emitted as the caller wrote it: the discard RESCUE already decided these nodes are
    // observable, and re-asking the sequence-element filter judges by SHAPE - which a getter read
    // does not have, so the read was dropped and its effect never ran
    liftSEPrefixSwap(t, declaratorNode, 'init', hostPath, adapter);
    if (between.length) {
      hostPath.insertBefore(lifted(between).map(expression => t.expressionStatement(t.cloneNode(expression))));
    }
    return;
  }
  hostPath.insertBefore(buildSEPrefixStatements(
    t,
    lifted(descended.prefix),
    adapter ? { scope: hostPath.scope, adapter, path: hostPath } : null,
  ));
}

// Render the shared receiver-mirror plan, or its caller-argument variant, through Babel paths.
// Recover each live target, replace it, and mark only discarded subtrees and completed claims.
// With `parameterCallSites`, return whether every caller settles the inner default arm;
// otherwise return the shared plan's application result.
function renderNestedParamSynth({
  prop,
  meta,
  deps,
  parameterCallSites = null,
  fallbackOnBail = false,
  allowFlatInstanceDefault = false,
  deferredOnly = false,
}) {
  const {
    t,
    resolvePure,
    resolveGlobalPolyfill,
    injectPureImport,
    skippedNodes,
    adapter,
    injector,
    destructureProbeNode,
    probeKeyReadNode,
    isDisabled,
    mirroredHosts,
    generateRef,
  } = deps;
  const plan = buildNestedParamSynthPlan({
    leafPatternPath: prop.parentPath,
    meta,
    resolvePure: (value, at = prop) => resolvePure(value, at),
    adapter,
    parameterCallSites,
    isDisabledProp: isDisabled,
    allowFlatInstanceDefault,
  });
  return applyNestedParamSynthPlan({
    plan,
    fallbackOnBail,
    deferredOnly,
    callerMirror: !!parameterCallSites,
    renderAssignmentProbe(node, key, host) {
      const probe = destructureProbeNode?.(node, host, { mirror: true });
      return probe && hostSlot(probe.decision.readsSource ? probe.node : probeKeyReadNode(probe.node, { name: key }));
    },
    onApplied: () => { if (plan?.host?.node) mirroredHosts.add(plan.host.node); },
    embed: node => hostSlot(t.cloneNode(node, true)),
    // A caller mirror owns its memo where that caller evaluates the argument, rather than
    // where the callee's parameter leaf was detected.
    mintMemoRef: target => target.localMemo
      ? injector.generateLocalRef((target.host ?? plan.host)?.scope ?? prop.scope).name
      : generateRef((target.host ?? plan.host)?.scope ?? prop.scope, target.node).name,
    renderTree: (tree, recv) => estreeToBabel(renderSynthTree(tree, {
      injectImport: (entry, hintName) => injectPureImport(entry, hintName).name,
      ...recv,
      resolveGlobalPolyfill,
      adapter,
      // The first passthrough owns source comments; later reads own only fresh Babel nodes.
      repeatReceiver(slot) {
        const copy = t.cloneNode(slot.node);
        t.traverseFast(copy, t.removeComments);
        return hostSlot(copy);
      },
      renderPassthrough(node, passthrough) {
        if (!passthrough.bailed) return node;
        const rendered = estreeToBabel(node);
        t.traverseFast(rendered, item => { skippedNodes.add(item); });
        return hostSlot(rendered);
      },
    })),
    // the target may sit in EITHER subtree (`(m && globalThis) || self` unfolds BOTH sides) -
    // descend from the host slot by span containment to recover the live path
    // generic span-containment descent: at every level pick the child slot whose span holds
    // the target (covers logical / conditional / sequence / paren AND transparent-IIFE hops -
    // call callee, arrow body, block return)
    // the descent length is the SOURCE's nesting, so it carries no hop budget: each step moves into
    // a strictly smaller span and the walk ends on the tree - either at the target or at a level
    // whose children do not contain it. a budget answered a legal deeply-nested pattern exactly as
    // it answered a broken one, and the caller reads that as "nothing to replace" and prints the
    // receiver raw - a polyfill silently lost past thirty-two levels, on this emitter only
    replaceTarget(targetNode, rendered, source) {
      const host = source.host ?? plan.host;
      const slot = source.host ? source.slot : plan.slot;
      let target = slot === null ? host : host.get(slot);
      while (target.node !== targetNode) {
        let next = null;
        const keys = t.VISITOR_KEYS[target.node.type];
        if (keys) for (const key of keys) {
          // a SHORTHAND property's key and value share one span: the value is the slot
          if (key === 'key' && target.node.shorthand) continue;
          const child = target.node[key];
          if (Array.isArray(child)) {
            const index = child.findIndex(item => item && targetNode.start >= item.start && targetNode.end <= item.end);
            if (index !== -1) next = target.get(`${ key }.${ index }`);
          } else if (child && typeof child.start === 'number'
            && targetNode.start >= child.start && targetNode.end <= child.end) {
            next = target.get(key);
          }
          if (next) break;
        }
        // ... a node a render minted carries no span - a capture's receiver ref, the sequence carrying
        // an effect prefix ahead of it - so where the spans give out, the target is found below by
        // identity, as the other binding finds every target
        next ??= freshPathOfNode(target, targetNode);
        if (!next) return false;
        target = next;
      }
      if (target.node !== targetNode) return false;
      target.replaceWith(estreeToBabel(renderMirrorTarget(rendered, source, hostSlot)));
      return true;
    },
    skipSubtree: targetNode => t.traverseFast(targetNode, node => { skippedNodes.add(node); }),
    claimStaticBindings(bindings) {
      for (const [property, entry] of bindings) {
        const name = propBindingIdentifier(property.value)?.name;
        if (name) injector.registerBodyExtractAlias(name, entry, prop.scope.getBinding(name));
      }
    },
    claimProperties(properties, alwaysDefined = true) {
      for (const property of properties) {
        skippedNodes.add(property);
        // The mirror supplies an always-defined value, so only a user's default is dead.
        // Nested patterns and member targets still execute against that supplied value.
        if (alwaysDefined && property.value?.type === 'AssignmentPattern') {
          t.traverseFast(property.value.right, node => { skippedNodes.add(node); });
        }
      }
    },
  });
}

// destructure-emit factory: orchestrates the flatten / cascade / param / catch pipelines,
// each with dedicated closure state (`skippedNodes` / `synthSwap` / bookkeeping WeakMaps).
// extracting sub-factories would split those shared accumulators across module boundaries,
// which is what the single-factory shape avoids (mirrors the unplugin twin)
/* eslint-disable-next-line max-statements -- factory orchestrator, see comment above */
export default function createDestructureEmitter({
  t,
  adapter,
  generateRef,
  instanceLookup,
  paramDefaultNeverOverridden = null,
  parameterCallSites = null,
  resolveStaticKey = null,
  resolvePure,
  generateLocalRef,
  generateUnusedId,
  injector,
  injectPureImport,
  isDisabled,
  isEntryNeeded = null,
  resolvePropertyObjectType,
  resolveForOfResolvedElement,
  forgetDestructureReceiverTypes = null,
  primeDestructureReceiverTypes,
  resolveNodeType = null,
  toHint = null,
  resolvedType,
  skippedNodes,
  synthSwap,
  getDebugOutput,
  markThrowingExtraction,
  destructureProbeNode = null,
  prepareDestructureProbe,
  collapseKeptNavValueNode = null,
}) {
  const checkedSeqComments = new WeakSet();

  // alias-resolution context for the proxy-global collapse: lets `findProxyGlobal` follow a
  // const-alias root (`const g = globalThis; g.self.X`) through the canonical resolver, so the
  // `.self` hop collapses off an aliased global too (it would otherwise read undefined on ie:11 /
  // Node). null -> node-only collapse (root classified by name)
  function aliasCtxFromPath(path) {
    return path?.scope ? { scope: path.scope, adapter, path } : null;
  }

  // Only the source root is host-owned; navigation keys belong to the canonical render.
  function renderNestedReceiver(plan) {
    return estreeToBabel(renderNestedExtractionReceiver(plan, { embed: node => hostSlot(t.cloneNode(node)) }));
  }

  // Resolve navigation as a source root and keys, then bind the shared render to Babel.
  function resolveNestedReceiver(path, options) {
    const plan = resolveNestedReceiverPlan(path, options);
    return plan && renderNestedReceiver(plan);
  }

  // a discarded-init effect replayed as a clone: a kept chain-assignment among them stores the
  // VALUE canon exactly like its in-place twin (the original was skip-seeded before its own
  // root visit could collapse it, and the clone's insertion traversal re-derives nothing) -
  // without this the replay froze a raw proxy nav into what the assignment stores
  function cloneReplayedEffect(node, path) {
    const claims = [];
    t.traverseFast(node, item => {
      if (item.type === 'ObjectProperty') claims.push(skippedNodes.has(item));
    });
    const clone = t.cloneNode(node, true);
    let index = 0;
    // A mirror inside the replay already serves its pattern. Cloning loses node
    // identity, so carry its property ownership while keeping keys/defaults live.
    t.traverseFast(clone, item => {
      if (item.type === 'ObjectProperty' && claims[index++]) skippedNodes.add(item);
    });
    return collapseLiftedStore(clone, path, node);
  }

  // ... and a store LIFTED out of an init keeps the same obligation: the node leaves the slot the
  // visitor was going to reach, so a residual dropped behind it takes the last reader with it and
  // the proxy nav freezes raw (`kw = (eff(), globalThis)` published the realm's own spelling, which
  // an engine without `globalThis` cannot even read)
  function collapseLiftedStore(node, path, sourceNode = node) {
    const tail = peelNestedSequenceExpressions(node).tail ?? node;
    if (tail.type !== 'AssignmentExpression') return node;
    // The binding path points into the pattern, while consumption is a fact about the original
    // RHS store. Recover that live path before the lift detaches it; a clone keeps the same source.
    const sourceTail = peelNestedSequenceExpressions(sourceNode).tail ?? sourceNode;
    const host = path.findParent(p => p.isVariableDeclarator() || p.isAssignmentExpression()) ?? path;
    const sourcePath = freshPathOfNode(host, sourceTail);
    collapseKeptNavValueNode?.(tail, sourcePath?.get('right') ?? path, { immediate: true });
    // ... and the proxy root of what it STORES is re-derived here too: the kept-nav collapse reads a
    // nav, and a stored bare global (`(eff(), globalThis)`) is a root no visitor reaches again once
    // the residual that held it drops - it would publish the realm's own spelling, which an engine
    // without that global cannot even read
    collapseRetainedProxyReceiver(synthSwap, tail, 'right', aliasCtxFromPath(path));
    const stored = peelNestedSequenceExpressions(tail.right).tail;
    // a SHADOWED global is the user's own value and keeps whatever spelling it has
    const storedPure = stored?.type === 'Identifier' && path?.scope
      && !adapter.getBinding({ scope: path.scope, name: stored.name, path })
      ? resolveGlobalPure(stored.name) : null;
    if (storedPure) {
      landInSequenceTail(tail, 'right', t.cloneNode(injectPureImport(storedPure.entry, storedPure.hintName)), { overTailLayers: true });
    }
    return node;
  }
  // original body index of each declaration, before insertBefore shifts it, with the body it indexes
  const originalDeclKeys = new WeakMap();
  // records a host's statement key and the body it indexes, once, ahead of its first extraction
  function recordOriginalDeclKey(hostPath) {
    if (originalDeclKeys.has(hostPath.node)) return;
    const stmt = findStatementParent(hostPath);
    originalDeclKeys.set(hostPath.node, { key: stmt.key, body: stmt.container });
  }
  // flat-family multi-declarator declarations touched by per-prop emission: split into one
  // statement per declarator AFTER the traversal completes (the unplugin canon - its
  // byStatement render emits per-slot statements; splitting mid-traversal would orphan
  // queued sibling-prop visits). a TRAILING sibling declarator (the SE-key / multi-instance
  // TDZ-safe shape: the polyfill references the receiver bound by its predecessor) stays in
  // the SAME statement as that predecessor - the drain groups it instead of splitting
  const flatTouchedMultiDecls = new Set();
  // the last statement inserted AFTER a residual, so the next one lands behind it in source order
  const afterResidualAnchors = new Map();
  // the refs an object slot memo WRITES in its slot: the residual performs that write, so an
  // extraction reading the ref lands after it, like one reading past an effectful array neighbour
  const inSlotMemoRefs = new WeakSet();
  // the refs the slot memos declared: a surface nav spelled off one (`_ref.Array.prototype`) is a pure
  // read of a local binding, re-readable for free - by a later leaf of the same slot as well. each maps
  // to whether the ref holds the NAMESPACE itself: the plan memoizes a slot a leaf navigates on from
  // only where that nav is a built-in surface, and a later leaf then reads the surface off the ref
  const slotMemoRefNames = new Map();
  // the aliases this leg minted for a global (`_globalThis`): the re-read question's per-leg lookup
  function isOwnPureAlias(name) {
    return !!injector?.getBindingInfo?.(name);
  }
  // ... and every name this leg minted for the namespace, the slot memos holding it included: the
  // nested nav dispatch walks the tree this leg rewrote, where a later leaf of a memoized slot meets
  // the memo in the place the source spelled the namespace
  function isOwnNamespaceRef(name) {
    return isOwnPureAlias(name) || slotMemoRefNames.get(name) === true;
  }
  // is this node a member chain rooted at one of those refs?
  function navOffSlotRef(node) {
    let cur = node;
    while (cur?.type === 'MemberExpression' && !cur.computed) cur = cur.object;
    return cur?.type === 'Identifier' && cur !== node && slotMemoRefNames.has(cur.name);
  }
  // the HOISTED memo of an element / slot, planted where the sibling-declarator canon puts it: ahead
  // of the whole declaration when nothing of the source precedes the host (the declaration stays one
  // statement - residual, extraction, trailing siblings), and behind the leading siblings otherwise,
  // where their own inits run first - the split at that slot is the one this host takes
  // ... that join is the SURVIVING residual's: a level the claims consume whole leaves nothing to
  // join, and its extractions take a statement each beside the siblings, the whole-consume canon.
  // whether the residual survives is known once every claim rendered and the dead residuals left, so
  // the host is handed to the post-traverse split, which reads the pattern it finds there
  function plantSlotMemo({ declarationPath, declaratorPath, ref, value }) {
    // the memo runs the slot's read now: a plan harvested before it must not replay it
    synthReceiverOwnedSe.add(value);
    if (firstSourceDeclaratorHost(declarationPath, declaratorPath.node)) {
      const statement = declarationPath.parentPath?.isExportNamedDeclaration() ? declarationPath.parentPath : declarationPath;
      const list = statement.parentPath;
      const slotJoin = isBodylessStatementSlot(list?.node, statement.node)
        || (list?.isBlockStatement() && !list.node.loc && isBodylessStatementSlot(list.parentPath?.node, list.node));
      const memo = t.variableDeclaration(slotJoin ? declarationPath.node.kind : 'const', [t.variableDeclarator(ref, value)]);
      // the init's own sequence prefix runs before the literal holding the memoized slot
      liftSurvivingResidualPrefix(t, declaratorPath.node, 'init', statement, adapter);
      statement.insertBefore(memo);
    } else plantReceiverMemo({ host: declaratorPath, declarationPath, ref, value });
    noteSlotMemoHost(declarationPath, declaratorPath.node);
  }
  // Receiver captures keep their residual, extractions and trailing siblings joined while the
  // captured declarator still binds. A separately planted slot memo alone stands apart.
  const slotMemoHosts = new WeakMap();
  function noteSlotMemoHost(declarationPath, declaratorNode) {
    if (isForInitDeclaration(declarationPath.parentPath?.node, declarationPath.node)) return;
    flatTouchedMultiDecls.add(declarationPath);
    slotMemoHosts.set(declarationPath.node, declaratorNode);
  }

  // the write each in-slot memo planted, by the assignment node it left in the slot: a second leaf
  // off the same slot meets that write as its receiver and reads the one ref, never a second one
  const slotMemoRefs = new WeakMap();
  function writeSlotMemo({ owner, key, node, scope, typeOfReceiver }) {
    let ref = slotMemoRefs.get(node);
    if (!ref) {
      ref = injector.generateDeclaredRef(scope);
      slotMemoRefNames.set(ref.name, false);
      owner[key] = t.assignmentExpression('=', t.cloneNode(ref), node);
      slotMemoRefs.set(owner[key], ref);
    }
    const written = t.cloneNode(ref);
    if (typeOfReceiver) resolvedType.set(written, typeOfReceiver);
    return written;
  }

  const attachToPrevDeclarator = new WeakSet();
  // per-declarator anchor for successive SE-key trailing inserts (keeps their source order).
  // WeakMap: never drained, so a strong map would pin declarator nodes for the plugin's lifetime
  const seKeyTrailingAnchors = new WeakMap();
  // receiver-memo declarators planted at their source slot: the post-traverse split renders
  // them as standalone `const` statements WITHOUT an export wrap (the memo is an internal
  // temp, and `const` regardless of host kind - the canon both emitters emit)
  const memoDeclarators = new WeakSet();
  // `let { pattern } = _ref;` declarations synthesized by a RELOCATION - the catch param's and the
  // loop head's alike: their default-guard test refs fold into the SAME `let` (`let _ref2, it = ...`)
  // instead of a hoisted `var _ref2;` - the relocation canon shape both emitters emit
  const catchBornDeclarations = new WeakSet();
  // per-function (body-extract) and per-host (AssignmentExpression cascade) emission bookkeeping:
  // each chains `insertAfter` on the previous inserted node to preserve source order (a bare
  // anchor.insertAfter every visit stacks subsequent inserts in REVERSE) and shares one
  // `var _unused, _unused2;`. matches unplugin's single-pass shape for byte-identical ordering
  const bodyExtractLastInsert = new WeakMap();
  // per-statement nested-instance overwrite tail: chains each overwrite off the previous one so a
  // multi-element pattern emits them in SOURCE order (last element wins, as native destructuring).
  // a discarded sequence element keys the sequence its first overwrite opened instead of a statement
  const nestedOverwriteLastInsert = new WeakMap();
  // declarators whose init memoized WHOLE for a surviving residual: their extractions lead the residual
  const wholeInitMemoized = new WeakSet();
  // the residual a declaration lost to the dead-husk prune: the split still groups around it as its host
  const prunedResidualOf = new WeakMap();
  // ... and the statement list each stands in, with its memo declarator: a residual the claims
  // empty demotes the memo, wherever the host declaration has moved to by then
  const wholeInitMemoHosts = new Map();
  // declarators whose claims RE-SPELL the receiver themselves: a sentinel left in their residual
  // would read a surface the extraction already reads, so their consumed leaves leave
  const surfaceRespelledHosts = new WeakSet();
  const nestedOverwriteUnusedVar = new WeakMap();
  // the FIRST artifact each host emitted, by host node. the whole-init memo has to precede them:
  // natively the init evaluates before the pattern binds anything, so a static extracted ahead of
  // the memoizing prop must not be hoisted above the init's own effects - an effect that reads the
  // binding sees TDZ in the source and would see it initialized here
  const hostFirstInsert = new WeakMap();
  // ... and the last extraction a host took BEHIND it, which the next one follows in source order
  const hostLastAfterInsert = new WeakMap();
  function recordHostInsert(hostNode, inserted) {
    if (hostNode && inserted && !hostFirstInsert.has(hostNode)) hostFirstInsert.set(hostNode, inserted);
  }

  // --- Owned comments ---
  // a destructuring host statement -> its leading comments, the run of them it owns
  // (`ownedLeadingComments`), the list it stands in, what it binds and the statement above it, taken
  // as the traversal enters the host, ahead of every route that moves the comments. a statement with
  // no comment of its own has none to place
  const ownedCommentHosts = new Map();
  function noteOwnedComments(hostPath) {
    if (!isDestructurePattern(hostPath.node.id ?? hostPath.node.left)) return;
    // the statement the host is: a declaration, an export of one, or the one an assignment expresses
    let statement = hostPath.isVariableDeclarator() ? hostPath.parentPath : peelToExpressionStatement(hostPath)?.exprStmt;
    if (statement?.parentPath?.isExportNamedDeclaration()) statement = statement.parentPath;
    const { node, container: list } = statement ?? {};
    if (!Array.isArray(list) || !node || ownedCommentHosts.has(node)
      || (!node.leadingComments?.length && !node.trailingComments?.length)) return;
    const leading = [...node.leadingComments ?? []];
    const owned = ownedLeadingComments({
      comments: leading,
      statementLine: node.loc?.start?.line,
      codeLine: list[statement.key - 1]?.loc?.end?.line ?? 0,
    });
    // a destructuring declaration or assignment statement: the hosts a rewrite lifts effects out of
    const declaration = node.type === 'ExportNamedDeclaration' ? node.declaration : node;
    const assignment = node.type === 'ExpressionStatement' ? unwrapRuntimeExpr(node.expression) : null;
    const targets = declaration?.type === 'VariableDeclaration' ? declaration.declarations.map(declarator => declarator.id)
      : assignment?.type === 'AssignmentExpression' ? [assignment.left] : [];
    if (targets.some(isDestructurePattern)) {
      ownedCommentHosts.set(node, { list, leading, owned, bindingTargets: targets, before: list[statement.key - 1] ?? null });
    }
  }

  // an effect a rewrite lifted out of a host's initializers: an expression statement that writes none
  // of the host's targets - neither a pattern nor a node spelled inside one of them
  function isLiftedEffect(statement, bindingTargets) {
    if (statement?.type !== 'ExpressionStatement') return false;
    const expression = unwrapRuntimeExpr(statement.expression);
    if (expression?.type !== 'AssignmentExpression') return true;
    const target = unwrapRuntimeExpr(expression.left);
    return !isDestructurePattern(target)
      && bindingTargets.every(binding => !(target?.start >= binding.start && target.end <= binding.end));
  }

  // the index of the statement `comments` print right above, or null where none prints or they part:
  // Babel prints a comment where it first meets it, in a statement's leading run or the trailing run
  // of the one before
  function printedAbove(list, comments) {
    let above = null;
    for (const comment of comments) {
      const at = list.findIndex(statement => statement.leadingComments?.includes(comment)
        || statement.trailingComments?.includes(comment));
      if (at === -1) return null;
      const index = list[at].leadingComments?.includes(comment) ? at : at + 1;
      if (above !== null && above !== index) return -1;
      above = index;
    }
    return above;
  }

  // lead `list[at]` with `comments`, taken off every other statement. a copy the statement keeps of a
  // comment a statement above it prints goes too: Babel stops a leading run at the first comment it
  // already printed, which would cut the run short of its line break
  function leadStatement(list, at, comments) {
    function kept(run) {
      return run.filter(comment => !comments.includes(comment));
    }
    for (const statement of list) {
      if (statement.leadingComments) statement.leadingComments = kept(statement.leadingComments);
      if (statement.trailingComments) statement.trailingComments = kept(statement.trailingComments);
    }
    const above = new Set(list.slice(0, at)
      .flatMap(statement => [...statement.leadingComments ?? [], ...statement.trailingComments ?? []]));
    list[at].leadingComments = [...comments, ...(list[at].leadingComments ?? []).filter(comment => !above.has(comment))];
  }

  // the comments a rewritten host owns lead the first statement of its rewrite that is not an effect
  // lifted out of its initializers: those effects run ahead of all it binds, so they print above the
  // annotation, which keeps leading the declaration; the comments above the owned run lead the whole
  // rewrite, where the author wrote them. the routes move the comments with the node taking the
  // host's place, wherever that lands in the rewrite, and Babel also hangs an own-line comment on the
  // statement above as a trailing one, which prints ahead of all inserted in between. the rewrite
  // runs from the statement after the one that stood above the host to the last one spelling its
  // source, ahead of the first spelling what follows it; a ref declaration - an initless `var` a
  // scope push plants and the import header gathers - belongs to none. the comments in question
  // stay within the rewrite and the two statements around it, so each host reads only that region
  function rehomeOwnedComments() {
    // a list's statement indexes, taken once: moving comments leaves every statement where it stands
    const listIndexes = new Map();
    for (const [node, { list, leading, owned, bindingTargets, before }] of ownedCommentHosts) {
      let indexes = listIndexes.get(list);
      if (!indexes) listIndexes.set(list, indexes = new Map(list.map((statement, index) => [statement, index])));
      const start = before ? (indexes.get(before) ?? -1) + 1 : 0;
      if (before && !start) continue;
      let last = -1;
      for (let index = start; index < list.length; index++) {
        const at = firstSpelledOffset(list[index]);
        if (at !== null && at >= node.end) break;
        if (at !== null && at >= node.start) last = index;
      }
      if (last === -1) continue;
      const from = Math.max(start - 1, 0);
      const region = list.slice(from, last + 2);
      const first = start - from;
      const end = last - from;
      let heir = first;
      while (heir <= end && (isInitlessVarDecl(region[heir]) || isLiftedEffect(region[heir], bindingTargets))) heir++;
      if (heir > end) heir = first;
      // a comment a route dropped stays dropped
      const ownedAt = owned.length ? printedAbove(region, owned) : null;
      if (ownedAt !== null && ownedAt !== heir) leadStatement(region, heir, owned);
      const headers = leading.slice(0, leading.length - owned.length);
      const headersAt = headers.length ? printedAbove(region, headers) : null;
      let opening = first;
      while (opening < heir && isInitlessVarDecl(region[opening])) opening++;
      if (headersAt !== null && headersAt !== opening) leadStatement(region, opening, headers);
      // ... and the statement after the rewrite keeps what IT owns, which Babel also hangs on the host as
      // trailing comments, printed ahead of the statements the rewrite placed behind the host
      const next = region[end + 1];
      const nextOwned = next?.leadingComments?.length ? ownedLeadingComments({
        comments: next.leadingComments,
        statementLine: next.loc?.start?.line,
        codeLine: node.loc?.end?.line ?? 0,
      }) : [];
      const nextAt = nextOwned.length ? printedAbove(region, nextOwned) : null;
      if (nextAt !== null && nextAt !== end + 1) leadStatement(region, end + 1, nextOwned);
    }
    ownedCommentHosts.clear();
  }
  // extraction node -> the SOURCE offset of the claim that produced it, and the loop heads
  // holding such declarators. a head is written by two channels at different times (the flatten
  // renders every static at the first prop's dispatch, the per-prop route each instance at its
  // own), so the list they leave is in emission order; the source order is this offset's
  const extractionSourceAt = new WeakMap();
  const extractionHostOf = new WeakMap();
  const initializerSlots = new WeakMap();
  const extractionPropOf = new WeakMap();
  const forInitOrderHosts = new Set();

  function noteExtractionSource(declaratorNode, propNode, declarationPath, host = null) {
    if (typeof propNode?.start !== 'number' || !declaratorNode) return;
    extractionSourceAt.set(declaratorNode, propNode.start);
    if (host) extractionHostOf.set(declaratorNode, host);
    if (isForInitDeclaration(declarationPath?.parentPath?.node, declarationPath?.node)) {
      forInitOrderHosts.add(declarationPath);
    }
  }

  // Reconcile incremental emissions within EACH source initializer's existing slots.
  // Unrelated declarators and native captures keep their positions. Initializer products
  // declare their role when rendered; cleanup never discovers a store in their generated AST.
  function orderForInitExtractions() {
    for (const declaration of forInitOrderHosts) {
      const decls = declaration.node?.declarations;
      if (!Array.isArray(decls) || decls.length < 2) continue;
      // a declarator still BINDING a pattern stays where it stands: its own keys may carry effects
      // the extractions must not overtake (`{ [(e1(), 'findLastIndex')]: _unused } = recv`)
      if (decls.some(item => !extractionSourceAt.has(item) && item.id?.type !== 'Identifier')) continue;
      const groups = new Map();
      for (const [index, item] of decls.entries()) {
        const host = extractionHostOf.get(item) ?? initializerSlots.get(item);
        if (!host) continue;
        if (!groups.has(host)) groups.set(host, { positions: [], reads: [], initializers: [] });
        const group = groups.get(host);
        group.positions.push(index);
        if (initializerSlots.has(item)) group.initializers.push({ item });
        else group.reads.push({ item, sourceAt: extractionSourceAt.get(item) });
      }
      for (const { positions, reads, initializers } of groups.values()) {
        const ordered = orderDestructureParts({ before: reads, after: [], initializers }, []).map(part => part.item);
        for (const [index, item] of ordered.entries()) decls[positions[index]] = item;
      }
    }
    forInitOrderHosts.clear();
  }

  // ... and the LAST, for the channels that emit into one host: `insertBefore` on the host takes
  // the host's own slot every time, so a second channel's declarator lands AHEAD of the first's -
  // reversing the order the props dispatched in. each insert anchors on the previous one instead
  const hostLastInsert = new WeakMap();
  // ... and the declarators a host took BEHIND it because its init ran code: a memo planted later
  // runs that code instead, and pulls them back ahead of the host (`plantReceiverMemo`)
  const hostTrailingDeclarators = new WeakMap();
  // `after`: the first insert lands behind the host instead - a residual whose init runs code first
  function insertHostDeclarator(host, node, { after = false } = {}) {
    const previous = hostLastInsert.get(host.node);
    const last = previous?.parentPath === host.parentPath
      && (after ? previous.key > host.key : previous.key < host.key) ? previous : null;
    const inserted = last?.node && !last.removed ? last.insertAfter(node) : after ? host.insertAfter(node) : host.insertBefore(node);
    hostLastInsert.set(host.node, inserted[0]);
    if (!after) recordHostInsert(host.node, inserted[0]);
    else hostTrailingDeclarators.set(host.node, [...hostTrailingDeclarators.get(host.node) ?? [], ...inserted]);
    return inserted;
  }
  // declarator node -> its binding count, snapshotted on FIRST access (before a sibling prop's emission
  // mutates the pattern - a static-flatten sibling removes its own prop). keyed so `soleBindingInDeclaration`
  // is order-independent and matches unplugin (which never mutates the AST, so it always sees the original)
  const declOriginalBindingCount = new WeakMap();
  // its sibling for the OTHER question the same mutation makes unanswerable. the count above is of
  // BINDINGS, recursively through nested patterns, keyed by declarator; the receiver plan instead
  // asks how many PROPS this one pattern has, and the two part company on a nested pattern
  // (`{ a: { b, c } }` binds two through one prop), so neither can serve the other
  const originalPatternSize = new WeakMap();
  function originalBindingCount(prop) {
    const declarator = prop.findParent(p => p.isVariableDeclarator());
    if (!declarator) return 0;
    let count = declOriginalBindingCount.get(declarator.node);
    if (count === undefined) {
      count = patternBindingCount(declarator.node.id);
      declOriginalBindingCount.set(declarator.node, count);
    }
    return count;
  }
  // kept writes a synth receiver render already carries - the discard replay skips them
  const synthReceiverOwnedSe = new WeakSet();
  // the sentinels the per-prop instance route kept in a residual it leaves standing
  const residualKeptSentinels = new WeakSet();
  // The probe owned by each extracted value, with its source effects and writes. Classification
  // and residual replay consume these facts directly, without inspecting the emitted sequence.
  const patternProbes = new WeakMap();
  const patternSources = new WeakMap();
  // structural synth-eligibility of an ObjectPattern, judged on the shape it had when the FIRST of
  // its props reached the dispatch - later props see a spliced-down pattern
  const patternSynthEligibility = new WeakMap();
  function patternSizeOf(objectPattern) {
    const node = objectPattern?.node;
    if (!node?.properties) return null;
    if (!originalPatternSize.has(node)) originalPatternSize.set(node, node.properties.length);
    return originalPatternSize.get(node);
  }

  function patternSynthEligible(objectPattern, scope) {
    let verdict = patternSynthEligibility.get(objectPattern.node);
    if (verdict === undefined) {
      verdict = isSynthSimpleObjectPattern(objectPattern.node)
        && patternComputedKeysSynthSafe({ objectPatternNode: objectPattern.node, scope, adapter, path: objectPattern });
      patternSynthEligibility.set(objectPattern.node, verdict);
    }
    return verdict;
  }
  // `for` headers that hosted a destructure. the header is the one host with no statement slot,
  // so its init is RETAINED in place instead of being lifted, and the drain above - which is what
  // re-walks a lifted init - never sees it. recorded at dispatch so the drain visits exactly the
  // headers that were rewritten; scanning the program for them would charge every file for a
  // shape almost none contain
  const retainedForInitHosts = new Set();
  function noteRetainedForInitHost(prop) {
    const host = destructurePatternHostPath(prop);
    if (!host?.isVariableDeclarator?.()) return;
    const declaration = host.parentPath;
    const forStatement = declaration?.parentPath;
    if (forStatement?.isForStatement?.() && forStatement.node.init === declaration.node) {
      retainedForInitHosts.add(forStatement);
    }
  }
  function canTransformDestructuring(path) {
    const parent = path.parentPath?.parentPath;
    if (!sharedCanTransformDestructuring({
      parentType: parent?.node?.type,
      parentInit: parent?.node?.init,
    })) return false;
    // the canon walks past Paren / TS wrappers between the Assignment and its host: without that
    // peel `({from} = Array) as any;` parses as ExprStmt > TSAsExpression > Assignment and the
    // rewrite silently bails.
    // what it answers is whether ANYTHING reads the value: a statement position and a discarded
    // non-tail sequence element both say no, and where the rewrite lands is this emitter's own
    // question (`emitDiscardedSeqElementDestructure` writes into the element slot). the sequence a
    // STATEMENT hosts never arrives here at all - the minifier-shape pre-pass has already split it
    return !parent?.isAssignmentExpression() || assignmentValueDiscarded(parent);
  }

  // anchor a body-extract decl inside `fnPath.body`. first call lands after the directive
  // prologue (or at body[0] when no directives); subsequent calls chain off the previous
  // insert so multi-polyfilled-param functions emit declarations in SOURCE order rather
  // than the REVERSE order a naive directive-anchor reuse would produce. returns the
  // inserted path so callers can chain the next insertion off it
  function insertBodyExtractDecl(fnPath, newDecl) {
    const prevInsert = bodyExtractLastInsert.get(fnPath.node);
    if (prevInsert) return prevInsert.insertAfter(newDecl)[0];
    const bodyPath = fnPath.get('body');
    // inline-injected directives the parser didn't lift into `node.directives[]` still hold the
    // body head: an insert above them demotes them to regular statements (silent strict-mode loss)
    const directiveCount = prologueEndIndex(bodyPath.node.body);
    if (directiveCount === 0) return bodyPath.unshiftContainer('body', newDecl)[0];
    return bodyPath.get('body')[directiveCount - 1].insertAfter(newDecl)[0];
  }

  // the host obligations the shared synth plan's render takes from THIS binding - node builders,
  // the pure-import mint, the skip seed, and the two probe renders. one object: the plan is one
  // render, and a second spelling of its deps is a second place to keep in step
  const synthPlanDeps = {
    t,
    resolvePure,
    resolveGlobalPolyfill: resolveGlobalPure,
    injectPureImport,
    skippedNodes,
    adapter,
    injector,
    destructureProbeNode,
    probeKeyReadNode,
    isDisabled,
    mirroredHosts: new WeakSet(),
    generateRef,
  };

  function captureParameterInstance(prop) {
    const plan = planParameterInstanceExtraction({
      propPath: prop,
      adapter,
      resolvePure,
      isDisabledProp: isDisabled,
      parameterCallSites,
      isClaimedProp: path => ownEmittedPatternClaim(path, ownOutputTests(injector), adapter),
    });
    if (!plan) return false;
    for (const property of plan.claimedProperties) skippedNodes.add(property);
    for (const leaf of plan.bindingProperties) resolvePropertyObjectType(leaf);
    const receiver = generateLocalRef(prop.scope);
    const rendered = renderParameterInstanceCapture(plan, {
      injectImport: (entry, hint) => injectPureImport(entry, hint).name,
      receiverName: receiver.name,
      unusedName: plan.paddingRequired ? generateUnusedId().name : null,
      embed: hostSlot,
    });
    for (const { path, node } of rendered.keys) path.replaceWith(estreeToBabel(node));
    const writes = releaseMovedBindings(plan.rootPath, Object.keys(t.getBindingIdentifiers(plan.pattern)));
    plan.rootPath.replaceWith(estreeToBabel(rendered.head));
    if (rendered.padding) plan.fnPath.pushContainer('params', [estreeToBabel(rendered.padding)]);
    // A default parameter has its own initializer scope; its binding belongs to the function.
    for (const param of plan.fnPath.get('params')) plan.fnPath.scope.registerBinding('param', param);
    const declaration = estreeToBabel(rendered.declaration);
    const body = plan.fnPath.get('body');
    let inserted;
    if (body.isBlockStatement()) inserted = insertBodyExtractDecl(plan.fnPath, declaration);
    else {
      body.replaceWith(t.blockStatement([declaration, t.returnStatement(body.node)]));
      plan.fnPath.node.expression = false;
      [inserted] = plan.fnPath.get('body').get('body');
    }
    rebindMovedBindings(inserted.get('declarations'), 'let', writes);
    revisitNext([inserted]);
    return true;
  }

  // Route parameter and nested receiver claims through caller mirrors, then host/default synths.
  // Instance claims need a proven receiver. A parameter may use a proven body extraction;
  // otherwise it stays native, and so does a claim of another host no synth takes.
  function handleParameterDestructure({ prop, kind, entry, hintName, meta = null }) {
    if (applyParameterClaimMirror(prop, meta, kind, patternMirrorBinding)) return;
    if (kind === 'instance') {
      // an instance method destructured off a typed param DEFAULT (`function f({ at } = Array.prototype)`)
      // synths the default itself - caller-correct (the synth only evaluates when the arg is omitted; a
      // passed value destructures natively). the shared gate bounds the receiver (see its docstring);
      // anything it rejects stays native - there is no receiver-less instance fallback
      if (!tryRegisterParamDefaultInstanceSynth({ prop, entry, hintName })
        && !tryRegisterIifeArgInstanceSynth({ prop, entry, hintName })) {
        tryRegisterHopInstanceSynth({ prop, entry, hintName });
      }
      return;
    }
    // ... and a MEMBER target the extraction canon admits replays exactly the same way: the literal carries
    // the ponyfill and the pattern writes it into the author's own slot. an EFFECT-bearing computed
    // key over one is the exception: the literal replays the key's SLOT while the residual keeps the
    // effect, a split the other leg has no route for on a member target, so both stay raw there
    if (!staticSlotTakesPonyfill(prop.node, { scope: prop.scope, adapter, path: prop })) return;
    const objectPattern = prop.parentPath;
    // synth-swap fits every key the synth literal can REPLAY: a plain `{ of }`, a bare-Identifier
    // computed key `{ [k]: of }` (mirrored as `{ [k]: _polyfill }`), and a computed key that folds
    // to a static string - ask the RENDERER's own predicate rather than restating it, so this gate
    // can never drift narrower than what the literal is able to spell. `isSynthSimpleObjectPattern`
    // gates the whole pattern (a key with no static slot, a computed key that reads a SIBLING
    // binding) - never a key the pattern REPEATS, which is one slot the literal spells once
    const synthKey = isReplayableSynthKey(prop.node);
    // the pattern SHRINKS as siblings emit (a body-extract splices its prop out), so asking the
    // structural gate again on a later prop would judge a different shape than the first one
    // saw. decide once per pattern
    const targetPath = synthKey && patternSynthEligible(objectPattern, prop.scope)
      ? synthSwap.findTargetPath(objectPattern?.parentPath, objectPattern) : null;
    // an INNER default (`{ k: { from } = Array }`, `[{ from } = Array]`) names only the arm the outer
    // slot leaves open. where the host spells the live receiver too - the iterated elements of a
    // head, the argument of an IIFE, a literal init - the shared plan mirrors both, so it answers
    // first; the swap of the default alone is what a host with no provable receiver falls back to
    const innerDefault = !!targetPath && objectPattern.parentPath?.isAssignmentPattern()
      && (objectPattern.parentPath.parentPath?.isArrayPattern() || objectPattern.parentPath.parentPath?.isObjectProperty());
    if (innerDefault && renderNestedParamSynth({ prop, meta, fallbackOnBail: true, deps: synthPlanDeps })) return;
    if (!targetPath) {
      // a NESTED / array-wrapped parameter default replaces the DEFAULT itself with a
      // synthesized literal - fully caller-correct (see buildNestedParamSynthPlan)
      if (renderNestedParamSynth({ prop, meta, deps: synthPlanDeps })) return;
      // no deferral to the nested mirror here: `renderNestedParamSynth` returns true whenever the
      // mirror rendered, was already planned, or deliberately bailed - a false means the plan never
      // resolved a host, so the mirror will not run for this pattern at all. deferring then dropped
      // the flat sibling's polyfill to a native read
      // the receiver stays as the param DEFAULT (`{...} = R`, evaluated when the arg is
      // undefined), so collapse a proxy-global member chain in it before the body extraction runs
      const paramDefault = objectPattern.parentPath;
      if (paramDefault?.isAssignmentPattern()) {
        collapseRetainedProxyReceiver(synthSwap, paramDefault.node, 'right', aliasCtxFromPath(paramDefault));
      }
      // An open caller set cannot justify replacing a caller-supplied value.
      const fallback = parameterDefaultStaticFallback(prop, meta, () => injectPureImport(entry, hintName).name);
      if (fallback) {
        prop.get('value').replaceWith(t.assignmentPattern(prop.node.value, estreeToBabel(fallback)));
        return;
      }
      if (paramsHaveInvisibleCallers(prop, { paramNeverOverridden: paramDefaultNeverOverridden })) return;
      // a side-effecting computed key (`{ [(eff(), 'from')]: from }`) must NOT body-extract: that
      // removes the key text and drops the prefix effects.
      if (!computedKeyHasSideEffects(prop.node, aliasCtxFromPath(prop))) tryBodyExtractFromParamDestructure(prop, entry, hintName);
      return;
    }
    // defer injectPureImport until programExit emits the synth. if a sibling plugin
    // mutates targetPath before then, the swap is skipped and no dead import is left.
    // the shared classifier flags SE-bearing receivers (call branches AND buried-SE member
    // spines) for the rescue emission - the literal alone would drop the effect
    const sePolicy = classifyCallBranchForSynth({
      inner: targetPath.node,
      scope: targetPath.scope,
      adapter,
      path: targetPath,
    });
    synthSwap.registerPolyfill({
      targetPath,
      objectPatternPath: objectPattern,
      key: synthPropDedupKey(prop.node, { scope: prop.scope, path: prop, adapter }),
      entry,
      hintName,
      callBranch: sePolicy.callBranch,
      rescueSe: sePolicy.rescueSe,
    });
  }

  // Ask the shared mirror obligation before binding-only routes reject a pattern-valued
  // static. Its receiver may belong to a declaration, an assignment or a for-x head.
  const patternMirrorBinding = {
    captureInstance: captureParameterInstance,
    isClaimedProperty: path => skippedNodes.has(path.node),
    isProcessedPattern: path => patternAlreadyProcessed(path, injector, adapter),
    resolvePure,
    parameterCallSites,
    renderMirror: (prop, meta, options) => renderNestedParamSynth({ prop, meta, deps: synthPlanDeps, ...options }),
    primeReceiverTypes: primeDestructureReceiverTypes,
    renderArrayFlatten: renderArrayFlattenPlan,
  };
  function tryPatternMirror({ prop, meta }) {
    return applyPatternClaimMirror(prop, meta, patternMirrorBinding);
  }

  // ctor-alias registration off a kind-global destructure property: a binding-less name (writing
  // the global itself) registers trusted, an assignment host runs the checked write registration
  // (the ASSIGNMENT path itself - the placement walk judges every edge up to the statement, so a
  // conditional expression container refuses flow-trust), a declaration host runs the decl gate
  function registerCtorAliasFromProperty(prop, hintName) {
    const aliasLocal = patternBindingName(prop.node.value);
    if (!aliasLocal) return;
    const aliasHost = prop.parentPath?.parentPath;
    const aliasBinding = adapter.getBinding({ scope: prop.scope, name: aliasLocal });
    if (!aliasBinding?.node) registerBindinglessCtorAlias({ injector, adapter, localName: aliasLocal, hint: hintName });
    else if (aliasHost?.isAssignmentExpression()) {
      maybeRegisterAssignmentAliasWrite({
        injector,
        adapter,
        binding: aliasBinding,
        localName: aliasLocal,
        hint: hintName,
        assignNode: aliasHost.node,
        stmtPath: aliasHost,
      });
    } else {
      registerDeclAliasIfSound({
        injector,
        adapter,
        kind: aliasHost?.parentPath?.node?.kind,
        localName: aliasLocal,
        hint: hintName,
        stmtPath: aliasHost?.parentPath,
        bindingNode: aliasBinding.node ?? null,
        binding: aliasBinding,
      });
    }
  }

  // register an instance param-default synth: the default expression becomes the synth target and
  // apply() renders `{ at: _atMaybeArray(<receiver>) }` in its place (buildSynthLiteral's instance
  // entry). BOTH a parameter's own default and an INNER one qualify - the mirror replaces that
  // default, so it fires exactly when the slot it defends is undefined, which is the condition under
  // which the source destructures the default itself, whatever host stands above it. the shared gate
  // bounds the receiver's shape / read count / global safety
  function tryRegisterParamDefaultInstanceSynth({ prop, entry, hintName }) {
    const objectPattern = prop.parentPath;
    const wrapper = objectPattern.parentPath;
    if (!wrapper?.isAssignmentPattern()) return false;
    // ... the default's operand that runs where the build decides it, a sequence's tail with the prefix
    // left where it runs (`decidedRunningOperandPath`)
    const rightPath = decidedRunningOperandPath(wrapper.get('right'), adapter);
    const plan = planDestructureInstanceSynth({
      path: prop,
      receiverPath: rightPath,
      pureResult: { entry, hintName },
      adapter,
      resolvePure,
      resolveNodeType,
      toHint,
    });
    if (!plan) return false;
    synthSwap.registerPolyfill({
      targetPath: rightPath,
      objectPatternPath: objectPattern,
      ...plan,
      instance: true,
    });
    return true;
  }

  // the IIFE twin of the param-default instance clause: the call is the parameter's ONLY call
  // site, so replacing the ARGUMENT with the synth literal is caller-correct the same way - the
  // argument's value is read once, inside the literal (`(({ at }) => ...)([1, 2])` ->
  // `(({ at }) => ...)({ at: _atMaybeArray([1, 2]) })`). the shared gate bounds the receiver's
  // shape (bare non-global Identifier / this / re-eval-inert literal / clean member chain);
  // anything it rejects stays native. a failed receiver typing keeps the generic dispatcher
  function tryRegisterIifeArgInstanceSynth({ prop, entry, hintName }) {
    const objectPattern = prop.parentPath;
    const wrapper = objectPattern.parentPath;
    if (wrapper?.isAssignmentPattern()) return false;
    // ... the argument's operand that runs where the build decides it, as the default's above
    const rawArgPath = synthSwap.detectIifeArgPath(wrapper, objectPattern);
    const argPath = rawArgPath && decidedRunningOperandPath(rawArgPath, adapter);
    const plan = planDestructureInstanceSynth({
      path: prop,
      receiverPath: argPath,
      pureResult: { entry, hintName },
      adapter,
      resolvePure,
      resolveNodeType,
      toHint,
    });
    if (!plan) return false;
    synthSwap.registerPolyfill({
      targetPath: argPath,
      objectPatternPath: objectPattern,
      ...plan,
      instance: true,
    });
    return true;
  }

  // an INSTANCE leaf under hops whose host pattern is a DEFAULT's left - a parameter's, a property's or
  // an element's (`({ w: { at: m } } = { w: [1, 2] })`, `{ A: { B: { at } } = { B: [1, 2] } }`) - or an
  // IIFE parameter: the slot the hops pair with is the receiver, and the mirror lands IN that slot -
  // the flat default's instance synth one level down, through the same registration
  function tryRegisterHopInstanceSynth({ prop, entry, hintName }) {
    const objectPattern = prop.parentPath;
    const climbed = patternHopKeysToHost(objectPattern, adapter);
    if (!climbed) return false;
    const { host } = climbed;
    const basePath = host.isAssignmentPattern() ? peelTransparentWrapperPath(host.get('right'))
      : synthSwap.detectIifeArgPath(host, climbed.hostPattern);
    const slotPath = basePath ? descendReceiverPathByKeys(basePath, climbed.hops, adapter) : null;
    const plan = planDestructureInstanceSynth({
      path: prop,
      receiverPath: slotPath,
      pureResult: { entry, hintName },
      adapter,
      resolvePure,
      resolveNodeType,
      toHint,
      isOwnPassBinding: ownOutputTests(injector).isOwnPassBinding,
    });
    if (!plan) return false;
    synthSwap.registerPolyfill({
      targetPath: slotPath,
      objectPatternPath: objectPattern,
      ...plan,
      instance: true,
    });
    return true;
  }

  // the INSTANCE mirror of the value a DEFAULT pairs with the leaf: the pattern's own default, or
  // one above the hops the leaf sits under, whose paired value is what the synth replaces
  function tryRegisterDefaultInstanceMirror({ prop, entry, hintName }) {
    return tryRegisterParamDefaultInstanceSynth({ prop, entry, hintName })
      || tryRegisterHopInstanceSynth({ prop, entry, hintName });
  }

  // body-extract fallback when synth-swap can't fire (computed-key sibling / non-Identifier
  // shape / rest sibling): walk up to the enclosing function-like, ensure block body,
  // prepend `let <local> = _polyfill;`. for rest siblings, replace the prop value with
  // `_unused` sentinel so the destructure still consumes the key and rest exclusion
  // survives; otherwise remove the prop entirely. preserves "polyfill always wins"
  // guarantee at the cost of caller-passed `{from: customFrom}` being ignored
  function tryBodyExtractFromParamDestructure(prop, entry, hintName) {
    const valueNode = propBindingIdentifier(prop.node.value);
    if (!valueNode) return false;
    // the qualification chain (caller-lossiness containment / foreign-binding redeclare /
    // block body / param-scope reads / var-redeclare) lives in the shared provider gate so
    // both emitters bail on exactly the same shapes
    const qualified = qualifiesForParamBodyExtract({ propPath: prop, localId: valueNode, adapter, resolvePure });
    if (!qualified) return false;
    const { fnPath } = qualified;
    const id = injectPureImport(entry, hintName);
    // register the local name -> entry path so receiver-narrowing through this binding
    // (`arr = from('x'); arr.at(-1)`) finds the polyfill's static return type. babel scope
    // tracker may keep the original ObjectProperty binding stale post-AST-mutation, so the
    // structural `staticPairFromDestructure` extractor can't re-derive (Constructor, method)
    // from the renamed `_unused` value - injector alias is the authoritative path
    injector.registerBodyExtractAlias(valueNode.name, entry, prop.scope.getBinding(valueNode.name));
    // `let` (not `const`): the original was a function parameter binding, which is
    // reassignable. swapping in `const` would silently reject downstream `from = newValue`
    // assignments in the body that were valid pre-rewrite.
    // skip past the directive prologue (`'use strict'` ExpressionStatements with
    // `.directive` set): unshifting at body[0] would land the var BEFORE the directive,
    // demoting the directive into a no-op statement and silently flipping the function
    // out of strict mode. babel parser typically lifts directives to `node.directives[]`
    // (separate slot), but inline-injected ExpressionStatements with `.directive` survive
    const [newDecl] = renderDestructureStatements([{ id: valueNode, init: id }], {
      kind: 'let',
      embed: node => hostSlot(t.cloneNode(node)),
    }).map(node => estreeToBabel(node));
    const bindings = releaseMovedBindings(prop, [valueNode.name]);
    const inserted = insertBodyExtractDecl(fnPath, newDecl);
    bodyExtractLastInsert.set(fnPath.node, inserted);
    rebindMovedBindings(inserted, 'let', bindings);
    skippedNodes.add(prop.node);
    if (prop.node.value) skippedNodes.add(prop.node.value);
    if (hasRestSiblingExcept(prop.parent.properties, prop.node)) {
      prop.get('value').replaceWith(generateUnusedId());
      prop.node.shorthand = false;
    } else {
      removePatternSlot(prop);
    }
    return true;
  }

  // the shared static-hop question, asked with this leg's entry resolver: the passthrough canon asks
  // it of a nav ending on such a key, so the twin reads the static's ponyfill and never the raw static
  function staticHopPure(ctorName, key) {
    return sharedStaticHopPure({ ctorName, key, resolvePure });
  }

  // the hop reads a twin's init holds: the source reads that slot where it wrote the level, behind the
  // props written ahead of it, so a memo of it stands at the host, never ahead of their extractions
  const twinHopInits = new WeakSet();

  // a nested pattern whose LEAF level keeps siblings is the flat shape written the long way:
  // `{ y: { at, other } } = box` reads exactly what `{ at, other } = box.y` reads. normalizing it
  // hands the claim to the ordinary memo channel, which reads the hop ONCE into a `_ref` both the
  // dispatch and the residual share - the shape this file already prints for the flat twin. a level
  // above the leaf that keeps SIBLINGS splits the hop out into a twin of its own beside the host
  // (`hopSplitPlan`); the host goes on binding those siblings off the root
  function normalizeNestedLeafSiblings(prop) {
    const plan = planNestedLeafTwin({ path: prop, sourceLeafCount: patternSizeOf(prop.parentPath) }, {
      adapter,
      resolvePure,
      resolveGlobalPolyfill: resolveGlobalPure,
      resolveStaticPolyfill: staticHopPure,
      isOwnAlias: isOwnPureAlias,
    });
    if (!plan) return false;
    const { declarator, leafPattern, split } = plan;
    const nav = renderNestedReceiver(plan.receiver);
    const init = plan.slotDefault ? buildInstanceDefaultGuard(t, {
      call: nav,
      defaultNode: t.cloneNode(plan.slotDefault),
      ref: generateRef(prop.scope, prop.node),
    }) : nav;
    const { twinInit, memoDeclaration } = twinInitNode({ prop, init, memo: plan.memo });
    if (plan.kind === 'assignment') {
      if (plan.prefix?.length) plan.host.declaration.insertBefore(renderDestructureStatements([], {
        prefix: plan.prefix,
        embed: node => hostSlot(t.cloneNode(node)),
      }).map(node => estreeToBabel(node)));
      declarator.get('right').replaceWith(twinInit);
      declarator.get('left').replaceWith(t.cloneNode(leafPattern.node));
      return true;
    }
    const { declaration } = plan.host;
    const { kind } = declaration.node;
    // every route below rewrites the host in place: it keeps its node but no longer spells the pattern
    // a claim ahead of this one planned, so each retires that plan, and the record that it rendered,
    // once its rewrite has landed
    const hostNode = declarator.node;
    const bindings = releaseMovedBindings(declarator, Object.keys(t.getBindingIdentifiers(declarator.node.id)));
    function rewritten() {
      forgetDestructurePlan(adapter, hostNode);
      flattenedDeclarators.delete(hostNode);
      return true;
    }
    if (split) {
      splitHopOutOfHost({ declarator, declaration, kind, split, leafPattern: leafPattern.node, twinInit, memoDeclaration, bindings });
    } else {
      if (memoDeclaration) {
        // Earlier captures and sibling reads must precede this default's receiver.
        // A loop head holds no statement slot, so there the memo joins its declarators unsplit.
        const forInit = isForInitDeclaration(declaration.parentPath?.node, declaration.node);
        if (declaration.node.declarations.length > 1 || forInit) {
          const [memo] = memoDeclaration.declarations;
          insertMemoDeclarator(declarator, memo.id, memo.init);
          if (!forInit) flatTouchedMultiDecls.add(declaration);
        } else declaration.insertBefore(memoDeclaration);
      }
      declarator.get('init').replaceWith(twinInit);
      twinHopInits.add(twinInit);
      declarator.get('id').replaceWith(t.cloneNode(leafPattern.node));
      rebindMovedBindings(declarator, kind, bindings);
    }
    return rewritten();
  }

  // Allocate the memo selected by the shared twin plan, and retain the source receiver's
  // type on the node Babel will re-detect. A plain navigation is memoized by the flat
  // channel itself; a fold or an earlier consumed read needs this explicit binding.
  function twinInitNode({ prop, init, memo: needsMemo }) {
    const type = resolvePropertyObjectType(prop);
    if (!needsMemo) {
      if (type) resolvedType.set(init, type);
      return { twinInit: init, memoDeclaration: null };
    }
    const memo = injector.generateLocalRef(prop.scope);
    const memoDeclaration = t.variableDeclaration('const', [t.variableDeclarator(t.cloneNode(memo), init)]);
    const memoSlot = t.cloneNode(memo);
    if (type) resolvedType.set(memoSlot, type);
    return { twinInit: memoSlot, memoDeclaration };
  }

  // the twin of a hop whose level keeps SIBLINGS (`hopSplitPlan`): the hop's prop leaves its level
  // and the leaf pattern binds off the twin's init in a declaration of its own - the pair (memo,
  // twin) ahead of the host where the hop led it, behind it otherwise. the host pattern is REPLACED
  // by a clone of what remains rather than edited in place: the traversal stands inside the hop, and
  // a removed prop would still be walked
  function splitHopOutOfHost({ declarator, declaration, kind, split, leafPattern, twinInit, memoDeclaration, bindings }) {
    t.traverseFast(split.hopProp, node => { skippedNodes.add(node); });
    pruneHopFromLevels(split, (pattern, at) => pattern.properties.splice(at, 1));
    const twin = t.variableDeclaration(kind, [t.variableDeclarator(t.cloneNode(leafPattern), twinInit)]);
    let inserted;
    if (split.placeBefore) {
      if (memoDeclaration) declaration.insertBefore(memoDeclaration);
      inserted = declaration.insertBefore(twin);
    } else {
      // the statics a flatten already extracted off THIS hop stand ahead of the host; the source reads the
      // hop behind the levels before it, so they move behind the host with the twin
      const moved = [];
      for (let prev = declaration.getPrevSibling(); prev.node?.type === 'VariableDeclaration'
        && prev.node.declarations.length === 1 && extractionPropOf.get(prev.node.declarations[0]) === split.hopProp;
        prev = prev.getPrevSibling()) moved.unshift(prev);
      const movedNodes = moved.map(item => item.node);
      for (const item of moved) item.remove();
      const { scope } = declaration;
      inserted = declaration.insertAfter([...movedNodes, ...memoDeclaration ? [memoDeclaration] : [], twin]);
      rebindLiveDeclarators(inserted, scope);
    }
    declarator.get('id').replaceWith(t.cloneNode(declarator.node.id));
    rebindMovedBindings([declarator, ...inserted], kind, bindings);
  }

  // A statement rewrite that reuses declarator nodes leaves each of them on a new path: babel keys
  // child paths by the parent PATH, so the path a binding recorded hangs off the replaced statement
  // and a later scope climb from it reaches a removed node. Every binding recorded on such a node
  // moves to the node's live path - found by the recorded node, not by name, since a record can
  // stay on a declarator an earlier extraction pruned the name from. A declarator the rewrite
  // rebuilt keeps its record: the alias and fold verdicts read it as the original declaration.
  // `statements`: the live statement paths - declarations, exports of them, blocks of them - as one
  // path or a list. `scope`: the scope of the statement the rewrite replaced, read before it (a path
  // made outside the traversal carries no reliable scope of its own); `var` records are looked up
  // in its function scope. The records of a scope are indexed by node once; a record registered
  // after that is found by the declarator's own names, so a rewrite costs its declarators, not
  // the scope's bindings.
  const declaratorRecords = new WeakMap();

  function declaratorRecordsOf(owner) {
    let index = declaratorRecords.get(owner);
    if (!index) {
      index = new Map();
      for (const binding of Object.values(owner.bindings)) {
        const node = binding.path?.node;
        if (node) pushMultimap(index, node, binding);
      }
      declaratorRecords.set(owner, index);
    }
    return index;
  }

  function rebindLiveDeclarators(statements, scope) {
    const livePaths = new Map();
    let hoisted = false;
    (function collect(list) {
      for (const statement of [list].flat()) {
        if (statement?.isBlockStatement()) collect(statement.get('body'));
        const declaration = statement?.isExportNamedDeclaration() ? statement.get('declaration') : statement;
        if (!declaration?.isVariableDeclaration()) continue;
        hoisted ||= declaration.node.kind === 'var';
        for (const declarator of declaration.get('declarations')) livePaths.set(declarator.node, declarator);
      }
    })(statements);
    if (!livePaths.size || !scope) return;
    const owners = new Set([scope]);
    if (hoisted) owners.add(scope.getFunctionParent() ?? scope.getProgramParent());
    for (const owner of owners) {
      const index = declaratorRecordsOf(owner);
      for (const [node, live] of livePaths) {
        const records = new Set(index.get(node));
        walkPatternIdentifiers(node.id, ({ name }) => {
          const binding = owner.getOwnBinding(name);
          if (binding?.path?.node === node) records.add(binding);
        });
        for (const binding of records) if (binding.path?.node === node) binding.path = live;
        index.set(node, [...records]);
      }
    }
  }

  // Unwrap an exported declaration into the plain declaration plus `export { names }`, before a route
  // puts private bindings into it. `names`: the source bindings of every declarator except the
  // private memos an earlier route inserted (`memoDeclarators`). The declarators move into a shallow
  // copy of the declaration and their bindings are rebound (`rebindLiveDeclarators`): a new parent
  // node gets new child paths on both Babel versions (7 caches them by parent node, 8 by parent path),
  // so the traversal still walking the export holds only orphaned paths and the requeue revisits the
  // whole declaration in source order - on a reused node Babel 7 re-parents the held paths and runs
  // the later siblings ahead of the requeued prop. The export list carries no source span - a caller
  // that needs one sets it. Returns the live declaration path, or null where nothing unwrapped: the
  // declaration is not exported, or its export stands where no list may replace it
  // (`hostsExportList`, a TS namespace body) - the caller then keeps the declaration exported.
  function unwrapExportedHost(declaration) {
    if (!declaration.parentPath?.isExportNamedDeclaration() || !hostsExportList(declaration.parentPath.parent)) return null;
    const names = [];
    for (const node of declaration.node.declarations) {
      if (!memoDeclarators.has(node)) walkPatternIdentifiers(node.id, id => names.push(id.name));
    }
    const { scope } = declaration;
    const [live] = declaration.parentPath.replaceWithMultiple([
      inheritSpan(t.cloneNode(declaration.node, false), declaration.node),
      t.exportNamedDeclaration(null, names.map(name => t.exportSpecifier(t.identifier(name), t.identifier(name)))),
    ]);
    rebindLiveDeclarators(live, scope);
    revisitNext([live]);
    return live;
  }

  // emit `<binding> = <polyfillId>;` ExpressionStatement; both nodes are cloned so
  // sibling re-emits don't share AST identity. used by every "extract polyfill as separate
  // statement" path (simple flatten / cascade / body-extract via varDecl variant)
  function buildPolyfillAssignmentStatement(valueNode, id, spanFrom) {
    const [statement] = renderDestructureStatements([{ id: valueNode, init: id }], {
      embed: node => hostSlot(t.cloneNode(node)),
    }).map(node => estreeToBabel(node));
    inheritSpan(statement.expression, spanFrom);
    return inheritSpan(statement, spanFrom);
  }

  // hoist `_unused` sentinel names into a shared `var _unused, _unused2;` declaration ahead
  // of the destructure host. first call creates the declaration via `insertBefore`, subsequent
  // calls APPEND to the same VariableDeclaration node (single combined statement, not split).
  // matches the unplugin drain's single `var ...;` segment
  function appendUnusedVarDeclarators(bk, exprStmt, names) {
    if (!names.length) return;
    if (!bk.unusedVarDecl) {
      const [path] = exprStmt.insertBefore(t.variableDeclaration('var', []));
      bk.unusedVarDecl = path.node;
    }
    for (const name of names) {
      bk.unusedVarDecl.declarations.push(t.variableDeclarator(t.identifier(name)));
    }
  }

  // chain `insertAfter` on the previous polyfill-assignment (or on the host on first call)
  // so per-visitor emissions land in declaration order. plain `host.insertAfter` on every
  // visit lands at parent.body[idx+1] and stacks subsequent insertions in REVERSE
  // ... and the chain is the HOST's, not this render's: the per-prop overwrite channel writes
  // into the same statement, and two anchors of their own put whichever ran second in front
  // (`({ Object: { keys: k }, Array: { prototype: { at: a } } } = R)` printed `a` then `k`).
  // one anchor per host keeps every channel's write in the order the props dispatched
  function appendPolyfillAssignment(bk, exprStmt, stmt) {
    const anchor = bk.lastSibling ?? nestedOverwriteLastInsert.get(exprStmt.node) ?? exprStmt;
    const [path] = anchor.insertAfter(stmt);
    bk.lastSibling = path;
    nestedOverwriteLastInsert.set(exprStmt.node, path);
  }

  // force-wrap a bodyless-slot ExpressionStatement (`if (cond) STMT;` / `while (cond) STMT;`
  // / etc.) in a BlockStatement and return the in-block path. babel's `path.insertAfter` on
  // such a slot internally wraps the slot but DOES NOT update the original path's listKey/
  // key; subsequent `path.remove()` then targets the stale slot key and silently removes
  // the whole synthetic block. wrap via `path.replaceWith(BlockStatement)` so babel updates
  // the slot's path state, then re-resolve to the inner body[0] path. a direct
  // `parent.node[key] = ...` AST write would break that path state - replaceWith keeps the path
  // API contract intact while still wrapping the slot atomically
  function ensureExprStmtInBlock(exprStmt) {
    const parent = exprStmt.parentPath;
    if (!isBodylessStatementSlot(parent?.node, exprStmt.node)) return exprStmt;
    const innerNode = exprStmt.node;
    const { scope } = exprStmt;
    exprStmt.replaceWith(t.blockStatement([innerNode]));
    rebindLiveDeclarators(exprStmt, scope);
    return exprStmt.get('body.0');
  }

  // canonical host-statement resolver for a destructure host. wrapping an unbraced control slot
  // - whether through the canon above or through babel's own `insertBefore`, which does the same
  // replaceWith internally - leaves every path already held for that statement pointing at the
  // WRAPPER, so a second emission through such a path wraps again and lands its statement outside
  // the block the first one built. babel@8 caches child paths per parent PATH, so re-`get`ting the
  // descendants cannot re-seat what is already held; record the in-block host instead and resolve
  // every later insertion for the same host through it
  const reboundHostStatements = new WeakMap();

  function hostStatementPath(parent) {
    const rebound = reboundHostStatements.get(parent.node);
    return rebound?.node ? rebound : peelParenAndTSParentPath(parent);
  }

  function blockWrappedHostStatement(parent) {
    const host = ensureExprStmtInBlock(hostStatementPath(parent));
    reboundHostStatements.set(parent.node, host);
    return host;
  }

  // strip transparent wrappers (oxc parens / TS casts / chain / SE-with-AE-as-tail) sitting
  // between the AssignmentExpression and its ExpressionStatement host. SE prefix expressions
  // land as side-effect ExpressionStatement siblings before the host; the host's expression
  // slot collapses to the bare AE so the cascade's bookkeeping (which assumes
  // assignPath.parentPath === ExpressionStatement) operates on a clean shape. flatten only
  // on FIRST visit per host - sibling per-prop re-entries find the slot already collapsed.
  // path-API replaceWith (NOT raw `exprStmt.node.expression = ...`) updates babel's parent
  // chain for inner descendants; raw mutation leaves the detached SE expression slot
  // referenced by inner prop paths, and `isOrphaned` flags every sibling after the first
  // as orphaned - silently dropping per-prop polyfill dispatch for multi-prop hosts
  // `peeled` is the successful `peelToDestructureHost` result, including its sequence prefix.
  function flattenSEWrappersToBareAE(exprStmt, assignPath, peeled) {
    if (exprStmt.node.expression === assignPath.node) return;
    const prefixStmts = peeled.sequencePrefix.map(e => t.expressionStatement(e));
    exprStmt.get('expression').replaceWith(assignPath.node);
    if (prefixStmts.length) exprStmt.insertBefore(prefixStmts);
  }

  // `({Array: {from}, ...} = receiver);` (AssignmentExpression in ExpressionStatement) -
  // plan-driven batch rewrite on the first dispatched leaf, mirroring
  // `renderDeclaratorFlattenPlan`: the plan host is a synthetic `{ id, init }` over the
  // assignment's slots, and the statement keeps its receiver tail verbatim.
  // pattern pruned in place (`_unused` sentinels under rest preserve exclusion; a shared
  // `var _unused, _unused2;` is hoisted before the host - LHS slots must be pre-declared,
  // strict mode otherwise throws); each extraction lands as `name = _polyfill;` after the
  // host in plan order. when the pattern fully empties, the dead `({} = receiver)` host is
  // removed - an SE-bearing receiver that survived the prefix lift (an SE nested inside an
  // ArrayExpression element is not hoistable as a top-level prefix) keeps evaluating as a
  // bare statement. preserves "polyfill always wins" - the destructure discards the
  // receiver's native value into `_unused`, then `name = _polyfill` overrides it
  const cascadedAssignments = new WeakSet();
  // sentinel `var`s owed by a discarded-element render, flushed once the tree is final
  const pendingElementSentinels = [];

  // the shared sentinel-export rule, applied to the finished program: a private sentinel stays local
  function unexportSentinelDeclarations(programPath) {
    for (const statement of programPath.get('body')) {
      const split = exportedSentinelSplit(statement.node, id => injector.isOwnPassUnusedName(id.name));
      if (!split) continue;
      const list = split.specifiers ?? split.publicNames.map(name => t.exportSpecifier(t.identifier(name), t.identifier(name)));
      const nodes = [...split.declaration ? [split.declaration] : [], ...list.length ? [t.exportNamedDeclaration(null, list)] : []];
      const { scope } = statement;
      if (nodes.length) rebindLiveDeclarators(statement.replaceWithMultiple(nodes), scope);
      else statement.remove();
    }
  }

  // an assignment-position sentinel is a plain LHS write: without its `var` the write throws under
  // strict mode. asked of the FINISHED program - a name the render kept is declared, one a later
  // lift carried off with its pattern is not
  function flushDiscardedElementSentinels() {
    for (const { anchor, names } of pendingElementSentinels) {
      if (!anchor?.node || anchor.removed) continue;
      const program = anchor.scope?.getProgramParent?.()?.path;
      if (!program?.node) continue;
      const live = names.filter(name => referencesName(program.node, name));
      if (live.length) {
        anchor.insertBefore(t.variableDeclaration('var', live.map(name => t.variableDeclarator(t.identifier(name)))));
      }
    }
    pendingElementSentinels.length = 0;
  }

  // does this subtree spell `name` anywhere? the sentinel declarations are emitted from what the
  // render actually kept, not from what the prune renamed before a later rebuild replaced it
  function referencesName(node, name) {
    let found = false;
    t.traverseFast(node, item => {
      if (item.type === 'Identifier' && item.name === name) found = true;
    });
    return found;
  }

  function peelToDestructureHost(assignPath) {
    const peeled = peelToExpressionStatement(assignPath);
    if (peeled) return peeled;
    const element = assignmentInStatementPosition(assignPath) ? null : discardedSequenceElementPath(assignPath);
    return element ? { element, sequencePrefix: [] } : null;
  }

  // All assignment cascades attach the first source read to the same extracted
  // binding. Its source slots have already run when the empty initializer drains.
  function guardCascadeAssignment(assignment, plan, assignPath) {
    const key = assignment && probedNavProbeKey(plan);
    if (!key) return null;
    const source = plan.probedNavNode ?? assignPath.node.right;
    const probe = destructureProbeNode?.(peelNestedSequenceExpressions(source).tail ?? source, assignPath);
    if (probe) assignment.right = t.sequenceExpression([probeKeyReadNode(probe.node, key), assignment.right]);
    return probe;
  }

  // Bind the discarded-init decision to this assignment's current source frame.
  function emptiedCascadeRemains(assignPath, probe, effects) {
    effects ??= planDiscardedInit(assignPath.node.right, { scope: assignPath.scope, adapter, path: assignPath }).effects;
    return probe ? directClaimProbeEffects({ ...probe, node: null }, effects).filter(Boolean) : effects;
  }

  function cascadeAssignmentExpressionDestructure({ assignPath, prop, peeled, requireAnchored = false }) {
    const rawStmt = peeled.exprStmt;
    // a host an earlier cascade rendered answers its props from that render, and the host-level trigger re-enters it
    // only to ANCHOR the residual left there, as that residual anchors with no sibling extracted beside it
    // (`({ self: { Map: sink.y } } = _globalThis)` peels its proxy hop as `({ self: { Map: sink.y } } = globalThis)` does)
    const recascade = cascadedAssignments.has(assignPath.node);
    if (recascade && prop) return planConsumedProp(prop);
    // loc rides along so the plan's anchor disable-gate sees the real statement line
    const fake = { id: assignPath.node.left, init: assignPath.node.right, loc: assignPath.node.loc };
    const plan = buildFlattenPlan({
      declaratorNode: fake,
      scope: assignPath.scope,
      path: assignPath,
    });
    if (!plan || recascade && (!plan.anchor || plan.outerProps.some(outer => outer.extractions?.length))) return false;
    // a MULTI-prop host reaching this render from the unconditional trigger claims the pattern only
    // where the plan carries a per-prop ANCHORED residual: that residual is the whole point of the
    // widened trigger, and without one the per-prop channels keep owning every prop as they do now
    if (requireAnchored && plan.outerProps.every(outer => outer.kind !== 'anchored')) return false;
    // a render that KEEPS the receiver tail carries its own setup (a chain assignment / SE-bearing
    // call) - neutralize the harvest so an extraction prefix doesn't re-run it (mirrors unplugin).
    // the anchored rebuild replays the replaced tail from the NODE it drops, not from this harvest
    // (a deferred-drain clone re-plans with an empty harvest), so the null is safe there. a render
    // consuming every prop keeps no reader of the tail at all, so the harvest is the only channel
    // its effects have left
    if (!plan.evaluation.consumesAll) plan.discardSe = null;
    cascadedAssignments.add(assignPath.node);
    const parts = { before: [], after: [], residuals: [] };
    plan.outerProps.forEach((outer, i) => {
      // a prop an earlier per-prop channel already CLAIMED (its real extraction is emitted, its
      // value renamed to a sentinel) re-enters this render as a stale plan row whose localName
      // is the sentinel - rendering it emits a dead `_unused = _polyfill` duplicate. mirror the
      // unplugin render's claimed-prop verbatim gate and skip it
      const srcProp = plan.pattern.properties[i];
      if (srcProp && (skippedNodes.has(srcProp) || (srcProp.value && skippedNodes.has(srcProp.value)))) return;
      const { extractions } = outer;
      if (extractions) for (const e of extractions) {
        // pattern-valued symbol extraction: the printer parenthesizes the pattern-LHS assignment
        parts.before.push({
          source: srcProp,
          statement: buildPolyfillAssignmentStatement(
            extractionTargetNode(e),
            extractionValueExpr(e, assignPath.node.right, plan, assignPath),
            assignPath.node,
          ),
        });
      }
      // anchored residual on an assignment host: `({ union } = _Set)` (the printer parenthesizes the
      // pattern-LHS assignment)
      if (outer.kind === 'anchored') {
        const { pattern, binding } = anchoredResidualNodes(outer, assignPath.scope);
        // an EMPTIED residual binds nothing - the extractions above took every leaf - and a husk
        // target is exactly what the downgrade pass lowers wrong
        if (!pattern.properties.length) return;
        const [assign] = renderDestructureStatements([{ id: pattern, init: binding }], { embed: hostSlot })
          .map(node => estreeToBabel(node));
        inheritSpan(assign.expression, assignPath.node);
        inheritSpan(assign, assignPath.node);
        seedAnchoredResidualSkip(assign, pattern);
        parts.residuals.push({ source: srcProp, anchored: true, statement: assign });
      }
    });
    const assigns = orderDestructureParts(parts, parts.residuals, {
      sourceProps: plan.pattern.properties,
    }).map(part => part.statement);
    // a render reducing to exactly ONE statement on an unbraced control slot keeps the
    // slot bodyless - block-wrapping a single statement would churn the guard shape for
    // nothing. two single-statement shapes exist: a FULL consume with one assignment
    // (`if (cond) from = _Array$from;` - host removed, the assign is the emission) and a
    // ZERO-extraction anchored residual (`if (cond) ({ custom } = _Map);` - the rewritten
    // host is the emission). both require no SE prefixes / rest sentinels around them
    // ... and a REST that keeps a hop level alive keeps the host with it: the extractions land
    // beside the residual, never in its place
    const fullyConsumed = plan.evaluation.consumesAll;
    const { discardsInit } = plan.evaluation;
    // an UNDEFINABLE probe nav under a full-consume assignment host: ride the guarded
    // first-key read ahead of the first extraction assign - same canon as the declarator host
    const sourceProbe = discardsInit && guardCascadeAssignment(assigns[0]?.expression, plan, assignPath);
    // a DISCARDED sequence element hosts no statements: the render lands in its own slot as a
    // sequence - the extractions ahead of whatever residual survives, the order the statement host
    // takes with `insertBefore`. the sentinel `var`s still hoist, ahead of the statement the
    // sequence sits in, which is where a `var` hoists to anyway
    if (peeled.element) {
      const unusedNames = prunePatternByPlanAndRest(plan, assignPath.node.left, { ctx: aliasCtxFromPath(assignPath) });
      if (plan.anchor && plan.pattern.properties.length > 0) applyAnchoredAssignmentRebuild(plan, assignPath);
      const exprs = assigns.map(item => item.expression);
      // the residual survives as the assignment itself while it still binds something; once the
      // prune empties it, what is left to evaluate is the RIGHT alone - and only where it carries an
      // effect, exactly the statement host's rule. dropping it whole lost a kept WRITE's effect
      if (plan.pattern.properties.length) exprs.push(assignPath.node);
      else exprs.unshift(...emptiedCascadeRemains(assignPath, sourceProbe));
      if (exprs.length) {
        const [replaced] = peeled.element.replaceWith(exprs.length === 1 ? exprs[0] : t.sequenceExpression(exprs));
        // the sentinels are declared from what SURVIVED: an ANCHORED rebuild lifts the pattern this
        // prune renamed into a statement of its own and declares the sentinel it keeps there, so a
        // `var` planted here would name what left with the pattern and be read by nothing
        // the sentinels are DEFERRED, not declared here: a later channel may lift the pattern this
        // prune renamed into a statement of its own, taking the name with it, and a `var` planted
        // now would be read by nothing. the post-traverse flush asks the finished tree instead
        if (unusedNames.length) pendingElementSentinels.push({ anchor: findStatementParent(replaced), names: unusedNames });
      }
      return !!prop && planConsumedProp(prop);
    }
    const seFree = !peeled.sequencePrefix.length
      && !peelNestedSequenceExpressions(assignPath.node.right).prefix.length
      && !mayHaveSideEffects(assignPath.node.right) && !plan.discardSe?.length;
    // zero extractions imply zero consumed props, so the prune emits no rest sentinels -
    // a rest element is harmless in the anchored single-statement shape
    const singleStatement = seFree
      && (fullyConsumed && assigns.length === 1 || (!assigns.length && plan.anchor));
    if (singleStatement && isBodylessStatementSlot(rawStmt.parentPath?.node, rawStmt.node)) {
      prunePatternByPlanAndRest(plan, assignPath.node.left, { ctx: aliasCtxFromPath(assignPath) });
      if (assigns.length) rawStmt.get('expression').replaceWith(assigns[0].expression);
      else applyAnchoredAssignmentRebuild(plan, assignPath);
      return !!prop && planConsumedProp(prop);
    }
    // the block-wrap goes through the SHARED pair: wrapping leaves every path already held for this
    // statement pointing at the WRAPPER, so a channel that wrapped it earlier (an overwrite beside
    // this cascade) had its block wrapped a second time - the sentinel `var` and the residual ended
    // up in a block of their own, nested inside the slot's
    const exprStmt = blockWrappedHostStatement(assignPath);
    flattenSEWrappersToBareAE(exprStmt, assignPath, peeled);
    // A stored guard owns its whole source, including prefixes, inside the rebuilt receiver.
    if (!plan.guarded) liftSEPrefixSwap(t, assignPath.node, 'right', exprStmt, adapter);
    // within-call chaining only: the `cascadedAssignments` gate above makes this the sole pass
    // over this assignment node, so there is nothing for a cross-call memo to hand back
    const bk = { lastSibling: null, unusedVarDecl: null };
    appendUnusedVarDeclarators(bk, exprStmt, prunePatternByPlanAndRest(plan, assignPath.node.left, { ctx: aliasCtxFromPath(assignPath) }));
    for (const stmt of assigns) appendPolyfillAssignment(bk, exprStmt, stmt);
    // ANCHORED residual on an assignment host: `({ K: <inner> } = proxy)` becomes
    // `(<inner'> = <ctorBinding>)` - same rebuild as the declarator render
    if (plan.anchor && plan.pattern.properties.length > 0) {
      applyAnchoredAssignmentRebuild(plan, assignPath);
      // A rebuilt binding store stays inside its anchor; unowned reads can lift.
      if (!plan.guarded && !consumedInitSink(assignPath.node.right).writes) {
        liftSEPrefixSwap(t, assignPath.node, 'right', exprStmt, adapter);
      }
    }
    if (plan.pattern.properties.length === 0 && !plan.restKeepsLevel) {
      const remains = emptiedCascadeRemains(assignPath, sourceProbe);
      if (remains.length) {
        exprStmt.get('expression').replaceWith(remains.length === 1 ? remains[0] : t.sequenceExpression(remains));
      } else exprStmt.remove();
    }
    return !!prop && planConsumedProp(prop);
  }

  // a leaf of a residual THIS pass re-anchored on a CONSTRUCTOR's own pure binding: the flatten
  // already gave its verdict - a leaf no extraction serves reads RAW off that binding, the member
  // target the raw canon keeps, and the later passes leave it alone on both legs. a claim
  // re-entering here reads it as an INSTANCE member of the ponyfill constructor instead
  // (`({ map: box.m } = _Iterator)` -> `_mapMaybeArray(_Iterator)`), injecting an entry for a call
  // the source never makes. a STATIC's ponyfill is NOT this: `_Array$of` is a function value whose
  // `name` / `length` / `at` ARE its own instance members, so only a constructor binding declines
  function anchoredCtorResidualLeaf(prop, meta) {
    // ... and only a leaf the raw canon actually KEEPS, which is a MEMBER TARGET: a leaf binding a
    // NAME is served by the ordinary claim, and that claim is the only route it has - refusing it
    // here left `({ Promise: { name } } = globalThis)` reading `_Promise.name` raw on a floor engine
    if (meta?.placement === 'static' || !t.isMemberExpression(patternSlotTarget(prop.node.value))) return false;
    const host = destructurePatternHostPath(prop)?.node;
    const init = host?.type === 'VariableDeclarator' ? host.init
      : host?.type === 'AssignmentExpression' ? host.right : null;
    if (init?.type !== 'Identifier' || !injector.isOwnPassPureBinding(init.name)) return false;
    // the injector keys a minted binding by the entry it imports: a `*/constructor` entry IS the
    // constructor's ponyfill, while a method entry (`array/of`) is a function value of its own
    for (const [entry, minted] of injector.pureImports) if (minted === init.name) return entry.endsWith('/constructor');
    return false;
  }

  // a leaf resolved as an INSTANCE member of the extracted iterator method: the synth call becomes
  // the dispatcher's receiver (`_name(_getIteratorMethod(x))`) instead of being destructured,
  // the same shape a flat instance extraction emits. A default guards that one result
  // through a memo; an unguarded single leaf needs none. Both plan records and local
  // leaf resolution carry the same dispatch and default fields.
  function instanceLeafCall(leaf, value, scope) {
    if (!leaf?.instanceEntry) return value;
    const call = t.callExpression(injectPureImport(leaf.instanceEntry, leaf.instanceHint), [value]);
    return leaf.defaultPattern ? buildInstanceDefaultGuard(t, {
      call,
      defaultNode: t.cloneNode(leaf.defaultPattern.right),
      ref: generateRef(scope, leaf.defaultPattern),
      defaultName: leaf.localName,
    }) : call;
  }

  // An extracted binding owns the consumed key. A rest exclusion keeps its key, and
  // each expression replayed from a computed key keeps the annotations on its calls.
  function bindKeyComments(target, prop, keepsKey = false, effects = []) {
    const { key, value } = prop;
    const slot = patternSlotTarget(value);
    if (!prop.computed && [prop, key, value, slot].every(node => t.COMMENT_KEYS.every(field => !node[field]?.length))) return target;
    if (keepsKey && target.type === 'Identifier') {
      t.inheritLeadingComments(key, prop);
      key.trailingComments = orderedComments(
        key.trailingComments,
        value.leadingComments,
        slot.leadingComments,
        slot.trailingComments,
        prop.trailingComments,
      );
      return t.removeComments({ ...target });
    }

    const fromKey = [];
    if (!keepsKey) {
      const live = effects.length ? new Map(effects.map(item => {
        const effect = hostSlotNode(item);
        return [nodeSpan(effect)?.start ?? effect, effect];
      })) : null;
      t.traverseFast(key, node => {
        const effect = live?.get(nodeSpan(node)?.start ?? node);
        if (effect) {
          // A sequence and its first call can share the opening token.
          if (effect !== node && node.leadingComments) {
            effect.leadingComments = orderedComments(effect.leadingComments, node.leadingComments);
          }
          if (effect.type === node.type && nodeSpan(effect)?.end === nodeSpan(node)?.end) return t.traverseFast.skip;
        }
        for (const field of t.COMMENT_KEYS) {
          if (node[field] && !(effect && field === 'leadingComments')) fromKey.push(...node[field]);
        }
      });
    }
    target.leadingComments = orderedComments(
      prop.leadingComments,
      prop.innerComments,
      fromKey,
      value.leadingComments,
      slot.leadingComments,
      target.leadingComments,
    );
    target.trailingComments = orderedComments(target.trailingComments, slot.trailingComments, prop.trailingComments);
    return target;
  }

  // what an extraction WRITES INTO: a pattern value, the MEMBER slot the source named, or the
  // binding it declares. a member target reaches here only from an ASSIGNMENT host - a declaration
  // cannot bind one - so the declarator render never asks
  function extractionTargetNode(e) {
    const target = e.pattern ? clonePatternClaimed(e.pattern)
      : e.targetNode ? cloneWriteTarget(t, e.targetNode) : t.identifier(e.localName);
    bindKeyComments(target, e.prop);
    const { foldedProps } = e;
    if (foldedProps) for (const parent of foldedProps) bindKeyComments(target, parent);
    return target;
  }

  // value expression for one extraction record, kind-dispatched: `symbol-iterator` synth
  // wraps the receiver in `_getIteratorMethod(...)`, a static entry binds the pure import
  // (registering the body-extract alias; a ctor alias - kind global - was already
  // trust-registered by the plan gate, a re-register here would erase its write span).
  // shared by the cascade's statement render and the in-place anchored rebuild
  function extractionValueExpr(e, initNode, plan, path) {
    if (e.synth === 'symbol-iterator') {
      // an extraction the ANCHOR owns reads off that constructor's binding, never off the host init:
      // the leaf names a member of the ctor its residual re-anchored on, not one of the realm's
      const receiver = e.anchorPure
        ? anchorInitNode({ anchorPure: e.anchorPure })
        : flattenSynthReceiver(initNode, plan, path);
      return instanceLeafCall(e, t.callExpression(
        t.cloneNode(injectPureImport(SYMBOL_ITERATOR_PURE_RESULT.entry, SYMBOL_ITERATOR_PURE_RESULT.hintName)),
        [receiver],
      ), path.scope);
    }
    // a MEMBER target binds no local name, so there is no alias for a later read to resolve through
    if (e.kind !== 'global' && e.localName) {
      injector.registerBodyExtractAlias(e.localName, e.entry, path.scope.getBinding(e.localName));
    }
    const id = injectPureImport(e.entry, e.hint);
    if (e.kind === 'global') adapter.recordEmittedBindingSource(
      path.scope.getBinding(e.localName)?.path.node,
      e.localName,
      injector.getBindingInfo(id.name)?.source,
    );
    // A static import is always defined: the dropped default's writes must leave the
    // source analysis too, even though no clone now visits that discarded subtree.
    if (e.defaultNode) noteRenderRetiredWrites(e.defaultNode);
    return id;
  }

  function inheritAnchoredRebuildComments({ oldPattern, newPattern, oldInit, newInit, anchorNode = newInit, replayed = [] }) {
    if (oldPattern && oldPattern !== newPattern) {
      const innerStart = nodeSpan(newPattern)?.start ?? Infinity;
      const before = [];
      const after = [];
      t.traverseFast(oldPattern, node => {
        if (node === newPattern) return t.traverseFast.skip;
        for (const field of t.COMMENT_KEYS) {
          const comments = node[field];
          if (comments) for (const comment of comments) {
            ((nodeSpan(comment)?.start ?? 0) <= innerStart ? before : after).push(comment);
          }
        }
      });
      if (before.length) newPattern.leadingComments = orderedComments(before, newPattern.leadingComments);
      if (after.length) newPattern.trailingComments = orderedComments(newPattern.trailingComments, after);
    }
    if (oldInit && oldInit !== newInit) {
      const kept = new Set();
      for (const expr of replayed) {
        t.traverseFast(expr, node => {
          for (const field of t.COMMENT_KEYS) {
            const comments = node[field];
            if (comments) for (const comment of comments) kept.add(nodeSpan(comment)?.start ?? comment);
          }
        });
      }
      const initStart = nodeSpan(oldInit)?.start ?? Infinity;
      const before = [];
      const after = [];
      t.traverseFast(oldInit, node => {
        for (const field of t.COMMENT_KEYS) {
          const comments = node[field];
          if (comments) for (const comment of comments) {
            if (kept.has(nodeSpan(comment)?.start ?? comment) || isStatementPragma(comment.value, comment.type)) continue;
            ((nodeSpan(comment)?.start ?? 0) <= initStart ? before : after).push(comment);
          }
        }
      });
      if (before.length) newInit.leadingComments = orderedComments(before, newInit.leadingComments);
      if (after.length) anchorNode.trailingComments = orderedComments(anchorNode.trailingComments, after);
    }
  }

  // anchored residual rebuild for an assignment host: swap the LHS to the (pruned) inner
  // pattern and the RHS to the ctor binding / raw member; the detached proxy read is
  // skip-seeded so it doesn't earn a dead import. Ask the discarded-init plan of the
  // replaced node, including quiet getter reads: deferred clones can have no harvest.
  // A stored guard already reads that value and must not replay it separately.
  function applyAnchoredAssignmentRebuild(plan, assignPath) {
    anchoredRebuiltAssignments.add(assignPath.node);
    const oldLeft = assignPath.node.left;
    const oldRight = assignPath.node.right;
    assignPath.node.left = plan.pattern;
    const effects = plan.guarded ? [] : planDiscardedInit(oldRight, aliasCtxFromPath(assignPath)).effects;
    const replayed = effects.map(node => t.cloneNode(node, true));
    const receiver = anchorInitNode(plan, assignPath, oldRight);
    const nextRight = replayed.length ? t.sequenceExpression([...replayed, receiver]) : receiver;
    assignPath.node.right = nextRight;
    inheritAnchoredRebuildComments({
      oldPattern: oldLeft,
      newPattern: plan.pattern,
      oldInit: oldRight,
      newInit: nextRight,
      anchorNode: receiver,
      replayed,
    });
    t.traverseFast(oldRight, node => { skippedNodes.add(node); });
    // Host-exit rebuilding changes the receiver after its original children ran.
    // Revisit the live residual so its newly exposed instance/static slots dispatch.
    assignPath.requeue();
  }

  // peel single-element ArrayPattern (`[{...}]`) and inner AssignmentPattern (`{...} = {}`)
  // wrappers between an ObjectPattern and its host. shared predicate
  // `isTransparentDestructureWrapper` documents the safety contract under "polyfill always
  // wins". returns `{parent, leftmost}` where:
  //   - `parent`: the next-up parent path past the wrappers (host detection, chain walk)
  //   - `leftmost`: the outermost wrapper node (used for AssignmentExpression LHS match
  //     since `parent.node.left` may be the wrapper rather than the bare pattern)
  function peelTransparentWrappers(pattern) {
    let prev = pattern.node;
    let parent = pattern.parentPath;
    while (parent && isTransparentDestructureWrapper(parent.node, prev)) {
      prev = parent.node;
      parent = parent.parentPath;
    }
    return { parent, leftmost: prev };
  }

  // Walk nested properties up to the declaration or assignment that supplies their receiver.
  // A declaration such as const { Array: { from } } = globalThis binds the pure static directly.
  // For an assignment, cascade only when its result is discarded, including an unused sequence element.
  function tryFlattenNestedProxyDestructure(prop) {
    const valueNode = propBindingIdentifier(prop.node.value);
    // a pattern-valued symbol prop has no binding identifier but the shared plan consumes it
    // (destructuring the helper result), so it may trigger the flatten like any binding leaf
    // ... and neither has a MEMBER target the extraction canon admits, which the plan consumes the same way
    if (!valueNode && !isSymbolIteratorPatternProp(prop.node, aliasCtxFromPath(prop))
      && !memberTargetTakesExtraction(prop.node.value)) return false;
    // collect the chain of (property, pattern) pairs leading up to the host (declarator
    // or ExpressionStatement-wrapped AssignmentExpression). hosts handled here ALWAYS
    // win polyfill - native fallback would produce wrong runtime in usage-pure mode
    // (`from = globalThis.Array.from` picks native on modern engines)
    let declarator;
    let currentProp = prop;
    for (;;) {
      const pattern = currentProp.parentPath;
      if (!t.isObjectPattern(pattern?.node)) return false;
      // the outermost pattern's parent may sit under wrapper layers (`{...} = {}` default,
      // `[{...}]` single-element array) - the peel above already crossed them, so the host
      // declarator is the value the loop tested, not something to re-derive after it
      const { parent, leftmost } = peelTransparentWrappers(pattern);
      // an ARRAY wrapper on the way makes this an array host: the shared array plan had first
      // refusal and owns it, and one it declined keeps its native pattern, on both legs
      for (let wrapper = pattern.parentPath; wrapper && wrapper !== parent; wrapper = wrapper.parentPath) {
        if (wrapper.isArrayPattern()) return false;
      }
      if (parent?.isVariableDeclarator()) {
        declarator = parent;
        break;
      }
      // AssignmentExpression in ExpressionStatement context: cascade-rewrite for ALL chain
      // shapes. a simple-flatten short-cut full-replacing the statement when no rest sibling
      // is present would, on multi-prop hosts
      // (`({Array: {from}, Object: {fromEntries}} = globalThis)`), seal the WHOLE LHS in
      // skippedNodes after the first prop's emit, silently dropping `fromEntries` polyfill.
      // unified cascade walks each prop's chain inner-to-outer independently, dispatching
      // to `_unused` sentinel emission when any rest sibling is present (rest exclusion
      // preserved) or plain remove otherwise; emits `name = _polyfill;` after the host;
      // when the cascade fully empties the outermost pattern, the empty `({} = receiver)`
      // host is removed (last visitor in declaration order does this).
      // `leftmost` matches against AssignmentExpression's LHS - if peel walked past wrappers
      // the LHS may be the outermost wrapper rather than the bare pattern. transparent
      // statement wrappers (ParenthesizedExpression / TS casts / SequenceExpression with the AE as
      // tail) sitting between AssignmentExpression and ExpressionStatement are flattened in-place -
      // `ChainExpression` is NOT among them: an assignment is not part of an optional chain, so no
      // parser produces one here and the peel's wrapper set omits it: SE prefix exprs land as side-effect
      // ExpressionStatement siblings before the cascade output, the ExpressionStatement's
      // expression slot is replaced with the bare AE so the cascade's bookkeeping (which
      // assumes `assignPath.parentPath === ExpressionStatement`) operates on a clean shape
      if (parent?.isAssignmentExpression() && parent.node.left === leftmost) {
        // an array level on the way belongs to the positional routes, which have already declined
        if (assignmentLeafReadsPositionally(prop, adapter)) return false;
        const peeled = peelToDestructureHost(parent);
        if (peeled) {
          return cascadeAssignmentExpressionDestructure({ assignPath: parent, prop, peeled });
        }
      }
      if (!t.isObjectProperty(parent?.node)) return false;
      currentProp = parent;
    }
    return renderDeclaratorFlattenPlan(declarator, prop);
  }

  // declarator nodes already batch-rendered from their plan; per-prop re-entries on the
  // same declarator report whether THEIR prop was consumed (consumed subtrees are
  // skip-seeded), so an unconsumed (plan-verbatim) leaf keeps its fallback emission
  const flattenedDeclarators = new WeakSet();
  // props a plan CONSUMED while their key stayed as a sentinel (a level a spread or a rest keeps
  // alive): the prop node is not skip-seeded - its KEY may still need the polyfill visitor - yet
  // the claim is answered, and a route that read only the seed fell through to the mirror and
  // rendered the slot a second way beside the extraction
  const planConsumedProps = new WeakSet();
  function planConsumedProp(prop) {
    return skippedNodes.has(prop.node) || planConsumedProps.has(prop.node);
  }

  // the destructure plans hold the pattern slot, never a path to it - and need none: the ENTRY a
  // ctor resolves to is a per-FILE answer, the same one every other reference to the name gets
  function resolveGlobalPure(name) {
    const pure = resolvePure({ kind: 'global', name }, null);
    return pure && pure.kind !== 'instance' ? pure : null;
  }

  // the shared provider plan for a flatten-eligible host: the SAME decision tree the other
  // leg renders. babel's resolvePure already carries the mutated-static and disable
  // gates, so plan resolution matches the per-leaf detection pipeline. `declaratorNode` is
  // a real VariableDeclarator or the cascade's synthetic `{ id, init }` assignment host
  function buildFlattenPlan({ declaratorNode, scope, path }) {
    // walked only where the plan is built: every claim on a host asks for it, and a cached plan answers without it
    let spent = null;
    const plan = buildNestedDestructurePlan({
      declarator: declaratorNode,
      scope,
      adapter,
      path,
      resolvePure: (meta, at = path) => resolvePure(meta, at),
      resolveGlobalPolyfill: resolveGlobalPure,
      isDisabledProp: node => isDisabled(node) || (spent ??= spentSentinelProps(path)).has(node),
    });
    // ctor-alias extractions register through the checked trust path here (a refused registration
    // only withholds the member-narrow hint; the value swap stays - see the helper docstring)
    return registerCtorAliasExtractions({
      plan,
      declarator: declaratorNode,
      scope,
      adapter,
      injector,
      path,
    });
  }

  // the leaves of a host's pattern a PRIOR pass already spent as sentinels (an adopted name the census finds beside
  // our extraction, `sentinelAlreadyProcessed`): a plan keeps them as written, where consuming one again extracts it
  // as a live binding and mints one more per pass
  function spentSentinelProps(path) {
    const host = path?.isVariableDeclarator?.() || path?.isAssignmentExpression?.() ? path
      : path?.findParent?.(item => item.isVariableDeclarator() || item.isAssignmentExpression());
    const spent = new Set();
    host?.get(host.isVariableDeclarator() ? 'id' : 'left')?.traverse?.({
      ObjectProperty(propPath) {
        const { value } = propPath.node;
        if (value?.type === 'Identifier' && injector.isAdoptedUnusedName(value.name)
          && sentinelAlreadyProcessed(propPath, { node: propPath.node, meta: null, injector, adapter })) spent.add(propPath.node);
      },
    });
    return spent;
  }

  // The first claim chooses its host's route. A later property must not plan a
  // partially consumed host and move ahead of extractions already placed for it.
  const arrayPlanHosts = new WeakSet();

  // Apply the array branch atomically while every leaf still names its source receiver.
  // Scope registration and requeueing remain native Babel operations.
  function renderArrayFlattenPlan(prop) {
    const declarator = destructurePatternHostPath(prop);
    if (!declarator?.isVariableDeclarator() && !declarator?.isAssignmentExpression()) return false;
    if (flattenedDeclarators.has(declarator.node)) return planConsumedProp(prop);
    if (arrayPlanHosts.has(declarator.node)) return false;
    arrayPlanHosts.add(declarator.node);
    const plan = buildNestedDestructurePlan({
      arrayPath: declarator,
      arrayProp: prop,
      adapter,
      resolvePure,
      isDisabledProp: isDisabled,
      isClaimedProp: (path, meta) => planConsumedProp(path)
        || sentinelAlreadyProcessed(path, { node: path.node, meta, injector }),
    });
    if (!plan) return false;
    const declaration = declarator.parentPath;
    const isExport = declaration.parentPath.isExportNamedDeclaration();
    const rendered = renderArrayDestructurePlan(plan, {
      kind: declaration.node.kind ?? 'const',
      init: declarator.node.init,
      injectImport: (entry, hint) => injectPureImport(entry, hint).name,
      retain: hostSlot,
      mintRef: () => (plan.array.assignment ? injector.generateDeclaredRef(prop.scope, prop.node) : generateLocalRef(prop.scope)).name,
      mintDeclaredRef: () => generateRef(prop.scope, prop.node).name,
      mintUnused: declared => {
        const id = generateUnusedId();
        return (declared ? injector.generateDeclaredRef(prop.scope, prop.node, id) : id).name;
      },
      embed: node => hostSlot(t.cloneNode(node, true)),
      decorate: (node, source, exported) => {
        const statement = estreeToBabel(node);
        if (source) {
          const binding = statement.declarations?.[0]?.id ?? statement.id ?? statement.expression.left;
          t.inheritsComments(plan.array.inDeclaration ? statement.declarations[0] : statement, source);
          bindKeyComments(binding, source);
        }
        return hostSlot(wrapAsExportIf(statement, exported));
      },
      read: (extraction, receiver) => hostSlot(markThrowingExtraction(t.callExpression(
        instanceLookup(extraction.entry, extraction.hint, prop, extraction.key),
        [estreeToBabel(receiver)],
      ))),
    }).map(node => inheritSpan(estreeToBabel(node), declaration.node));
    // Preserve the provider's preceding group if an earlier object extraction has
    // already scheduled this declaration for the generic split drain.
    const siblings = plan.array.joinResidual?.before.slice(1);
    if (siblings) for (const sibling of siblings) attachToPrevDeclarator.add(sibling);
    if (isExport && !plan.array.inDeclaration && plan.array.exportedSiblings?.length) rendered.push(t.exportNamedDeclaration(
      null,
      plan.array.exportedSiblings.map(name => t.exportSpecifier(t.identifier(name), t.identifier(name))),
    ));
    flattenedDeclarators.add(declarator.node);
    for (const extraction of plan.extractions) {
      planConsumedProps.add(extraction.prop);
      skippedNodes.add(extraction.prop);
    }
    if (plan.array.expression) declarator.replaceWith(t.sequenceExpression(rendered.map(node => node.expression)));
    else if (plan.array.assignment) {
      let statement = declarator.findParent(item => item.node === plan.array.statement);
      // Declaring refs can brace a loop and shift this statement without refreshing
      // its cached sibling key. Reacquire its path before inserting the reads.
      if (plan.array.bodyless && statement.parentPath.isBlockStatement()) {
        statement = statement.parentPath.get('body').find(item => item.node === plan.array.statement);
      }
      declarator.get('left').replaceWith(rendered[0].expression.left);
      if (isBodylessStatementSlot(statement.parentPath.node, statement.node)) statement.replaceWith(estreeToBabel(bodylessSlotReplacement(
        statement.node,
        [hostSlot(statement.node), ...rendered.slice(1).map(hostSlot)],
      )));
      else statement.insertAfter(rendered.slice(1));
    } else if (plan.array.inDeclaration) {
      // the export unwraps first, so the rewrite registers its bindings on live paths; the export
      // list keeps the source statement's span, which places the comments that follow it
      const at = declaration.node.declarations.indexOf(declarator.node);
      const host = unwrapExportedHost(declaration) ?? declaration;
      if (host !== declaration) inheritSpan(host.getSibling(host.key + 1).node, host.node);
      const target = host.get('declarations')[at];
      if (plan.array.splitDeclaration) flatTouchedMultiDecls.add(host);
      const bindings = releaseMovedBindings(target, Object.keys(t.getBindingIdentifiers(target.node.id)));
      const [first, ...following] = rendered.flatMap(node => node.declarations);
      if (host.parentPath.isExportNamedDeclaration()) {
        for (const node of [first, ...following]) {
          if (patternBindsOnlyGeneratedNames(node.id, injector)) memoDeclarators.add(node);
        }
        flatTouchedMultiDecls.add(host);
      }
      target.replaceWith(first);
      const paths = [target, ...target.insertAfter(following)];
      rebindMovedBindings(paths, host.node.kind, bindings);
    } else if (plan.array.positional && !isExport) {
      const bindings = releaseMovedBindings(declarator, Object.keys(t.getBindingIdentifiers(declarator.node.id)));
      declarator.get('id').replaceWith(rendered[0].declarations[0].id);
      rebindMovedBindings([declarator, ...declaration.insertAfter(rendered.slice(1))], declaration.node.kind, bindings);
    } else {
      const statements = rendered.map((node, index) => wrapAsExportIf(
        node,
        isExport && node.type !== 'ExportNamedDeclaration' && plan.array.exportFrom !== null && index >= plan.array.exportFrom,
      ));
      const { kind } = declaration.node;
      const bindings = new Map();
      for (const item of declaration.get('declarations')) {
        releaseMovedBindings(item, Object.keys(t.getBindingIdentifiers(item.node.id)), bindings);
      }
      const replacements = (isExport ? declaration.parentPath : declaration).replaceWithMultiple(statements);
      const paths = replacements.flatMap(statement => {
        const emitted = statement.isExportNamedDeclaration() ? statement.get('declaration') : statement;
        return emitted.isVariableDeclaration() ? emitted.get('declarations') : [];
      });
      rebindMovedBindings(paths, kind, bindings);
    }
    // A retained claim is re-visited at its new path. The caller's source path no
    // longer owns this host after replacement, even when that claim stayed native.
    return true;
  }

  // does the host declarator's flatten plan CONSUME this prop (a non-verbatim plan node of
  // its own)? the flatten then OWNS the prop's emission. consulted EAGERLY at dispatch (the
  // plan is cached), so prop order cannot decide ownership - without it the per-prop
  // instance route steals the declarator first (memoizing an SE init into `_ref`) and the
  // sibling's flatten never fires, silently dropping its polyfill. mirrors the unplugin twin
  function flattenPlanConsumesProp(prop) {
    const objectPattern = prop.parentPath;
    if (!objectPattern?.isObjectPattern()) return false;
    const declarator = destructurePatternHostPath(prop);
    if (!declarator?.isVariableDeclarator()) return false;
    const plan = buildFlattenPlan({ declaratorNode: declarator.node, scope: prop.scope, path: prop });
    const idx = plan ? plan.pattern.properties.indexOf(prop.node) : -1;
    return idx !== -1 && plan.outerProps[idx].kind !== 'verbatim';
  }

  // A key swap or fallback mirror has served the claim, but the pattern still reads
  // this property. Ordered capture must count it when placing another extraction.
  const retainedClaimProps = new WeakSet();

  // assignment hosts an anchored rebuild already re-shaped: the pre-rebuild plan is gone
  // (a fresh synthetic re-plan of the mutated node no longer anchors), so anchored-ness is
  // recorded at rebuild time for the host-walk below
  const anchoredRebuiltAssignments = new WeakSet();
  // probed-anchor init nodes awaiting their program-exit guard retype (see anchorInitNode)
  const pendingProbedAnchorSwaps = [];

  // a symbol leaf on an SE-bearing key keeps the KEY-SWAP whenever its host ANCHORS: the
  // effect stays in the kept key (swapped by the natural visitors, effect once), values
  // and defaults run on raw-read semantics off the rebuilt ctor - an anchored constructor
  // gains nothing from the helper's fallbacks, and extracting would flip a default's side
  // where the helper result is defined and the raw read is not. plain receivers keep the
  // established extraction / default-guard pair (matches the unplugin emitter on both sides).
  // marks the prop key-swap-owned: revisits after the anchored rebuild re-enter the
  // dispatch with the REBUILT host (whose re-plan no longer anchors) and would extract
  function sekeySymbolKeepsKeySwap(prop, meta, entry) {
    if (meta?.fromFallback || !computedKeyHasSideEffects(prop.node, aliasCtxFromPath(prop))) return false;
    if (entry !== SYMBOL_ITERATOR_PURE_RESULT.entry || !hostFlattenPlanAnchors(prop)) return false;
    retainedClaimProps.add(prop.node);
    return true;
  }

  // does the leaf's host flatten plan ANCHOR (single-ctor-key hop rebuild)? walks the
  // pattern / property chain to the declarator or assignment host and consults the shared
  // plan - cached by the REAL declarator node, so a post-rebuild walk still reads the
  // pre-rebuild answer; a rebuilt assignment host reads the rebuild-time record instead.
  // the SE-key symbol dispatch declines anchored hosts to the key-swap
  function hostFlattenPlanAnchors(prop) {
    let pattern = prop.parentPath;
    while (pattern?.isObjectPattern()) {
      const { parent, leftmost } = peelTransparentWrappers(pattern);
      if (parent?.isVariableDeclarator()) {
        const plan = buildFlattenPlan({ declaratorNode: parent.node, scope: prop.scope, path: prop });
        return !!plan?.anchor;
      }
      if (parent?.isAssignmentExpression() && parent.node.left === leftmost) {
        if (anchoredRebuiltAssignments.has(parent.node)) return true;
        const fake = { id: parent.node.left, init: parent.node.right, loc: parent.node.loc };
        const plan = buildFlattenPlan({ declaratorNode: fake, scope: prop.scope, path: prop });
        return !!plan?.anchor;
      }
      if (!t.isObjectProperty(parent?.node)) return false;
      pattern = parent.parentPath;
    }
    return false;
  }

  // every binding LEAF of a consumed prop renamed to a sentinel, the hops above it kept: the
  // pattern keeps its shape and binds nothing the extractions did not take. returns the names
  function renameLeavesToUnused(prop) {
    const value = prop.value?.type === 'AssignmentPattern' ? prop.value.left : prop.value;
    if (value?.type === 'ObjectPattern') {
      return value.properties.flatMap(item => {
        skippedNodes.add(item);
        return renameLeavesToUnused(item);
      });
    }
    t.traverseFast(prop.value, node => { skippedNodes.add(node); });
    const unusedId = generateUnusedId();
    prop.value = unusedId;
    prop.shorthand = false;
    return [unusedId.name];
  }

  // prune consumed props from the (possibly nested) pattern per the plan tree: a consumed
  // prop is removed outright, or - under a rest sibling - kept as a `key: _unused` sentinel
  // (rest gathers all OTHER own keys, so dropping a fully-consumed key would change runtime
  // semantics: `rest.Array` becomes defined, originally excluded). consumed subtrees are
  // skip-seeded so queued visitor re-entries short-circuit; verbatim survivors (including
  // `[Symbol.iterator]`-keyed props whose key the natural visitor polyfills) stay live.
  // Prune consumed leaves and keep rest exclusions in their native pattern slots.
  function prunePatternByPlanAndRest(plan, hostPattern, { ctx = null } = {}) {
    const names = prunePatternByPlan(plan.pattern, plan.outerProps, { ctx });
    if (plan.restKeepsLevel) {
      pruneEmptiedHopProps(hostPattern, {
        mint: () => {
          const id = generateUnusedId();
          names.push(id.name);
          return id;
        },
        isSentinel: isUnusedName,
        ctx,
      });
    }
    return names;
  }

  function prunePatternByPlan(pattern, planNodes, { ctx = null } = {}) {
    // a rest sibling and an effectful hop key keep the level's consumed props as sentinels alike
    const hasRest = patternLevelKeepsSentinels(pattern, ctx);
    const removed = new Set();
    // sentinel names accumulate for the AssignmentExpression host, which must hoist
    // `var _unused;` declarations (a VariableDeclarator host declares them via the pattern)
    const unusedNames = [];
    for (const planNode of planNodes) {
      // a consumed prop's leaves are extracted; an anchored prop's residual is its own `{ ... } = _Ctor`
      // declarator - both drop from the native residual (skip-seeded so visitor re-entries short-circuit).
      // only a CONSUMED key under an outer rest keeps a sentinel; anchoring bails on rest, so an anchored
      // prop never co-occurs with one
      switch (planNode.kind) {
        case 'consumed':
        case 'anchored': {
          // A retained sentinel still evaluates every computed key in its kept shape. Claim the
          // property/value slots only; skipping the whole property would suppress those key visits.
          const keepsSentinel = hasRest && planNode.kind === 'consumed';
          const keepsNestedKeys = keepsSentinel && patternKeepsEffectfulKey(planNode.prop.value, ctx);
          if (keepsNestedKeys) skippedNodes.add(planNode.prop);
          else {
            t.traverseFast(keepsSentinel ? planNode.prop.value : planNode.prop, node => { skippedNodes.add(node); });
            if (keepsSentinel) skippedNodes.add(planNode.prop);
          }
          if (hasRest && planNode.kind === 'consumed') {
            // a synth Symbol.iterator sentinel re-keys through the polyfilled binding so engines without
            // native `Symbol` can still evaluate the computed key (the original key was skip-seeded above)
            if (planNode.extractions?.[0]?.synth === 'symbol-iterator') {
              planNode.prop.key = estreeToBabel(renderSynthEntryKey({ wksSpelling: 'iterator' }, {
                resolvePure,
                injectImport: (entry, hintName) => injectPureImport(entry, hintName).name,
              }).key);
            }
            // a consumed HOP whose leaves spell an effectful key keeps its shape, the leaves retiring
            // one by one: retiring the hop whole would drop the key the source still evaluates
            if (patternKeepsEffectfulKey(planNode.prop.value, ctx)) {
              unusedNames.push(...renameLeavesToUnused(planNode.prop));
            } else {
              const unusedId = generateUnusedId();
              unusedNames.push(unusedId.name);
              planNode.prop.value = unusedId;
              planNode.prop.shorthand = false;
            }
          } else removed.add(planNode.prop);
          break;
        }
        case 'rebuilt':
          unusedNames.push(...prunePatternByPlan(planNode.pattern, planNode.children, { ctx }));
          break;
        case 'symbol-iterator-key':
          retainedClaimProps.add(planNode.prop);
      }
    }
    if (removed.size) pattern.properties = pattern.properties.filter(p => !removed.has(p));
    return unusedNames;
  }

  // receiver for the synth Symbol.iterator extraction (`it = _getIteratorMethod(<recv>)`):
  // an ALIASED Identifier tail keeps the user binding (`obj` - its own init is polyfilled
  // independently), matching the unplugin render byte-for-byte; a direct proxy-global /
  // constructor receiver reads through its polyfill binding instead (the raw global would
  // ReferenceError on engines without it); anything else clones the SE-peeled tail verbatim
  function flattenSynthReceiver(initNode, plan, path) {
    // an ANCHORED plan's symbol leaf reads the iterator method off the anchored
    // CONSTRUCTOR, not the proxy root - the same base the anchored residual reads
    if (plan.anchor) return anchorInitNode(plan);
    const { tail } = peelNestedSequenceExpressions(initNode);
    // The helper itself performs the source read and nullish throw. Keep its guarded
    // receiver instead of probing the same property a second time before extraction.
    if (plan.probedNav) {
      const guarded = destructureProbeNode?.(tail, path);
      if (guarded) return guarded.node;
    }
    const isAliasedIdentifier = tail?.type === 'Identifier' && tail.name !== plan.receiver;
    const pure = !isAliasedIdentifier && plan.receiver ? resolveGlobalPure(plan.receiver) : null;
    if (!pure) return t.cloneNode(tail);
    const pureId = t.cloneNode(injectPureImport(pure.entry, pure.hintName));
    // a KEPT STORE inside the receiver stays inside it: the dispatch takes the receiver the source
    // wrote, whole and evaluated once (`{ [S]: it } = (g = globalThis)` is `_gim(g = _globalThis)`,
    // and with a hop above the store `_gim((g = _globalThis, _self))`). lifting the write out and
    // re-reading the always-defined binding spells one receiver in two places, and which place it
    // lands in is then decided by the route the KEY's spelling picked - never a receiver question.
    // the store may BE the receiver (its value is what the dispatch takes) or sit at the ROOT of a
    // run the hops collapsed to the leaf pure - there the write is that value's prefix, spelled
    // with the store's own resolved root
    const ownStore = peelChainAssignment(tail).outer;
    if (ownStore) {
      synthReceiverOwnedSe.add(ownStore);
      const carried = t.cloneNode(ownStore, true);
      carried.right = pureId;
      return carried;
    }
    const rootStore = peelChainAssignment(descendToChainRoot(tail).root ?? tail).outer;
    const rootName = rootStore?.right?.type === 'Identifier' ? rootStore.right.name : null;
    const rootPure = rootName ? resolveGlobalPure(rootName) : null;
    if (!rootPure) return pureId;
    synthReceiverOwnedSe.add(rootStore);
    const carried = t.cloneNode(rootStore, true);
    carried.right = t.cloneNode(injectPureImport(rootPure.entry, rootPure.hintName));
    return t.sequenceExpression([carried, pureId]);
  }

  // init for an ANCHORED (single-ctor-key proxy-hop) residual: the plan-resolved ctor
  // entry when present (`= _Map` - patch-visible for mutated statics, defined on
  // missing-global targets), else a member read off the proxy's own binding
  // (`= _globalThis.Math`). the static-placement canon admits only identifier-valid names, so
  // a plain identifier key node is always valid here (a key folding to `Symbol.iterator` /
  // `'App-Key'` never reaches an anchored plan)
  function anchorInitNode(plan, anchorPath = null, initNode = null) {
    // an UNDEFINABLE probe nav init: the anchored read must ride the guard-value spelling
    // (`(null == _globalThis.window ? void 0 : _self).Math`) so the destructure still throws
    // where the source does; the always-defined ctor / receiver bindings below erase that
    // throw. the swap is DEFERRED to host exit (program exit is a backstop): this emitter mutates the AST in place, and
    // an early conditional init would read as a diverging receiver to the per-prop channels
    // still due to visit the pattern (an SE-key extraction declined on it) - the defined-nav
    // render below stays resolvable through the traversal, the flush retypes it in place.
    // bails to the plain defined-nav render when the shared plan cannot guard this nav shape
    const emitted = estreeToBabel(renderResidualAnchor(plan, {
      injectImport: (entry, hintName) => injectPureImport(entry, hintName).name,
      mintRef: () => injector.generateDeclaredRef(anchorPath.scope, anchorPath.node).name,
      cloneHost: node => t.cloneNode(node),
      embed: hostSlot,
    }));
    if (plan.probedNav && initNode && anchorPath) {
      const navNode = peelNestedSequenceExpressions(initNode).tail ?? initNode;
      const guarded = destructureProbeNode?.(navNode, anchorPath);
      if (guarded) pendingProbedAnchorSwaps.push({ emitted, guarded: guarded.node, anchor: plan.anchor, hostNode: anchorPath.node });
    }
    return emitted;
  }

  // drain for the probed-anchor guard swaps: retype the emitted defined-nav init IN PLACE
  // into the guarded member read (`_self.Math` / `_Map` -> `(null == _globalThis.window ?
  // void 0 : _self).Math`). fired at the HOST's exit with that host's node (every per-prop
  // channel of the pattern has dispatched, and a sibling plugin's later lowering hasn't yet
  // cloned the emitted node away), and host-less at program exit as the backstop
  function flushProbedAnchorSwaps(hostNode = null) {
    for (let i = pendingProbedAnchorSwaps.length - 1; i >= 0; i--) {
      const swap = pendingProbedAnchorSwaps[i];
      if (hostNode && swap.hostNode !== hostNode) continue;
      const swapped = estreeToBabel(renderResidualAnchor({ anchor: swap.anchor, guarded: swap.guarded }, {
        cloneHost: node => node,
        embed: hostSlot,
      }));
      for (const key of Object.keys(swap.emitted)) delete swap.emitted[key];
      Object.assign(swap.emitted, swapped);
      pendingProbedAnchorSwaps.splice(i, 1);
    }
  }

  // a MULTI-prop ASSIGNMENT host joins the unconditional trigger where one of its hops names a ctor
  // the targets may lack and a pattern under it would survive as a residual. the flat sibling
  // (`{ Set: S, Promise: { customZ } }`) is claimed by the per-prop channel, which hosts no plan
  // render of its own - the declarator twin routes through the flat-static plan route instead - so
  // the surviving hop kept reading the missing-able ctor off the realm, a TypeError in a realm
  // without it, where the declarator re-anchors on the pure constructor. the init exclusions are the
  // flat-static route's own: a member / logical / optional receiver needs the per-prop
  // intermediate-hop collapse and a selecting one belongs to the per-branch mirror, so only a bare
  // receiver routes here - past the sequence prefixes the plan already peels for itself
  function multiPropAssignmentAnchorCandidate(pattern, init) {
    const tail = unwrapRuntimeExpr(peelNestedSequenceExpressions(init).tail ?? init);
    if (tail?.type !== 'Identifier') return false;
    return pattern.properties.some(item => t.isObjectProperty(item)
      && patternSlotTarget(item.value)?.type === 'ObjectPattern'
      && hopNamesMissingAbleCtor(item, resolveGlobalPure));
  }

  // Ask the shared plan even without a resolved leaf: a constructor replacement, including
  // its guarded form, can need an anchor. The plan leaves an untouched raw hop in its source form.
  // Before children, settle only anchors and symbol extractions that own the receiver read;
  // ordinary hosts wait for leaf dispatch. Skip detached, disabled and already mirrored hosts.
  function tryFlattenProxyHopHost(path, beforeChildren = false) {
    if (path.removed || !path.node || synthPlanDeps.mirroredHosts.has(path.node)) return;
    const isDecl = path.isVariableDeclarator();
    const pattern = isDecl ? path.node.id : path.node.left;
    const init = isDecl ? path.node.init : path.node.right;
    if (!init || pattern?.type !== 'ObjectPattern' || !pattern.properties.length) return;
    const soleHop = pattern.properties.length === 1;
    if (soleHop) {
      const [hopProp] = pattern.properties;
      if (!t.isObjectProperty(hopProp)) return;
      const inner = hopProp.value?.type === 'AssignmentPattern' ? hopProp.value.left : hopProp.value;
      if (inner?.type !== 'ObjectPattern') return;
    } else if (isDecl || path.node.operator !== '='
      || !multiPropAssignmentAnchorCandidate(pattern, init)) return;
    // Replacing an ancestor leaves queued exit paths attached to its old child array.
    if (ancestorChainDetached(path) || isDisabled(path.node)) return;
    if (patternAlreadyProcessed(path.get(isDecl ? 'id' : 'left'), injector, adapter)) return;
    const declaratorNode = isDecl ? path.node : { id: pattern, init, loc: path.node.loc };
    let plan = buildFlattenPlan({ declaratorNode, scope: path.scope, path });
    // a claim that rewrote the host in place left the plan of the pattern it replaced, which would render its
    // consumed properties a second time: a row naming a property the pattern no longer holds plans it anew
    if (isDecl && plan?.outerProps?.some(row => row.prop && !plan.pattern.properties.includes(row.prop))) {
      forgetDestructurePlan(adapter, path.node);
      plan = buildFlattenPlan({ declaratorNode, scope: path.scope, path });
    }
    // A stored realm source only exposes its inner pattern here. Requeue that pattern
    // without retiring verbatim child claims, as the deferred binding does before capture.
    if (beforeChildren && isDecl && !plan?.guarded && plan?.discardSe?.length
      && POSSIBLE_GLOBAL_OBJECTS.has(plan.anchor) && plan.outerProps.every(row => row.kind === 'verbatim')) {
      const anchoredInit = anchorInitNode({ ...plan, prefix: [...plan.anchorSe ?? [], ...plan.discardSe, ...plan.prefix ?? []] }, path);
      forgetDestructurePlan(adapter, path.node);
      path.replaceWith({ ...path.node, id: plan.pattern, init: anchoredInit });
      return;
    }
    // Constructor anchors and symbol extractions own reads that children can replace.
    // A peeled realm hop only exposes its inner pattern; let those claims resolve first.
    if (beforeChildren && (!plan?.anchor || POSSIBLE_GLOBAL_OBJECTS.has(plan.anchor))
      && !plan?.outerProps.some(row => row.kind === 'anchored'
        || row.extractions?.some(extraction => extraction.synth === 'symbol-iterator'))) return;
    // The shared mirror has first claim on the original receiver. A successful mirror
    // also settles this host for its queued exit visit, whose flatten plan is now stale.
    if (tryMirrorFlattenPlan(path, plan)) return;
    if (isDecl) {
      renderDeclaratorFlattenPlan(path, null);
      return;
    }
    if (path.node.operator !== '=') return;
    const peeled = peelToDestructureHost(path);
    if (peeled) {
      cascadeAssignmentExpressionDestructure({ assignPath: path, prop: null, peeled, requireAnchored: !soleHop });
    }
  }

  function tryMirrorFlattenPlan(path, plan) {
    if (!plan?.receiver) return false;
    let leaf = path.get(path.isVariableDeclarator() ? 'id' : 'left');
    if (leaf.node !== plan.pattern) leaf.traverse({
      ObjectPattern(inner) {
        if (inner.node !== plan.pattern) return;
        leaf = inner;
        inner.stop();
      },
    });
    return renderNestedParamSynth({
      prop: leaf.get('properties.0'),
      meta: { kind: 'property', object: plan.receiver, placement: 'static' },
      deps: synthPlanDeps,
      fallbackOnBail: true,
    });
  }

  // for-init+SE full consume: convert the orphan declarator to an SE-sink. the sink init
  // is REBUILT as a bare flattened sequence - transparent wrappers (TS casts) and nested
  // sequence parens are dead on the discarded sink slot, and the bare shape is the
  // plan-canonical sink both emitters emit. the extracted names move onto their own declarators:
  // left on the sink, a binding would read the sink's init as its value
  function convertForInitSESink(declarator, forInitSE, extracted, bindings) {
    foldBuriedProxyHopHosts(declarator.get('init'));
    const { kind } = declarator.parentPath.node;
    declarator.node.id = generateUnusedId();
    declarator.node.init = t.sequenceExpression([...forInitSE.prefix, forInitSE.tail]);
    initializerSlots.set(declarator.node, declarator.node);
    rebindMovedBindings(declarator.insertAfter(extracted), kind, bindings);
  }

  // fold proxy-hop hosts buried in a kept init BEFORE a sink render captures it: both
  // for-init sinks (the flatten route's re-embedded prefix and the per-prop route's cloned
  // memo) print from their assembly-time snapshot, so a later enter-visit rebuild would
  // mutate a node the print no longer reads (matches the unplugin's marked-operand compose)
  function foldBuriedProxyHopHosts(initPath) {
    initPath.traverse({
      AssignmentExpression(assignPath) { tryInPlaceAnchoredRebuild(assignPath); },
    });
  }

  // ZERO-extraction anchored rebuild of a proxy-hop host buried in a KEPT expression slot
  // (a for-init sink's re-embedded SE prefix): no statement machinery needed, the host
  // rebuilds in place, folding the hop exactly like the statement form (an SE-bearing init
  // replays whole via the shared rebuild). invoked from the SINK ASSEMBLY - the
  // post-traverse drain prints the sink from that render, so a later enter-visit rebuild
  // would mutate a node the drain no longer reads
  function tryInPlaceAnchoredRebuild(assignPath) {
    if (!assignmentValueDiscarded(assignPath) || cascadedAssignments.has(assignPath.node)
      || synthPlanDeps.mirroredHosts.has(assignPath.node)) return;
    const fake = { id: assignPath.node.left, init: assignPath.node.right, loc: assignPath.node.loc };
    const plan = buildFlattenPlan({ declaratorNode: fake, scope: assignPath.scope, path: assignPath });
    if (tryMirrorFlattenPlan(assignPath, plan)) return;
    // every extraction kind composes expression-shaped below (a synth reads the anchored
    // ctor, a static binds its pure import) - bailing statics to the default-injection
    // channel demoted them to the weaker native-wins tier
    const extractions = plan?.anchor ? plan.outerProps.flatMap(o => o.extractions ?? []) : null;
    if (!extractions) return;
    // the rebuild replays the replaced tail from the dropped node itself (mirrors the cascade)
    plan.discardSe = null;
    // a rest sentinel on an assignment host is a plain LHS write: declare it (statement
    // hosts declare via their own emit; an in-place fold has no statement slot, so the
    // scope hoist carries it - at the FUNCTION scope, not the loop-body block, since the
    // for-init writes the sentinel before the body block runs)
    const hoistScope = assignPath.scope.getFunctionParent() ?? assignPath.scope.getProgramParent();
    for (const name of prunePatternByPlanAndRest(plan, assignPath.node.left, { ctx: aliasCtxFromPath(assignPath) })) {
      hoistScope.push({ id: t.identifier(name) });
    }
    cascadedAssignments.add(assignPath.node);
    const assignExprs = extractions.map(e => inheritSpan(t.assignmentExpression(
      '=',
      extractionTargetNode(e),
      extractionValueExpr(e, assignPath.node.right, plan, assignPath),
    ), assignPath.node));
    // full consume collapses the host to the assigns sequence. an SE-bearing init keeps its
    // effects verbatim ahead of the assigns - sequence prefixes and a chain-assignment tail,
    // the only SE channels the anchored plan admits - while the dead anchored tail read
    // drops (clones are traversed on insertion, earning their own substitutions)
    if (!plan.pattern.properties.length) {
      const { prefix, tail } = peelNestedSequenceExpressions(assignPath.node.right);
      // an UNDEFINABLE probe nav under a full-consume cascade: ride the guarded first-key
      // read ahead of the first assign, once per pattern - same canon as the declarator host
      const probe = guardCascadeAssignment(assignExprs[0], plan, assignPath);
      // an SE-free init drops whole (its pure prefixes too - the unplugin emitter's collapse
      // replaces the full operand, so keeping a dead literal here would desync the shape)
      const kept = mayHaveSideEffects(assignPath.node.right)
        ? [...prefix, ...isChainAssignment(tail) ? [tail] : []]
        : [];
      const orphaned = assignPath.node;
      const exprs = [...emptiedCascadeRemains(assignPath, probe, kept).map(n => cloneReplayedEffect(n, assignPath)), ...assignExprs];
      assignPath.replaceWith(exprs.length === 1 ? exprs[0] : t.sequenceExpression(exprs));
      t.traverseFast(orphaned, node => { skippedNodes.add(node); });
      return;
    }
    applyAnchoredAssignmentRebuild(plan, assignPath);
    if (assignExprs.length) {
      assignPath.replaceWith(t.sequenceExpression([assignPath.node, ...assignExprs]));
    }
  }

  // a computed `Symbol.X` key cloned into an anchored residual is skip-seeded whole, so the
  // standalone key visitor never touches the CLONE: whether it fired on the ORIGINAL depends
  // on which sibling dispatched the flatten (a rewritten original clones as the injected
  // identifier and needs nothing). a still-raw key re-keys directly - the DECISION is the shared
  // canon (alias and proxy-global spellings of `Symbol` answer like the bare name, a shadowed or
  // SLOT-MUTATED one refuses), only the render is local: a non-well-known name falls to the
  // polyfilled CONSTRUCTOR read (`[_Symbol.foo]`) - raw `Symbol` throws on symbol-less engines
  function anchoredResidualPropKey(key, scope) {
    const name = anchoredResidualSymbolKeyName({ key, computed: true, scope, adapter, path: null });
    if (name === null) return null;
    const wellKnown = resolvePure(symbolStaticMeta(name), null);
    if (wellKnown && isEntryNeeded?.(wellKnown.entry)) {
      return t.cloneNode(injectPureImport(wellKnown.entry, wellKnown.hintName));
    }
    const constructor = resolvePure({ kind: 'global', name: 'Symbol' }, null);
    if (constructor && isEntryNeeded?.(constructor.entry)) {
      return t.memberExpression(t.cloneNode(injectPureImport(constructor.entry, constructor.hintName)), t.identifier(name));
    }
    return null;
  }

  // seed the skip over a rendered residual, EXCEPT the default values it carries: each of those is a
  // claim of its own, and the receiver swap this render performed never answered for it - by the canon
  // a render silences only what it answers. Collected off the RENDERED node, a deep clone of the
  // source pattern, so the source's own nodes are not the ones the walk will meet
  function seedAnchoredResidualSkip(rendered, pattern) {
    const rescued = new Set();
    for (const value of collectPatternDefaultValues(pattern, [])) {
      t.traverseFast(value, node => { rescued.add(node); });
    }
    t.traverseFast(rendered, node => { if (!rescued.has(node)) skippedNodes.add(node); });
  }

  // build the `{ ...leaves } = _Ctor` parts for an anchored-residual prop. the caller wraps them in a
  // VariableDeclarator (declaration host) or an AssignmentExpression statement (assignment host), then
  // skip-seeds the result (the leaves carry no default - the planner bails those - so re-visiting would
  // only risk re-collapsing the binding; matches the unplugin text render's no-re-visit)
  function anchoredResidualNodes(outer, scope) {
    // a residual leaf may be a MEMBER target, legal in the ASSIGNMENT pattern this builds and
    // refused by a builder validator written for the BINDING one - so the properties are set after
    // the node exists rather than passed through it
    const pattern = t.objectPattern([]);
    pattern.properties = outer.residualProps.map(p => {
      const cloned = t.cloneNode(p, true);
      if (cloned.computed) {
        const rekeyed = anchoredResidualPropKey(cloned.key, scope);
        if (rekeyed) cloned.key = rekeyed;
      }
      return cloned;
    });
    return { pattern, binding: anchorInitNode({ anchorPure: outer.anchorPure }) };
  }

  // extraction declarators in plan order. a GLOBAL extraction registers a global alias
  // (member reads through the local keep resolving: `Symbol.iterator` off the extracted
  // `Symbol` -> `_Symbol$iterator`); a static-method extraction registers the body-extract
  // alias so receiver narrowing through the local keeps resolving post-mutation
  function buildExtractionDeclarators(plan, declarator) {
    const extracted = [];
    for (const outer of plan.outerProps) {
      const { extractions } = outer;
      if (extractions) for (const e of extractions) {
        const init = t.cloneNode(extractionValueExpr(e, declarator.node.init, plan, declarator));
        // a pattern-valued symbol extraction destructures the helper result; the deep clone is
        // fresh (not skip-seeded), so its inner polyfillables (a default's instance call) are
        // re-visited on insertion and rewritten like any source pattern - with its PROPERTY
        // nodes claimed so the pipeline doesn't re-enter on the extracted pattern
        const item = t.variableDeclarator(extractionTargetNode(e), init);
        extractionPropOf.set(item, outer.prop);
        extracted.push(item);
      }
      if (outer.kind === 'anchored') {
        const { pattern, binding } = anchoredResidualNodes(outer, declarator.scope);
        const declr = t.variableDeclarator(pattern, binding);
        seedAnchoredResidualSkip(declr, pattern);
        extractionPropOf.set(declr, outer.prop);
        extracted.push(declr);
      }
    }
    return extracted;
  }

  // the probe's member read off the guard value: dotted for identifier-valid names, computed
  // string otherwise. Iterator extractions already read their guarded receiver. The read NODE is skip-seeded -
  // the probe is an already-decided render, and a key naming an instance method (`keys`) would
  // otherwise be re-claimed into a dispatcher call on insertion - while everything INSIDE stays
  // live for nested claims; the shared probe already carries its root-substitution facts
  function probeKeyReadNode(guardNode, probeKey) {
    const read = estreeToBabel(renderAliasHeldProbeRead({
      key: probeKey.name,
      computed: !isValidIdentifierName(probeKey.name),
    }, hostSlot(guardNode)));
    skippedNodes.add(read);
    return read;
  }

  // the hosts this pass collapsed: their `fromFallback` metas were resolved against a selection that
  // is no longer in the tree, so the per-branch route has nothing left to enumerate for them
  const realmCollapsedHosts = new WeakSet();

  // the HOST rewrite: a destructure host whose init is a realm SELECTION reads ONE object, so the
  // selection is dead text and the init becomes the operand every branch yields. applied at this
  // binding's first scoped look at the pattern, which buys two things at once - the pattern is walked
  // before the init, so the branch this drops is skipped before anything mints an import for it, and
  // every route below reads a plain proxy receiver, which is what a pattern of flat ctor slots needs:
  // it holds no nested prop to lead a flatten of its own. It also settles the residual a flatten
  // leaves behind, which keeping the selection would navigate off the PROBE where the plain twin
  // reads the realm (`_globalThis.window.globalThis.Symbol` off-window). The other binding applies
  // the same plan at the same point: dropped on one leg alone, the branch still mints its imports on
  // the other and the two import sets part over dead code
  function collapseRealmSelectingHost(declarator) {
    if (!declarator?.node) return;
    // Both arms yield the same realm. Carry an observable test ahead of the chosen operand.
    const collapses = realmSelectingHostCollapses(
      declarator.node,
      { adapter, injectorState: injector, scope: declarator.scope, path: declarator },
    );
    for (const { container, key, init, operand, test } of collapses) {
      container[key] = t.cloneNode(test ? sequenceExpression([test, operand]) : operand, true);
      realmCollapsedHosts.add(declarator.node);
      t.traverseFast(init, node => { skippedNodes.add(node); });
    }
  }

  // init-side rebuilds of the flatten render, shared ordering-sensitive channels:
  // - ANCHORED residual: rebuild the declarator as `<innerPattern> = <ctorBinding>` - the hop
  //   wrapper and the proxy read are dead (every surviving read goes through the constructor);
  //   the old init subtree is skip-seeded so the detached proxy root doesn't earn a dead
  //   import; an SE-bearing original replays its sequence prefixes and harvested discard-SE
  //   ahead of the anchor read, exactly once (clones are traversed on insertion, so inner
  //   `globalThis` references still earn their substitutions)
  // - UNDEFINABLE probe nav under an anchored FULL consume: the discarded init's read must
  //   still throw where the source does - ride the guarded anchor read ahead of the FIRST
  //   extraction's binding, once per pattern (native throws before any prop read)
  // - SE-bearing chain-root call / chain-assignment in a fully-DISCARDED init: re-emit as a
  //   sequence prefix on the SOLE extraction so the setup still runs, exactly once (a partial
  //   consume keeps the declarator with its init, so the setup already runs there); several
  //   extractions - or a store among the setup - hand it to the statement lift, or to a loop
  //   head's own sink declarator
  function applyAnchoredInitRebuilds(plan, declarator, extracted, patternEmpties) {
    if (plan.anchor && !patternEmpties) {
      const oldId = declarator.node.id;
      const oldInit = declarator.node.init;
      declarator.node.id = plan.pattern;
      // the leaves now read off the anchored init: a leaf asked BEFORE this rebuild (a captured
      // wrapper element's - `[{ Array: { prototype: { at } } }] = [realm()]`) cached the answer it
      // gave off the element, and the requeue must not read that back
      forgetDestructureReceiverTypes?.(plan.pattern);
      const replayed = [...plan.anchorSe ?? [], ...plan.discardSe ?? []].map(node => cloneReplayedEffect(node, declarator));
      const receiver = anchorInitNode(plan, declarator, oldInit);
      const nextInit = replayed.length ? t.sequenceExpression([...replayed, receiver]) : receiver;
      declarator.node.init = nextInit;
      inheritAnchoredRebuildComments({
        oldPattern: oldId,
        newPattern: plan.pattern,
        oldInit,
        newInit: nextInit,
        anchorNode: receiver,
        replayed,
      });
      t.traverseFast(oldInit, node => { skippedNodes.add(node); });
      declarator.requeue();
    }
    const fullConsumeProbeKey = patternEmpties && extracted.length ? probedNavProbeKey(plan) : null;
    let sourceProbe = null;
    if (fullConsumeProbeKey) {
      const navBase = plan.probedNavNode ?? declarator.node.init;
      const probedNavNode = peelNestedSequenceExpressions(navBase).tail ?? navBase;
      const guarded = destructureProbeNode?.(probedNavNode, declarator);
      if (guarded) {
        const [first] = extracted;
        first.init = t.sequenceExpression([probeKeyReadNode(guarded.node, fullConsumeProbeKey), first.init]);
        sourceProbe = guarded;
      }
    }
    if (patternEmpties && plan.discardSe) {
      const forInit = isForInitDeclaration(declarator.parentPath?.parentPath?.node, declarator.parentPath?.node);
      // a loop head's sequence init survives whole as its own sink declarator (`convertForInitSESink`),
      // the discarded setup in it - a replay would run that setup twice
      if (forInitSESinkParts(declarator.node, forInit)) return [];
      // The common source facts exclude the probe's calls, keys and writes. A synth receiver
      // owns its effects separately; neither channel infers ownership from generated nodes.
      const discarded = plan.discardSe.filter(node => !synthReceiverOwnedSe.has(node));
      const replayable = sourceProbe
        ? directClaimProbeEffects({ ...sourceProbe, node: null }, discarded).filter(Boolean) : discarded;
      const replayed = replayable.map(node => cloneReplayedEffect(node, declarator));
      // a SOLE extraction rides the setup inside its own value; SEVERAL readers of one init cannot each
      // hold it, so on a statement host it is handed back to the lift ahead of them all, and in a LOOP
      // HEAD - which hosts no statement - it takes a sink declarator of its own ahead of them, where the
      // source performed the store (`_unused = kw = (eff(), _globalThis), a = ..., b = ...`)
      // ... and an ordinary STORE lifts as its flat twin's does (`s = { C: _Map }; const
      // groupBy = _Map$groupBy`); the loop-header placement remains the shared plan's choice
      // ... and the readers are counted over the PATTERN, not over this render: an instance claim
      // beside the statics binds through the per-prop route and never joins this list, yet it reads
      // the same init - so a prefix carried into the first extraction would run after it
      const readers = extracted.length
        + plan.outerProps.filter(outer => outer.kind === 'consumed' && !outer.extractions?.length).length;
      // An indirect container has no receiver binding: replay its source before the
      // extraction, as the shared fallback's ordinary host does on either emitter.
      const placement = planDiscardedInitPlacement(replayable, {
        readCount: readers,
        forInit,
        carrier: plan.receiver === null ? null : 'value',
      });
      if (placement.placement === 'statements') return replayed;
      if (placement.placement === 'sink') {
        const sink = t.variableDeclarator(generateUnusedId(), replayed.length === 1 ? replayed[0] : t.sequenceExpression(replayed));
        initializerSlots.set(sink, declarator.node);
        extracted.unshift(sink);
      } else if (placement.placement === 'value') {
        const [first] = extracted;
        first.init = t.sequenceExpression([...replayed, first.init]);
      }
    }
    return [];
  }

  // Render the shared nested plan once per declaration host, from leaf dispatch or the host trigger.
  // Extractions follow source order; anchored and rebuilt residuals keep their planned reads.
  // Consumed static/global claims bind the ponyfill directly.
  // eslint-disable-next-line max-statements -- declaration surgery lands the shared plan and its ordered residuals
  function renderDeclaratorFlattenPlan(declarator, prop) {
    let declaration = declarator.parentPath;
    if (!declaration?.isVariableDeclaration()) return false;
    if (flattenedDeclarators.has(declarator.node)) return !!prop && planConsumedProp(prop);
    const plan = buildFlattenPlan({ declaratorNode: declarator.node, scope: declarator.scope, path: declarator });
    if (!plan) return false;
    if (plan.orderedRealmKeys) {
      if (unwrapExportedHost(declaration)) return true;
      const { declarations, privateDeclaration } = renderOrderedRealmKeys(plan, {
        init: declarator.node.init,
        mintRef: () => generateLocalRef(declarator.scope).name,
        mintUnused: () => generateUnusedId().name,
        injectImport: (entry, hint) => injectPureImport(entry, hint).name,
        embed: hostSlot,
      });
      if (privateDeclaration) {
        const statements = declaration.parentPath.insertBefore(estreeToBabel(privateDeclaration));
        rebindLiveDeclarators(statements, declarator.scope);
      }
      installCaptureDeclarators(declarator, declarations.map(node => estreeToBabel(node)));
      return true;
    }
    flattenedDeclarators.add(declarator.node);
    const isForInit = isForInitDeclaration(declaration.parentPath?.node, declaration.node);
    const forInitSE = forInitSESinkParts(declarator.node, isForInit);
    const declCount = declaration.node?.declarations?.length ?? 1;
    const sourceProps = plan.outerProps.map(outer => outer.prop);
    const extracted = buildExtractionDeclarators(plan, declarator);
    const bindingKind = declaration.node.kind;
    const bindings = releaseMovedBindings(declarator, Object.keys(t.getBindingIdentifiers(declarator.node.id)));
    function bound(paths) {
      rebindMovedBindings([declarator, ...paths], bindingKind, bindings);
    }
    prunePatternByPlanAndRest(plan, declarator.node.id, { ctx: aliasCtxFromPath(declarator) });
    let remainingProps;
    // A flattened hop hands its key to the first extracted binding. A rest
    // exclusion still spells the hop itself and prints the key there.
    for (const item of extracted) {
      const sourceProp = extractionPropOf.get(item);
      if (sourceProp) {
        t.inheritsComments(item, sourceProp);
        if (sourceProp.value?.type === 'ObjectPattern') {
          remainingProps ??= new Set(plan.pattern.properties);
          if (!remainingProps.has(sourceProp)) bindKeyComments(item.id, sourceProp);
        }
      }
    }
    // a wrapper a spread keeps alive never EMPTIES: what leaves it (an anchored prop reading its
    // own ctor binding) leaves a `{}` husk that still coerces the slot and lets the spread iterate
    // ... or binds only the sentinels the prune minted over a PURE init: nothing reads them, the
    // init's coercion is spent by the extractions' own reads, and the other leg drops the same
    // residual (`{ w: [, { keys: _unused }] } = { w: [0, Object] }`)
    const patternEmpties = !plan.wrapperSurvives && (!isForInit || declCount > 1 || extracted.length > 0)
      && (plan.pattern.properties.length === 0 || residualHuskIsDead({
        pattern: declarator.node.id,
        init: declarator.node.init,
        isSentinel: id => isUnusedName(id) && !residualKeptSentinels.has(id),
        scope: declarator.scope,
        adapter,
        path: declarator,
      }));
    if (!patternEmpties) collapseRealmSelectingHost(declarator);
    // Rebuilt anchors return the setup that must run before their extracted reads.
    const liftedSetup = applyAnchoredInitRebuilds(plan, declarator, extracted, patternEmpties);
    // seed skippedNodes for the subtree about to be orphaned so scheduled visitor re-entries
    // short-circuit. for-init+SE preserves the init (under a sink id), so its inner
    // Identifier visits (`globalThis` inside `(se(), globalThis)`) still need to fire for
    // substitution - restrict the skip to the pattern (id) in that case. The moved bindings
    // are restored on their rendered declarations rather than registered over stale source ids.
    if (patternEmpties) {
      t.traverseFast(forInitSE ? declarator.node.id : declarator.node, node => { skippedNodes.add(node); });
    }
    // for-init+SE full consume: convert the orphan declarator to an SE-sink
    if (forInitSE && patternEmpties) {
      for (const item of extracted) noteExtractionSource(item, extractionPropOf.get(item), declarator.parentPath, declarator.node);
      convertForInitSESink(declarator, forInitSE, extracted, bindings);
      return !!prop && planConsumedProp(prop);
    }
    // Lift at this declarator's slot, after its earlier siblings. A partial consume
    // keeps its residual beside the extractions; an anchored residual owns its prefix.
    const split = trySplitAroundConsumedDeclarator({
      declaration,
      declarator,
      extractedDeclarators: extracted,
      willRemoveDeclarator: patternEmpties,
      declCount,
      isForInit,
      between: liftedSetup,
      anchored: !!plan.anchor,
      sourceProps,
    });
    if (split) {
      bound(split);
      return !!prop && planConsumedProp(prop);
    }
    // declarator-level insert in for-init keeps loop-header shape; declaration-level insert
    // would wrap for-init in an arrow-IIFE. lift the receiver SE (descending a transparent
    // array wrapper that hides it one ArrayExpression level down) for both partial and full
    // consume - the residual / replacement must not re-run the prefix. an ANCHORED residual
    // owns its SE: the rebuild already replayed it INSIDE the new init, and lifting that
    // sequence to the declaration would hoist the effect above pre-sibling declarator inits
    // (reordering vs the native left-to-right evaluation)
    if (!isForInit && (!plan.anchor || patternEmpties)) {
      liftDeclaratorInitSE(
        t,
        declarator.node,
        declaration,
        { wrapperDies: patternEmpties, between: liftedSetup, collapse: expr => collapseLiftedStore(expr, declaration), adapter },
      );
    }
    const moved = reanchorBlockWrappedDeclaration(declaration, declarator.node);
    if (moved) ({ declaration, declarator } = moved);
    // host wrapped in `export const { ... } = X` - every emitted statement re-exports its
    // bindings. for-init can't host export statements (loop header)
    const declIsExport = !isForInit && declaration.parentPath?.isExportNamedDeclaration();
    if (patternEmpties && declCount === 1 && !isForInit) {
      // single-declarator full consume: replace the declaration with the extraction
      // statements. Keep a single replacement's span as well as its leading comments:
      // the source end places own-line trailing comments before the following statement.
      const stmts = renderDestructureStatements(extracted, {
        kind: declaration.node.kind,
        exported: declIsExport,
        embed: hostSlot,
      }).map(node => estreeToBabel(node));
      const target = declIsExport ? declaration.parentPath : declaration;
      bound(stmts.length === 1 ? target.replaceWith(inheritSpan(stmts[0], target.node)) : target.replaceWithMultiple(stmts));
      return !!prop && planConsumedProp(prop);
    }
    // multi-decl / for-init: declarator-level insert keeps the extractions AT THEIR SOURCE
    // SLOT relative to sibling declarators (a declaration-level insertBefore hoisted them
    // above pre-siblings - a reorder observable when pre-sibling inits carry effects; the
    // loop header forbids statement inserts outright); the post-traverse split drain renders
    // the statement-per-declarator canon and re-applies the export wrap. a single-declarator
    // host keeps the statement-level insert so later same-declaration emissions (an instance
    // residual-extract) anchor after it in dispatch order
    for (const item of extracted) {
      // Ask after anchoring and prefix relocation, against the live residual.
      const after = !patternEmpties
        && destructureResidualFirst([{ source: extractionPropOf.get(item) }], {
          init: declarator.node.init,
          scope: declarator.scope,
          adapter,
          path: declarator,
          anchored: true,
          pattern: plan.pattern,
          sourceProps,
        });
      if (isForInit || declCount > 1) {
        if (isForInit && !after && !patternEmpties && !plan.anchor && !forInitCarries.has(declarator.node)) {
          forInitCarries.set(declarator.node, item);
        }
        noteExtractionSource(item, extractionPropOf.get(item) ?? prop?.node, declaration, declarator.node);
        bound(insertHostDeclarator(declarator, item, { after }));
      } else {
        const newDecls = renderDestructureStatements([item], {
          kind: declaration.node.kind,
          exported: declIsExport,
          embed: hostSlot,
        }).map(node => estreeToBabel(node));
        const host = declIsExport ? declaration.parentPath : declaration;
        const { scope } = host;
        if (after) {
          const inserted = (hostLastAfterInsert.get(host.node) ?? host).insertAfter(newDecls);
          hostLastAfterInsert.set(host.node, inserted.at(-1));
          bound(inserted);
        } else {
          // `insertBefore` is the one insertion here that does NOT carry the declaration's leading
          // comments over - `replaceWith` / `replaceWithMultiple` inherit them on their own, which is
          // why the sibling split paths need nothing
          const lead = declaration.node.leadingComments;
          if (lead?.length) {
            newDecls[0].leadingComments = lead;
            declaration.node.leadingComments = null;
          }
          const inserted = host.insertBefore(newDecls);
          bound(inserted);
          recordHostInsert(declaration.node, inserted[0]);
        }
        // a bodyless host is wrapped into a block by the insert, moving its own declarators
        rebindLiveDeclarators(host, scope);
      }
    }
    if (!extracted.length) bound([]);
    if (patternEmpties) {
      // splice out the emptied declarator in-place; `.remove()` mid-traversal nulls
      // path.parent and crashes babel's virtual-type filter on queued inner Identifiers
      const idx = declaration.node.declarations.indexOf(declarator.node);
      if (idx !== -1) declaration.node.declarations.splice(idx, 1);
    }
    // a surviving multi-declarator host (partial consume / preserved siblings) joins the
    // post-traverse split drain like the flat executor's hosts - the statement-per-declarator
    // canon applies to plan-rendered declarations too
    if (!isForInit && declaration.node?.declarations?.length > 1) flatTouchedMultiDecls.add(declaration);
    return !!prop && planConsumedProp(prop);
  }

  // after extracting a destructured property, if the pattern is now empty
  // (all properties polyfilled, no rest), skip the init node to prevent unused
  // constructor import (e.g., _Promise from { resolve } = Promise)
  function skipEmptyPatternInit(path) {
    const objectPattern = path.parentPath;
    if (objectPattern?.node?.properties?.length > 0) return;
    const parent = objectPattern.parentPath;
    const initNode = parent?.isVariableDeclarator() ? parent.node.init
      : parent?.isAssignmentExpression() ? parent.node.right : null;
    if (initNode) skippedNodes.add(initNode);
  }

  // does a hop above the claimed prop name a ctor the targets may lack? the
  // core's per-hop question, walked up this leg's paths
  function hopChainNamesMissingAbleCtor(prop) {
    for (let pattern = prop.parentPath; pattern?.isObjectPattern() && pattern.parentPath?.isObjectProperty();
      pattern = pattern.parentPath.parentPath) {
      if (hopNamesMissingAbleCtor(pattern.parentPath.node, name => resolvePure({ kind: 'global', name }))) return true;
    }
    return false;
  }

  // memoize a constant-literal receiver into a `_ref` so the surviving residual doesn't keep a
  // duplicate of the (possibly large) literal beside the extract. the SWAP below is the dedup: the
  // literal leaves the residual in this same call, so a sibling leaf resolves `_ref` and never
  // reaches here with the same node (the other leg memoizes by node - its drain renders once per
  // receiver node, after the walk).
  // constant-only, so re-crawling the hoisted clone is inert
  function memoizeSeKeyReceiver({ prop, plan, residualDecl, objectNode }) {
    const ref = generateLocalRef(residualDecl.scope);
    const memoDeclarator = t.variableDeclarator(t.cloneNode(ref), t.cloneNode(objectNode));
    // the memo runs the receiver read now: a plan harvested before it must not replay it
    synthReceiverOwnedSe.add(objectNode);
    if (plan.siblingDeclarator) {
      // sibling host (multi-declarator / for-init): the memo joins the declaration as a PRECEDING
      // declarator at the source slot - a statement insert would hoist the receiver read above
      // earlier sibling inits (an observable getter reorder) or has no slot in a for-head
      const declaratorPath = prop.findParent(pp => pp.isVariableDeclarator());
      memoDeclarators.add(memoDeclarator);
      // ... ahead of whatever that declarator already emitted at its slot
      const firstAtSlot = hostFirstInsert.get(declaratorPath.node);
      (firstAtSlot?.node && !firstAtSlot.removed && firstAtSlot.isVariableDeclarator()
        && firstAtSlot.parentPath?.node === declaratorPath.parentPath?.node ? firstAtSlot : declaratorPath)
        .insertBefore(memoDeclarator);
    } else {
      // ahead of whatever this host already emitted: the init evaluates the hop before the pattern
      // binds a static extracted earlier (the anchor `plantReceiverMemo` takes)
      const statement = residualDecl.parentPath?.isExportNamedDeclaration() ? residualDecl.parentPath : residualDecl;
      const memoAnchor = hostFirstInsert.get(residualDecl.node);
      const anchor = memoAnchor?.node && !memoAnchor.removed && !memoAnchor.isVariableDeclarator()
        && memoAnchor.parentPath?.node === statement.parentPath?.node ? memoAnchor : statement;
      // a standalone memo binds nothing the source named; a bodyless slot's - the slot itself, or the
      // block an earlier insert braced it in, which the drain joins back - leads the host's `var`
      const list = anchor.parentPath;
      const slotJoin = isBodylessStatementSlot(list?.node, anchor.node)
        || (list?.isBlockStatement() && !list.node.loc && isBodylessStatementSlot(list.parentPath?.node, list.node));
      const kind = slotJoin ? residualDecl.node.kind : 'const';
      // the init's own sequence prefix runs before the literal holding the memoized hop
      if (anchor === statement) {
        const declarator = prop.findParent(pp => pp.isVariableDeclarator()).node;
        liftSurvivingResidualPrefix(t, declarator, 'init', statement, adapter);
      }
      anchor.insertBefore(t.variableDeclaration(kind, [memoDeclarator]));
    }
    // bodyless host: the hoist wrapped the body in a block; re-point to the residual (block's last statement)
    if (residualDecl.isBlockStatement()) residualDecl = residualDecl.get('body').at(-1);
    // swap the receiver in the surviving residual for `_ref`, located by identity in the declaration
    let receiverPath = null;
    residualDecl.traverse({
      enter(p) {
        if (p.node !== objectNode) return;
        receiverPath = p;
        p.stop();
      },
    });
    if (receiverPath) receiverPath.replaceWith(t.cloneNode(ref));
    return { residualDecl, receiverArg: ref };
  }

  // does the prop's DIRECT object-pattern host (a declarator's own pattern, no rest) spell several
  // keys with effects? the consumed ones already wear their sentinel, so the count holds all along
  function severalSeKeyProps(prop) {
    const objectPattern = prop.parentPath;
    if (!objectPattern?.isObjectPattern() || !objectPattern.parentPath?.isVariableDeclarator()
      || objectPattern.parentPath.node.id !== objectPattern.node) return false;
    // a SEGMENT the split already cut goes on splitting behind its own key: the interleave holds
    // for every key of the source pattern, whichever segment now carries it
    return patternHasSeveralSeKeys(
      objectPattern.node,
      attachToPrevDeclarator.has(objectPattern.parentPath.node) ? 1 : 2,
      aliasCtxFromPath(objectPattern),
    );
  }

  // native evaluates a destructure PER PROP (key, read, default, next key), so a guarded
  // LIVE default must run BEFORE the following props' key effects. split the residual at the
  // defaulted prop: the props after it move into a NEW destructure declarator (same init)
  // emitted AFTER the guard, restoring the interleave. gated to a DIRECT object-pattern host
  // without rest (rest gathers by exclusion of its own pattern's keys, so moving props out
  // would change what rest collects - those stay batched, a documented boundary)
  function splitResidualAfterDefaultProp({ prop, guardPath }) {
    const objectPattern = prop.parentPath;
    if (!objectPattern.isObjectPattern()) return;
    const hostDeclarator = objectPattern.parentPath;
    if (!hostDeclarator.isVariableDeclarator() || hostDeclarator.node.id !== objectPattern.node) return;
    const segments = planDestructureKeySegments(objectPattern.node, [prop.node]);
    if (!segments || segments.length < 2) return;
    objectPattern.node.properties = segments[0].properties;
    const [segment] = renderDestructureKeySegments(
      segments.slice(1),
      hostDeclarator.node.init,
      { embed: hostSlot, cloneSource: t.cloneNode },
    ).map(node => estreeToBabel(node));
    if (guardPath?.isVariableDeclaration?.()) {
      // catch-born: the guard is a standalone `let` after the residual - the segment follows
      // as its own `let { ... } = _ref;` (the moved props' paths requeue and re-visit there).
      // it INHERITS the catch-born mark so a later defaulted prop inside it keeps the
      // catch-canon fold (`let _refN, x = ...`) instead of a hoisted `var _refN;`
      const segmentDeclaration = t.variableDeclaration(guardPath.node.kind, [segment]);
      catchBornDeclarations.add(segmentDeclaration);
      const [inserted] = guardPath.insertAfter(segmentDeclaration);
      return inserted;
    }
    attachToPrevDeclarator.add(segment);
    const [inserted] = guardPath.insertAfter(segment);
    seKeyTrailingAnchors.set(hostDeclarator.node, inserted);
    return inserted;
  }

  // the statics a flatten already extracted off a hop a capture now holds stand AHEAD of that capture,
  // whose init runs the hop's read: each joins the capture right before its own element, where the
  // source reads that hop (`_ref = { A: .., M: KE.I }, { A } = _ref, s = _Iterator$from, { M } = _ref`).
  // A flatten that ran on the captured declarator itself left them as declarators ahead of it in
  // this same declaration, and statements before it otherwise
  function joinHopStaticsIntoCapture(declaration, first) {
    function ownElement(extracted) {
      const owner = extractionPropOf.get(extracted);
      // Earlier moves remove paths from this same list. Locate the live node first,
      // then materialize only its path instead of retaining a snapshot of all siblings.
      const index = owner ? declaration.node.declarations.findIndex(item => item.id?.type === 'ObjectPattern'
        && item.id.properties.includes(owner)) : -1;
      return index < 0 ? null : declaration.get(`declarations.${ index }`);
    }
    for (let prev = first.getPrevSibling(); prev.node?.type === 'VariableDeclarator';) {
      const element = ownElement(prev.node);
      if (!element) break;
      const next = prev.getPrevSibling();
      const extracted = prev.node;
      const bindings = releaseMovedBindings(prev, Object.keys(prev.getBindingIdentifiers()));
      prev.remove();
      rebindMovedBindings(element.insertBefore(extracted), declaration.node.kind, bindings);
      prev = next;
    }
    for (let prev = declaration.getPrevSibling(); prev.node?.type === 'VariableDeclaration'
      && prev.node.declarations.length === 1;) {
      const [extracted] = prev.node.declarations;
      const element = ownElement(extracted);
      if (!element) break;
      const next = prev.getPrevSibling();
      const bindings = releaseMovedBindings(prev.get('declarations.0'), Object.keys(prev.getBindingIdentifiers()));
      prev.remove();
      rebindMovedBindings(element.insertBefore(extracted), declaration.node.kind, bindings);
      prev = next;
    }
    rebindLiveDeclarators(declaration, declaration.scope);
  }

  // Install a capture's rendered declarators in the source declarator's place. The first keeps that
  // declarator's path and node - keyed records name it - but not its source span: the node binds a
  // minted capture now, which the other binding inserts fresh and spanless, and a span still covering
  // the pattern text the later declarators took would place their reads of the capture ahead of its init
  function installCaptureDeclarators(declarator, nodes) {
    const { kind } = declarator.parentPath.node;
    const privateNodes = declarator.parentPath.parentPath?.isExportNamedDeclaration()
      ? nodes.filter(node => patternBindsOnlyGeneratedNames(node.id, injector)) : [];
    const writes = releaseMovedBindings(declarator, Object.keys(t.getBindingIdentifiers(declarator.node.id)));
    declarator.get('id').replaceWith(nodes[0].id);
    declarator.get('init').replaceWith(nodes[0].init);
    for (const key of ['start', 'end', 'loc', 'range']) delete declarator.node[key];
    forgetDestructurePlan(adapter, declarator.node);
    arrayPlanHosts.delete(declarator.node);
    const paths = [declarator, ...declarator.insertAfter(nodes.slice(1))];
    for (const node of privateNodes) memoDeclarators.add(node === nodes[0] ? declarator.node : node);
    if (privateNodes.length) flatTouchedMultiDecls.add(declarator.parentPath);
    rebindMovedBindings(paths, kind, writes);
    revisitNext(paths.slice(1));
  }

  // Apply the shared retained-default capture through Babel paths and register its local bindings.
  function captureDefaultPatternForExtraction(prop, meta) {
    const capturePlan = planRetainedObjectCapture({
      propPath: prop,
      meta,
      adapter,
      resolvePure,
      parameterCallSites,
      isDisabledProp: isDisabled,
    });
    const defaultPlan = capturePlan?.defaultCapture;
    if (defaultPlan) {
      if (!defaultPlan.body && !defaultPlan.assignment && unwrapExportedHost(defaultPlan.host.parentPath)) return true;
      primeDestructureReceiverTypes(prop);
      const rendered = renderRetainedObjectCapture(capturePlan, {
        mintRef: () => generateLocalRef(prop.scope).name,
        mintDeclaredRef: () => generateRef(prop.scope, prop.node).name,
        injectImport: (pureEntry, hint) => injectPureImport(pureEntry, hint).name,
        resolveGlobalPolyfill: resolveGlobalPure,
        embed: hostSlot,
        ctx: { scope: prop.scope, adapter, path: prop },
        sourceNode: estreeToBabel,
        claimProperties: properties => { for (const item of properties) skippedNodes.add(item); },
      });
      if (rendered?.expression) defaultPlan.host.replaceWith(estreeToBabel(rendered.expression));
      else if (rendered?.statements) {
        const bodyPath = defaultPlan.site.get('body');
        if (!bodyPath.isBlockStatement()) bodyPath.replaceWith(t.blockStatement([t.returnStatement(t.cloneNode(bodyPath.node))]));
        bodyPath.unshiftContainer('body', rendered.statements.map(node => estreeToBabel(node)));
        defaultPlan.site.scope.crawl();
        defaultPlan.site.requeue();
      } else if (rendered) {
        const nodes = rendered.declarations.map(node => estreeToBabel(node));
        const mutable = rendered.mutable.length
          ? t.variableDeclaration('let', rendered.mutable.map(node => estreeToBabel(node))) : null;
        if (defaultPlan.body) {
          if (defaultPlan.host.isVariableDeclarator()) defaultPlan.host.get('id').replaceWith(estreeToBabel(rendered.head));
          else if (defaultPlan.host.isCatchClause()) defaultPlan.host.get('param').replaceWith(estreeToBabel(rendered.head));
          else defaultPlan.host.get('params.0').replaceWith(estreeToBabel(rendered.head));
          const bodyPath = defaultPlan.site.get('body');
          if (defaultPlan.preserveBodyScope) bodyPath.replaceWith(t.blockStatement([t.cloneNode(bodyPath.node)]));
          else if (!bodyPath.isBlockStatement()) bodyPath.replaceWith(t.blockStatement(defaultPlan.expressionBody
            ? [t.returnStatement(t.cloneNode(bodyPath.node))] : [t.cloneNode(bodyPath.node)]));
          bodyPath.unshiftContainer('body', [...mutable ? [mutable] : [], t.variableDeclaration(defaultPlan.kind, nodes)]);
          defaultPlan.site.scope.crawl();
          defaultPlan.site.requeue();
        } else {
          if (mutable) defaultPlan.host.parentPath.insertBefore(mutable);
          installCaptureDeclarators(defaultPlan.host, nodes);
        }
      }
      if (rendered) return true;
    }
    return false;
  }

  // Apply shared captures before extracting a claim, preserving initializer and outer-key order.
  // Declarations keep the capture in the original slot; assignments use the shared expression
  // render. Prime receiver types before moving source patterns across Babel's requeue.
  function capturePatternForExtraction(prop, entry, hintName, kind, meta) {
    const restMethod = restArrayMethodFallback(prop, entry);
    if (restMethod) {
      prop.get('value').replaceWith(t.assignmentPattern(prop.node.value, injectPureImport(restMethod, hintName)));
      return true;
    }
    if (captureDefaultPatternForExtraction(prop, meta)) return true;
    // The complete array plan owns source captures before any per-property rewrite.
    if (renderArrayFlattenPlan(prop)) return true;
    const declarator = destructurePatternHostPath(prop);
    const assignment = declarator?.isAssignmentExpression?.();
    if (!assignment && !declarator?.isVariableDeclarator?.()) return false;
    const declaration = declarator.parentPath;
    // The source prefix precedes even a binding already extracted from this loop header.
    if (meta?.selectedWriter && forInitCarries.has(declarator.node)) flushForInitCarries([declarator.node]);
    const input = {
      pattern: assignment ? declarator.node.left : declarator.node.id,
      init: assignment ? declarator.node.right : declarator.node.init,
      assignment,
      prop: prop.node,
      ctx: aliasCtxFromPath(prop),
      hostPath: declarator,
      declaratorPath: declarator,
      adapter,
      resolveNodeType,
      injectorState: injector,
      kind,
      entry,
      resolvePure,
      meta,
      resolveStaticProp: resolvePolyfillableStaticProp,
      planGuardedNarrow: planGuardedStaticNarrow,
      resolveStaticKey,
      parameterCallSites,
      // A receiver mirror serves properties without consuming their native bindings or keys.
      // Per-prop extractions remove their slot or leave a spent value / sentinel behind.
      isClaimedProp: item => (skippedNodes.has(item) && !retainedClaimProps.has(item) && !synthPlanDeps.mirroredHosts.has(declarator.node))
        || (!!item.value && skippedNodes.has(item.value))
        || injector.hasGeneratedUnusedName(propBindingIdentifier(item.value)?.name),
    };
    const restPlan = planRetainedObjectCapture(input);
    if (restPlan?.keepsNative) return true;
    if (restPlan) {
      primeDestructureReceiverTypes(prop);
      // Capture only the source export names before any private bindings are inserted.
      if (unwrapExportedHost(declaration)) return true;
      const rendered = renderRetainedObjectCapture(restPlan, {
        anchorPure: capturedRealmCtorPure({
          capture: restPlan.capture ?? restPlan.elementPlan?.capture,
          scope: prop.scope,
          adapter,
          path: prop,
          resolveGlobalPolyfill: resolveGlobalPure,
        }),
        mintRef: () => generateLocalRef(prop.scope).name,
        mintDeclaredRef: () => generateRef(prop.scope, prop.node).name,
        injectImport: (pureEntry, hint) => injectPureImport(pureEntry, hint).name,
        embed: hostSlot,
        entry,
        hintName,
        sourceNode: estreeToBabel,
        bind: (source, target, keepsKey, effects) => hostSlot(bindKeyComments(target, source, keepsKey, effects)),
        mintUnused: declared => {
          const id = generateUnusedId();
          if (declared) injector.generateDeclaredRef(prop.scope, prop.node, t.cloneNode(id));
          return id.name;
        },
        claimProperties: properties => { for (const item of properties) skippedNodes.add(item); },
        noteStaticAlias: (name, aliasEntry) => injector.registerBodyExtractAlias(name, aliasEntry, prop.scope.getBinding(name)),
        noteRefAlias: (name, ctor) => injector.registerGlobalAlias(name, ctor, { trusted: true, minted: true }),
        ctx: { scope: prop.scope, adapter, path: prop },
      });
      if (rendered.expression) {
        // A complete leaf is stable as statements. A split capture still owns native
        // siblings; keep that group together so both bindings leave those reads native.
        const statement = (restPlan.nestedRest && restPlan.exclusions || restPlan.capture && (!restPlan.capture.splitCapture
          || restPlan.capture.inlineLeaf || restPlan.capture.ancestors.every(level => level.pattern.properties.length === 1)))
          && rendered.expression.type === 'SequenceExpression'
          && assignmentInStatementPosition(declarator)
          ? peelToExpressionStatement(declarator)?.exprStmt : null;
        if (statement) {
          const statements = rendered.expression.expressions.map(item => t.expressionStatement(estreeToBabel(item)));
          if (isBodylessStatementSlot(statement.parentPath.node, statement.node)) {
            statement.replaceWith(estreeToBabel(bodylessSlotReplacement(statement.node, statements.map(hostSlot))));
          } else statement.replaceWithMultiple(statements);
        } else declarator.replaceWith(estreeToBabel(rendered.expression));
        return true;
      }
      installCaptureDeclarators(declarator, rendered.declarations.map(node => estreeToBabel(node)));
      if (restPlan.capture || restPlan.arrayCapture) noteSlotMemoHost(declaration, declarator.node);
      joinHopStaticsIntoCapture(declaration, declarator);
      return true;
    }
    if (assignment) return false;
    if (kind !== 'instance' && !(kind === 'static' && computedKeyHasSideEffects(prop.node, aliasCtxFromPath(prop)))) return false;
    const arrayPlan = buildNestedDestructurePlan({
      arrayPath: declarator,
      adapter,
      injectorState: injector,
      captureFor: { prop: prop.node, pattern: prop.parentPath.node, kind },
    })?.array.capture;
    const plan = arrayPlan ?? planKeyedClaimCapture(input);
    if (!plan) return false;
    primeDestructureReceiverTypes(prop);
    if (unwrapExportedHost(declaration)) return true;
    const render = arrayPlan ? renderArrayWrapperCapture : renderNestedKeyedPatternCapture;
    const rendered = render(plan, {
      mintRef: () => generateLocalRef(prop.scope).name,
      embed: hostSlot,
    });
    const capture = estreeToBabel(rendered.capture);
    const nodes = rendered.elements.flatMap(element => element.declarator ? estreeToBabel(element.declarator) : []);
    const leafAlias = capturedLeafCtorAlias({
      capture: plan,
      rendered,
      leafPattern: prop.parentPath.node,
      kind,
      meta,
      ctx: { scope: prop.scope, adapter, path: prop },
    });
    if (leafAlias) injector.registerGlobalAlias(leafAlias.ref, leafAlias.ctorName, { trusted: true, minted: true });
    installCaptureDeclarators(declarator, [t.variableDeclarator(capture.id, declarator.node.init), ...nodes]);
    joinHopStaticsIntoCapture(declaration, declarator);
    return true;
  }

  // the extraction lands AHEAD of the residual, and the receiver's sequence prefix has to land
  // ahead of BOTH: the source ran it before the pattern bound anything, and the residual keeping it
  // lets the effect read the binding this extraction just wrote. a MULTI-declarator host cannot
  // take the pair above its pre-siblings, so it splits at the slot and the two land inside that split
  function insertExtractionAheadOfResidual({
    residualDecl,
    anchor,
    node,
    isExport,
    declaratorNode,
    extractedDeclarators,
  }) {
    const decls = residualDecl.node?.declarations;
    const idx = declaratorNode && Array.isArray(decls) ? decls.indexOf(declaratorNode) : -1;
    // only an EFFECTFUL pre-sibling forces the split: the pair may not hoist over an init the source
    // runs first. quiet ones (this pipeline's own extractions among them) are free to follow it
    const residualCtx = { scope: residualDecl.scope, adapter, path: residualDecl };
    const pinnedBySibling = idx > 0 && decls.slice(0, idx).some(declarator => mayHaveSideEffects(declarator.init, residualCtx));
    if (pinnedBySibling && !isExport && !isForInitDeclaration(residualDecl.parentPath?.node, residualDecl.node)
      && statementListOf(residualDecl.parentPath?.node)) {
      const { prefix, tail } = peelNestedSequenceExpressions(declaratorNode.init);
      const lifted = prefix.length ? renderLiftedPrefix(prefix, residualCtx, hostSlot) : null;
      if (prefix.length) declaratorNode.init = tail;
      return splitDeclarationAtSlot({
        declaration: residualDecl,
        idx,
        keepSlot: true,
        sePrefix: lifted ? [estreeToBabel(lifted)] : [],
        extractedDeclarators,
      });
    }
    // a bodyless control slot is braced first, so the lift has a list to land in and the effect
    // stays conditional - the brace the plain declaration route performs for the same reason
    const host = statementListOf(anchor.parentPath?.node) ? anchor : ensureExprStmtInBlock(anchor);
    liftSurvivingResidualPrefix(t, declaratorNode, 'init', host, adapter);
    return host.insertBefore(node);
  }

  // keep a destructure key IN the residual pattern (its value renamed to `_unused`) and extract the
  // polyfill into a preceding `const <local> = ...`. used for a side-effecting computed key (the effect
  // runs once, in source order, in the kept key) AND for a nested INSTANCE method (the polyfill
  // `_m(receiver)` needs the receiver, which the residual preserves). leaves the residual destructure
  // (siblings + receiver) intact - "polyfill always wins" without reordering effects.
  // Returns false when it can't safely extract (no binding name, or an
  // instance receiver that isn't a bare Identifier -> would double-evaluate, since the residual reads it
  // too); the caller then leaves it native
  // eslint-disable-next-line max-statements -- sequential residual-shaping steps
  function keepKeyInResidual({ prop, kind, entry, hintName, declaration, plan, objectNode, typedNav = false }) {
    const keyReadPlan = kind === 'instance' || (kind === 'static' && computedKeyHasSideEffects(prop.node, aliasCtxFromPath(prop)))
      ? destructureKeyReadPlan(prop, aliasCtxFromPath(prop)) : null;
    // ... a pattern-valued iterator claim reads the same way, destructuring the helper result there
    const keyedPattern = keyReadPlan?.sole && isSymbolIteratorPatternClaim(prop.node, entry) ? prop.node.value : null;
    if (keyReadPlan?.sole && (propBindingIdentifier(prop.node.value) || keyedPattern)) {
      const declarator = prop.parentPath.parentPath;
      const { proven, discarded, inlineReceiver, reuseReceiver, storeReceiver } = keyedReadEvaluation(keyReadPlan, {
        init: declarator.node.init,
        hostPath: declarator,
        readsReceiver: kind === 'instance',
        ctx: aliasCtxFromPath(prop),
      });
      const receiverRef = inlineReceiver ? keyReadPlan.receiver
        : keyReadPlan.reuseReceiver ? t.identifier(unwrapRuntimeExpr(keyReadPlan.receiver).name)
        : discarded ? null : keyReadPlan.exported ? generateRef(prop.scope, prop.node) : generateLocalRef(prop.scope);
      let read = kind === 'instance'
        ? t.callExpression(instanceLookup(entry, hintName, prop), [t.cloneNode(receiverRef)])
        : t.cloneNode(injectPureImport(entry, hintName));
      // the bound name registers as the static's alias, as an extraction's does: a later call off it
      // narrows by the static's known return (`from(x).at(-1)`)
      if (kind === 'static') {
        const { name } = propBindingIdentifier(prop.node.value);
        injector.registerBodyExtractAlias(name, entry, prop.scope.getBinding(name));
        if (prop.node.value.type === 'AssignmentPattern') noteRenderRetiredWrites(prop.node.value.right);
      }
      if (kind === 'instance' && prop.node.value.type === 'AssignmentPattern') {
        read = buildInstanceDefaultGuard(t, {
          call: read,
          defaultNode: t.cloneNode(prop.node.value.right),
          ref: generateRef(prop.scope, prop.node),
          defaultName: propBindingIdentifier(prop.node.value).name,
        });
      }
      // a single instance leaf binds its own dispatch over the helper result, as the extraction does
      const keyedLeaf = keyedPattern && symbolIteratorInstanceLeaf({
        value: keyedPattern,
        resolvePure,
        isDisabled,
        keyNameOf: propertyKeyName,
      });
      if (keyedLeaf) read = instanceLeafCall(keyedLeaf, read, prop.scope);
      const binding = keyedLeaf ? t.identifier(keyedLeaf.localName)
        : keyedPattern ? clonePatternClaimed(keyedPattern) : t.cloneNode(propBindingIdentifier(prop.node.value));
      const rendered = renderKeyedDestructureRead({
        receiverName: receiverRef?.name,
        // Move the receiver so a pending anchored guard still updates this exact node.
        receiver: hostSlot(keyReadPlan.receiver),
        binding: hostSlot(bindKeyComments(binding, prop.node, false, keyReadPlan.keys)),
        keys: keyReadPlan.keys.map(key => hostSlot(t.cloneWithoutRetiring(key))),
        read: hostSlot(read),
        storeReceiver,
        reuseReceiver,
        proven,
        // what discarding an unread receiver runs moves the same way: the requeue renders its claims,
        // and the rest of the receiver leaves unvisited
        discarded: discarded?.map(node => hostSlot(node)),
      }).map(node => estreeToBabel(node));
      const sourcePattern = declarator.node.id;
      const bindings = releaseMovedBindings(declarator, Object.keys(t.getBindingIdentifiers(sourcePattern)));
      const inserted = rendered.length > 1 ? declarator.insertBefore(rendered[0]) : [];
      declarator.node.id = rendered.at(-1).id;
      declarator.node.init = rendered.at(-1).init;
      rebindMovedBindings([...inserted, declarator], declaration.node.kind, bindings);
      t.traverseFast(sourcePattern, node => { skippedNodes.add(node); });
      declarator.requeue();
      return true;
    }
    if (!plan) return false;
    // a MULTI-declarator host whose claimed declarator is consumed WHOLE joins the post-traverse
    // split like every other route: the memo and the extraction this function plants would otherwise
    // stay welded to the source's siblings in one declaration, where the other leg prints a statement
    // per binding (`const [{ at: m }] = [arr.flat()], zTail = 1`)
    // ... but a residual that SURVIVES as a sentinel keeps the comma join: the memo, that residual and
    // the extraction are one group on both legs there, and only a declarator consumed WHOLE splits
    // ... where the residual SURVIVES, the join is the slot memo's: the memo ahead, then one
    // declaration - residual, extraction, trailing siblings (the split reads the pattern it finds)
    if (declaration.node?.declarations?.length > 1 && plan.memoizeReceiver) {
      noteSlotMemoHost(declaration, prop.findParent(pp => pp.isVariableDeclarator())?.node);
    }
    const extractAfterResidual = destructureResidualFirst([{
      captureInResidual: kind === 'instance' && !!objectNode && inSlotMemoRefs.has(objectNode),
    }], {
      keyFirst: prop.node.computed && computedKeyHasSideEffects(prop.node, { scope: prop.scope, adapter, path: prop }),
      init: prop.findParent(pp => pp.isVariableDeclarator())?.node.init,
      scope: prop.scope,
      adapter,
      path: prop,
    });
    const valueNode = propBindingIdentifier(prop.node.value);
    // a pattern-valued `[Symbol.iterator]` prop consumes like the identifier form, destructuring
    // the helper RESULT (`{ next } = _getIteratorMethod(recv)`): value-correct on modern engines
    // (the helper returns the same method a raw read yields) and polyfill-visible where a raw
    // `recv[_Symbol$iterator]` read misses native iterators. get-iterator-method ONLY (a
    // Maybe-dispatch helper returns a dispatcher, not the native method). every memoize arm is
    // pattern-compatible (the memo reads the receiver ONCE into `_ref`; extraction and residual
    // both read the ref). A source sibling hosts the pattern declarator at the same source slot,
    // and its cloned defaults remain live for the ordinary visitor.
    const patternValue = !valueNode && isSymbolIteratorPatternClaim(prop.node, entry) ? prop.node.value : null;
    if (!valueNode && !patternValue) return false;
    // the deep clone is fresh (not skip-seeded), so its inner polyfillables (a default's
    // instance call) are re-visited on insertion and rewritten like any source pattern.
    // its PROPERTY nodes are claimed, though: the re-visit must not re-enter the destructure
    // pipeline on the extracted pattern (`{ name } = _getIteratorMethod(x)` would re-extract
    // `name` through the whole-init memo, diverging from the unplugin emitter's rendered copy) -
    // value subtrees stay live, so defaults keep polyfilling
    // the SAME question the plan asks for a proxy receiver, asked here for the receivers the plan
    // never sees (`= Array` / a plain object reach the synth through this route). one helper, so the
    // two producers cannot drift apart on it
    const instanceLeaf = patternValue
      ? symbolIteratorInstanceLeaf({ value: patternValue, resolvePure, isDisabled, keyNameOf: propertyKeyName })
      : null;
    function bindingLhs() {
      const id = instanceLeaf ? t.identifier(instanceLeaf.localName)
        : patternValue ? clonePatternClaimed(patternValue) : t.cloneNode(valueNode);
      return plan.eliminateResidual || consumeKey ? bindKeyComments(id, prop.node, false, keyReadPlan?.keys) : id;
    }

    // an `insertBefore` below auto-wraps a bodyless control body (`if (c) var {...}=R`) in a block and
    // re-points THIS path at the wrapping block (whose `.kind` is undefined). the memoize hoist inserts
    // EARLY (before the kind read + the extract insert), so track the residual declaration separately and
    // re-resolve it after the block-conversion; the static / non-memoize path inserts last, so it is unaffected
    let residualDecl = declaration;
    let receiverArg = objectNode;
    if (plan.memoizeReceiver) ({ residualDecl, receiverArg } = memoizeSeKeyReceiver({ prop, plan, residualDecl, objectNode }));
    const consumeKey = !!keyReadPlan?.consumeKey && receiverArg.type === 'Identifier';
    let polyfillValue;
    // catch-born hosts fold the default-guard test ref into the extracted `let` (block-scoped,
    // no `var` hoist) - the catch-canon shape both emitters emit; other hosts hoist `var _ref;`
    let foldedTestRef = null;
    let instanceDefaultLive = false;
    if (kind === 'instance') {
      // the polyfill `_m(receiver)` re-references the receiver (the residual reads it too). the planner
      // (`planSideEffectKeyStrategy`) already admitted only re-referenceable receivers, so clone directly -
      // no local re-check (a duplicate gate here once drifted from the planner and left a literal native)
      polyfillValue = markThrowingExtraction(t.callExpression(instanceLookup(entry, hintName, prop), [t.cloneNode(receiverArg)]));
      // the clone stays LIVE: the default arm is code the source runs when the dispatch answers
      // undefined, so a claim inside it is polyfilled like any other (`m = _flat(recv) === void 0
      // ? (_push(log).call(log, 'dead'), 0) : m` - the other leg's own answer)
      if (!patternValue && prop.node.value?.type === 'AssignmentPattern') {
        instanceDefaultLive = true;
        const defaultClone = t.cloneNode(prop.node.value.right);
        // ... but only where the born declaration can CARRY an initializer-less declarator: the fold
        // adds the test ref as one, and a relocated loop head keeps the source's `const`, where that
        // is a syntax error. those take the hoisted `var` the other leg emits
        const catchBorn = catchBornDeclarations.has(declaration.node) && declaration.node.kind !== 'const';
        const ref = catchBorn ? generateLocalRef(prop.scope) : generateRef(prop.scope, prop.node);
        if (catchBorn) foldedTestRef = ref;
        polyfillValue = buildInstanceDefaultGuard(t, { call: polyfillValue, defaultNode: defaultClone, ref, defaultName: valueNode?.name });
      }
    } else {
      // global ctor (`{ [(eff(), 'Promise')]: P } = globalThis`): register a GLOBAL alias so member reads
      // re-polyfill (`P.allSettled` -> the pure static). ALSO registering it as a body-extract alias would
      // clobber that and leave the member read raw against the bare ctor (which lacks the static) -> a
      // TypeError on ie:11. static method (`{ [(eff(), 'from')]: from } = Array`): body-extract alias so
      // post-rewrite narrowing resolves the extracted local. both bind the local to the pure import
      // (`const P = _Promise` / `const from = _Array$from`) and keep the SE-key as a `_unused` residual
      if (kind === 'global') {
        // a refused registration (conditional `var` decl) only withholds the member-narrow hint;
        // the SE-key extraction itself stays (value-correct, and the key effect runs in place)
        registerDeclAliasIfSound({
          injector,
          adapter,
          kind: declaration.node.kind,
          localName: valueNode.name,
          hint: hintName,
          stmtPath: declaration,
          binding: adapter.getBinding({ scope: prop.scope, name: valueNode.name }),
        });
      } else injector.registerBodyExtractAlias(valueNode.name, entry, prop.scope.getBinding(valueNode.name));
      const pure = injectPureImport(entry, hintName);
      // No copy carries a static's dead default; retire its source writes explicitly.
      if (!patternValue && prop.node.value?.type === 'AssignmentPattern') noteRenderRetiredWrites(prop.node.value.right);
      polyfillValue = t.cloneNode(pure);
    }
    const bindingKind = residualDecl.node.kind;
    const bindings = releaseMovedBindings(
      prop.findParent(item => item.isVariableDeclarator()),
      Object.keys(t.getBindingIdentifiers(bindingLhs())),
    );
    function bound(paths) {
      rebindMovedBindings(paths, bindingKind, bindings);
      return paths;
    }
    // dead residual: this leaf is the declaration's only binding and the init has no effect to preserve, so
    // the destructure binds nothing observable - replace the whole declaration with just the extracted binding
    if (plan.eliminateResidual) {
      const isExport = declaration.parentPath?.isExportNamedDeclaration();
      const declarators = [
        ...foldedTestRef ? [t.variableDeclarator(t.cloneNode(foldedTestRef))] : [],
        t.variableDeclarator(bindingLhs(), instanceLeafCall(instanceLeaf, polyfillValue, prop.scope)),
      ];
      const hostDeclarator = prop.findParent(pp => pp.isVariableDeclarator());
      // a SIBLING declarator keeps the declaration: the extraction takes the dead slot in place and
      // the split renders it as its own statement, the shape the sole-declarator host emits directly.
      // `replaceWithMultiple`, not a splice: the extracted value carries a CLONED receiver whose inner
      // globals and instance calls only substitute if the new nodes are re-queued for the traversal
      if (declaration.node.declarations.length > 1 && hostDeclarator?.node) {
        // a NESTED claim keeps the declarator NODE and rewrites it in place: replacing it detaches
        // a pattern the traversal still holds queued paths into (the hop props above this leaf),
        // and the first of them asks babel for a parent that no longer exists. the declarator
        // identity survives the rewrite, so those paths stay answerable and our own skip set
        // keeps them from re-entering. the receiver here is spelled by the extraction itself
        // (nothing to re-queue for substitution), which is what makes the in-place shape sound.
        // a catch-born fold's test ref is a LEADING initializer-less declarator: it goes in BEFORE
        // the rewritten one (`let _ref3, m = ...`, the sole-declarator host's own order), never
        // through `replaceWithMultiple`, which nulls the host path under the same queued paths
        const binding = declarators.at(-1);
        if (prop.parentPath?.node !== hostDeclarator.node.id) {
          const dropped = hostDeclarator.node.id;
          hostDeclarator.node.id = binding.id;
          hostDeclarator.node.init = binding.init;
          t.traverseFast(dropped, node => { skippedNodes.add(node); });
        } else {
          // Keep the parent path alive for queued children when one declarator replaces one.
          // replaceWithMultiple nulls that path even for a single replacement.
          hostDeclarator.replaceWith(binding);
        }
        if (declarators.length > 1) bound(hostDeclarator.insertBefore(declarators.slice(0, -1)));
        bound(hostDeclarator);
        flatTouchedMultiDecls.add(declaration);
        return true;
      }
      const [extracted] = renderDestructureStatements([declarators], {
        kind: declaration.node.kind,
        exported: isExport,
        embed: hostSlot,
      }).map(node => estreeToBabel(node));
      bound((isExport ? declaration.parentPath : declaration).replaceWith(extracted));
      return true;
    }
    if (consumeKey) polyfillValue = estreeToBabel(renderKeyedDestructureRead({
      receiverName: receiverArg.name,
      receiver: hostSlot(t.cloneNode(receiverArg)),
      binding: hostSlot(bindingLhs()),
      keys: keyReadPlan.keys.map(key => hostSlot(t.cloneNode(key))),
      read: hostSlot(polyfillValue),
      proven: keyedReadReceiverProven({ init: objectNode, hostPath: prop, adapter }),
    }).at(-1).init);
    // SEVERAL SE keys on one pattern interleave: native runs key, read, key, read, and the dispatch
    // reads the property too - so each claim's extraction follows its own key's segment of the
    // residual, the split the live default already takes (`{ [k]: _unused } = _ref, s = _at(_ref),
    // { [k2]: _unused2 } = _ref, f = ..., { z } = _ref` - the other leg's shape)
    // ... an INSTANCE claim's interleave: a static binds its pure with no read of the receiver, and a
    // catch-born host keeps the catch canon (its guard ref folds into the relocated `let`)
    const segmented = kind === 'instance' && !foldedTestRef && !catchBornDeclarations.has(residualDecl.node)
      && severalSeKeyProps(prop);
    // A direct default can split its following properties behind the guard. The first
    // nested leaf without retained keys follows the ordinary extraction order, ahead
    // of its outer siblings; a later leaf cannot move past preceding residual reads.
    const defaultAfterKey = instanceDefaultLive && destructureDefaultAfterResidual(prop, !!keyReadPlan);
    if (plan.siblingDeclarator || (defaultAfterKey && !foldedTestRef) || segmented) {
      // a preceding statement is impossible (loop header) or unsafe (a multi-declarator instance receiver
      // bound earlier in the same declaration would TDZ-fault) - bind the polyfill as a trailing sibling
      // IMMEDIATELY AFTER the consumed declarator: a later declarator of the same declaration may read
      // the extracted name (`var { [(SE, 'flat')]: flat } = arr, viaFlat = flat`), and an end-of-declaration
      // append would hand it the pre-init value (undefined on var, TDZ throw on let/const). `insertAfter`
      // (not a raw splice) re-queues the new declarator for the active traversal, so a nested instance /
      // static / global inside the cloned receiver gets re-visited and polyfilled - matching the
      // standalone branch's `insertBefore` re-traversal, and the consumed / unplugin paths.
      // a LIVE-defaulted extraction takes this arm on a standalone host too: it must evaluate
      // AFTER the kept key's side effect (native reads the key first, then fires the default)
      const trailing = t.variableDeclarator(bindingLhs(), instanceLeafCall(instanceLeaf, polyfillValue, prop.scope));
      const hostDeclarator = prop.findParent(pp => pp.isVariableDeclarator());
      noteExtractionSource(trailing, prop.node, hostDeclarator.parentPath, hostDeclarator.node);
      if (!wholeInitMemoized.has(hostDeclarator.node)) attachToPrevDeclarator.add(trailing);
      // successive pairs from the SAME declarator keep source order: anchor each insert on the
      // previously inserted trailing, not the declarator (which would reverse them)
      // ... and the first one on the declarator's LIVE path: a slot memo that braced an unbraced body
      // left the held path under the wrapper, where an inserted sibling resyncs to no list at all
      const previous = seKeyTrailingAnchors.get(hostDeclarator.node);
      const anchor = previous
        ?? reanchorBlockWrappedDeclaration(hostDeclarator.parentPath, hostDeclarator.node)?.declarator ?? hostDeclarator;
      // a host memoized WHOLE reads its residual off the ref, so the extraction lands AHEAD of that
      // residual - the partial-memo canon both legs print (`const _ref = mk(); const at = _at(_ref);
      // const { other } = _ref;`); a source sibling host keeps the extraction behind its residual
      const [inserted] = wholeInitMemoized.has(hostDeclarator.node) && !previous
        ? anchor.insertBefore(trailing) : anchor.insertAfter(trailing);
      bound(inserted);
      seKeyTrailingAnchors.set(hostDeclarator.node, inserted);
      if (instanceDefaultLive || segmented) splitResidualAfterDefaultProp({ prop, guardPath: inserted });
    } else if (defaultAfterKey) {
      // catch-born host: the separate `let _ref2, i = ...` line lands AFTER the relocated
      // residual (the kept key's effect runs first) - the catch-canon shape the unplugin emitter emits
      const extracted = t.variableDeclaration(residualDecl.node.kind, [
        t.variableDeclarator(t.cloneNode(foldedTestRef)),
        t.variableDeclarator(bindingLhs(), instanceLeafCall(instanceLeaf, polyfillValue, prop.scope)),
      ]);
      const [guardPath] = bound(residualDecl.insertAfter(extracted));
      splitResidualAfterDefaultProp({ prop, guardPath });
    } else {
      const isExport = residualDecl.parentPath?.isExportNamedDeclaration();
      const extracted = t.variableDeclaration(residualDecl.node.kind, [
        ...foldedTestRef ? [t.variableDeclarator(t.cloneNode(foldedTestRef))] : [],
        t.variableDeclarator(bindingLhs(), instanceLeafCall(instanceLeaf, polyfillValue, prop.scope)),
      ]);
      const anchor = isExport ? residualDecl.parentPath : residualDecl;
      const node = isExport ? t.exportNamedDeclaration(extracted, []) : extracted;
      if (isExport && exportMemoHosts.has(residualDecl.node) && !foldedTestRef) {
        // the memo stands ahead as a local statement, so the extraction takes the memo declarator's
        // own slot: behind the residual, in the exported declaration (`const _ref = eff(); export
        // const { [k]: _unused, z } = _ref, s = _at(_ref);` - the sibling-declarator join)
        const hostDeclarator = prop.findParent(pp => pp.isVariableDeclarator());
        const [trailing] = extracted.declarations;
        noteExtractionSource(trailing, prop.node, hostDeclarator.parentPath, hostDeclarator.node);
        const [inserted] = bound((seKeyTrailingAnchors.get(hostDeclarator.node) ?? hostDeclarator).insertAfter(trailing));
        seKeyTrailingAnchors.set(hostDeclarator.node, inserted);
      } else if (!foldedTestRef && residualDecl.node?.declarations?.length > 1) {
        // a SIBLING-declarator host keeps the extraction AT ITS SOURCE SLOT: a statement ahead of the
        // declaration would overtake the earlier declarators (the flatten route's own rule), so the
        // pure binds as the declarator before its host and the split renders it as a statement there
        // - behind the receiver's own prefix, which opens that group where the source ran it, and
        // under an EXPORT wrapper the split re-applies (the prefix a plain statement ahead of it)
        const hostDeclarator = prop.findParent(pp => pp.isVariableDeclarator());
        const [ahead] = extracted.declarations;
        noteExtractionSource(ahead, prop.node, hostDeclarator.parentPath, hostDeclarator.node);
        recordSplitLiftedPrefix(hostDeclarator.node, ahead.id, ahead);
        bound(insertHostDeclarator(hostDeclarator, ahead));
        flatTouchedMultiDecls.add(residualDecl);
      } else if (extractAfterResidual) {
        // successive props of one declaration keep SOURCE order: each insert anchors on the
        // previously inserted statement, not on the residual (which would reverse them)
        const [inserted] = bound((afterResidualAnchors.get(residualDecl.node) ?? anchor).insertAfter(node));
        afterResidualAnchors.set(residualDecl.node, inserted);
      } else {
        bound(insertExtractionAheadOfResidual({
          residualDecl,
          anchor,
          node,
          isExport,
          declaratorNode: prop.findParent(pp => pp.isVariableDeclarator())?.node ?? null,
          extractedDeclarators: extracted.declarations,
        }));
      }
    }
    // a TYPED user nav, a built-in surface hop and a whole-memoized host are spelled by the
    // extraction itself, so the consumed leaf has no reason to stay: a `_unused` sentinel there
    // would READ the hop a second time and fire its getter twice. the leaf LEAVES and the levels
    // it empties cascade out, exactly what the static flatten prints
    // (`{ Array: { from }, keep } = box` -> `const from = _Array$from; const { keep } = box;`).
    // a REST sibling still keeps its sentinel - rest gathers what the pattern did not name
    // ... and a leaf under hops the EXTRACTION re-spells for free (a built-in surface, an alias it
    // memoized) is in the same position: the sentinel would re-read what costs nothing to read
    const hostDeclarator = prop.findParent(item => item.isVariableDeclarator());
    const navReceiver = prop.parentPath.parentPath?.isObjectProperty?.()
      ? resolveNestedReceiverNode(prop, { allowNavSegments: true, adapter }) : null;
    const chained = entry === 'get-iterator-method' || typedNav || hopChainNamesMissingAbleCtor(prop)
      || wholeInitMemoized.has(hostDeclarator?.node)
      || surfaceRespelledHosts.has(hostDeclarator?.node)
      || (!!navReceiver && dispatchMayReadNav(prop, navReceiver, { isOwnAlias: isOwnPureAlias, adapter }));
    // ... and only a leaf whose own key evaluates nothing: an EFFECTFUL key runs where it stands, so
    // that leaf retires to a sentinel below like any other kept key
    if (consumeKey || plan.consumeResidualRead || (chained && !hasRestSiblingExcept(prop.parent.properties, prop.node)
      && !computedKeyHasSideEffects(prop.node, aliasCtxFromPath(prop)))) {
      const hostId = hostDeclarator?.node?.id;
      skippedNodes.add(prop.node);
      removePatternSlot(prop);
      // A captured instance read leaves its enclosing coercion and wrapper evaluation in place.
      if (hostId && !plan.consumeResidualRead) {
        pruneEmptiedHopProps(hostId, { mint: generateUnusedId, ctx: aliasCtxFromPath(prop) });
      }
      // ... and a host pattern the claim emptied WHOLE binds nothing: with a pure init it leaves -
      // the claim's own read already coerced the receiver, so the empty pattern's throw on a nullish
      // one is spent, a declarator binding nothing beside one that binds is a shape the standard
      // destructuring lowering miscompiles, and the other leg drops the same husk (`let {} = r`)
      // ... dropped AFTER the traversal: paths into the removed subtree are still queued, and
      // babel asks a removed node for its parent before this emitter's own guards run
      // in a LOOP HEAD there is nowhere to lift to, so an emptied host carrying an EFFECT stays as
      // the `_unused` sink instead of leaving
      // ... a for-x HEAD declarator has no init and is the loop's `left`: it never leaves this way
      if (hostId?.type === 'ObjectPattern' && !hostId.properties.length && hostDeclarator?.node?.init
        && (!mayHaveSideEffects(hostDeclarator.node.init)
          || isForInitDeclaration(hostDeclarator.parentPath?.parentPath?.node, hostDeclarator.parentPath?.node))) {
        emptiedHostDeclarators.set(hostDeclarator.node, hostDeclarator.parentPath);
      }
      return true;
    }
    const sentinel = generateUnusedId();
    prop.get('value').replaceWith(sentinel);
    residualKeptSentinels.add(prop.node.value);
    prop.node.shorthand = false;
    skippedNodes.add(prop.node);
    // the host is judged once every claim has run: a residual left reading only what they read dies
    if (hostDeclarator?.node?.init) emptiedHostDeclarators.set(hostDeclarator.node, hostDeclarator.parentPath);
    // a hop the sentinel emptied retires to one sentinel of its own where its level keeps it and
    // the extraction reads a built-in SURFACE, not the slot: a slot the memo channel reads keeps
    // the leaf's own sentinel inside the hop, the shape the other leg prints for that read
    const sentinelHostId = hostDeclarator?.node?.id;
    if (sentinelHostId?.type === 'ObjectPattern' && objectNode
      && isBuiltInSurfaceNav(objectNode, { ctx: { scope: prop.scope, adapter, path: prop }, isOwnAlias: isOwnPureAlias })) {
      pruneEmptiedHopProps(sentinelHostId, { mint: generateUnusedId, isSentinel: isUnusedName, ctx: aliasCtxFromPath(prop) });
    }
    return true;
  }

  // Only this pass's extraction accounts for the read a residual would discard.
  function isUnusedName(id) {
    return injector.isOwnPassUnusedName(id.name);
  }

  // is a hop above this leaf keyed by an effect? its level keeps the hop, so no residual dies
  function effectfulHopAbove(prop) {
    for (let cur = prop.parentPath; cur?.node; cur = cur.parentPath) {
      if (cur.isObjectPattern() && patternLevelKeepsEffectfulHop(cur.node, aliasCtxFromPath(cur))) return true;
      if (!cur.isObjectPattern() && !cur.isObjectProperty() && !cur.isArrayPattern() && !cur.isAssignmentPattern()) return false;
    }
    return false;
  }

  // the element twin of `pruneOverwrittenSlot`: the same prune, with the sentinel `var`s hoisted
  // ahead of the statement the sequence sits in. answers whether the residual DIED with the prune -
  // an emptied pattern over an effect-free receiver has nothing left to evaluate, and the element
  // becomes the overwrite alone; an effectful one keeps the residual, which is what evaluates it
  // the consumed slot drops the way the flat host's does: the prop first, then every hop pattern it
  // empties, and an emptied TOP takes the statement with it - its receiver keeping only the PREFIX
  // it owes (`({ A: { prototype: { fill: m } } } = (kw = _g, _g.A))` -> `kw = _g;` + the overwrite).
  // a REST at any level keeps that level's slot under an `_unused` sentinel, so the rest keeps
  // excluding the key - the one shape `prunePatternByPlan` already spells for the plan-driven hosts
  // `carriesInit`: the dispatch spells a receiver that performs every effect the right would, so the
  // kept residual would run them a SECOND time - the same pairing the statement route holds
  function pruneOverwrittenSlotInElement({ prop, seqElement, carriesInit = false }) {
    return pruneOverwrittenChain({
      prop,
      anchor: findStatementParent(seqElement),
      // an emptied host over an effect-FREE receiver has nothing left to evaluate, so the element
      // becomes the overwrite alone; one with effects keeps the residual, which evaluates it
      onHostEmptied: hostAssign => carriesInit || !mayHaveSideEffects(hostAssign.node.right),
    });
  }

  // a discarded sequence element's overwrite takes the element's next slot: the residual assigns
  // natively first, then the dispatch wins. a later claim of the same residual lands behind the
  // overwrites already written, in source order - each dispatch reads the receiver and a default may
  // read an earlier binding - and an emptied residual then leaves the sequence, rebuilt through its
  // ancestor since the walk still stands inside the residual
  function insertSeqElementOverwrite({ seqElement, overwriteAssign, dropsResidual }) {
    const opened = seqElement.parentPath;
    const prevInsert = nestedOverwriteLastInsert.get(opened.node);
    if (prevInsert && !dropsResidual) {
      nestedOverwriteLastInsert.set(opened.node, prevInsert.insertAfter(overwriteAssign)[0]);
    } else if (prevInsert) {
      opened.replaceWith(t.sequenceExpression([
        ...opened.node.expressions.filter(item => item !== seqElement.node),
        overwriteAssign,
      ]));
    } else {
      const [replaced] = seqElement.replaceWith(dropsResidual ? overwriteAssign
        : t.sequenceExpression([seqElement.node, overwriteAssign]));
      if (!dropsResidual) nestedOverwriteLastInsert.set(replaced.node, replaced.get('expressions.1'));
    }
  }

  // the assignment host's INSTANCE channel: the destructure stays in place and the claim's binding
  // is overwritten with the dispatch right after the statement (or in the discarded sequence
  // element's own next slot). true once an overwrite landed; false where the host offers no
  // statement, where the claim's shape belongs to another route (a positional segment, a surface
  // the nav merely reaches, an SE key over a member) or where no spelling of the receiver exists
  function emitAssignmentInstanceOverwrite({ prop, entry, hintName }) {
    const rawStatement = nestedAssignmentStatementOf(prop);
    // ... and where the assignment is a DISCARDED sequence element there is no statement to append
    // after: the overwrite becomes the element's own next sequence slot, which is the same order -
    // the residual assigns natively first, the overwrite then wins
    const hostAssign = rawStatement ? null : prop.findParent(item => item.isAssignmentExpression());
    const seqElement = hostAssign && !assignmentInStatementPosition(hostAssign)
      ? discardedSequenceElementPath(hostAssign) : null;
    if (!rawStatement && !seqElement) return false;
    const spanAnchor = rawStatement ?? seqElement;
    const propCtx = { scope: prop.scope, adapter, path: prop };
    const receiverPlan = planAssignmentOverwrite({
      path: prop,
      assignment: prop.findParent(item => item.isAssignmentExpression()).node,
      entry,
    }, {
      ...propCtx,
      isOwnAlias: isOwnPureAlias,
      injectorState: injector,
      resolveGlobalPolyfill: resolveGlobalPure,
      resolveStaticPolyfill: staticHopPure,
    });
    const receiverNode = receiverPlan && estreeToBabel(renderNestedExtractionReceiver(receiverPlan, {
      embed: hostSlot,
      importPure: pure => hostSlot(t.cloneNode(injectPureImport(pure.entry, pure.hintName))),
    }));
    const { target, prunesSlot } = receiverPlan ?? {};
    if (target && receiverNode && !skippedNodes.has(prop.node)) {
      // mark handled so a re-visit (babel re-crawls after the insertAfter mutation) doesn't append a
      // second identical overwrite
      skippedNodes.add(prop.node);
      const overwriteCall = markThrowingExtraction(t.callExpression(instanceLookup(entry, hintName, prop), [t.cloneNode(receiverNode)]));
      const overwriteRef = receiverPlan.fallback ? hostSlot(generateRef(prop.scope, prop.node)) : null;
      const overwriteValue = estreeToBabel(renderAssignmentOverwrite(receiverPlan, {
        call: hostSlot(overwriteCall),
        ref: overwriteRef,
        embed: node => hostSlot(t.cloneNode(node)),
      }));
      const binding = cloneWriteTarget(t, target);
      if (prunesSlot) bindKeyComments(binding, prop.node);
      const overwriteAssign = inheritSpan(t.assignmentExpression('=', binding, overwriteValue), spanAnchor.node);
      if (seqElement) {
        insertSeqElementOverwrite({
          seqElement,
          overwriteAssign,
          dropsResidual: prunesSlot && pruneOverwrittenSlotInElement({
            prop,
            seqElement,
            carriesInit: !!receiverPlan.carriesInit,
          }),
        });
        return true;
      }
      const overwriteStmt = inheritSpan(t.expressionStatement(overwriteAssign), rawStatement.node);
      noteExtractionSource(overwriteStmt, prop.node);
      // an unbraced control slot whose HOST dies takes the dispatch IN PLACE: block-wrapping first
      // and removing the raw statement after would drop the block the wrap just built, and the slot
      // holds one statement either way - which is the shape the other leg prints
      const assignPath = prop.findParent(item => item.isAssignmentExpression());
      // The dispatch must own the initializer or the initializer must owe no effects. Otherwise
      // lifting effects off this bodyless slot would run them outside the source's branch; the
      // block below keeps that lift inside the branch.
      if (prunesSlot && consumedAssignmentSlotDropsHost(prop) && !nestedOverwriteLastInsert.has(rawStatement.node)
        && (receiverPlan.carriesInit
          || !mayHaveSideEffects(assignPath.node.right, { scope: assignPath.scope, adapter, path: assignPath }))
        && isBodylessStatementSlot(rawStatement.parentPath?.node, rawStatement.node)) {
        rawStatement.replaceWith(overwriteStmt);
        return true;
      }
      // the host is block-wrapped through the SHARED pair before the first dispatch lands: babel's own
      // `insertAfter` wraps a bodyless slot without re-seating the path, and a second element then
      // anchored on the stale slot and landed AHEAD of the first - reversing the source order the last
      // write depends on (`if (c) [{ flatMap: s }, { at: s }] = [b, c]` bound `s` from `b`)
      const statement = blockWrappedHostStatement(assignPath);
      const prevInsert = nestedOverwriteLastInsert.get(statement.node);
      // Requeue can admit an earlier remaining claim after a later sibling already emitted.
      const before = prevInsert && statement.getAllNextSiblings().find(item => item.key <= prevInsert.key
        && extractionSourceAt.get(item.node) > extractionSourceAt.get(overwriteStmt));
      const [inserted] = before ? before.insertBefore(overwriteStmt) : (prevInsert ?? statement).insertAfter(overwriteStmt);
      nestedOverwriteLastInsert.set(statement.node, before ? prevInsert : inserted);
      if (prunesSlot) pruneOverwrittenSlot({ prop, statement, carriesInit: !!receiverPlan.carriesInit });
      return true;
    }
    // nothing safely spelled the receiver (a call with surviving readers, an unrepeatable nav): the overwrite
    // emitted nothing, and saying so lets the caller ask the positional route - which needs no
    // spelling, and which the other leg takes here (`[{ at: a }, { at: b }] = f()`)
    return false;
  }

  // the climb both overwrite prunes take: rename the consumed slot, hoist whatever sentinel that
  // leaves onto `anchor`, and keep going while the pattern it emptied is itself a hop prop. what an
  // emptied HOST means is the caller's - a statement drops with its receiver's effects replayed, an
  // element only reports it so its own render may leave the residual out
  function pruneOverwrittenChain({ prop, anchor, memoKey = null, onHostEmptied }) {
    const bk = { unusedVarDecl: memoKey ? nestedOverwriteUnusedVar.get(memoKey) ?? null : null };
    let propNode = prop.node;
    let pattern = prop.parentPath;
    while (pattern?.isObjectPattern?.()) {
      appendUnusedVarDeclarators(
        bk,
        anchor,
        prunePatternByPlan(pattern.node, [{ kind: 'consumed', prop: propNode }], { ctx: aliasCtxFromPath(pattern) }),
      );
      if (memoKey && bk.unusedVarDecl) nestedOverwriteUnusedVar.set(memoKey, bk.unusedVarDecl);
      if (pattern.node.properties.length) return false;
      const { parent, leftmost } = peelTransparentWrappers(pattern);
      if (parent?.isAssignmentExpression?.() && parent.node.left === leftmost) return onHostEmptied(parent);
      if (!parent?.isObjectProperty?.()) return false;
      propNode = parent.node;
      pattern = parent.parentPath;
    }
    return false;
  }

  // `carriesInit`: the dispatch spells a receiver that performs every effect the right would, so
  // re-emitting the right beside it would run those effects a SECOND time - the emptied host takes
  // its right with it instead of deferring it
  function pruneOverwrittenSlot({ prop, statement, carriesInit = false }) {
    pruneOverwrittenChain({
      prop,
      anchor: statement,
      memoKey: statement.node,
      onHostEmptied(hostAssign) {
        if (carriesInit) noteRenderRetiredWrites(hostAssign.node.right);
        else plantSideEffect(statement, hostAssign.node.right);
        statement.remove();
        return true;
      },
    });
  }

  // deep-clone a pattern for a helper-result extraction LHS, claiming its PROPERTY nodes so
  // the re-traversal on insertion doesn't re-enter the destructure pipeline (value subtrees -
  // binding defaults - stay live and keep polyfilling)
  function clonePatternClaimed(pattern) {
    const clone = t.cloneNode(pattern, true);
    t.traverseFast(clone, node => {
      if (node.type === 'ObjectProperty') skippedNodes.add(node);
    });
    return clone;
  }

  // dispatch a polyfillable key whose KEY must stay in the pattern - either a side-effecting computed key
  // (`{ [(eff(), 'from')]: from } = R`, the effect runs in place) OR a nested INSTANCE method (the polyfill
  // `_m(receiver)` needs the receiver the residual preserves). the ONE robust emission (decided by the
  // shared `planSideEffectKeyStrategy`): keep the key IN PLACE (value renamed to a throwaway) and bind the
  // polyfill separately across statement / nested / for-init / rest / default / export hosts.
  // The shared plan owns array hosts. A param-default / IIFE host cannot host that separate binding, so it
  // synth-swaps the receiver instead. an assignment host (no declaration) emits the post-statement overwrite
  // for an instance method; an SE-computed key never falls through to the discarding instance extract.
  // returns true when handled (caller stops); false lets the caller continue (non-instance assignment host)
  // eslint-disable-next-line max-statements -- the host dispatch: one branch per slot shape
  function handleSideEffectComputedKey({ prop, kind, entry, hintName, meta = null }) {
    const objectPattern = prop.parentPath;
    const { parent: synthHost } = peelTransparentWrappers(objectPattern);
    // param-default / IIFE host: no room for a separate binding statement -> synth-swap receiver. an
    // INSTANCE method routes here too, but ONLY on such a host - the receiver synth spells the key
    // through its resolved name and leaves the effect on the pattern, so nothing needs a separate
    // binding. an ASSIGNMENT host keeps the post-statement overwrite below, which is what preserves
    // the in-place effect there.
    // `meta` MUST thread through: the nested-mirror plan gates on `meta.object`, and dropping it here
    // demotes a wrapped-pattern SE key from the caller-correct receiver synth (key text + effect stay in
    // the pattern) to a native read - diverging from the unplugin emitter

    // the MIRROR answers first: a literal spelled right where the pattern reads it needs no
    // constructor binding to hang the member off, so it neither under-injects (the bare
    // `*/constructor` carries none of the ctor's own statics) nor over-injects (the index entry pulls
    // the whole surface). the key stays in the untouched LHS, so its effect still runs exactly once
    // where the source wrote it, and the other binding renders the same literal for the same shape
    // ... but a parameter's CALLERS come first, the order the parameter route keeps: the caller
    // mirror serves every argument and answers whether the default arm is left to the mirror below
    if (kind !== 'instance' && parameterCallSites && renderNestedParamSynth({
      prop,
      meta,
      parameterCallSites,
      deps: synthPlanDeps,
      fallbackOnBail: true,
    })) return true;
    if (kind !== 'instance' && renderNestedParamSynth({ prop, meta, deps: synthPlanDeps })) return true;
    // A pattern-valued realm key still runs when its mirror declines. Per-property
    // extraction would remove that key together with the constructor binding.
    if (kind === 'global' && !propBindingIdentifier(prop.node.value)
      && computedKeyHasSideEffects(prop.node, aliasCtxFromPath(prop))) return true;

    // an INSTANCE claim anywhere in a parameter pattern takes the parameter route, the one a plain
    // key of that pattern takes: below a hop the mirror lands in the slot the hops pair; turned away
    // here, the claim stays native while that mirror spells its slot as a raw read
    if (kind === 'instance' ? isFunctionParamDestructureParent(objectPattern)
      : !synthHost?.isVariableDeclarator() && !synthHost?.isObjectProperty()) {
      handleParameterDestructure({ prop, kind, entry, hintName, meta });
      return true;
    }
    // the long-hand flat shape normalizes FIRST: the rewrite re-queues the pattern, and the claim
    // fires again on the twin this file already knows how to extract
    if (kind === 'instance' && normalizeNestedLeafSiblings(prop)) return true;
    // ... and the default mirror next, as on the ordinary route: the key and its effect stay in the
    // pattern, and a claim routed past a mirror its sibling registered is a raw read in that literal
    if (kind === 'instance' && tryRegisterDefaultInstanceMirror({ prop, entry, hintName })) return true;
    // a for-x HEAD hosts no statement and its declarator no init: every shape below lifts the key
    // effect into a statement beside the extraction, and there is nowhere for one to land. the claim
    // stays native there - reaching further crashed the transform, reading the absent init and
    // inserting a statement into the head. the pattern may sit under WRAPPERS (array slots, hop
    // properties): they pair a value and host nothing, so the walk through them ends at the same
    // slot-less declarator
    let headDeclarator = objectPattern.parentPath;
    while (headDeclarator?.node && (headDeclarator.node.type === 'ArrayPattern'
      || headDeclarator.node.type === 'ObjectPattern' || headDeclarator.isObjectProperty?.()
      || headDeclarator.node.type === 'AssignmentPattern')) {
      // The shared array plan already had first refusal; this route owns object hosts only - an
      // element's default is climbed through, the element it defaults stays the array plan's.
      if (headDeclarator.isArrayPattern()) return kind === 'instance';
      headDeclarator = headDeclarator.parentPath;
    }
    if (headDeclarator?.isVariableDeclarator?.() && !headDeclarator.node.init) return false;
    let declaration = hostDeclarationOf(prop);
    // an assignment host has no declaration to extract into. an INSTANCE method emits the post-statement
    // overwrite (which leaves the destructure in place so an in-place computed-key effect still runs) and is
    // always reported handled - an SE-computed key must never fall through to the default instance extract,
    // which discards the destructure AND the key's effect. a non-instance (static) bails to its flatten path
    if (!declaration) {
      if (kind === 'instance') emitAssignmentInstanceOverwrite({ prop, entry, hintName });
      return kind === 'instance';
    }
    const isForInit = isForInitDeclaration(declaration.parentPath?.node, declaration.node);
    // resolve the instance receiver once: the planner needs its kind, `keepKeyInResidual` the node. for the
    // nested-receiver path `objectNode` is a bare node (no path); the SE-computed-key path resolves the
    // declarator init, which `resolveNestedReceiverNode` also reaches - either way it gates memo / re-ref
    // Resolve the declarator by ancestry: relocated declarations may have no source span.
    let declarator = prop.findParent(pp => pp.isVariableDeclarator())?.node;
    const bindingCount = originalBindingCount(prop);
    // does the residual DIE with this extraction? the same three facts the plan reads, asked here
    // too: the SE-prefix route below spells the init into the dispatch only where nothing survives
    // to evaluate it a second time
    // ... and never under a hop whose key carries an effect: that level keeps the hop as a sentinel
    const residualDies = bindingCount === patternBindingCount(prop.node.value)
      && !effectfulHopAbove(prop);
    const literalRoute = kind === 'instance' && prop.parentPath.node !== declarator?.id ? planLiteralRoute({
      metaPath: prop,
      prop: prop.node,
      kind,
      entry,
      declarator,
      declaration: declaration.node,
      sourceBindingCount: bindingCount,
      forInit: isForInit,
      adapter,
    }) : null;
    if (literalRoute && !literalRoute.admitted) return true;
    const literalReceiverPlan = literalRoute && (literalRoute.capture
      ? { channel: 'object-slot-memo', ...literalRoute.capture }
      : { channel: 'resolved', node: literalRoute.literalReceiver, navigation: literalRoute.navigation });
    let objectNode = kind === 'instance'
      ? resolveDestructuringObject(prop, resolvePropertyObjectType(prop), true, null, literalReceiverPlan) : null;
    // a memo hoisted ahead of a BODYLESS host braced its slot, and the held path now names the block
    if (declaration.isBlockStatement()) declaration = declaration.get('body').at(-1);
    // Bind the common read product to Babel slots and native ref allocation.
    function declarationReceiver(receiver, keys, typedChain = null, captured = false) {
      const plan = planNestedDeclarationReceiver({ path: prop, receiver, keys, entry, typedChain, captured }, {
        adapter,
        isOwnAlias: isOwnNamespaceRef,
        injectorState: injector,
        resolveGlobalPolyfill: resolveGlobalPure,
        resolveStaticPolyfill: staticHopPure,
      });
      if (!plan) return null;
      const node = estreeToBabel(renderNestedDeclarationReceiver(plan, {
        embed: source => hostSlot(t.cloneNode(source)),
        importPure: pure => hostSlot(t.cloneNode(injectPureImport(pure.entry, pure.hintName))),
        mintRef: () => hostSlot(generateRef(prop.scope, prop.node)),
      }));
      return { node, carriesInit: plan.carriesInit };
    }
    let slotDropsAlone = kind === 'instance' && isSymbolIteratorPatternClaim(prop.node, entry) && residualDies;
    // set by the typed-nav branch below: that receiver is spelled by the extraction itself, so a
    // kept residual would read it a SECOND time
    let typedNavReceiver = false;
    // does the receiver node below CARRY the init's own effects? the plan drops the residual only
    // where nothing is left to preserve, and a receiver spelled as `(prefix, <nav>)` is that case
    let receiverCarriesInit = false;
    // the identifier-init twin of the literal walk, SYMBOL channel only (the one canon the
    // other leg already extracts): the receiver renders as the member chain the pattern
    // descends (`_getIteratorMethod(obj.inner)`), spelled through the render canon and
    // converted at the boundary
    // Shared admission proves whether a sibling may retain the host; placement keeps
    // the extraction in its declarator even after a preceding receiver memo.
    if (kind === 'instance' && !objectNode && entry === SYMBOL_ITERATOR_PURE_RESULT.entry) {
      const chain = resolveNestedReceiverChain(prop, { adapter });
      if (chain) objectNode = declarationReceiver(chain.root, chain.keys)?.node ?? null;
    }
    // every surface question below asks the ROOT with the hops: a capitalised key off the user's own
    // object only looks like a built-in surface
    const surfaceOptions = { ctx: { scope: prop.scope, adapter, path: prop }, isOwnAlias: isOwnPureAlias };
    // ... and a chain that NAVIGATES INTO a built-in surface spells that surface as its receiver
    // (`{ Array: { prototype: { flat: m } } } = globalThis` -> `_flatMaybeArray(_globalThis.Array
    // .prototype)`, the hop already folded into the init by the proxy flatten): the extraction
    // CONSUMES the declarator, so the nav is read exactly once. the other leg extracts the same
    // claim - leaving it native here is the import-set divergence, not the safe side
    // ... the SYMBOL claim rides this walk too, and only through the surface gate below: its
    // anchored-residual shape navigates to the object itself (`_globalThis.Map`), which that gate
    // refuses, so the re-key both legs print there stands
    if (kind === 'instance' && !objectNode) {
      // the trailing-static arm is asked only where the claim's leaf is the declarator's whole
      // binding: a leaf sibling keeps a residual that would re-read the static RAW, and that shape
      // is the flat twin's (the normalization above). the symbol channel keeps its anchored re-key
      const { nav: navReceiver, dispatch: navDispatch } = resolveNestedNavDispatch(prop, {
        adapter,
        resolvePure,
        isOwnAlias: isOwnNamespaceRef,
        allowTrailingStatic: entry !== SYMBOL_ITERATOR_PURE_RESULT.entry
          && bindingCount === patternBindingCount(prop.node.value),
      });
      // ... a surface spelled beside another reader of its hops (a sibling claim, the residual) asks the
      // shared re-read question first: a memo of the nav would add a read, not share one
      if (navDispatch?.kind === 'surface' && navDispatch.root) {
        objectNode = declarationReceiver(navDispatch.root, navDispatch.keys, null, navOffSlotRef(navDispatch.node))?.node ?? null;
      } else if (navDispatch?.kind === 'static') objectNode = t.cloneNode(injectPureImport(navDispatch.entry, navDispatch.hintName));
      // ... and a nav that does NOT enter that namespace resolved its leaf through the receiver's own
      // TYPE, where the surface question has nothing to judge: `{ y: { at } } = src` dispatches on
      // `src.y`, the read the source performs. spelled through the same chain/base pair the symbol
      // claim above uses - it admits only identifier keys off an identifier root, so a positional
      // segment declines here instead of minting a member the binding dialect cannot print - and
      // asked for SOLE slots, because a user nav re-read by a residual is a second getter call. a
      // capitalised key off the user's own object enters no namespace either (`{ Data: { at } } = box`)
      else if (!navReceiver || !isBuiltInSurfaceNav(navReceiver, surfaceOptions)) {
        let typedChain = typedNavClaimChain(prop, { adapter });
        // a nested leaf off a COMPUTED root beside a host sibling: the sibling keeps its own read
        // of the root, which only a memo affords - the whole init memoizes into a `_ref` (the shape
        // the flat sibling's own claim takes) and the walk resolves off that identifier
        // (`{ data: { at }, keys } = mk()` -> `const _ref = mk(); const at = _at(_ref.data);`)
        // A known surface behind a sequence or store uses the carrier plan below.
        // Treating it as an opaque root first would replace that route with a whole-init memo.
        const prefixedSurface = !typedChain
          && resolveNestedReceiverNode(prop, { allowNavSegments: true, allowSePeeledFragment: true, adapter });
        const memoChain = !typedChain && !isInstanceSurfaceNav(prefixedSurface, surfaceOptions)
          && computedRootMemoChain(prop, adapter);
        if (memoChain) {
          const hostDeclarator = prop.findParent(item => item.isVariableDeclarator());
          const hostDeclaration = hostDeclarator?.parentPath;
          if (hostDeclarator?.node?.init && hostDeclaration?.isVariableDeclaration()
            && statementListOf(hostDeclaration.parentPath?.node)
            && !isForInitDeclaration(hostDeclaration.parentPath?.node, hostDeclaration.node)) {
            const ref = memoizeWholeInit(hostDeclarator, prop.scope, null);
            noteWholeInitMemoHost(hostDeclarator);
            flatTouchedMultiDecls.add(hostDeclaration);
            typedChain = { ...memoChain, root: ref, rootSpelling: ref };
          }
        }
        const typedReceiver = typedChain && declarationReceiver(typedChain.root, typedChain.keys, typedChain, !!memoChain);
        if (typedReceiver) {
          objectNode = typedReceiver.node;
          typedNavReceiver = true;
          receiverCarriesInit ||= typedReceiver.carriesInit;
        }
      }
      if (!objectNode) {
        // The shared split keeps a store whole and exposes only its stored value.
        const seqInit = unwrapRuntimeExpr(decidedRunningOperand(declarator?.init, { scope: prop.scope, adapter, path: prop }));
        const parts = seqInit?.type === 'AssignmentExpression' && seqInit.operator !== '='
          ? null : initializerEffectParts(seqInit);
        const prefixExprs = parts?.prefix;
        const overPrefix = parts
          ? resolveNestedReceiver(prop, { allowNavSegments: true, allowSePeeledFragment: true, adapter }) : null;
        // Hoisting this initializer must not cross an earlier declarator's effects.
        function precedingDeclaratorsPure() {
          const decls = declaration.node.declarations;
          const at = decls.indexOf(declarator);
          return at <= 0 || decls.slice(0, at).every(item => !mayHaveSideEffects(item.init));
        }
        // ... and only where the residual DIES with the extraction: a surviving one would evaluate
        // that same init a second time. where it survives, the prefix LIFTS to its own statement
        // ahead of the declaration instead - available wherever the declaration itself is a
        // statement (a for-head lifts ahead of the loop, which its once-only init makes equivalent),
        // but never out of a CONTROL slot, where the effect would stop being conditional
        // the lift lands ahead of the WHOLE declaration, so it may not jump over a PRECEDING
        // declarator that performs effects of its own: `const zLead = eff("lead"), [{...}] =
        // [(eff("e"), globalThis)]` runs `lead` first, and hoisting `e` past it swapped them
        // (caught by the differential's effect log, not by any import set)
        if (isInstanceSurfaceNav(overPrefix, surfaceOptions)) {
          // an EXPORTED host lifts around its export wrapper, as a loop head lifts around the loop
          const liftHost = isForInit || declaration.parentPath?.isExportNamedDeclaration()
            ? declaration.parentPath : declaration;
          const carrier = planInitializerCarrier({
            readCount: patternBindingCount(prop.node.value),
            residual: !residualDies,
            prefix: true,
            repeatable: true,
            forInit: isForInit,
            statement: !!statementListOf(declaration.parentPath?.node),
            bodyless: isBodylessStatementSlot(declaration.parentPath?.node, declaration.node),
            liftStatement: !!statementListOf(liftHost.parentPath?.node),
            consumesPattern: () => claimsConsumeWholePattern(prop, parts.tail),
            precedersPure: precedingDeclaratorsPure,
          });
          switch (carrier) {
            case 'dispatch':
              objectNode = t.sequenceExpression([...prefixExprs, overPrefix]);
              receiverCarriesInit = true;
              slotDropsAlone = true;
              break;
            case 'lift': {
              // A bodyless slot is braced by the lift; reacquire paths after that move.
              liftDeclaratorInitSE(t, declarator, declaration, {
                collapse: residualDies ? expr => collapseLiftedStore(expr, prop) : null,
                adapter,
              });
              const moved = !residualDies && reanchorBlockWrappedDeclaration(declaration, declarator);
              if (moved) {
                declaration = moved.declaration;
                declarator = moved.declarator.node ?? moved.declarator;
              }
              objectNode = overPrefix;
              break;
            }
            case 'memo': {
              // Only a proven builtin gives its capture an alias hint; user getters do not.
              const hostDeclarator = prop.findParent(pp => pp.isVariableDeclarator());
              memoizeWholeInit(hostDeclarator, prop.scope, null, resolveObjectName({
                objectNode: parts.tail,
                scope: prop.scope,
                adapter,
                path: prop,
              }));
              flatTouchedMultiDecls.add(hostDeclarator.parentPath);
              noteWholeInitMemoHost(hostDeclarator);
              declarator = hostDeclarator.node;
              objectNode = resolveNestedReceiver(prop, { allowNavSegments: true, adapter }) ?? overPrefix;
              break;
            }
            case 'split': {
              // Keep earlier declarators ahead of the prefix, then reacquire the moved slot.
              const at = declaration.node.declarations.indexOf(declarator);
              declarator.init = parts.tail;
              splitDeclarationAtSlot({
                declaration,
                idx: at,
                sePrefix: prefixExprs,
                extractedDeclarators: [declarator],
              });
              const rehomed = hostDeclarationOf(prop);
              if (!rehomed?.node) return true;
              declaration = rehomed;
              declarator = prop.findParent(pp => pp.isVariableDeclarator())?.node;
              objectNode = overPrefix;
              break;
            }
            case 'residual':
              // The later header drain retains the discarded initializer in its sink.
              objectNode = overPrefix;
              surfaceRespelledHosts.add(declarator);
          }
        }
      }
    }
    // an instance receiver that resolves to NOTHING (a call, an interpolated template, an unmatched hop) is
    // unextractable - leave native. the planner's `receiverIsSafe` short-circuit used to catch this, but the
    // `eliminateResidual` relaxation (which admits a side-effect-free member) no longer does, so guard here
    if (kind === 'instance' && !objectNode) return true;
    // A static extraction may not answer for an unresolved user branch. The shared
    // source proof chooses its operand or leaves this claim to the receiver mirror.
    const recv = kind === 'instance' ? null : outerDestructureReceiver(prop.parentPath, prop.scope, adapter);
    const selection = recv && planSelectingExtraction({
      receiver: recv,
      kind,
      object: meta?.object,
      soleBinding: residualDies,
      nested: prop.parentPath.node !== declarator?.id,
    }, { scope: prop.scope, path: prop, adapter, injectorState: injector, resolveGlobalPolyfill: resolveGlobalPure });
    if (selection?.kind === 'mirror' || selection?.kind === 'native') return false;
    // ... and a FOR-HEAD drops its slot too when the extraction takes the declarator whole AND its
    // receiver is a resolved SURFACE: what the drop needs is a DECLARATOR slot, not a statement one,
    // and the header has that (`for (const m = _m(_g.Array.prototype); ...)`, the other leg's
    // spelling) - the dead residual kept there re-read that surface a second time for nothing. a
    // LITERAL receiver keeps its residual on both legs, which is the standing negative
    if (isForInit && isInstanceSurfaceNav(objectNode, surfaceOptions)
      && originalBindingCount(prop) === patternBindingCount(prop.node.value)) slotDropsAlone = true;
    const typedNavOwnsRead = typedNavReceiver
      && originalBindingCount(prop) === patternBindingCount(prop.node.value);
    // ... and so does ANY consumed declarator whose receiver a residual could not re-read for FREE:
    // the split renders one statement per declarator, so the extraction takes this one whole and the
    // siblings render beside it, where a kept residual would spell the receiver a second time and
    // fire its getter twice (`const { y: { at } } = { y: nb.y }, zn = 1`). a loop HEAD too: its one
    // receiver may take the declarator whole when it carries every init effect and every rescued read;
    // the dispatch then evaluates that init once inside the header, where the source did
    if (objectNode && !isReReferenceableReceiver(objectNode)
      && (!isForInit || (receiverPerformsEveryInitEffect(declarator?.init, objectNode, {
        scope: prop.scope,
        adapter,
        path: prop,
      }) && discardRescueNodesWithReads({ node: declarator?.init, scope: prop.scope, adapter, path: prop })
        .every(node => subtreeContainsNode(objectNode, node))))
      && bindingCount === patternBindingCount(prop.node.value)) {
      slotDropsAlone = true;
    }
    // The sole-key renderer owns the receiver's one evaluation. A residual-only
    // placement question must not decline it before that shared plan is asked.
    if (kind === 'instance' && keepKeyInResidual({
      prop,
      kind,
      entry,
      hintName,
      declaration,
      plan: null,
      objectNode,
      typedNav: typedNavReceiver,
    })) return true;
    const plan = planSideEffectKeyStrategy({
      ctx: aliasCtxFromPath(prop),
      polyfillKind: kind,
      entry,
      prop: prop.node,
      pattern: prop.parent,
      hostPattern: declarator?.id,
      sourceBindingCount: bindingCount,
      isForInit,
      // RAW count includes a minted memo: it is exactly the binding an extraction
      // hoisted to a preceding statement would read before its own initializer
      isMultiDeclarator: declaration.node.declarations.length > 1,
      receiverNode: objectNode,
      // the residual is dead when THIS extraction takes every binding of the declaration - not when
      // the declaration happens to bind exactly one name. a pattern-valued extraction consumes its
      // whole inner pattern, so counting its slice is what keeps a sibling prop / a rest element
      // (whose bindings the extraction does NOT take) holding the residual
      // `bindingCount` is already the host DECLARATOR's own original binding count, so where each
      // declarator renders its own statement the declaration-wide count adds nothing.
      soleBindingInDeclaration: (slotDropsAlone || typedNavOwnsRead || declaration.node.declarations.length === 1)
        && bindingCount === patternBindingCount(prop.node.value) && !effectfulHopAbove(prop),
      // ... and a TYPED user nav owns that slot under a SIBLING-declarator host too: the split
      // canon renders one statement per declarator, and there the residual is not merely dead -
      // it would spell `nb.y` again and fire its getter twice where the source reads it once
      slotDropsAlone: slotDropsAlone || typedNavOwnsRead,
      // a TYPED user nav is spelled by the extraction itself, and the walk that resolved it proved
      // every hop level dies with the claim - so whatever residual survives (a wrapper kept for a
      // neighbour) reads the element, never these hops
      residualKeepsNoReader: typedNavReceiver,
      initIsPure: !!declarator && (!!provenRealmCallRoot(unwrapRuntimeExpr(declarator.init), prop, adapter)
        || (!mayHaveSideEffects(declarator.init)
          && (!mayHaveSideEffects(declarator.init, { scope: prop.scope, adapter, path: prop })
            || (!!objectNode && receiverPerformsEveryInitEffect(
              declarator.init,
              objectNode,
              { scope: prop.scope, adapter, path: prop },
            ))))),
      propKeyIsPure: !computedKeyHasSideEffects(prop.node, aliasCtxFromPath(prop)),
      receiverCarriesInit: receiverCarriesInit
        || receiverPerformsEveryInitEffect(declarator?.init, objectNode, { scope: prop.scope, adapter, path: prop }),
      // the receiver IS the whole initializer: a memo for it lands where the source evaluates it
      receiverIsWholeInit: !!declarator?.init && !!objectNode
        && unwrapRuntimeExpr(declarator.init) === unwrapRuntimeExpr(objectNode),
      // ... and a nav into the BUILT-IN namespace re-spells for free beside the residual that keeps
      // it, which is what an effect-bearing wrapper neighbour leaves as the only sound placement
      receiverReReadable: dispatchMayReadNav(prop, objectNode, { isOwnAlias: isOwnPureAlias, adapter })
        || navOffSlotRef(objectNode),
      // ... and whether that residual survives ONLY for a neighbour's effect (a call, a spread
      // beside a sole slot): the surface then re-spells inline instead of memoizing ahead of it
    });
    // null = an instance receiver the residual can't safely re-reference (non-Identifier / multi-declarator).
    // leave the destructure NATIVE (return handled): falling through to the default instance extract would
    // discard the whole destructure and with it the key's EFFECT. unplugin likewise leaves it native
    if (!plan) return true;
    return keepKeyInResidual({ prop, kind, entry, hintName, declaration, plan, objectNode, typedNav: typedNavReceiver });
  }

  // A full consume preserves the receiver read before the first extraction. A residual
  // already owns that read and its effects, so only the last property can add a probe.
  function sealedProbedDestructureValue(prop, value) {
    const props = prop.parentPath?.node?.properties;
    if (!props?.length) return value;
    const pattern = prop.parentPath.node;
    let original = patternSources.get(pattern);
    if (original === undefined) {
      const source = destructureSourceNode(prop);
      const render = source && prepareDestructureProbe(source, prop);
      original = render ? {
        render,
        properties: props.slice(),
        writes: props.length > 1 ? new Map() : null,
        key: propertyKeyName(props[0]),
        effects: harvestDiscardedReceiverSE(source, { scope: prop.scope, adapter, path: prop }),
      } : null;
      if (props.length > 1) patternSources.set(pattern, original);
    }
    if (props.length !== 1 || props[0] !== prop.node) return value;
    const probe = original?.render();
    if (!probe) return value;
    const { key, effects } = original;
    if (!probe.decision.readsSource && !key) return value;
    const read = probe.decision.readsSource ? probe.node : probeKeyReadNode(probe.node, { name: key });
    skippedNodes.add(read);
    const facts = { node: read, decision: probe.decision, effects };
    // The last leaf establishes full consumption, but the source read precedes all bindings.
    const write = original.writes?.values().next().value;
    if (write) {
      write.right = t.sequenceExpression([read, write.right]);
      patternProbes.set(value, facts);
      return value;
    }
    const host = destructurePatternHostPath(prop);
    const first = host && hostFirstInsert.get(host.node)?.node;
    const firstDeclarator = first?.type === 'VariableDeclarator' ? first
      : (first?.declaration ?? first)?.declarations?.[0];
    if (firstDeclarator?.init) {
      firstDeclarator.init = t.sequenceExpression([read, firstDeclarator.init]);
      patternProbes.set(value, facts);
      return value;
    }
    const result = t.sequenceExpression([read, value]);
    patternProbes.set(result, facts);
    return result;
  }

  // All sibling claims have now run. A surviving pattern keeps the captured
  // receiver; a full consume has already placed the probe on its first write.
  function finishPartialAssignmentProbe(path) {
    const { left } = path.node;
    if (!left.properties.length) return;
    const original = patternSources.get(left);
    if (!original?.writes?.size) return;
    patternSources.delete(left);
    const ref = renderResidualProbeWrites(original.properties, left, path.node.right, original.writes, {
      mintRef: () => generateRef(path.scope, path.node),
      embed: hostSlot,
      toHost: estreeToBabel,
    });
    if (ref) path.node.right = t.cloneNode(ref);
  }

  // the enclosing destructure SOURCE expression (declarator init / assignment right) for a
  // pattern property - the read the source performs before any binding lands
  function destructureSourceNode(prop) {
    for (let p = prop.parentPath; p; p = p.parentPath) {
      if (p.isVariableDeclarator()) return p.node.init;
      if (p.isAssignmentExpression()) return p.node.right;
      if (!p.isObjectPattern() && !p.isObjectProperty() && !p.isArrayPattern()) return null;
    }
    return null;
  }

  // per-branch synth-swap on ConditionalExpression / LogicalExpression branches: each viable branch
  // becomes its own `{key: _Branch$key}` literal, preserving runtime conditional semantics
  function registerFallbackBranchSynth({ prop, meta }) {
    // per-branch synth-swap on ConditionalExpression / LogicalExpression branches: each
    // viable branch becomes its own `{key: _Branch$key}` literal, preserving runtime
    // conditional semantics. receiver lives either on a destructure wrapper slot
    // (`{p} = R`) or as the IIFE call-arg (`(({p}) => body)(R)`) - both shapes are
    // unified by `resolveFallbackReceiverPath`. non-viable branches stay raw and the
    // identifier visitor still rewrites bare globals via the standard path
    // the same value-capture gate the provider's whole-receiver synth plan applies: replacing a
    // branch of `host = ({ k } = shim || Object)` with a mirror literal hands `host` the literal
    // instead of the branch object. the receiver's own value wins over the leaf here - the same
    // trade the unplugin emitter makes, whose gate sits ahead of the registration
    const rhsPath = destructureAssignmentValueIsCaptured(prop)
      ? null : resolveFallbackReceiverPath(
        prop.parentPath?.parentPath,
        prop.parentPath?.node,
        adapter?.isMutatedStaticSlot ?? adapter?.isMutatedStatic,
      );
    // the winning CALL-ARG leaves the wrapper-default live on its undefined-shaped arm -
    // thread the default so the leaf substitutes it there (the shared S081-1 rule)
    const wrapperNode = prop.parentPath?.parentPath?.node;
    const undefinedArmFallback = wrapperNode?.type === 'AssignmentPattern' && rhsPath && rhsPath.node !== wrapperNode.right
      ? wrapperNode.right : null;
    // ... and where no pair locates the selection - one a level ABOVE the leaf's own spells, under a host
    // no value fills - the shared plan mirrors it where the walk reaches it, as on the declaration host
    const registered = rhsPath && synthSwap.tryRegisterPerBranchSynth(rhsPath, prop, { undefinedArmFallback })
      || renderNestedParamSynth({ prop, meta, deps: synthPlanDeps, fallbackOnBail: true });
    // warn only for a GENUINE candidate a structural pattern issue blocked - not for a key no
    // branch actually polyfills (the build tags `object` permissively), which would lie. the gate
    // is a debug-only concern, so skip it unless debug output is on
    const debug = getDebugOutput();
    if (!registered && debug
      && fallbackDestructureHasPolyfillableBranch({ meta, path: prop, adapter, resolvePure })) {
      debug.warn(conditionalDestructureLeftUntouchedWarning(meta.key));
    }
  }

  // the claims the pattern's LATER siblings make, each with the leaf meta the claim funnel would build
  // for it - asked before a route here reshapes the pattern those siblings are read from
  function * laterSiblingLeafClaims(prop) {
    const pattern = prop.parentPath;
    if (!pattern?.isObjectPattern()) return;
    for (let at = prop.key + 1; at < pattern.node.properties.length; at++) {
      const sibling = prop.getSibling(at);
      if (!sibling.isObjectProperty() || skippedNodes.has(sibling.node)) continue;
      const keyPath = sibling.get('key');
      const { meta } = destructurePropLeafMeta({
        prop: sibling.node,
        objectPattern: pattern,
        scope: keyPath.scope,
        path: keyPath,
        adapter,
        resolvePure,
        resolveStaticKey,
        parameterCallSites,
      });
      yield { sibling, meta };
    }
  }

  // does a later INSTANCE sibling memoize this init's tail? its memo is then where the sequence prefix
  // runs (`const _ref = (n++, make())`), so the static beside it must not lift that prefix first
  const siblingPrefixMemos = new WeakMap();
  function siblingMemoTakesPrefix(prop, init) {
    if (!prop || isReReferenceableReceiver(peelNestedSequenceExpressions(init).tail)) return false;
    const pattern = prop.parentPath.node;
    const cached = siblingPrefixMemos.get(pattern);
    if (cached && cached.init === init) {
      const { sibling, first } = cached;
      if (!sibling && first <= prop.key) return false;
      if (sibling?.node && sibling.key > prop.key && pattern.properties[sibling.key] === sibling.node
        && !skippedNodes.has(sibling.node)) return true;
    }
    for (const { sibling, meta } of laterSiblingLeafClaims(prop)) {
      if (t.isIdentifier(sibling.node.value) && meta && resolvePure(meta, sibling)?.kind === 'instance') {
        siblingPrefixMemos.set(pattern, { init, sibling });
        return true;
      }
    }
    siblingPrefixMemos.set(pattern, { init, first: prop.key });
    return false;
  }

  // the later siblings a FALLBACK receiver serves are dispatched ahead of the memo an instance claim
  // plants: the memo moves the receiver node unchanged, and each sibling's per-branch mirror is keyed
  // by that node
  const scannedFallbackSiblings = new WeakMap();
  function dispatchSiblingFallbackClaims(prop) {
    const pattern = prop.parentPath.node;
    const init = destructureHostInitNode(prop);
    const previous = scannedFallbackSiblings.get(pattern);
    if (previous && previous.init === init && previous.first <= prop.key) return;
    scannedFallbackSiblings.set(pattern, { init, first: prop.key });
    // Dispatch can replace the pattern and its sibling paths. Resolve all claims first.
    const claims = [...laterSiblingLeafClaims(prop)];
    for (const { sibling, meta } of claims) {
      if (!meta?.fromFallback) continue;
      const realmInit = destructureHostInitNode(sibling);
      const collapses = realmInit
        && realmSelectionCollapseOperand(realmInit, { adapter, injectorState: injector, scope: sibling.scope, path: sibling });
      if (collapses) continue;
      handleObjectPropertyResult({ prop: sibling, meta, kind: null, entry: null, hintName: null });
      if (sibling.node) {
        skippedNodes.add(sibling.node);
        retainedClaimProps.add(sibling.node);
      }
    }
  }

  // Dispatch a resolved property claim to its parameter, mirror, wrapper or host extraction route.
  // Previously owned claims stay retired; fallback receivers use the per-branch synth.
  // eslint-disable-next-line max-statements -- the per-prop route dispatch: one branch per route
  function handleObjectPropertyResult({ prop, meta, kind, entry, hintName }) {
    if ((kind === 'instance' || meta?.selectedWriter) && captureParameterInstance(prop)) return;
    // Babel attaches an in-parens prefix comment to the sequence. Keep it on the live
    // first invocation when the receiver is consumed and its prefix becomes a statement.
    const sourceHost = destructurePatternHostPath(prop);
    const rawInit = sourceHost && destructureReceiverNode(
      sourceHost,
      null,
      adapter?.isMutatedStaticSlot ?? adapter?.isMutatedStatic,
    );
    const file = prop.hub?.file;
    const code = file?.code;
    const baseOffset = babelSourceBaseOffset(file);
    for (let cur = rawInit; cur;) {
      const sourceInit = unwrapRuntimeExpr(cur);
      if (sourceInit?.type !== 'SequenceExpression' || checkedSeqComments.has(sourceInit)) break;
      checkedSeqComments.add(sourceInit);
      const [first] = sourceInit.expressions;
      const explicitParens = cur !== sourceInit && !sourceInit.extra?.parenthesized;
      if (first && invocationCalleeOf(unwrapRuntimeExpr(first)) && (sourceInit.extra?.parenthesized || explicitParens)) {
        const parenStart = sourceInit.extra?.parenthesized ? sourceInit.extra.parenStart : -1;
        const firstTargetStart = first.extra?.parenStart ?? nodeSpan(first)?.start;
        const inside = sourceInit.leadingComments?.filter(comment => {
          const span = nodeSpan(comment);
          return span?.start > parenStart && (!isCallPurityPragma(comment.value)
            || explicitParens
            || typeof firstTargetStart === 'number' && (
              span.end === firstTargetStart
              || Boolean(code) && isTriviaGap(code, span.end - baseOffset, firstTargetStart - baseOffset)
            ));
        }) ?? [];
        if (inside.length) {
          t.addComments(first, 'leading', inside);
          sourceInit.leadingComments = sourceInit.leadingComments.filter(comment => !inside.includes(comment));
        }
      }
      cur = sourceInit.expressions.at(-1);
    }
    // the host rewrite, at this binding's first scoped look at the pattern: a realm-selecting init
    // names ONE object, and every route below reads a plain proxy receiver once it is gone - which
    // is the only thing a pattern of flat ctor slots has, no nested prop to drive a flatten. the
    // pattern is walked before the init, so the branch this drops is skipped before anything mints
    // an import for it - and the other leg drops it at the same point, or the legs diverge
    // A MEMBER target of a static or a constructor claim is the author's own slot and takes the ponyfill
    // like a binding; one the extraction canon refuses (a computed link beside other props) keeps the
    // source's write
    const staticMemberTarget = kind === 'static' || kind === 'global' ? patternSlotTarget(prop.node.value) : null;
    if (t.isMemberExpression(unwrapRuntimeExpr(staticMemberTarget)) && !memberTargetTakesExtraction(
      staticMemberTarget,
      { hostPattern: destructurePatternHostPath(prop)?.node?.left, prop: prop.node },
    )) return;
    if (meta?.parameterArgumentsOnly) return handleParameterDestructure({ prop, meta, kind, entry, hintName });
    if (retainedClaimProps.has(prop.node)) return;
    // a prop a prior pass already claimed (its overwrite rebind, substituted default,
    // minted computed key or printed sentinel stands beside it) - the shared census
    // family, ahead of every route
    if (ownEmittedPatternClaim(prop, ownOutputTests(injector), adapter)
      || sentinelAlreadyProcessed(prop, { node: prop.node, meta, injector })
      || anchoredCtorResidualLeaf(prop, meta)) return;
    // the group's size is read HERE, at the first prop of it to dispatch - the emissions below
    // splice props out, and the receiver plan must judge the group the source wrote
    patternSizeOf(prop.parentPath);
    noteRetainedForInitHost(prop);
    // snapshot the original binding count BEFORE any sibling prop's emission below mutates the pattern,
    // so a later instance prop's `soleBindingInDeclaration` reflects the source, not the shrunken pattern
    originalBindingCount(prop);
    // every leaf of this pattern is asked for its receiver TYPE while the pattern still reads as the
    // source wrote it: the routes below rewrite it - a consumed hop leaves, a memo takes the init's
    // place - and a leaf asked after that reads a shrunken path, taking the generic dispatcher where
    // its sibling narrowed. the resolver caches by prop, so this only moves the question earlier
    primeDestructureReceiverTypes(prop);
    const objectPattern = prop.parentPath;
    // Caller mirrors replace their paired leaf in the original argument, before any wrapper flatten.
    if (kind === 'instance' && isFunctionParamDestructureParent(objectPattern)
      && applyParameterClaimMirror(prop, meta, kind, patternMirrorBinding)) return;
    const retainsLiteralWrapper = prepareDestructureLiteralWrapper({ propPath: prop, kind, adapter, meta });
    // the MIRROR's one ask, at the same point in both bindings' dispatch and ahead of every route that
    // CONSUMES the hop (the keyed capture, the proxy flatten, the key-read plan). Every condition of
    // it is the provider's `seKeyStaticOwesTheMirror`, so neither leg carries a gate of its own, and
    // `fallbackOnBail` is what keeps a declined plan falling through to those routes instead of
    // swallowing the claim
    if (seKeyStaticOwesTheMirror({ propPath: prop, meta, kind, adapter, resolvePure })
      && renderNestedParamSynth({ prop, meta, deps: synthPlanDeps, fallbackOnBail: true })) return;
    if (sekeySymbolKeepsKeySwap(prop, meta, entry)) return;
    if (renderArrayFlattenPlan(prop)) return;
    if (retainsLiteralWrapper) {
      if (kind === 'static' && prop.node.value.type === 'Identifier') {
        injector.registerBodyExtractAlias(prop.node.value.name, entry, prop.scope.getBinding(prop.node.value.name));
      }
      renderNestedParamSynth({ prop, meta, deps: synthPlanDeps, fallbackOnBail: true });
      return;
    }
    if (!meta?.fromFallback && (computedKeyHasSideEffects(prop.node, aliasCtxFromPath(prop))
      || destructureKeyReadPlan(prop, aliasCtxFromPath(prop))?.sole)
      && handleSideEffectComputedKey({ prop, kind, entry, hintName, meta })) return;
    // a symbol prop on a declarator the flatten OWNS (its plan consumes the prop) routes to
    // the flatten's own synth extraction - regardless of which prop dispatched first, so the
    // per-prop instance routes below never race the rebuild. sits ABOVE the fromFallback
    // branch: the plan exists only for a wholly-discardable fallback init (an all-proxy
    // ternary - the flatten/extract canon), a diverging receiver bails the plan and keeps
    // the per-branch mirror
    // the flatten render may declare THIS prop a key-swap survivor (a defaulted value) -
    // the rebuilt residual keeps it, the instance routes below must not steal it
    // A member write on an assignment must enter the ordered cascade before a flat
    // extraction can move its setter ahead of the surrounding residual writes.
    if (meta && isSourcedSymbolIteratorMeta(meta)
      && (sourceHost?.isAssignmentExpression() && symbolIteratorMemberTarget(prop.node, entry, {
        hostPattern: sourceHost.node.left,
        ctx: aliasCtxFromPath(prop),
      }) || flattenPlanConsumesProp(prop))
      && (tryFlattenNestedProxyDestructure(prop) || retainedClaimProps.has(prop.node))) return;
    // a RELOCATED catch pattern reaches here as an ordinary declarator - written that way by a
    // sibling, by the unplugin emitter's earlier phase, or by hand. its bindings are block-scoped to the
    // catch, so the same per-prop liveness rule the clause form gets applies: a binding the body
    // never reads is not worth an import and a dispatcher call. the clause form itself never gets
    // here twice - `extractCatchClause` already dropped its unobservable props before relocating
    // the clause form never arrives here twice - `extractCatchClause` drops its unobservable
    // props before relocating; what reaches this gate is a declarator someone else wrote
    if (relocatedCatchPropUnobservable({
      declaratorPath: prop.parentPath?.parentPath,
      propNode: prop.node,
      patternNode: prop.parentPath.node,
      localName: propBindingIdentifier(prop.node.value)?.name ?? null,
      walkNode: traverseWithParent,
    })) return;
    // ... unless the host collapse above already dropped that selection: what the pattern reads is
    // one plain receiver now, there is no branch left to enumerate, and the ordinary route below is
    // what extracts off it. a host the climb cannot name - an inner DEFAULT is the one that matters -
    // keeps the per-branch route, where standing down would leave its leaf unpolyfilled
    if (meta?.fromFallback && !realmCollapsedHosts.has(destructurePatternHostPath(prop)?.node)) {
      registerFallbackBranchSynth({ prop, meta });
      return;
    }
    // patternParent walks past transparent destructure wrappers (AssignmentPattern default,
    // single-element ArrayPattern) - both are passthrough for proxy-global resolution
    const { parent: patternParent } = peelTransparentWrappers(objectPattern);
    if (isFunctionParamDestructureParent(objectPattern)) {
      handleParameterDestructure({ prop, kind, entry, hintName, meta });
      return;
    }
    // nested proxy-global destructure: `{ Array: { from } } = globalThis`. default
    // (`from = _Array$from`) wouldn't fire - `globalThis.Array` is always present and
    // `Array.from` is non-undefined on every engine we target (may just be buggy).
    // flatten the outer structure when it's a single-nested shape: replace the whole
    // VariableDeclarator with `const from = _Array$from` so the polyfill ALWAYS wins
    // an INSTANCE receiver carried by the pattern's own default is mirrored the same way a
    // parameter's is - the default is the receiver, and replacing it keeps the caller's object
    // destructuring natively. only the receiver-less nested forms fall through to the SE-key path
    // ... but the FLAT TWIN comes first where the shape has one: the mirror replaces the DEFAULT, so
    // it polyfills the arm that may never run and leaves the live one raw, while the twin folds both
    // arms off a single read. the normalization owns whether such a twin exists (the host has to
    // afford the memo); where it declines, the mirror is still the best answer available
    if (kind === 'instance' && normalizeNestedLeafSiblings(prop)) return;
    if (kind === 'instance' && tryRegisterDefaultInstanceMirror({ prop, entry, hintName })) return;
    if (patternParent?.isObjectProperty() && kind !== 'instance') {
      if (tryFlattenNestedProxyDestructure(prop)) return;
      // conditional receiver: mirror each proxy operand per branch. when the pattern can't be
      // mirrored (rest / computed / a repeated HOP key) the read stays native - a `= _polyfill`
      // default would corrupt a non-proxy branch's legitimate undefined
      handleParameterDestructure({ prop, kind, entry, hintName, meta });
      return;
    }
    // Nested instance methods use the object-host key path. An array host declined by the shared
    // plan reaches that path only to retain its native pattern.
    // a TOP-LEVEL pattern-valued `[Symbol.iterator]` prop routes through the same pipeline:
    // its extraction destructures the helper result (see `keepKeyInResidual`), which the
    // standalone channel below cannot host (it collects bare-Identifier bindings only)
    if ((patternParent?.isObjectProperty() || objectPattern.parentPath?.isArrayPattern()
      || isSymbolIteratorPatternClaim(prop.node, entry))
      && kind === 'instance') {
      handleSideEffectComputedKey({ prop, kind, entry, hintName, meta });
      return;
    }
    // transparent wrap between ObjectPattern and host (`const [{from}] = wrapper` -
    // ArrayPattern peeled): no outer Property to inline a default on, so try flatten
    // directly. `peelTransparentWrappers` walks the same wrappers inside the flatten
    // chain walk, so the rewrite reaches the same VariableDeclarator. bail silently
    // when flatten can't (multi-prop ObjectPattern, complex shape) since there's no
    // alternative emission path for ArrayPattern-wrapped destructures
    // the host a for-x HEAD mirror answers from: the declarator above EVERY level the leaf sits under -
    // a MULTI-element wrapper is not transparent, so `patternParent` stops on it and the head sits
    // further up; a wrapper under a KEY (`{ k: [{ from }] }`) sits under the key's own pattern; an
    // element DEFAULT inside the head (`[{ from } = Array, tail] of ...`) is climbed like the wrapper
    // holding it: the shared plan reads the default for the passes whose slot holds `undefined` and
    // the element for the others, so the mirror answers for both arms. the plan's own climb, so the
    // head it answers from is the one asked here
    // the host is the head in EITHER spelling: the declarator, or - where the head declares nothing -
    // the loop the climb lands on, whose `left` holds the pattern. the shared primitive answers both
    // and nothing else, so no type test of its own is needed here
    const headHost = destructureHostThroughWrappers(objectPattern, adapter, true)?.host ?? null;
    const headMirrors = kind !== 'instance' && !!forOfHeadIterableElements(headHost);
    // ... and an element default under any other host names the arm the slot leaves open, which
    // the swap of the default polyfills where no route above proved the slot (`[{ from } = Array] =
    // [pick()]`) - the object hop's inner default takes the same swap
    const elementDefault = kind !== 'instance' && objectPattern.parentPath?.isAssignmentPattern()
      && objectPattern.parentPath.parentPath?.isArrayPattern();
    if (objectPattern.parentPath?.node !== patternParent?.node && kind !== 'instance') {
      // ArrayPattern wrap + rest sibling flows into the same rest-aware cascade as the unwrapped
      // shapes: babel's sentinel rename mutates the pattern IN PLACE and unplugin splices the
      // rebuilt pattern back into the original LHS text, so the wrap survives on both and rest
      // keeps reading the matching init element
      if (tryFlattenNestedProxyDestructure(prop)) return;
      // ... and where the flatten declines because the host is a for-x HEAD - it holds no statement
      // for the extraction to land in - the mirror answers in the ELEMENT instead, wrapper and all;
      // an element default takes the same handler, whose swap of the default is its fallback
      if (headMirrors || elementDefault) handleParameterDestructure({ prop, kind, entry, hintName, meta });
      return;
    }
    if (!canTransformDestructuring(prop)) {
      // a for-x HEAD holds no init for the value swap below to rewrite, so the shape gate turns it
      // away - but what it destructures IS a value: the element of the iterated literal, which the
      // mirror swaps in place, through a multi-element wrapper too (`[{ from }, tail] of [[Array, x]]`
      // - the residual extraction has no statement slot there, so the mirror is the only route).
      // the relocation that would otherwise mint a host for this claim stands down for exactly
      // these patterns (the shared plan decides), so the mirror is what answers
      if (headMirrors) handleParameterDestructure({ prop, kind, entry, hintName, meta });
      return;
    }
    // ctor alias (kind global): trust-register the hint. a REFUSED registration (conditional /
    // cross-fn write, dirty binding, conditional `var` decl) only withholds the member-narrow hint;
    // the value swap below still runs - it is value-correct on every path (the polyfill lands
    // exactly when the native write would run), and dropping it would strip the polyfill from
    // conditional forms (`while (c) var { Promise } = globalThis`)
    if (kind === 'global') registerCtorAliasFromProperty(prop, hintName);
    // export + rest of a static: polyfill it like the nested-proxy export+rest path - the
    // consumed key renames to `_unused` (a named export, as the nested path also emits) and the
    // extracted static binds via the new `const <local> = _Polyfill`. skipping here would leave
    // the static native and undefined on engines without it ("polyfill always wins")
    let value;
    if (kind === 'instance') {
      // a hop pattern holding a leaf with a claim of its own stays native, bar the composed sole leaf
      if (hopPatternLeafClaims({
        pattern: patternSlotTarget(prop.node.value),
        resolvePure,
        keyCtx: { scope: prop.scope, adapter, path: prop },
      }) && !hopComposesSoleLeaf(prop)) return;
      dispatchSiblingFallbackClaims(prop);
      // a STATIC-placement meta names the constructor the receiver denotes (`Array` for both
      // `(eff(), Array)` and a call whose return type is the ctor); a prototype/instance meta
      // carries a lowercase TYPE HINT instead, which is not a global name and must not register
      const objectNode = resolveDestructuringObject(
        prop,
        resolvePropertyObjectType(prop),
        false,
        meta?.placement === 'static' ? meta.object : null,
      );
      if (!objectNode) return;
      // collapse a SE-wrapped proxy-global source receiver (`(c++, globalThis.self).Array.prototype`) BEFORE
      // wrapping it in the instance polyfill: the wrap hides it from the post-statement collapseRetainedProxyReceiver
      // and the natural visitor skips it (the provider marks the wrapped root handled). mirrors the instance-call path
      const instAliasCtx = aliasCtxFromPath(prop);
      const collapsedObj = instAliasCtx && maximalProxyGlobalHop(objectNode, instAliasCtx)
        ? synthSwap.collapseProxyGlobalReceiver(objectNode, { aliasCtx: instAliasCtx }) : null;
      // through the shared receiver copy: the kept-nav collapse of a chain-assign inside the
      // receiver is deferred and matches by NODE, so the copy this emit hands the helper has to
      // register for it in its own right (see the helper's own contract)
      value = markThrowingExtraction(t.callExpression(
        instanceLookup(entry, hintName, prop, meta.key),
        [cloneReceiverForEmit({ t, collapse: collapseKeptNavValueNode, node: collapsedObj ?? objectNode, path: prop })],
      ));
      // a `X || fallback` logical source (`{flat} = (c++, globalThis.self).Array.prototype || {}`) keeps each
      // operand live; the single-member gate above misses it, so collapse the proxy hop in the WRAPPED operands
      // (collapseRetainedProxyReceiver recurses logical operands) - else an evaluated proxy operand reads raw `.self`
      if (objectNode?.type === 'LogicalExpression') {
        collapseRetainedProxyReceiver(synthSwap, value.arguments, 0, instAliasCtx);
      }
    } else {
      const id = injectPureImport(entry, hintName);
      value = sealedProbedDestructureValue(prop, id);
      if (kind === 'global') {
        const localName = patternBindingName(prop.node.value);
        adapter.recordEmittedBindingSource(
          prop.scope.getBinding(localName)?.path.node,
          localName,
          injector.getBindingInfo(id.name)?.source,
        );
      }
    }
    // body-extract alias for static methods: AST mutation rewrites the destructure value
    // to `_unused` (rest sibling) or removes the prop entirely, leaving the new
    // `const <localName> = _Polyfill$Method;` shadow declaration as the only path receiver
    // narrowing can find. injector lookup `getBindingInfo(localName).entry` returns the
    // canonical entry path, so `arr = from('hi'); arr.at(-1)` narrows correctly post-mutation
    if (kind === 'static') {
      const localName = patternBindingName(prop.node.value);
      if (localName) {
        injector.registerBodyExtractAlias(localName, entry, prop.scope.getBinding(localName));
      }
    }
    // mark property as handled - rest-rename triggers re-traversal which must be skipped
    skippedNodes.add(prop.node);
    handleDestructuredProperty(prop, value, kind);
    skipEmptyPatternInit(prop);
  }

  // `walkNode(root, visit(node, parent))` over a raw babel subtree: `t.traverseFast` hands the
  // visitor no parent, and the provider's reference-position filters need one
  function traverseWithParent(root, visit) {
    t.traverse(root, (node, ancestors) => { visit(node, ancestors.at(-1)?.node ?? null); });
  }

  // catch-clause receiver relocation - `catch ({ code }) { ... }` -> `catch (_ref) { let { code } = _ref; ... }`
  // - as the shared planner decides it; this half is the host surgery (ref allocation, the
  // unshift into the body, the born-declaration registration)
  function extractCatchClause(path) {
    const { param } = path.node;
    const plan = planCatchClauseExtraction({
      paramNode: param,
      bodyNode: path.node.body,
      scope: path.scope,
      adapter,
      path,
      resolvePure: meta => resolvePure(meta, path),
      walkNode: traverseWithParent,
    });
    if (!plan) return;
    for (const p of plan.unobservable) skippedNodes.add(p);
    // use our own `_ref, _ref2, ...` generator instead of babel's `scope.generateUidIdentifier`
    // - keeps one naming scheme across the plugin and matches unplugin's output shape
    const ref = injector.generateLocalRef(path.scope);
    const rendered = renderDestructureHeadCapture(param, { binding: ref, receiver: t.cloneNode(ref), embed: hostSlot });
    const relocated = estreeToBabel(rendered.statement);
    catchBornDeclarations.add(relocated);
    const originalBody = plan.separateBody ? path.node.body : null;
    if (originalBody) path.get('body').replaceWith(t.blockStatement([originalBody]));
    path.get('body').unshiftContainer('body', [relocated]);
    path.node.param = estreeToBabel(rendered.head);
    path.scope.registerBinding('let', path.get('param'), path);
    noteRelocation(path, { slotOwner: path.node, field: 'param', pattern: param, statement: relocated, body: originalBody });
  }

  // Relocate a loop-head pattern when the shared catch/head plan needs a body extraction slot.
  // The head binds a fresh name; the body's first statement declares the original bindings,
  // in the head's own kind, or assigns the original targets. Brace a bodyless loop.
  function extractLoopLeft(path) {
    const plan = planLoopHeadExtraction(path, {
      adapter,
      resolvePure: meta => resolvePure(meta, path),
      walkNode: traverseWithParent,
      primeDestructureReceiverTypes,
      resolveForOfResolvedElement,
      resolvePropertyObjectType,
      toHint,
    });
    if (!plan) return;
    const { left, declarator, assignment, elementType } = plan;
    for (const p of plan.unobservable) skippedNodes.add(p);
    const ref = injector.generateLocalRef(path.scope);
    const slot = t.cloneNode(ref);
    // the relocated pattern is RE-DETECTED off the minted name, and a name has no shape the type
    // ladder can walk back to the iterated value - so the ELEMENT's type is stashed on it first,
    // the pre-mutation channel the resolver keeps for exactly this. without it the loop variable
    // reads as unknown, which both over-injects (a plain data key pulls its family's ponyfill) and
    // under-narrows (a real claim ships the generic dispatcher)
    if (elementType) resolvedType.set(slot, elementType);
    // the relocated declaration keeps the head's kind: a `const` binding written in the body throws
    // as the source's does. such a host is an ordinary `const` for its guard refs
    const rendered = renderDestructureHeadCapture(declarator.id, {
      binding: ref,
      receiver: slot,
      nativeReceiver: plan.nativeReceiver,
      kind: left.node.kind,
      assignment,
      embed: hostSlot,
    });
    const relocated = estreeToBabel(rendered.statement);
    if (!assignment && left.node.kind !== 'const') catchBornDeclarations.add(relocated);
    const originalBody = plan.separateBody || !path.get('body').isBlockStatement() ? path.node.body : null;
    if (originalBody) {
      path.get('body').replaceWith(t.inherits(t.blockStatement([originalBody]), originalBody));
      // replaceWith moves the source comments to the block. Keep their identities on the
      // original statement too, so idle relocation can unwrap it without losing them.
      t.inheritsComments(originalBody, path.node.body);
    }
    path.get('body').unshiftContainer('body', [relocated]);
    const pattern = declarator.id;
    if (assignment) {
      left.replaceWith(estreeToBabel(rendered.head));
      // The temporary declaration takes the head's comments through replaceWith too.
      t.inheritsComments(pattern, left.node);
    } else declarator.id = estreeToBabel(rendered.head);
    noteRelocation(path, {
      slotOwner: assignment ? path.node : declarator,
      field: assignment ? 'left' : 'id',
      pattern,
      statement: relocated,
      body: originalBody,
    });
    // the receiver canon reads the element back through this name; registering it is what tells
    // the canon the declaration below is OURS and not a source one wearing the same shape
    noteRelocatedHeadName(path.node, ref.name);
    // the head now declares a MINTED name, and a `var` one hoists into an owner whose var index
    // may already be built - drop it, or the relocated pattern reads a receiver with no writes
    if (left.node.kind === 'var') invalidateScopeVarIndex(path);
    // the head's minted binding is born mid-traversal, and the relocated pattern is RE-DETECTED
    // against it: a receiver the scope cannot name is a receiver whose STATICS cannot be claimed
    // (`{ fromEntries } of [Object]`), because the type stash above answers for instance members
    // alone - a constructor has no value-type to stash. the name is fresh, so registering it here
    // cannot collide the way re-registering a rewritten sibling would
    // the head's minted binding is born mid-rewrite, and the relocated pattern is RE-DETECTED
    // against it: a receiver no scope can name is a receiver whose STATICS are lost, because the
    // type stash above answers for instance members alone - a constructor has no value-type to
    // stash. the loop's OWN scope is re-crawled rather than hand-registered: registering a
    // declarator leaves the kind `unknown` (every constancy gate reads that as "not a binding I
    // may narrow through"), and registering the declaration collides with the program-exit crawl
    // ("Duplicate declaration" on an injected helper, measured on the e2e bundle)
    path.scope.crawl();
  }

  // ---------- per-prop AST emission (strategy-dispatched) ----------

  // the elements a sequence evaluates BEFORE this one: discarded values, so each becomes a statement
  // ahead of the host, in source order. the element itself stays where it is, and a memo planted for
  // it then lands behind those effects rather than in front of them
  function liftLeadingSequenceElements(host) {
    const element = discardedSequenceElementPath(host);
    const sequence = element?.parentPath;
    if (!sequence?.isSequenceExpression?.()) return;
    const at = sequence.node.expressions.indexOf(element.node);
    if (at <= 0) return;
    const leading = sequence.node.expressions.splice(0, at);
    findStatementParent(sequence).insertBefore(leading.map(expr => t.expressionStatement(expr)));
  }

  // the extractions a host keeps BEHIND it (its residual init runs code) move back ahead of it, in
  // order: whatever the host's own slot now takes - a memo, the prop that empties it - lands behind
  // them, where the source read it. the recorded chain is forgotten; false where the host has none
  function moveTrailingInsertsAhead(statementHost) {
    const behind = statementHost ? hostLastAfterInsert.get(statementHost.node) : null;
    if (!behind?.node || behind.removed || behind.parentPath?.node !== statementHost.parentPath?.node) return false;
    const chain = [];
    for (let next = statementHost.getNextSibling(); next.node; next = next.getNextSibling()) {
      chain.push(next);
      if (next.node === behind.node) break;
    }
    const nodes = chain.map(item => item.node);
    const bindings = new Map();
    for (const item of chain) {
      const declaration = item.isExportNamedDeclaration() ? item.get('declaration') : item;
      if (declaration.isVariableDeclaration()) {
        for (const declarator of declaration.get('declarations')) {
          releaseMovedBindings(declarator, Object.keys(declarator.getBindingIdentifiers()), bindings);
        }
      }
      item.remove();
    }
    hostLastAfterInsert.delete(statementHost.node);
    return { nodes, bindings };
  }

  // plant `<ref> = <value>` for a memoized receiver, ahead of the host but never ahead of what the
  // source evaluates first: a declarator host takes a SIBLING DECLARATOR at its own source slot,
  // because a declaration-level insertBefore hoists the memo above earlier declarators and reorders
  // their side effects. the post-traverse split renders such a memo as its own `const`.
  // an EXPORTED host must not export the internal temp: a first-declarator memo (nothing to reorder
  // past) becomes a bare statement before the export instead
  // `atHop`: the value is read where the source read the hop, not with the init - a static's ponyfill
  // binding, carrying no effect, or a twin's hop - so it stands right at the host, behind whatever the
  // host emitted before it
  function plantReceiverMemo({ host, declarationPath, ref, value, atHop = false }) {
    // ahead of whatever this host already emitted: a static extracted BEFORE the memoizing prop
    // was planted at the host, and the memo carries the init's effects, which the source runs
    // first. the anchor is a live path (the drain re-renders it, it is never removed here)
    // ... the statement an ASSIGNMENT host stands in included: its extractions trail it the same way
    const statementHost = declarationPath ?? (assignmentInStatementPosition(host) ? findStatementParent(host) : null);
    const nodes = !atHop && moveTrailingInsertsAhead(statementHost);
    if (nodes) {
      statementHost.insertBefore(estreeToBabel(renderDestructureStatements([], {
        capture: { name: ref.name, value, kind: declarationPath?.node.kind ?? 'const' },
        embed: hostSlot,
      })[0]));
      const { scope } = statementHost;
      const inserted = statementHost.insertBefore(nodes.nodes);
      rebindMovedBindings(inserted, null, nodes.bindings);
      rebindLiveDeclarators(inserted, scope);
      recordHostInsert(statementHost.node, inserted[0]);
      return;
    }
    const memoAnchor = atHop ? null : hostFirstInsert.get(declarationPath?.node) ?? hostFirstInsert.get(host.node) ?? null;
    const exportHost = declarationPath?.parentPath?.isExportNamedDeclaration() ? declarationPath.parentPath : null;
    if (memoAnchor?.node) {
      // the anchor is whatever slot that first artifact took: a sibling-declarator host recorded a
      // DECLARATOR, and a declaration cannot go in a declarator list
      if (memoAnchor.isVariableDeclarator()) insertMemoDeclarator(memoAnchor, ref, value);
      else {
        memoAnchor.insertBefore(estreeToBabel(renderDestructureStatements([], {
          capture: { name: ref.name, value, kind: declarationPath?.node.kind ?? 'const' },
          embed: hostSlot,
        })[0]));
      }
    } else if (exportHost && host.node === declarationPath.node.declarations[0]) {
      const memoDeclarator = t.variableDeclarator(ref, value);
      memoDeclarators.add(memoDeclarator);
      // ... standing apart beside SIBLINGS it binds nothing the source named: `const`, the split's
      // kind for it; a SOLE host's memo keeps that host's kind, the statement insert's shape
      const kind = declarationPath.node.declarations.length > 1 ? 'const' : declarationPath.node.kind;
      const [memoPath] = exportHost.insertBefore(t.variableDeclaration(kind, [memoDeclarator]));
      memoPath.scope.registerBinding(kind, memoPath.get('declarations.0'));
      exportMemoHosts.add(declarationPath.node);
    } else if (host.isVariableDeclarator()) {
      let lead = insertMemoDeclarator(host, ref, value);
      // the extractions this host took behind it read nothing its init runs any more - the memo
      // runs it - so they return to source order, between the memo and the host's own reads
      const trailing = (hostTrailingDeclarators.get(host.node) ?? []).filter(item => item.node && !item.removed);
      if (trailing.length) {
        const moved = trailing.map(item => item.node);
        const bindings = new Map();
        for (const item of trailing) {
          releaseMovedBindings(item, Object.keys(item.getBindingIdentifiers()), bindings);
          item.remove();
        }
        const inserted = host.insertBefore(moved);
        rebindMovedBindings(inserted, declarationPath.node.kind, bindings);
        lead = inserted.at(-1);
        rebindLiveDeclarators(host.parentPath, host.parentPath.scope);
        hostTrailingDeclarators.delete(host.node);
      }
      // ... and a memo read at the hop leads the host's later extractions, which read it
      if (atHop) hostLastInsert.set(host.node, lead);
      if (exportHost) flatTouchedMultiDecls.add(declarationPath);
    } else {
      // a host in a DISCARDED sequence element has no statement of its own, and `insertBefore` on an
      // expression path turns it into a block whose body holds that expression - the memo hoists
      // ahead of the statement the sequence sits in instead
      const anchor = assignmentInStatementPosition(host) || !discardedSequenceElement(host)
        ? blockWrappedHostStatement(host) : findStatementParent(host);
      const [memoPath] = anchor.insertBefore(estreeToBabel(renderDestructureStatements([], {
        capture: { name: ref.name, value },
        embed: hostSlot,
      })[0]));
      // a later sibling follows this memo back to the receiver, as it follows a declarator host's
      memoPath.scope.registerDeclaration(memoPath);
    }
  }

  // the EXPORTED declarations whose memo stands as a local statement ahead of them: the memo could
  // not join their declarator list, so the extraction joins it instead, behind the residual - the
  // one shape a memoized host takes wherever the memo declarator itself would have stood
  const exportMemoHosts = new WeakSet();

  // the host is the first declarator the SOURCE wrote, and the declaration is not a loop header
  // (whose declarators have no statement slot to precede them)
  function firstSourceDeclaratorHost(declarationPath, hostNode) {
    if (isForInitDeclaration(declarationPath.parentPath?.node, declarationPath.node)) return false;
    const sourceDeclarators = sourceDeclaratorsOf(declarationPath);
    return sourceDeclarators.length > 0 && sourceDeclarators[0] === hostNode;
  }

  function insertMemoDeclarator(anchor, ref, value) {
    const memoDeclarator = t.variableDeclarator(ref, value);
    memoDeclarators.add(memoDeclarator);
    const [memoPath] = anchor.insertBefore(memoDeclarator);
    // A later sibling may follow this memo back to the original receiver.
    memoPath.scope.registerBinding(anchor.parentPath.node.kind, memoPath);
    return memoPath;
  }

  // Apply the shared receiver plan: insert whole-init or object-slot captures on the Babel
  // AST, or return its resolved node. A literal route may supply the plan before host edits.
  // `ctorName` - the constructor the receiver DENOTES, as the dispatching prop's own meta named it.
  // this emitter mutates the host in place, so the memo REPLACES the init and every prop after the
  // memoizing one resolves against a bare `_ref` instead of the original receiver; the unplugin emitter
  // keeps the source AST and never loses it. without the name, a sibling STATIC after the first
  // instance prop (`const { name, of } = (eff(), Array)`) stays a native read - undefined on ie11
  function resolveDestructuringObject(
    path,
    typeOfReceiver,
    allowSeFreeSingleRead = false,
    ctorName = null,
    sourcePlan = null,
  ) {
    // a STATIC's ponyfill binding read by several leaves memoizes once (`memoizedName`): the binding
    // re-reads for free, but the other leg spells one memo, and so does this leg under a proxy hop
    const pureNames = new Set(injector.pureImports.values());
    const plan = sourcePlan ?? resolveDestructureReceiverPlan(path, {
      allowSeFreeSingleRead,
      adapter,
      injectorState: injector,
      resolvePureGlobal: resolveGlobalPure,
      patternSize: patternSizeOf(path.parentPath),
      memoizedName: name => pureNames.has(name),
    });
    // an OBJECT slot memo: the slot value moves to a ref both readers take - hoisted ahead of the
    // declaration where the source evaluates nothing observable before it, written in the slot
    // otherwise (`w: _ref = eff()`)
    if (plan.channel === 'object-slot-memo') {
      const declaratorPath = path.findParent(item => item.isVariableDeclarator());
      const declarationPath = declaratorPath?.parentPath;
      if (!declarationPath?.isVariableDeclaration()
        || (isBodylessStatementSlot(declarationPath.parentPath?.node, declarationPath.node) && !plan.hoist)) return null;
      let written;
      if (plan.hoist) {
        const ref = generateLocalRef(path.scope);
        slotMemoRefNames.set(ref.name, false);
        written = t.cloneNode(ref);
        plan.prop.value = t.cloneNode(ref);
        plantSlotMemo({ declarationPath, declaratorPath, ref, value: plan.node });
      } else {
        written = writeSlotMemo({ owner: plan.prop, key: 'value', node: plan.node, scope: path.scope, typeOfReceiver });
      }
      // the segments the leaf navigates on from the slot spell off the ref (`_ref.Array.prototype`) - a
      // pure read of a local ref, re-readable for free like the built-in surface it names, so the ref
      // then stands for the namespace itself
      if (plan.navKeys.length) slotMemoRefNames.set(written.name, true);
      written = plan.navKeys.reduce((acc, key) => t.memberExpression(acc, t.identifier(key)), written);
      if (typeOfReceiver) resolvedType.set(written, typeOfReceiver);
      if (!plan.hoist) inSlotMemoRefs.add(written);
      return written;
    }
    if (plan.channel !== 'whole-init-memo') {
      // the node this returns becomes the INIT the re-detected claim reads, and the pattern that
      // answered the type is rebuilt by then - the leaf asking again gets a fresh node the cache
      // cannot know. so the answer rides the node that takes its place, the way the memo channels
      // above already carry it
      const node = plan.navigation ? renderNestedReceiver(plan.navigation) : plan.node;
      if (typeOfReceiver && node) resolvedType.set(node, typeOfReceiver);
      return node;
    }
    return memoizeWholeInit(
      path.parentPath.parentPath,
      path.scope,
      typeOfReceiver,
      plan.staticMemo ? null : plan.proxyCtor ?? ctorName,
      { atHop: !!plan.staticMemo },
    );
  }

  // does the flatten plan of this prop's host declarator, read over the given init (the source's
  // with its prefix taken off), consume EVERY outer prop? the per-prop route sees one claim at a
  // time, so the question "will a residual survive" is asked of the plan
  function claimsConsumeWholePattern(prop, init) {
    const hostDeclarator = prop.findParent(pp => pp.isVariableDeclarator());
    if (!hostDeclarator) return false;
    const fake = { id: hostDeclarator.node.id, init, loc: hostDeclarator.node.loc };
    const plan = buildFlattenPlan({ declaratorNode: fake, scope: prop.scope, path: prop });
    return !!plan?.outerProps?.length && plan.evaluation.consumesPattern;
  }

  // what a memo ALIASES once the collapse has run: a proxy-global member (`_globalThis.Array`) makes
  // the ref stand for THAT ctor - the name a sibling static resolves through, and the one the type
  // channel narrows a later leaf by. every other shape keeps the alias the caller asked for
  function memoizedAliasName(receiver, asked) {
    const { tail } = peelNestedSequenceExpressions(unwrapRuntimeExpr(receiver));
    const name = tail?.type === 'MemberExpression' ? memberKeyName(tail) : null;
    return name && resolveGlobalPure(name) ? name : asked;
  }

  // the WHOLE-INIT memo: the host's init hoists into a `const _ref = <init>` every reader of it
  // shares - the receiver-memo channel of the flat route, planted here for any host that needs it
  function memoizeWholeInit(parent, scope, typeOfReceiver, memoCtor = null, { atHop = false } = {}) {
    const initKey = parent.isVariableDeclarator() ? 'init' : 'right';
    // collapse a proxy-global hop before memoizing (`globalThis.self.Array` -> `globalThis.Array`) -
    // the same collapse the retained-residual path applies - so the memo isn't `_globalThis.self.Array`,
    // whose `.self` is runtime-undefined on ie:11 / Node
    collapseRetainedProxyReceiver(synthSwap, parent.node, initKey, aliasCtxFromPath(parent));
    const receiver = parent.node[initKey];
    // declare=false: we emit our own `const _ref = init;` below, no extra `var _ref;`
    const ref = generateLocalRef(scope);
    // sibling-declarator insert keeps the memo AT ITS SOURCE SLOT (a declaration-level
    // insertBefore hoisted it above earlier declarators - a side-effect reorder). on a
    // VariableDeclarator host the post-traverse split renders it as a standalone `const`;
    // for-init keeps the comma shape (loop header). an AssignmentExpression host has no
    // declarator list, so it keeps the preceding-statement insert.
    // an EXPORTED host must not export the internal memo temp: plant it as a bare statement
    // BEFORE the export instead of joining the exported declarator list - for the first
    // declarator directly (nothing to reorder past); a later-declarator memo takes the sibling
    // slot and the split cuts the exported list around it, the declarators ahead of it staying ahead
    const declarationPath = parent.isVariableDeclarator() ? parent.parentPath : null;
    // a DISCARDED SEQUENCE ELEMENT hoists its memo to a preceding statement, which walks that read
    // past whatever the sequence evaluates AHEAD of it - `q = (lead(), ({ at } = eff()), 5)` ran `e`
    // before `L`. those leading elements are discarded values, so they lift to statements of their
    // own, in source order, and the memo lands behind them where the source evaluates it
    if (!declarationPath) liftLeadingSequenceElements(parent);
    plantReceiverMemo({ host: parent, declarationPath, ref, value: receiver, atHop: atHop || twinHopInits.has(receiver) });
    const cloned = t.cloneNode(ref);
    // store resolved type for subsequent destructured properties to resolve type hints
    if (typeOfReceiver) resolvedType.set(cloned, typeOfReceiver);
    // a memoized proxy-global-member receiver (`_ref = _globalThis.Array`) is registered as a global
    // alias for its ctor so SIBLING statics destructured off `_ref` re-polyfill - a `[Symbol.iterator]`
    // key has no instance type, so the resolvedType channel above doesn't carry the ctor, and the
    // inserted `_ref` is not scope-registered, leaving `from` native otherwise (undefined on ie:11).
    // `trusted`: `_ref` is plugin-generated (user code cannot rebind it), so the adapter's hint-only
    // fallback may trust it even without a scope binding
    if (memoCtor) injector.registerGlobalAlias(ref.name, memoizedAliasName(receiver, memoCtor), { trusted: true, minted: true });
    parent.node[initKey] = cloned;
    return ref;
  }

  // Convert the shared bodyless-slot shape while retaining Babel source subtrees.
  function bodylessSlotStatement(kind, stmts) {
    return estreeToBabel(bodylessSlotReplacement({ type: 'VariableDeclaration', kind }, stmts, hostSlot));
  }

  // ... asked of the FINISHED tree too: babel's own `insertBefore` / `insertAfter` brace a bodyless
  // slot on their way, so a block they synthesized there (no source span) holding nothing but `var`
  // declarations is that slot's join as well. an arrow body is a block of its own, never a slot
  function joinBodylessVarBlocks(programPath, containsNode) {
    function canJoin(node) {
      return node.type === 'BlockStatement' && !node.loc && !node.directives?.length && node.body.length > 0
        && node.body.every(stmt => t.isVariableDeclaration(stmt, { kind: 'var' }));
    }
    if (!containsNode(programPath.node, canJoin)) return;
    programPath.traverse({
      BlockStatement(path) {
        if (!canJoin(path.node) || path.parentPath.isArrowFunctionExpression()
          || !isBodylessStatementSlot(path.parentPath.node, path.node)) return;
        const { scope } = path;
        path.replaceWith(bodylessSlotStatement('var', path.node.body));
        rebindLiveDeclarators(path, scope);
      },
    });
  }

  // for-init with SE: keep SE inline so it doesn't escape the loop.
  // static: for (var { from } = (se(), Array);;) -> for (var from = (se(), _Array$from);;)
  // instance: for (var { at } = getObj();;) -> for (var at = _at(getObj());;) - SE consumed by call.
  // Both branches return their live declarators for the caller to restore moved bindings.
  function handleForInitSE({ declaration, parent, localBinding, value, scope, isStatic, probe = null }) {
    const sinkPlan = planForInitSink(parent.node.init, { scope: parent.scope, adapter, path: parent, resolvePure }, {
      probe,
      binding: localBinding,
      reads: [{ readsReceiver: !isStatic, initRidesValue: !isStatic, sinkKeep: isStatic }],
    });
    if (sinkPlan.placement !== 'none') {
      // Decide before the native child fold changes the source navigation. Rendering
      // clones effects here; the scope and insertion position still belong to this binding.
      const effects = sinkPlan.effects?.map(node => sinkPlan.replay ? cloneReplayedEffect(node, parent) : t.cloneDeep(node));
      foldBuriedProxyHopHosts(parent.get('init'));
      const sinkProduct = renderForInitSink({ ...sinkPlan, effects }, {
        init: parent.node.init,
        value,
        embed: node => hostSlot(node === parent.node.init ? cloneReplayedEffect(node, parent) : node),
        renderMemo: memo => renderMemoReadTarget(memo, {
          injectImport: (entry, hint) => injectPureImport(entry, hint).name,
          embed: hostSlot,
          cloneHost: node => t.cloneDeep(node),
        }),
      });
      // A sole value carries its setup inline. A separate sink, when required, precedes
      // every extraction of this initializer rather than only the last consumed slot.
      const decls = declaration.node.declarations;
      const idx = decls.indexOf(parent.node);
      if (idx === -1) return;
      const rendered = renderDestructureDeclarators([{ id: hostSlot(localBinding), init: sinkProduct.value }], {
        capture: sinkProduct.sink ? { id: hostSlot(generateLocalRef(scope)), init: sinkProduct.sink } : null,
      }).map(node => estreeToBabel(node));
      const extracted = rendered.pop();
      const [sink = null] = rendered;
      if (sink) initializerSlots.set(sink, parent.node);
      decls[idx] = extracted;
      const firstExtraction = decls.findIndex(d => extractionHostOf.get(d) === parent.node);
      if (sink) decls.splice(firstExtraction === -1 ? idx : firstExtraction, 0, sink);
      return [extracted, sink].filter(Boolean).map(node => declaration.get('declarations')[decls.indexOf(node)]);
    }
    parent.node.id = localBinding;
    parent.node.init = value;
    return [parent];
  }

  // walk up from `path` to the nearest parent whose container is an array body (statement-level)
  // SwitchCase uses `consequent` instead of `body`
  function findStatementParent(path) {
    let stmt = path;
    while (stmt.parentPath && !Array.isArray(stmt.parentPath.node.body)
      && !Array.isArray(stmt.parentPath.node.consequent)) stmt = stmt.parentPath;
    return stmt;
  }

  // a residual that EMPTIES after `liftSurvivingResidualPrefix` split its prefix off owns no receiver
  // any more: its init belongs to the rescue channel WHOLE, where the source read it - the rule
  // `prepareSplitLiftedPrefixes` keeps for the multi-declarator host. the lifted statements rejoin the
  // tail before the host classifies, or the tail alone was queued at the host's slot, AHEAD of the
  // prefix the source ran first. only a STATIC value defers the init: an instance one was built off
  // the tail, and the prefix it did not take stays where the lift put it
  function reclaimLiftedResidualPrefix(residualNode, key) {
    const lifted = liftedResidualPrefixes.get(residualNode);
    if (!lifted) return;
    liftedResidualPrefixes.delete(residualNode);
    if (lifted.some(statement => statement.removed || statement.node?.type !== 'ExpressionStatement'
      || !statement.container?.includes?.(statement.node))) return;
    const prefix = lifted.map(statement => statement.node.expression);
    for (const statement of lifted) statement.remove();
    residualNode[key] = t.sequenceExpression([...prefix, residualNode[key]]);
  }

  // a DISCARDED init's owed effects, planted in the slot the source ran it in (`plantLiftedExpression`). the
  // caller takes the init out of the tree with its host, so a write it carries now stands in the planted copy
  function plantSideEffect(containerPath, initNode, probe = null) {
    const expression = rescuedInitExpression(containerPath, initNode, probe);
    noteRenderRetiredWrites(initNode);
    if (expression) plantLiftedExpression(containerPath, expression);
  }

  // Bind the shared residual decision to Babel's clone and store-relocation lifecycle.
  function rescuedInitExpression(containerPath, init, probe = null) {
    const { effects, replay } = planDiscardedInit(init, { scope: containerPath.scope, adapter, path: containerPath, resolvePure }, probe);
    if (!effects.length) return null;
    if (replay) {
      const value = effects.length === 1 ? effects[0] : t.sequenceExpression(effects);
      return cloneReplayedEffect(value, containerPath);
    }
    const clones = effects.map(node => t.cloneNode(node, true));
    return clones.length === 1 ? clones[0] : t.sequenceExpression(clones);
  }

  // one expression, lifted to the slot the source ran it in and planted at once, while the host still stands:
  // a write it carries is in the tree for every claim the traversal reaches after the host, and the planted
  // statement is visited like any statement inserted ahead of the current one
  function plantLiftedExpression(containerPath, expression) {
    const stmt = findStatementParent(containerPath);
    const parentNode = stmt.parentPath?.node;
    const body = parentNode?.body ?? parentNode?.consequent;
    if (!Array.isArray(body)) return;
    // a key recorded in ANOTHER body belongs to a bodyless host its first extraction block-wrapped:
    // every statement of the new block came out of this declaration, so the effect leads them all.
    // the recorded key is the host's slot before an earlier prop of it inserted ahead of it
    const recorded = originalDeclKeys.get(containerPath.node);
    const index = !recorded ? stmt.key : recorded.body === body ? recorded.key : 0;
    stmt.getSibling(Math.min(index, stmt.key)).insertBefore(t.expressionStatement(expression));
  }

  // a flat STATIC destructure (`const { from, of } = Array`) is a degenerate flatten -
  // receiver + consumed static props, no instance/nested. route it
  // through the SAME shared-plan renderer the nested/proxy path uses (`renderDeclaratorFlattenPlan`),
  // retiring the per-prop strategy path for these shapes. the renderer self-gates on plan
  // existence (instance props plan as verbatim -> no extractions -> no plan -> falls through),
  // and handles full-consume / residual / rest / export / for-init / multi-declarator uniformly.
  // the plan resolves a bare-Identifier receiver itself (a const-alias chain, a proxy-global
  // shorthand) - both route correctly. EXCLUDED shapes (kept on the per-prop strategy path,
  // where the plan render would diverge byte-wise from the established per-prop / unplugin canon):
  //   - a non-Identifier init (member / sequence / logical / optional - `globalThis['self'].Array`,
  //     `(se(), Array)`, `Array || Promise`): needs the per-prop intermediate-hop collapse
  //     (`globalThis['self'].Array` -> `_globalThis.Array`) and SE-discard the flat-residual
  //     plan path doesn't reproduce
  // those canon merges are separate increments. an AssignmentExpression host has no plan-render here
  function tryRouteFlatStaticToPlan(prop) {
    const objectPattern = prop.parentPath;
    if (!objectPattern.isObjectPattern()) return false;
    const declarator = objectPattern.parentPath;
    if (!declarator?.isVariableDeclarator() || objectPattern.node !== declarator.node.id) return false;
    const { init } = declarator.node;
    // ... the source's init, not the tail a sibling's prefix lift left behind: that host is still the
    // per-prop route's, which hands the prefix back should the pattern empty
    if (!t.isIdentifier(init) || liftedResidualPrefixes.has(declarator.node)) return false;
    // a computed key that SPELLS no slot (`[Symbol.iterator]: it`) has no resolvePure entry, so the
    // plan leaves it a verbatim survivor - re-rendering the whole declarator here would clobber the
    // per-prop symbol-key extraction (`it = _getIteratorMethod(_ref)`). keep those patterns on the
    // per-prop path, where the symbol key and its sibling statics each emit independently
    if (objectPattern.node.properties.some(p => t.isObjectProperty(p) && p.computed
      && !propertyKeyName(p))) return false;
    // shape alone is not enough: a prop the plan cannot consume stays a VERBATIM residual, and on a
    // flat pattern that residual never re-enters the per-prop channel - an INSTANCE prop read off
    // the constructor (`{ of, name } = Array`) has its ponyfill built and then discarded. hand any
    // unconsumed prop back to the per-prop path, which emits the two kinds side by side
    const plan = buildFlattenPlan({ declaratorNode: declarator.node, scope: declarator.scope, path: declarator });
    if (plan?.outerProps?.some(outer => outer.kind === 'verbatim')) {
      // Per-property emission will change the pattern this speculative plan described.
      forgetDestructurePlan(adapter, declarator.node);
      return false;
    }
    return renderDeclaratorFlattenPlan(declarator, prop);
  }

  // Emit an extracted property value through the declaration or assignment host channel.
  // Handle defaults, then remove the source property or retain its rest exclusion sentinel.
  // Flat statics first try the shared nested-plan renderer. A computed key that runs code takes
  // its own route ahead of this one, which keeps the key in place (`handleSideEffectComputedKey`).
  function handleDestructuredProperty(prop, value, kind) {
    // flat STATIC shapes render through the shared-plan renderer (see `tryRouteFlatStaticToPlan`)
    if (tryRouteFlatStaticToPlan(prop)) return;
    if (!canExtractDestructureExport(prop, aliasCtxFromPath(prop))) return;
    const { node: sourceProp, parentPath: objectPattern } = prop;
    const propValue = sourceProp.value;
    // captured before default-value processing turns Identifier into ConditionalExpression.
    // a THROW PROBE this emitter minted ahead of the value leaves it static: the host classification
    // routes the init's own effects by this flag, and reading the probe as "dynamic" dropped them
    const probe = patternProbes.get(value) ?? null;
    const isStaticValue = t.isIdentifier(value) || !!probe;
    const sourceProps = [...objectPattern.node.properties];
    // a catch-born host folds the default-guard test ref into its own `let` (block-scoped,
    // minted without the `var` hoist) - the catch-canon shape both emitters emit
    const catchBorn = objectPattern.parentPath?.isVariableDeclarator()
      && catchBornDeclarations.has(objectPattern.parentPath.parentPath?.node);
    let catchFoldedRef = null;
    // default value: { from = [] } = Array -> from = _from (the static import is always defined, so
    // the user's default is dead text and drops); instance calls memo the call and keep the guard
    const localBinding = cloneWriteTarget(t, patternSlotTarget(propValue));
    const defaultPattern = liveDestructureDefault(propValue, kind);
    if (defaultPattern) {
      // prop.node anchors the loop-header escape check: a for-init host needs the memo `var`
      // BEFORE the loop, not in a block-converted bodyless body
      const ref = catchBorn ? generateLocalRef(prop.scope) : generateRef(prop.scope, prop.node);
      if (catchBorn) catchFoldedRef = t.cloneNode(ref);
      value = buildInstanceDefaultGuard(t, {
        call: value,
        defaultNode: t.cloneNode(defaultPattern.right),
        ref,
        defaultName: localBinding.name,
      });
    } else if (propValue.type === 'AssignmentPattern') {
      // No clone visits the dead default now; retire its writes explicitly so later
      // claims do not treat an assignment that left with the default as a live write.
      noteRenderRetiredWrites(propValue.right);
    }
    const parent = objectPattern.parentPath;
    const bindings = parent.isVariableDeclarator()
      ? releaseMovedBindings(parent, Object.keys(t.getBindingIdentifiers(localBinding))) : null;

    // rest element present: keep property in pattern with renamed value to preserve rest semantics
    // const { from, ...rest } = Array -> const from = _from; const { from: _, ...rest } = Array
    const hasRest = objectPattern.node.properties.some(p => isRestProperty(p));
    // A surviving rest exclusion owns its key; a consumed key hands its trivia to the binding.
    if (!hasRest) bindKeyComments(localBinding, prop.node);
    else if (propValue.type === 'Identifier') t.removeComments(localBinding);
    // rest: rename property value to preserve rest semantics; otherwise remove property
    const isEmpty = hasRest ? false : (removePatternSlot(prop), objectPattern.node.properties.length === 0);
    // the static's departure can leave a NESTED leaf as the pattern's sole prop (`{ of: { name, foo },
    // from: F }`): that leaf declined its flat twin beside this sibling, and it is asked again now
    // that the host is sole - the twin the source's reverse order already gets
    if (!hasRest && !isEmpty && objectPattern.node.properties.length === 1
      && isDestructurePattern(patternSlotTarget(objectPattern.node.properties[0].value))) {
      objectPattern.get('properties.0').requeue();
    }
    if (hasRest) {
      // shared generator keeps babel and unplugin emitting identical `_unused` sentinels;
      // scope.generateUidIdentifier would diverge when babel's scope tracker sees
      // pre-existing `_unused*` bindings our injector hasn't learnt about
      const unusedId = generateUnusedId();
      prop.get('value').replaceWith(unusedId);
      prop.node.shorthand = false;
      // a sentinel on an ASSIGNMENT host is a plain LHS write - pre-declare it
      // (`var _unused;`) or strict mode throws ReferenceError; a declaration host binds it
      // via the destructure pattern itself
      if (parent.isAssignmentExpression()) {
        function unusedDecl() {
          return t.variableDeclaration('var', [t.variableDeclarator(t.identifier(unusedId.name))]);
        }
        // a DISCARDED sequence element has no statement of its own, and the sentinel is a plain LHS
        // write all the same: the `var` goes ahead of the statement the sequence sits in, which is
        // where a `var` hoists to anyway. without it the write threw ReferenceError under strict mode.
        // only for a pattern the assignment holds DIRECTLY - a nested one is the cascade's, and its
        // own render declares every sentinel it keeps, so a `var` planted here would never be read
        if (parent.node.left === objectPattern.node
          && !assignmentInStatementPosition(parent) && discardedSequenceElement(parent)) {
          findStatementParent(parent).insertBefore(unusedDecl());
        } else {
          // through the SHARED pair: an unbraced control slot has no statement list, and `insertBefore`
          // wraps it on its own without re-seating the path - the extraction landing after it then
          // wrapped the block a SECOND time, leaving the `var` and the residual in a block of their own
          const stmt = blockWrappedHostStatement(parent);
          if (stmt?.node?.type === 'ExpressionStatement') stmt.insertBefore(unusedDecl());
        }
      }
    }

    // a retained receiver keeps a proxy-global member chain live - collapse the intermediate hop so it
    // is runtime-safe (`_globalThis.self.Array` reads an undefined hop off-browser). retained when a
    // surviving sibling / ...rest reads the value OR when an emptied pattern still lifts the init as a
    // statement for its side effect - the bare receiver evaluates there too, so it must not be gated on
    // value-consumption alone
    const retainedInit = parent.isVariableDeclarator() ? parent.node.init
      : parent.isAssignmentExpression() ? parent.node.right : null;
    // the pattern is EFFECTIVELY empty once every SURVIVING sibling is itself a polyfillable static off the
    // same receiver (each gets extracted by its own per-prop emit), so the receiver drops just as for a
    // literally-empty pattern: a SE-sequence init lifts ONLY its prefix (tail dropped), a plain init
    // vanishes - collapsing the gone receiver injects a DEAD `_globalThis`. a logical / SE-bearing RETAINED
    // init still re-emits the receiver (`|| Set` operand); `...rest` / a non-polyfilled / computed /
    // disabled sibling keeps it live - those keep the collapse via the side-effect / non-empty disjuncts
    let survivingSiblingsAllConsumed = false;
    if (retainedInit && !hasRest && !isEmpty) {
      const receiverName = globalProxyMemberName({ node: peelProxyGlobalObject(
        retainedInit,
        adapter.isMutatedStaticSlot ?? adapter.isMutatedStatic,
      ), scope: parent.scope, adapter, path: parent });
      survivingSiblingsAllConsumed = !!receiverName && objectPattern.node.properties.every(sibling => {
        return resolvePolyfillableStaticProp({ prop: sibling, receiverName, resolvePure, isDisabled });
      });
    }
    const effectivelyEmpty = isEmpty || (!hasRest && survivingSiblingsAllConsumed);
    const seqTailDropped = effectivelyEmpty && !hasRest && retainedInit?.type === 'SequenceExpression';
    // a fully-discarded receiver whose nav carries side effects is HARVESTED + dropped whole by the SE-lift
    // on the RAW init - re-rooting it here would leave a
    // `(se, _globalThis).member` dead read the drop gate no longer recognizes, diverging from the unplugin drop.
    // An empty harvest still proves the navigation can leave with the consumed value.
    const dropsDiscardedNav = effectivelyEmpty && !hasRest && retainedInit
      && discardedReceiverEffects(retainedInit, { scope: parent.scope, adapter, path: parent, resolvePure }) !== null;
    if (!dropsDiscardedNav && (hasRest || !effectivelyEmpty
      || (retainedInit && mayHaveSideEffects(retainedInit, { scope: parent.scope, adapter, path: parent }) && !seqTailDropped))) {
      if (parent.isVariableDeclarator()) collapseRetainedProxyReceiver(synthSwap, parent.node, 'init', aliasCtxFromPath(parent));
      else if (parent.isAssignmentExpression()) collapseRetainedProxyReceiver(synthSwap, parent.node, 'right', aliasCtxFromPath(parent));
    }

    if (parent.isVariableDeclarator()) {
      const hostNode = parent.node;
      const inserted = emitVariableDeclaratorDestructure({
        prop,
        sourceProp,
        sourceProps,
        parent,
        localBinding,
        value,
        isStaticValue,
        isEmpty,
        catchFoldedRef,
        probe,
        bindings,
      });
      if (inserted?.[0]) recordHostInsert(hostNode, inserted[0]);
    } else {
      const original = !isEmpty && patternSources.get(objectPattern.node);
      const residualFirst = original && !hasRest ? sourceProp === original.properties.at(-1) : undefined;
      emitAssignmentDestructure({ prop, sourceProp, parent, localBinding, value, isStaticValue, isEmpty, probe, residualFirst });
    }
  }

  // build the parser-agnostic context the planner consumes from a babel VariableDeclarator
  // path. delegates host-shape classification (isExport / isForInit / isBodyless /
  // isMultiDecl) to the shared `classifyVariableDeclarationHost` in polyfill-provider so
  // both plugins compute the same booleans from the same source of truth
  function classifyVariableDeclaratorSite({ declaration, parent, isStaticValue, isEmpty }) {
    return {
      parentType: 'VariableDeclarator',
      ...classifyVariableDeclarationHost({
        declaration: declaration.node,
        declarationParent: declaration.parentPath?.node,
      }),
      isEmpty,
      isStaticValue,
      hasSideEffects: isEmpty && initRunsCode(parent.node.init, { scope: declaration.scope, adapter, path: declaration }),
    };
  }

  // @babel/traverse@8 stale-path fixup: an earlier emit in the same handleObjectPropertyResult
  // chain (cascade extraction) may have wrapped a bodyless VariableDeclaration in BlockStatement
  // and `parent.parentPath` now points at the wrapper. raw `parent.parent` is still the real
  // VariableDeclaration - scan the wrapper's children for the matching path. babel@7's tracker
  // kept paths in sync so this is a no-op there. CONTRACT: the result is always the real
  // VariableDeclaration path - `classifyVariableDeclarationHost` reads `.declarations` off it
  // unguarded, so a wrapper leaking through here would crash the build rather than degrade
  function resolveDeclarationPath(declaratorPath) {
    const declaration = declaratorPath.parentPath;
    if (declaration.isBlockStatement() && declaratorPath.parent?.type === 'VariableDeclaration') {
      const rebound = declaration.get('body').find(p => p.node === declaratorPath.parent);
      if (rebound) return rebound;
    }
    return declaration;
  }

  // kind snapshot resilient to downstream path-orphaning: an ORPHANED declaration node carries no
  // `kind`, so fall through to its statement parent and finally to `var` (the only kind valid
  // inside the bodyless control hosts where the wrap fires). @babel/types@7 silently accepted
  // undefined in variableDeclaration builders; v8 throws
  function snapshotDeclarationKind(declaration) {
    return declaration.node.kind ?? findStatementParent(declaration).node?.kind ?? 'var';
  }

  // Apply the shared order at the native statement host. A later sibling's receiver memo
  // owns its prefix; otherwise a leading extraction lifts it ahead of both statements.
  function insertBesideResidualHost(host, residual, statement, prop = null, onInsert = null, residualFirst = null) {
    const key = residual.isAssignmentExpression() ? 'right' : 'init';
    if (residualFirst ?? destructureResidualFirst([], { init: residual.node[key], scope: residual.scope, adapter, path: residual })) {
      if (residualFirst) liftSurvivingResidualPrefix(t, residual.node, key, host, adapter);
      const inserted = (hostLastAfterInsert.get(host.node) ?? host).insertAfter(statement);
      hostLastAfterInsert.set(host.node, inserted.at(-1));
      onInsert?.(inserted);
      return undefined;
    }
    const memoTakesPrefix = siblingMemoTakesPrefix(prop, residual.node[key]);
    if (!memoTakesPrefix) liftSurvivingResidualPrefix(t, residual.node, key, host, adapter);
    const inserted = host.insertBefore(statement);
    onInsert?.(inserted);
    recordHostInsert(residual.parentPath.node, inserted[0]);
    if (memoTakesPrefix) recordHostInsert(residual.node, inserted[0]);
    return inserted;
  }

  // VariableDeclarator branch executor. classifies the host shape, asks the planner
  // for a strategy, then dispatches to the matching AST mutation
  function emitVariableDeclaratorDestructure({
    prop,
    sourceProp,
    sourceProps,
    parent,
    localBinding,
    value,
    isStaticValue,
    isEmpty,
    bindings,
    catchFoldedRef = null,
    probe = null,
  }) {
    const declaration = resolveDeclarationPath(parent);
    // save original index before first insertBefore shifts it
    recordOriginalDeclKey(declaration);
    const kind = snapshotDeclarationKind(declaration);
    function bound(paths, result = paths) {
      rebindMovedBindings(paths, kind, bindings);
      return result;
    }
    // a catch-born fold's test ref is a LEADING initializer-less declarator wherever the binding
    // lands: the whole-declaration shapes carry it inside `extractedDeclaration`, the
    // per-declarator channels put it ahead of the binding through their own channel - a channel
    // that spelled the binding alone left the guard reading a ref no statement declared
    const foldDeclarators = catchFoldedRef ? [t.variableDeclarator(catchFoldedRef)] : [];
    const [extractedDeclaration] = renderDestructureStatements([[
      ...foldDeclarators,
      t.variableDeclarator(localBinding, value),
    ]], { kind, embed: hostSlot }).map(node => estreeToBabel(node));
    if (isEmpty && isStaticValue) reclaimLiftedResidualPrefix(parent.node, 'init');
    const ctx = classifyVariableDeclaratorSite({ declaration, parent, isStaticValue, isEmpty });
    const residualFirst = !isEmpty && destructureResidualFirst([{ source: sourceProp }], {
      init: parent.node.init,
      scope: parent.scope,
      adapter,
      path: parent,
      anchored: true,
      pattern: parent.node.id,
      sourceProps,
    });
    if (ctx.isMultiDecl && !ctx.isForInit) flatTouchedMultiDecls.add(declaration);
    const strategy = planDestructureEmission(ctx);
    switch (strategy) {
      case STRATEGIES.WRAP_BODYLESS_SE:
        return bound(spliceAndLiftSideEffect({ declaration, parent, localBinding, value, foldDeclarators, probe }), null);
      case STRATEGIES.FOR_INIT_SE_STATIC:
      case STRATEGIES.FOR_INIT_SE_INSTANCE:
        return bound(handleForInitSE({
          declaration,
          parent,
          localBinding,
          value,
          scope: prop.scope,
          isStatic: strategy === STRATEGIES.FOR_INIT_SE_STATIC,
          probe,
        }), null);
      case STRATEGIES.FOR_INIT_MUTATE_DECL:
        parent.node.id = localBinding;
        parent.node.init = value;
        return bound(parent, null);
      case STRATEGIES.FOR_INIT_REPLACE:
      case STRATEGIES.REPLACE_DECL:
        return bound(declaration.replaceWith(extractedDeclaration), null);
      case STRATEGIES.LIFT_SE_AND_SPLICE:
        return bound(spliceAndLiftSideEffect({ declaration, parent, localBinding, value, foldDeclarators, probe }), null);
      case STRATEGIES.LIFT_SE_AND_REPLACE: {
        plantSideEffect(declaration, parent.node.init, probe);
        const statement = declaration.parentPath?.isExportNamedDeclaration() ? declaration.parentPath : declaration;
        const trailing = moveTrailingInsertsAhead(statement);
        if (trailing) rebindMovedBindings(statement.insertBefore(trailing.nodes), null, trailing.bindings);
        return bound(declaration.replaceWith(extractedDeclaration), null);
      }
      case STRATEGIES.SPLICE_AND_SPLIT:
        // path-API replaceWith (NOT a raw declarations.splice) keeps queued sibling-declarator
        // paths in sync - a raw splice desyncs path.key and orphans the sibling subtrees'
        // pending visits (their inner polyfills would silently drop). the statement-per-
        // declarator split happens in the post-traverse `splitFlatMultiDecls` drain
        if (foldDeclarators.length) parent.insertBefore(foldDeclarators);
        return bound(parent.replaceWith(t.variableDeclarator(localBinding, value)));
      case STRATEGIES.INSERT_BEFORE_DECLARATOR: {
        // the prefix cannot lift over the whole declaration - a preceding declarator's own init
        // runs first - so it rides the SPLIT this host takes after the traverse, as the statement
        // that opens this declarator's group. a for-init never splits and keeps its shape
        // `parent.insertBefore` (VariableDeclarator-level) keeps babel-traverse path.key of
        // queued sibling declarators in sync. `declaration.insertBefore` would wrap a
        // for-init in an arrow-IIFE and lose the loop-header shape
        const extractedDeclarator = t.variableDeclarator(localBinding, value);
        // The shared order also determines which native slot can carry the prefix.
        const after = residualFirst;
        if (ctx.isForInit) {
          extractionHostOf.set(extractedDeclarator, parent.node);
          // the carry waits for the finished shape: whether a residual SURVIVES this host, and what
          // it looks like, is only known once every prop of the pattern has been through
          if (!after && !forInitCarries.has(parent.node)) {
            forInitCarries.set(parent.node, extractedDeclarator);
            forInitCarryPaths.set(parent.node, parent);
          }
        } else if (!after) recordSplitLiftedPrefix(parent.node, localBinding, extractedDeclarator, parent);
        for (const fold of foldDeclarators) insertHostDeclarator(parent, fold, { after });
        const insertedDeclarator = insertHostDeclarator(parent, extractedDeclarator, { after });
        return bound(insertedDeclarator, after ? null : insertedDeclarator);
      }
      case STRATEGIES.INSERT_BEFORE_EXPORT:
        return insertBesideResidualHost(
          declaration.parentPath,
          parent,
          t.exportNamedDeclaration(extractedDeclaration),
          prop,
          bound,
          residualFirst,
        );
      case STRATEGIES.INSERT_BEFORE_DECLARATION:
        // a bodyless control slot is braced first, for the reason the assignment host braces
        return insertBesideResidualHost(statementListOf(declaration.parentPath?.node)
          ? declaration : ensureExprStmtInBlock(declaration), parent, extractedDeclaration, prop, bound, residualFirst);
      default:
        throw new Error(brand(`destructure-emitter: unhandled destructure strategy ${ strategy }`));
    }
  }

  // re-wrap a VariableDeclaration in ExportNamedDeclaration when the original host was
  // exported. used by `tryFlattenNestedProxyDestructure` to keep each cascaded extraction
  // re-exporting its binding (`export const from = _Array$from;` instead of dropping the
  // `export` keyword on individual emitted declarations)
  function wrapAsExportIf(decl, isExport) {
    return estreeToBabel(exportDeclaration(hostSlot(decl), isExport));
  }

  // Keep an unconsumed object pattern grouped for its pending visits; otherwise split
  // one statement per declarator. A private receiver memo stays local and uses const.
  function splitDeclarators(decls, kind, isExport) {
    if (!decls.length) return [];
    const groups = groupNativeDeclarators(decls, { keepPatterns: true });
    return groups.flatMap(g => {
      // a receiver memo is an internal temp: standalone `const`, never export-wrapped
      const memo = g.length === 1 && (memoDeclarators.has(g[0])
        || isExport && patternBindsOnlyGeneratedNames(g[0].id, injector));
      return renderDestructureStatements([g], {
        kind: memo ? 'const' : kind,
        exported: !memo && isExport,
        embed: hostSlot,
      }).map(node => estreeToBabel(node));
    });
  }

  // A cascade's lifted initializer stays after earlier declarators. Fully consumed
  // slots also lift their discarded setup; a surviving slot gives up only its prefix
  // and keeps the residual in the common read order. Anchored residuals own their prefix.
  // A loop header cannot lift statements; a sole declarator has no siblings to cross.
  function trySplitAroundConsumedDeclarator({
    declaration,
    declarator,
    extractedDeclarators,
    willRemoveDeclarator,
    declCount,
    isForInit,
    between = [],
    anchored = false,
    sourceProps,
  }) {
    if (declCount <= 1 || isForInit || !willRemoveDeclarator && anchored) return false;
    const idx = declaration.node.declarations.indexOf(declarator.node);
    if (idx === -1) return false;
    const descended = descendArrayWrapperToSE(declarator.node, {
      liftTrailing: true,
      includeTrailing: willRemoveDeclarator,
      between,
      strip: !willRemoveDeclarator,
    });
    const { prefix } = descended
      ?? { prefix: [...peelNestedSequenceExpressions(declarator.node.init).prefix, ...between] };
    if (!willRemoveDeclarator) {
      if (!prefix.length) return false;
      if (!descended) declarator.node.init = peelNestedSequenceExpressions(declarator.node.init).tail;
      const after = destructureResidualFirst([], { init: declarator.node.init, scope: declarator.scope, adapter, path: declarator });
      extractedDeclarators = orderDestructureParts({
        before: extractedDeclarators.map(item => ({ item, source: extractionPropOf.get(item) })),
        after: [],
        keyFirst: after,
      }, [{ item: declarator.node, anchored: true, sourceProps: declarator.node.id.properties }], { sourceProps }).map(part => part.item);
    }
    return splitDeclarationAtSlot({ declaration, idx, sePrefix: prefix, extractedDeclarators });
  }

  // shared primitive: replace declaration with `[pre-siblings, ...SE expression
  // statements, extracted + post-siblings]`. `sePrefix` is an array of AST expression
  // nodes (empty for no-SE callers) - each cloned into a standalone ExpressionStatement
  // between the pre and post halves so sibling evaluation order survives. consumers:
  //   - `trySplitAroundConsumedDeclarator` (nested-proxy cascade, pre-peeled SE prefix)
  //   - `spliceAndLiftSideEffect` (LIFT_SE_AND_SPLICE, single-element SE array or empty)
  function splitDeclarationAtSlot({
    declaration,
    idx,
    sePrefix,
    extractedDeclarators,
    sePrefixAt = idx,
    keepSlot = false,
    moved = [],
  }) {
    const { kind } = declaration.node;
    const isExport = declaration.parentPath?.isExportNamedDeclaration();
    const decls = declaration.node.declarations;
    const stmts = [
      ...splitDeclarators(decls.slice(0, sePrefixAt), kind, isExport),
      ...sePrefix.map(e => t.expressionStatement(t.cloneNode(e))),
      ...splitDeclarators([
        ...decls.slice(sePrefixAt, idx),
        ...extractedDeclarators,
        ...decls.slice(keepSlot ? idx : idx + 1).filter(item => !moved.includes(item)),
      ], kind, isExport),
    ];
    const { scope } = declaration;
    // A label owns its single statement too: replaceWithMultiple can remove that
    // wrapper. The shared slot shape keeps the label/branch and all effects inside it.
    let newPaths;
    if (isBodylessStatementSlot(declaration.parentPath?.node, declaration.node)) {
      declaration.replaceWith(bodylessSlotStatement(kind, stmts));
      newPaths = declaration.isBlockStatement() ? declaration.get('body') : [declaration];
    } else newPaths = declaration.replaceWithMultiple(stmts);
    rebindLiveDeclarators(newPaths, scope);
    // re-mark grouped products for the post-traverse split drain: `splitDeclarators` keeps
    // ObjectPattern-bearing runs comma-joined so later per-prop visits still see an intact
    // multi-decl, and the replace killed the originally-marked path. the drain delivers the
    // final statement-per-declarator canon after those visits complete
    for (const p of newPaths) {
      const inner = p.isExportNamedDeclaration() ? p.get('declaration') : p;
      if (inner.isVariableDeclaration() && inner.node.declarations.length > 1) {
        flatTouchedMultiDecls.add(inner);
      }
    }
    return newPaths;
  }

  // LIFT_SE_AND_SPLICE strategy executor: lift the side-effecting init out of the
  // consumed slot and split declaration around it. what the init still owes (the shared
  // rescue) -> single expression emitted between pre/post halves; nothing owed -> empty SE
  // prefix (split still preserves sibling order). a lift anchored at the original
  // declaration body index would land BEFORE pre-siblings after a strategy-time sibling
  // shift (observable when both halves carry effects)
  function spliceAndLiftSideEffect({ declaration, parent, localBinding, value, foldDeclarators = [], probe = null }) {
    // the extractions this host took BEHIND it precede the one that empties it, in source order
    const trailing = (hostTrailingDeclarators.get(parent.node) ?? []).filter(item => item.node && !item.removed)
      .map(item => item.node);
    hostTrailingDeclarators.delete(parent.node);
    const decls = declaration.node.declarations;
    const idx = decls.indexOf(parent.node);
    if (idx === -1) return;
    const rescued = rescuedInitExpression(declaration, parent.node.init, probe);
    // the split drops the init: a write it carries stands in the lifted copy
    noteRenderRetiredWrites(parent.node.init);
    const sePrefix = rescued ? [rescued] : [];
    // natively the init runs before the pattern binds anything, so the lift belongs ahead of every
    // artifact this host has already emitted - an EARLIER prop's extraction among them, which the
    // per-prop order had put between the pre-siblings and this slot
    const firstInsert = hostFirstInsert.get(parent.node);
    const insertedAt = firstInsert ? decls.indexOf(firstInsert.node ?? firstInsert) : -1;
    return splitDeclarationAtSlot({
      declaration,
      idx,
      sePrefix,
      sePrefixAt: insertedAt >= 0 ? Math.min(idx, insertedAt) : idx,
      extractedDeclarators: [...trailing, ...foldDeclarators, t.variableDeclarator(localBinding, value)],
      moved: trailing,
    });
  }

  // a DISCARDED non-tail sequence element owns no statement: what a statement host writes as
  // sibling statements, this one writes as sequence elements in its own slot. the three shapes the
  // planner reaches here map one for one - a surviving residual takes the extraction AHEAD of it,
  // an emptied pattern keeps what its receiver still owes (the shared rescue) ahead of the
  // assignment, and one owing nothing is the bare assignment. replacing the STATEMENT instead
  // dropped whatever the sequence held after this element
  function emitDiscardedSeqElementDestructure({
    sourceProp,
    parent,
    element,
    localBinding,
    value,
    isStaticValue,
    isEmpty,
    probe,
    residualFirst,
  }) {
    const prefix = [];
    if (isEmpty && isStaticValue) {
      const rescued = rescuedInitExpression(parent, parent.node.right, probe);
      if (rescued) prefix.push(rescued);
    } else if (!isEmpty) {
      const frame = { scope: parent.scope, adapter, path: parent };
      const split = liftedPrefixSplit(parent.node.right, frame);
      if (split.prefix.length) {
        prefix.push(...observablePrefixElements(split.prefix, frame));
        parent.node.right = split.tail;
      }
    }
    const original = patternSources.get(parent.node.left);
    const statements = renderDestructureStatements([{ id: localBinding, init: value }], {
      prefix,
      residual: isEmpty ? null : t.expressionStatement(element.node),
      residualAt: residualFirst ? 0 : 1,
      embed: hostSlot,
    }).map(node => estreeToBabel(node));
    const write = statements[prefix.length + (residualFirst ? 1 : 0)].expression;
    if (!isEmpty && original) {
      original.writes.set(sourceProp, write);
      // These prefix elements now execute before this write in the outer sequence.
      original.effects = original.effects.filter(effect => prefix.every(item => !subtreeContainsNode(item, effect)));
    }
    inheritSpan(write, parent.node);
    const expressions = statements.map(statement => statement.expression);
    return element.replaceWith(expressions.length === 1 ? expressions[0] : t.sequenceExpression(expressions));
  }

  // AssignmentExpression branch executor. dispatches the planner strategy to the matching
  // AST mutation - parallel to `emitVariableDeclaratorDestructure`'s switch
  function emitAssignmentDestructure({ prop, sourceProp, parent, localBinding, value, isStaticValue, isEmpty, probe, residualFirst }) {
    const seqElement = assignmentInStatementPosition(parent) ? null : discardedSequenceElementPath(parent);
    if (seqElement) {
      return emitDiscardedSeqElementDestructure({
        sourceProp,
        parent,
        element: seqElement,
        localBinding,
        value,
        isStaticValue,
        isEmpty,
        probe,
        residualFirst,
      });
    }
    // peel Paren / TS wrappers up to the ExpressionStatement so the rewrite owns the whole
    // statement - replacing only the inner assignment leaves dead wrapper decoration
    // (`((from = _Array$from) satisfies unknown)!;`) the unplugin render never emits
    const assignmentTarget = hostStatementPath(parent);
    const [assignment] = renderDestructureStatements([{ id: localBinding, init: value }], { embed: hostSlot })
      .map(node => estreeToBabel(node));
    const original = patternSources.get(parent.node.left);
    if (!isEmpty && original) original.writes.set(sourceProp, assignment.expression);
    inheritSpan(assignment.expression, parent.node);
    inheritSpan(assignment, assignmentTarget.node);
    // save the original body index before the first insertBefore shifts it, so a deferred SE on
    // the empty tail (`({ from, of } = (se(), Array))`) lifts AHEAD of the earlier insertBefore'd
    // assignments instead of interleaving between them - mirrors the VariableDeclarator capture,
    // aligning flat multi-prop AE with the VariableDeclaration splice order
    recordOriginalDeclKey(assignmentTarget);
    if (isEmpty && isStaticValue) reclaimLiftedResidualPrefix(parent.node, 'right');
    const strategy = planDestructureEmission({ parentType: 'AssignmentExpression', isStaticValue, isEmpty });
    switch (strategy) {
      case STRATEGIES.LIFT_SE_AND_REPLACE_ASSIGN: {
        const expression = rescuedInitExpression(assignmentTarget, parent.node.right, probe);
        noteRenderRetiredWrites(parent.node.right);
        const trailing = moveTrailingInsertsAhead(assignmentTarget);
        const target = (expression || trailing) && !statementListOf(assignmentTarget.parentPath?.node)
          ? blockWrappedHostStatement(parent) : assignmentTarget;
        if (expression) plantLiftedExpression(target, expression);
        if (trailing) rebindMovedBindings(target.insertBefore(trailing.nodes), null, trailing.bindings);
        return target.replaceWith(assignment);
      }
      case STRATEGIES.REPLACE_ASSIGNMENT:
        return assignmentTarget.replaceWith(assignment);
      case STRATEGIES.INSERT_BEFORE_ASSIGNMENT:
        // a bodyless control slot hosts no statement list of its own: brace it first, and both the
        // lifted prefix and the extraction land inside that block, where the effect stays conditional
        return insertBesideResidualHost(statementListOf(assignmentTarget.parentPath?.node)
          ? assignmentTarget : blockWrappedHostStatement(parent), parent, assignment, prop, null, residualFirst);
      default:
        throw new Error(brand(`destructure-emitter: unhandled destructure strategy ${ strategy }`));
    }
  }

  // a whole-init pre-memo INSERTS a sibling declarator, and an earlier prop's emission on the SAME
  // declaration may have planted a memo and/or a trailing pair already. every gate asking "is this a
  // multi-declarator host" means the SOURCE shape - counting our own mint answers a question nobody asked
  function sourceDeclaratorsOf(declaration) {
    return declaration.node.declarations.filter(d => !memoDeclarators.has(d) && !attachToPrevDeclarator.has(d));
  }

  // a for-init hosts no statement of its own, so the prefix of a SURVIVING residual's receiver
  // (`liftedPrefixSplit`, a decided selection's live arm included) rides the FIRST extraction's value,
  // which the loop header evaluates where the source ran it (`for (var m = (eff(), _Map), { other } =
  // _globalThis; ...)`). a nested hop or a rest sibling re-reads the receiver THROUGH that residual, and
  // there the whole read stays with it
  const forInitCarries = new Map();
  // ... and the path each carried residual answers in: the carry trims its prefix through the shared
  // canon, which asks whether an element reads through a getter
  const forInitCarryPaths = new WeakMap();

  function flushForInitCarries(residuals = forInitCarries.keys()) {
    for (const residual of residuals) {
      const extracted = forInitCarries.get(residual);
      forInitCarries.delete(residual);
      const props = residual.id?.properties;
      if (!props?.length || !extracted.init) continue;
      const carryPath = forInitCarryPaths.get(residual);
      const carryCtx = carryPath ? { scope: carryPath.scope, adapter, path: carryPath } : null;
      const { prefix, tail } = liftedPrefixSplit(residual.init, carryCtx);
      if (!prefix.length) continue;
      const lifted = renderLiftedPrefix(prefix, carryCtx, hostSlot);
      residual.init = tail;
      carryPrefixIntoValue(lifted && estreeToBabel(lifted), extracted);
    }
  }

  // the prefix a multi-declarator host lifted (`liftedPrefixSplit`), keyed by the EXTRACTION that opens its
  // group: the split emits it as the statement ahead of that group, which is where the source ran it
  const splitLiftedPrefixes = new Map();

  function recordSplitLiftedPrefix(residual, localBinding, extractedDeclarator, path = null) {
    if (!splitLiftedPrefixes.has(localBinding)) {
      splitLiftedPrefixes.set(localBinding, { residual, extractedDeclarator, path });
    }
  }

  // the peel waits for the traverse to finish, for the reason the other leg re-derives its prefix
  // live: a claim INSIDE the prefix renders by replacing its node, and a copy taken at record time
  // is the pre-swap original - lifting that ships the source read with its polyfill lost
  function prepareSplitLiftedPrefixes() {
    for (const entry of splitLiftedPrefixes.values()) {
      // only a residual that SURVIVED still owns its receiver: an emptied one left its init to the
      // rescue channel, which re-emits it whole where the source read it
      if (!entry.residual.id?.properties?.length) continue;
      const entryCtx = entry.path ? { scope: entry.path.scope, adapter, path: entry.path } : null;
      const original = entry.residual.init;
      const { prefix, tail } = liftedPrefixSplit(original, entryCtx);
      if (!prefix.length) continue;
      entry.residual.init = tail;
      entry.statements = buildLiftedPrefixStatements({ t, original, prefix, tail, ctx: entryCtx });
    }
  }

  // the prefix rides an extraction's VALUE, where the declarator list evaluates it in the place the
  // source ran it - the shape a loop header takes, having no statement slot of its own
  function carryPrefixIntoValue(lifted, declarator) {
    if (!lifted || !declarator?.init) return;
    const carried = lifted.type === 'SequenceExpression' ? lifted.expressions : [lifted];
    declarator.init = t.sequenceExpression([...carried.map(expression => t.cloneNode(expression)), declarator.init]);
  }

  // declarator node -> its declaration path, filled by the typed-nav claim that emptied it
  const emptiedHostDeclarators = new Map();
  // the host declarators a typed-nav claim emptied WHOLE beside a sibling: they bind nothing and
  // read a pure init, so they leave once the traversal is done with their subtree - a declarator
  // binding nothing beside one that binds is a shape the standard lowering miscompiles
  function pruneEmptiedHostDeclarators() {
    orderForInitExtractions();
    for (const [declaratorNode, declaration] of emptiedHostDeclarators) {
      const decls = declaration.node?.declarations;
      if (!Array.isArray(decls) || !decls.includes(declaratorNode)) continue;
      // ... a residual left reading only what the claims read goes too, whole: the shared rule proved
      // its init loses nothing
      const husk = declaratorNode.id?.properties?.length > 0;
      if (declaratorNode.id?.type !== 'ObjectPattern' || (husk && !residualHuskIsDead({
        pattern: declaratorNode.id,
        init: declaratorNode.init,
        isSentinel: isUnusedName,
        scope: declaration.scope,
        adapter,
        path: declaration,
      }))) continue;
      // The initializer precedes its own extracted bindings. Source ownership identifies those
      // readers without moving a preceding or following declarator's independent effects.
      if (!husk && initRunsCode(declaratorNode.init, { scope: declaration.scope, adapter, path: declaration })) {
        const sink = consumedInitSink(declaratorNode.init);
        declaratorNode.id = generateUnusedId();
        declaratorNode.init = sink.effects.length === 1 ? sink.effects[0] : t.sequenceExpression(sink.effects);
        initializerSlots.set(declaratorNode, declaratorNode);
        const rest = decls.filter(item => item !== declaratorNode);
        const first = rest.findIndex(item => extractionHostOf.get(item) === declaratorNode);
        rest.splice(first === -1 ? decls.indexOf(declaratorNode) : first, 0, declaratorNode);
        declaration.node.declarations = rest;
        continue;
      }
      if (decls.length > 1) {
        prunedResidualOf.set(declaration.node, declaratorNode);
        declaration.node.declarations = decls.filter(item => item !== declaratorNode);
        continue;
      }
      // a SOLE emptied declarator takes its statement with it; the comments that led the source
      // declaration lead what was planted ahead of it, which is what they described
      const statement = declaration.parentPath?.isExportNamedDeclaration() ? declaration.parentPath : declaration;
      const lead = statement.node.leadingComments;
      const heir = statement.getPrevSibling().node ?? statement.getNextSibling().node;
      const heirLead = heir?.leadingComments ?? [];
      if (lead?.length && heir) heir.leadingComments = [...lead, ...heirLead];
      statement.node.leadingComments = null;
      statement.remove();
    }
    emptiedHostDeclarators.clear();
  }

  // the memo `memoizeWholeInit` planted stands right ahead of its host: in the same declaration, or
  // as the statement before an EXPORTED host's wrapper
  function noteWholeInitMemoHost(hostDeclarator) {
    const declaration = hostDeclarator.parentPath;
    const exported = declaration.parentPath?.isExportNamedDeclaration();
    const statement = exported ? declaration.parentPath : declaration;
    const body = statementListOf(statement.parentPath?.node);
    const decls = declaration.node.declarations;
    const memo = exported
      ? body?.[body.indexOf(statement.node) - 1]?.declarations?.[0]
      : decls[decls.indexOf(hostDeclarator.node) - 1];
    wholeInitMemoized.add(hostDeclarator.node);
    if (body && memoDeclarators.has(memo)) {
      wholeInitMemoHosts.set(memo, { residual: hostDeclarator.node, body, scope: hostDeclarator.scope, path: hostDeclarator });
    }
  }

  // a whole-init memo whose residual DIED holds its value for nobody but the extractions: where the
  // tail is a re-readable surface the prefix lifts to statements ahead and every extraction reads
  // the surface itself - the shape the other leg prints for a pattern the claims empty (`effect();
  // const m = _values(_globalThis.Array.prototype); const a = _at(_globalThis.Array.prototype);`).
  // the ref is a minted name, so every read of it in the host's statement list is one to respell;
  // the routes that claimed the residual may have rebuilt the host declaration, so the memo is
  // found again by node in that list, never through the path it was planted on
  function demoteDeadWholeInitMemos() {
    function declarationsOf(statement) {
      return statement?.declaration?.declarations ?? statement?.declarations;
    }
    for (const [memo, { residual, body, scope, path }] of wholeInitMemoHosts) {
      if (!Array.isArray(body) || !memoDeclarators.has(memo)) continue;
      if (body.some(statement => declarationsOf(statement)?.includes(residual))) continue;
      const at = body.findIndex(statement => declarationsOf(statement)?.includes(memo));
      const { init } = memo;
      if (at === -1) continue;
      const tail = releasedDestructureCaptureTail(init, { scope, adapter, path, injectorState: injector });
      if (!tail) continue;
      const ref = memo.id.name;
      const statement = body[at];
      const decls = declarationsOf(statement).filter(item => item !== memo);
      memoDeclarators.delete(memo);
      t.traverseFast({ type: 'Program', body }, node => {
        for (const key of Object.keys(node)) {
          const child = node[key];
          if (child?.type === 'Identifier' && child.name === ref) node[key] = t.cloneNode(tail);
        }
      });
      const prefix = init.expressions.slice(0, -1).map(expr => t.expressionStatement(expr));
      if (decls.length) {
        (statement.declaration ?? statement).declarations = decls;
        body.splice(at, 0, ...prefix);
      } else body.splice(at, 1, ...prefix);
    }
    wholeInitMemoHosts.clear();
  }

  // post-traverse drain for the multi-decl split canon. statement-position only; a path
  // already replaced by another emission (bodyless block wrap, split-around) fails the
  // VariableDeclaration check and is skipped
  function splitFlatMultiDecls() {
    demoteDeadWholeInitMemos();
    for (const declaration of flatTouchedMultiDecls) {
      if (!declaration.node || !declaration.parentPath || !declaration.isVariableDeclaration()) continue;
      const decls = declaration.node.declarations;
      if (!decls || decls.length <= 1) continue;
      // a TDZ-safe trailing declarator stays grouped with its predecessor; a host memoized WHOLE
      // prints memo, extractions and residual as three statements, its extractions in one
      const pruned = prunedResidualOf.get(declaration.node);
      const groups = groupNativeDeclarators(
        decls,
        {
          memos: memoDeclarators,
          attached: attachToPrevDeclarator,
          wholeInit: wholeInitMemoized,
          slotHost: slotMemoHosts.get(declaration.node),
          pruned,
        },
      );
      if (groups.length <= 1) continue;
      const isExport = declaration.parentPath.isExportNamedDeclaration();
      const target = isExport ? declaration.parentPath : declaration;
      const slotParent = target.parentPath?.node;
      // ... or in the block babel's own insert already synthesized for that slot
      const bodylessVar = declaration.node.kind === 'var' && (isBodylessStatementSlot(slotParent, target.node)
        || (t.isBlockStatement(slotParent) && !slotParent.loc && isBodylessStatementSlot(target.parentPath.parent, slotParent)));
      const stmts = groups.flatMap(g => {
        const entry = splitLiftedPrefixes.get(g[0]?.id);
        // a memo is its own `const`, but in a bodyless slot it takes the host's `var`, so the block
        // the split braces joins back into one `var`
        const privateMemo = g.length === 1 && (memoDeclarators.has(g[0])
          || isExport && patternBindsOnlyGeneratedNames(g[0].id, injector));
        const [statement] = renderDestructureStatements(
          [g],
          {
            kind: privateMemo ? bodylessVar ? 'var' : 'const' : declaration.node.kind,
            exported: !privateMemo && isExport,
            embed: hostSlot,
          },
        ).map(node => estreeToBabel(node));
        return entry?.statements?.length ? [...entry.statements, statement] : [statement];
      });
      // an unbraced control slot takes exactly one statement
      const { scope } = target;
      if (isBodylessStatementSlot(slotParent, target.node)) {
        target.replaceWith(bodylessSlotStatement(declaration.node.kind, stmts));
        rebindLiveDeclarators(target, scope);
      } else if (Array.isArray(slotParent?.body) || Array.isArray(slotParent?.consequent)) {
        rebindLiveDeclarators(target.replaceWithMultiple(stmts), scope);
      }
    }
    flatTouchedMultiDecls.clear();
    splitLiftedPrefixes.clear();
    // ref NAMES restart per file, so the set of slot memo refs does too
    slotMemoRefNames.clear();
  }

  return {
    captureParameterInstance,
    capturePatternForExtraction({ prop, meta }) {
      if (anchoredCtorResidualLeaf(prop, meta) || retainedClaimProps.has(prop.node)) return true;
      const pure = isSourcedSymbolIteratorMeta(meta) ? SYMBOL_ITERATOR_PURE_RESULT : resolvePure(meta, prop);
      if (!pure && !meta.fromFallback) return false;
      // An anchored host can rebuild while retaining this raw symbol slot. Let its
      // ordinary route finish; a false consume result does not mean the host stayed put.
      if (isSourcedSymbolIteratorMeta(meta) && hostFlattenPlanAnchors(prop)) return false;
      if (isSourcedSymbolIteratorMeta(meta) && flattenPlanConsumesProp(prop)
        && (tryFlattenNestedProxyDestructure(prop) || retainedClaimProps.has(prop.node))) return true;
      if (sekeySymbolKeepsKeySwap(prop, meta, pure?.entry)) return false;
      return capturePatternForExtraction(prop, pure?.entry, pure?.hintName, pure?.kind ?? null, meta);
    },
    retainedForInitHosts,
    renderNestedParamSynth: ({ prop, meta, fallbackOnBail }) => renderNestedParamSynth({
      prop,
      meta,
      fallbackOnBail,
      deps: synthPlanDeps,
    }),
    extractCatchClause,
    extractLoopLeft,
    installCaptureDeclarators,
    handleObjectPropertyResult,
    unwrapExportedHost,
    flushProbedAnchorSwaps,
    splitFlatMultiDecls,
    joinBodylessVarBlocks,
    flushForInitCarries,
    prepareSplitLiftedPrefixes,
    tryFlattenProxyHopHost,
    tryPatternMirror,
    collapseRealmSelectingHost,
    pruneEmptiedHostDeclarators,
    flushDiscardedElementSentinels,
    finishPartialAssignmentProbe,
    unexportSentinelDeclarations,
    noteOwnedComments,
    rehomeOwnedComments,
    hostStatementPath,
    blockWrappedHostStatement,
  };
}
