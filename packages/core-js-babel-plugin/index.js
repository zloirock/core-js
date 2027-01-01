import { resolvedStaticClaimRoutes } from '@core-js/polyfill-provider/detect-usage/proxy-navigation';
import { planSymbolReceiverRoot, planStaticFallbackReceiver } from '@core-js/polyfill-provider/detect-usage/guard-preparation';
import {
  memberProxyHopName,
  deleteHostAboveChain,
  claimIsInert,
  detectCommonJS,
  isAssignOrForXWriteTargetPath,
  claimDeleteOperand as isDeleteOperand,
  isDeleteTarget,
  isESMMarkerStatement,
  isExportSpecifierLocal,
  isForXWriteTarget,
  isInUpdateOperand,
  isMemberWriteHost,
  isThisReceiver,
  isDeoptedGlobalSlotRead,
  isDeoptedStaticRead,
  mutatedSlotLeftNativeWarning,
  isTSTypeOnlyIdentifierPath,
  collectFileCensus,
  collectPlainEntryCensus,
  foldWalkReach,
  methodReadsUsageCensus,
  withTraversalCaches,
  invalidateScopeVarIndex,
  nodeSpan,
  WRAPPED_WRITE_NAMES,
  memberKeyName,
  memberKeyNamesReducer,
  nestedTSRuntimeDeclarationsReducer,
  patternOrderReducer,
  rememberNamespacePatterns,
  mutatedGlobalSlotNames,
  isTaggedTemplateTag,
  peelNestedSequenceExpressions,
  valueIsDroppedAt,
  unwrapRuntimeExpr,
  removedPrologueTerminator,
  resolveBatchDirectivePromotionPolicy,
  leavingAnswerStatements,
  foldedOperandNeedsValue,
  pathValueSlot,
  performsNothing,
  renderPerformsNothing,
  sequenceElementsKept,
  isConsumedEntryImport,
  resolveModuleFormat,
  moduleFormatReducer,
  keptNavChainEndPath,
  memberChainEndPath,
  deleteOverOpenContinuation,
  isBodylessStatementSlot,
  peelParenAndTSSlotPath,
  peelSkippableWrapperPath,
  peelTransparentExpr,
  TRANSPARENT_EXPR_WRAPPER_TYPES,
  usableAliasInfo,
  isMemberAccessNode,
  spelledWriteSlot,
  POSSIBLE_GLOBAL_OBJECTS,
  clearProgramBindingFacts,
  currentBindingLookupGeneration,
  nodePositionKey,
  propBindingIdentifier,
  patternSlotTarget,
  isFunctionParamDestructureParent,
} from '@core-js/polyfill-provider/helpers/ast-patterns';
import {
  ownEmittedNavClaim,
  ownEmittedPatternClaim,
  ownOutputTests,
  ownRepeatedGlobalRead,
  restSentinelNamesReducer,
  sentinelAlreadyProcessed,
} from '@core-js/polyfill-provider/detect-usage/own-output';
import {
  enrichMutatedStatics,
  escapedCtorReferencesReducer,
  mutationShapesReducer,
  prepareRepeatedRealmReads,
  selectedCtorEscapes,
  selectedCtorInitializers,
  settleCensusWrites,
} from '@core-js/polyfill-provider/detect-usage/mutations';
import { isSymbolIteratorPatternClaim } from '@core-js/polyfill-provider/detect-usage/destructure-plan';
import {
  minifierSequenceReducer,
  planMinifierSequenceSplit,
  replaceSequenceStatements,
  renderNestedKeyedPatternCapture,
} from '@core-js/polyfill-provider/destructure-host-shape';
import { planInExpression } from '@core-js/polyfill-provider/helpers/in-expression';
import {
  createClassHelpers,
  ctorAliasShapesReducer,
  proxyWriteOriginsReducer,
  registerAliasPrePassSite,
  remapInheritedStaticMeta,
} from '@core-js/polyfill-provider/helpers/class-walk';
import { tagError } from '@core-js/polyfill-provider/helpers/error-tag';
import {
  callExpression,
  hostSlot,
  hostSlotNode,
  restoreNamespacePatternExports,
  nullFirstGuardTest,
  renderCapturedReceiver,
  renderCtorIdentityNarrow,
  renderDestructureAssignments,
  renderGuardedChainTail,
  renderDeleteShortCircuitGuard,
  renderInExpressionPlan,
  renderLogicalSlotPatch,
  renderRepeatedGlobalRead,
  renderInheritedFallbackReceiver,
  renderInheritedStaticCall,
  renderInstanceLookup,
  renderShortCircuitGuard,
  renderSealedCallFallback,
  renderSymbolReceiverRoot,
  renderStaticFallbackReceiver,
} from '@core-js/polyfill-provider/render';
import estreeToBabel from './internals/estree-to-babel.js';
import { absoluteImportsForHost, isCoreJSFile, isDeclarationFile } from '@core-js/polyfill-provider/helpers/path-normalize';
import {
  DISABLE_NEXT_LINE_DIRECTIVE,
  disableDirectiveAnchors,
  directiveCoveredLine,
  isNextLineDisableDirective,
  babelSourceBaseOffset,
  countLineBreaks,
  isCallPurityPragma,
  isLineBoundDisableDirective,
  isTsFileDirective,
  leadingFileComments,
  mergeVisitors,
  ownedLeadingComments,
  parseDisableDirectives,
  isDisabledByLines,
} from '@core-js/polyfill-provider/helpers/source-scan';
import { createResolveNodeType } from '@core-js/polyfill-provider/resolve-node-type';
import { createPolyfillResolver } from '@core-js/polyfill-provider/resolver';
import { createModuleInjectors } from '@core-js/polyfill-provider/plugin-options/inject';
import { createUsageGlobalCallback } from '@core-js/polyfill-provider/plugin-options/usage-callback';
import {
  attachMemberUnionExtras,
  destructureHostInitNode,
  enumerateFallbackDestructureBranches,
  patternStaticNeedsExtraction,
  patternClaimIsRealmHop,
  renameSplitPropsToSentinels,
  restoreIdleRelocations,
  restoreUnclaimedFlattens,
  staticContainerReceiverName,
} from '@core-js/polyfill-provider/detect-usage/destructure';
import {
  isKnownGlobalName,
  isSourcedSymbolIteratorMeta,
  SYMBOL_ITERATOR_PURE_RESULT,
} from '@core-js/polyfill-provider/detect-usage/globals';
import {
  isAliasProxyHopChain,
  chainReadsThroughSeal,
  canCollapseDeletedNavigation,
  receiverSequenceTailKeys,
  storedUserAssignmentOf,
  unbackedRealmHopFoldAbove,
  resolveInlineCalleeFunction,
  resolveKey as sharedResolveKey,
  realmSelectionCollapseOperand,
} from '@core-js/polyfill-provider/detect-usage/resolve';
import {
  planGuardedDestructureNarrow,
  planGuardedStaticNarrow,
  resolveSymbolIteratorEntry,
  symbolIteratorHint,
  planLogicalSlotPatch,
} from '@core-js/polyfill-provider/detect-usage/members';
import { isPolyfillableOptional, mutatedStaticLandingVerdict } from '@core-js/polyfill-provider/detect-usage/annotations';
import {
  entryRequireTail,
  localEntryPrefix,
  renderLocalEntry,
  scanEntryLoads,
  scanExistingCoreJSImports,
} from '@core-js/polyfill-provider/detect-usage/entries';
import { hasOwnStaticDefinition, hasStaticDefinitions, NARROW_ENTRY } from '@core-js/polyfill-provider';
import createASTHelpers, {
  deoptionalizeAstNode,
  rangePreservingTypes,
  destructuredValueAbove,
  isOptionalNode,
  proxyHopSwapSlotPath,
  removePatternSlot,
  releaseMovedBindings,
  rebindMovedBindings,
} from './internals/babel-compat.js';
import ImportInjector, { setPreHoistOwnedComments } from './internals/import-injector.js';
import {
  collectPrePassSites,
  createBabelAdapter,
  createSyntaxVisitors,
  createUsageVisitors,
  generatorWorkarounds,
  instantiationSlotNeedsParens,
  foldInstantiationsPass,
  restoreParenCompensations,
  rebuildLaggedScopeBinding,
  rejectDetachedPaths,
  USAGE_VISITORS_IS_HANDLED,
  USAGE_VISITORS_RELEASE_HANDLED,
  USAGE_VISITORS_RESET,
} from './internals/detect-usage.js';
import createDestructureEmitter from './internals/destructure-emitter.js';
import createSynthSwapEmitter from './internals/synth-swap-emitter.js';

// the minifier-sequence split, applied as body surgery ahead of the traversal: the plan is the
// core's (`planMinifierSequenceSplit` - the shape, the products, their spans), this binding
// converts the products, inherits the replaced statement's attached comments the way
// `replaceWithMultiple` does, and splices them in by identity. a node splice, not a path
// replacement: the products are visited like any other statement once the program's body is
// walked, and there is nothing queued yet to re-queue. an un-braced control-flow slot is braced
// around its products with the host's own block. accepted: a comment between two operands of a
// ONE-LINE sequence prints inline before its product on this pass (`/* c */use(at);`) and on its
// own line after a re-parse - the generator lays a leading block comment by the previous
// statement's line, and the products share it by design (their spans are the entry gate's and the
// opt-out's provenance). bytes differ between the first two passes, nothing else does: the import
// set, the claims and the honoured opt-outs are the same on every pass
function splitMinifierSequence(programPath, t, census) {
  const replacements = new Map();
  for (const { statements, host, key, statement, products } of planMinifierSequenceSplit(programPath.node, { embed: hostSlot, census })) {
    const converted = products.map(product => t.inheritsComments(t.removeComments(estreeToBabel(product)), product));
    t.inheritLeadingComments(converted[0], statement);
    // The operand is now a statement. Transfer its outer comments to that host so
    // replacing the operand later cannot discard a comment between sequence products.
    for (const product of converted) {
      t.inheritLeadingComments(product, product.expression);
      t.inheritTrailingComments(product, product.expression);
      product.leadingComments?.sort((a, b) => a.start - b.start);
      product.trailingComments?.sort((a, b) => a.start - b.start);
      product.expression.leadingComments = null;
      product.expression.trailingComments = null;
    }
    t.inheritTrailingComments(converted.at(-1), statement);
    if (statements) {
      if (!replacements.has(statements)) replacements.set(statements, new Map());
      replacements.get(statements).set(statement, converted);
    } else host[key] = t.blockStatement(converted);
  }
  replaceSequenceStatements(replacements);
}

function commentContentKey(comment) {
  return `${ comment.type }:${ comment.value }`;
}

// Babel 8 cloneInputAst clones ast.comments and node.leadingComments separately; match by span
// when positioned, or type+value for synthetic comments, to reuse attached comment identity.
function commentKey(comment) {
  const span = nodeSpan(comment);
  const content = commentContentKey(comment);
  return span ? `${ span.start }:${ span.end }:${ content }` : content;
}

const HASHBANG_PREFIX = /^#![^\n\r\u{2028}\u{2029}]*/u;

function leadingSourcePrefix(code) {
  const keys = [];
  const whitespace = /\s*/y;
  const lineBody = /[^\n\r\u{2028}\u{2029}]*/uy;
  let pos = HASHBANG_PREFIX.exec(code)?.[0].length ?? 0;
  while (pos < code.length) {
    whitespace.lastIndex = pos;
    whitespace.test(code);
    pos = whitespace.lastIndex;
    if (code.startsWith('//', pos)) {
      lineBody.lastIndex = pos + 2;
      const [value] = lineBody.exec(code);
      keys.push(`CommentLine:${ value }`);
      pos += 2 + value.length;
    } else if (code.startsWith('/*', pos)) {
      const close = code.indexOf('*/', pos + 2);
      if (close === -1) break;
      keys.push(`CommentBlock:${ code.slice(pos + 2, close) }`);
      pos = close + 2;
    } else break;
  }
  return { keys, end: pos };
}

function firstLeadingNodes(program, sourcePrefix) {
  const topNodes = [...program.directives ?? [], ...program.body];
  if (!topNodes.length) return [];
  const stop = topNodes.findIndex(node => nodeSpan(node) || node.loc);
  if (stop !== -1) return topNodes.slice(0, stop + 1);
  const expected = sourcePrefix?.keys;
  if (!expected?.length) return topNodes.slice(0, 1);
  let cursor = 0;
  let matchedEnd = 0;
  for (let i = 0; i < topNodes.length && cursor < expected.length; i++) {
    const { leadingComments } = topNodes[i];
    if (leadingComments) for (const comment of leadingComments) {
      if (commentContentKey(comment) !== expected[cursor]) continue;
      cursor++;
      matchedEnd = i + 1;
      if (cursor === expected.length) break;
    }
  }
  return topNodes.slice(0, matchedEnd || 1);
}

function collectFirstLeadingComments(nodes, confirmedKeys = null) {
  if (nodes.length === 1 && !nodeSpan(nodes[0]) && !nodes[0].loc) return [...nodes[0].leadingComments ?? []];
  const collected = [];
  const seenTrailing = new Set();
  let cursor = 0;
  for (const node of nodes) {
    const { leadingComments } = node;
    if (leadingComments) for (const comment of leadingComments) {
      const key = commentContentKey(comment);
      if (confirmedKeys && cursor < confirmedKeys.length && key === confirmedKeys[cursor]) {
        cursor++;
        collected.push(comment);
        continue;
      }
      if (!seenTrailing.has(key)) collected.push(comment);
    }
    const { trailingComments } = node;
    if (trailingComments) for (const comment of trailingComments) seenTrailing.add(commentContentKey(comment));
  }
  return collected;
}

function inferredStatementLine(trailing, code, baseOffset) {
  if (typeof code !== 'string' || !trailing.length) return undefined;
  const last = trailing.at(-1);
  const lastLine = last.loc?.end?.line;
  const lastEnd = nodeSpan(last)?.end;
  if (typeof lastLine !== 'number' || typeof lastEnd !== 'number') return undefined;
  const from = lastEnd - baseOffset;
  if (from < 0 || from > code.length) return undefined;
  const whitespace = /\s*/y;
  whitespace.lastIndex = from;
  whitespace.test(code);
  return whitespace.lastIndex < code.length ? lastLine + countLineBreaks(code, from, whitespace.lastIndex) : undefined;
}

function isUnmixedTsFileDirective(comment) {
  return isTsFileDirective(comment)
    && !isLineBoundDisableDirective(comment.value)
    && !isCallPurityPragma(comment.value);
}

function collectOwnedTrailing(trailing, leadingNodes, hoisted, stayed, code, baseOffset, codeLine) {
  const owned = new WeakSet();
  let usedInferred = false;
  for (const node of leadingNodes) {
    const comments = node.leadingComments ?? [];
    const statementLine = node.loc?.start?.line;
    if (typeof statementLine === 'number') {
      const nodeOwned = ownedLeadingComments({ comments, statementLine, codeLine });
      const preserved = [];
      for (const comment of nodeOwned) {
        owned.add(comment);
        if (!hoisted.has(comment) && !stayed.has(comment) && !isUnmixedTsFileDirective(comment)) preserved.push(comment);
      }
      setPreHoistOwnedComments(node, preserved);
    } else if (comments.length && !usedInferred) {
      usedInferred = true;
      const inferred = inferredStatementLine(trailing, code, baseOffset);
      const run = inferred === undefined ? trailing : ownedLeadingComments({ comments: trailing, statementLine: inferred, codeLine });
      for (const comment of run) owned.add(comment);
    }
  }
  return owned;
}

function takeQueued(map, key) {
  const bucket = map.get(key);
  return bucket && bucket.at < bucket.items.length ? bucket.items[bucket.at++] : null;
}

// Babel attaches comments after `#!` to both `interpreter.trailingComments` and the first
// statement. For shared comment identities, keep non-stayed runs on `interpreter` in `pre()` and
// record statement-owned non-directive runs in `preHoistOwnedComments` so `#releaseAnchorComments`
// releases them only when the owner survives (keeping headers above swept/re-inserted imports).
// Cloned comments cannot match by identity later, so release their statement-owned runs here.
function releaseInterpreterLeadingComments(interpreter, leadingNodes, firstComments, hoisted, stayed, added, code, baseOffset) {
  const dropFromLeading = new WeakSet();
  const trailing = interpreter?.trailingComments;
  if (!trailing?.length || !firstComments.length) return dropFromLeading;
  const codeLine = interpreter.loc?.end?.line ?? 0;
  const owned = collectOwnedTrailing(trailing, leadingNodes, hoisted, stayed, code, baseOffset, codeLine);
  const firstIdentity = new WeakSet(firstComments);
  const trailingSet = new WeakSet(trailing);
  const clonedByKey = new Map();
  for (const comment of firstComments) {
    if (trailingSet.has(comment)) continue;
    const key = commentContentKey(comment);
    const bucket = clonedByKey.get(key);
    if (bucket) bucket.items.push(comment);
    else clonedByKey.set(key, { items: [comment], at: 0 });
  }
  const addedIndexByNode = new Map();
  for (let i = 0; i < added.length; i++) addedIndexByNode.set(added[i], i);
  const kept = [];
  let sawReleasedStayed = false;
  for (const comment of trailing) {
    const key = commentContentKey(comment);
    if (firstIdentity.has(comment)) {
      const isStayed = stayed.has(comment);
      const isOwned = owned.has(comment) && !hoisted.has(comment) && !isUnmixedTsFileDirective(comment);
      if (isStayed || (sawReleasedStayed && (hoisted.has(comment) || isOwned))) {
        if (isStayed) sawReleasedStayed = true;
        continue;
      }
      kept.push(comment);
      if (!isOwned) dropFromLeading.add(comment);
      continue;
    }
    const clone = takeQueued(clonedByKey, key);
    if (!clone) {
      kept.push(comment);
      continue;
    }
    const isStayed = stayed.has(clone);
    const isOwnedClone = (owned.has(comment) || owned.has(clone)) && !hoisted.has(clone) && !isUnmixedTsFileDirective(comment);
    if (isOwnedClone || isStayed || (sawReleasedStayed && hoisted.has(clone))) {
      if (isStayed) sawReleasedStayed = true;
      continue;
    }
    kept.push(comment);
    dropFromLeading.add(clone);
    const addedIndex = addedIndexByNode.get(clone);
    if (addedIndex !== undefined) added[addedIndex] = comment;
  }
  if (kept.length !== trailing.length) interpreter.trailingComments = kept;
  return dropFromLeading;
}

function applyHoistedComments(program, leadingNodes, firstComments, existing, added, stayed, code, baseOffset) {
  if (!added.length && !stayed.size) return;
  const hoisted = new WeakSet(added);
  const dropFromLeading = releaseInterpreterLeadingComments(
    program.interpreter,
    leadingNodes,
    firstComments,
    hoisted,
    stayed,
    added,
    code,
    baseOffset,
  );
  if (added.length) program.leadingComments = [...existing, ...added];
  // Drop moved comment objects (and detached headers kept on `interpreter`) from their original
  // node so Babel keeps newlines after preceding block comments and avoids `#releaseAnchorComments`
  // pulling detached comments below re-injected imports.
  for (const node of leadingNodes) {
    if (!node.leadingComments?.some(comment => {
      return hoisted.has(comment) || dropFromLeading.has(comment) || (stayed.has(comment) && stayed.get(comment) !== comment.value);
    })) continue;
    const next = [];
    for (const comment of node.leadingComments) {
      if (hoisted.has(comment) || dropFromLeading.has(comment)) continue;
      const nextValue = stayed.get(comment);
      next.push(nextValue !== undefined && nextValue !== comment.value ? { ...comment, value: nextValue } : comment);
    }
    node.leadingComments = next;
  }
}

function resolveStayedComments(positionedStayed, syntheticStayed, attached, attachedSynthetic, matchedSynthetic) {
  const resolved = new Map(syntheticStayed);
  if (!positionedStayed.size) return resolved;
  const coveredSynthetic = new Map();
  for (const comment of syntheticStayed.keys()) {
    const content = commentContentKey(comment);
    coveredSynthetic.set(content, (coveredSynthetic.get(content) ?? 0) + 1);
  }
  for (const [orig, value] of positionedStayed) {
    const exact = nodeSpan(orig) ? attached.get(commentKey(orig)) : null;
    if (exact) {
      resolved.set(exact, value);
      continue;
    }
    const content = commentContentKey(orig);
    const covered = coveredSynthetic.get(content) ?? 0;
    if (covered > 0) {
      coveredSynthetic.set(content, covered - 1);
      continue;
    }
    const clone = attachedSynthetic.get(content)?.items.find(item => !matchedSynthetic.has(item) && !resolved.has(item));
    if (clone) resolved.set(clone, value);
  }
  return resolved;
}

function commentSpanKey(comment) {
  const span = nodeSpan(comment);
  if (span) return `${ span.start }:${ span.end }`;
  const { start, end } = comment.loc ?? {};
  return start && end ? `L${ start.line }:${ start.column }-${ end.line }:${ end.column }` : null;
}

function buildAlreadyPrintedCheck(program, isCommentOnly) {
  const existing = program.leadingComments ?? [];
  const printed = isCommentOnly
    ? [...existing, ...program.innerComments ?? [], ...program.interpreter?.trailingComments ?? []]
    : existing;
  const nodes = new WeakSet(printed);
  const keys = new Set(printed.map(commentKey));
  const spans = new Set(printed.map(commentSpanKey).filter(Boolean));
  return comment => {
    if (nodes.has(comment) || keys.has(commentKey(comment))) return true;
    const span = commentSpanKey(comment);
    return Boolean(span && spans.has(span));
  };
}

function hoistLeadingFileComments(file) {
  const { ast: { program, comments }, code } = file;
  const sourcePrefix = typeof code === 'string' && code ? leadingSourcePrefix(code) : null;
  const leadingNodes = firstLeadingNodes(program, sourcePrefix);
  if (!leadingNodes.length && !comments?.length) return;
  const firstComments = collectFirstLeadingComments(leadingNodes, sourcePrefix?.keys ?? null);
  const isCommentOnly = !leadingNodes.length || (sourcePrefix ? sourcePrefix.end === code.length : !firstComments.length);
  const alreadyPrinted = buildAlreadyPrintedCheck(program, isCommentOnly);
  const attached = new Map();
  const attachedSynthetic = new Map();
  for (const comment of firstComments) {
    if (nodeSpan(comment)) {
      const key = commentKey(comment);
      if (!attached.has(key)) attached.set(key, comment);
    } else {
      const content = commentContentKey(comment);
      const bucket = attachedSynthetic.get(content);
      if (bucket) bucket.items.push(comment);
      else attachedSynthetic.set(content, { items: [comment], at: 0 });
    }
  }
  const syntheticLeading = code ? firstComments.filter(comment => !nodeSpan(comment)) : [];
  const positionedLeading = code && comments?.length ? comments
    : code ? firstComments.filter(comment => nodeSpan(comment)) : firstComments;
  const hasAttachedPositioned = Boolean(
    attached.size
    || (attachedSynthetic.size && positionedLeading.some(comment => attachedSynthetic.has(commentContentKey(comment)))),
  );
  const hashbangEnd = nodeSpan(program.interpreter)?.end;
  const baseOffset = babelSourceBaseOffset(file);
  const positionedStayed = hasAttachedPositioned ? new Map() : null;
  const syntheticStayed = new Map();
  const positionedPragmas = leadingFileComments(
    positionedLeading,
    code,
    hashbangEnd,
    true,
    baseOffset,
    positionedStayed,
  ).filter(pragma => !alreadyPrinted(pragma));
  const positionedAllKeys = new Set(positionedLeading.map(commentContentKey));
  const hasExtraSynthetic = syntheticLeading.some(comment => !positionedAllKeys.has(commentContentKey(comment)));
  const syntheticPragmas = hasExtraSynthetic
    ? leadingFileComments(syntheticLeading, undefined, 0, true, 0, syntheticStayed) : [];
  if (!positionedPragmas.length && !syntheticPragmas.length) return;
  const positionedInput = new WeakSet(positionedLeading);
  const syntheticInput = new WeakSet(syntheticLeading);
  const matchedSynthetic = new WeakSet();
  const positionedContent = new Set();
  const resolvedPositioned = positionedPragmas.map(pragma => {
    const key = commentKey(pragma);
    const content = commentContentKey(pragma);
    positionedContent.add(content);
    if (!positionedInput.has(pragma)) return pragma;
    const exact = nodeSpan(pragma) ? attached.get(key) : null;
    if (exact) return exact;
    const bucket = attachedSynthetic.get(content);
    const clone = bucket && bucket.at < bucket.items.length ? bucket.items[bucket.at++] : null;
    if (!clone) return pragma;
    matchedSynthetic.add(clone);
    return clone;
  });
  const resolvedStayed = resolveStayedComments(
    positionedStayed ?? new Map(),
    syntheticStayed,
    attached,
    attachedSynthetic,
    matchedSynthetic,
  );
  const existing = program.leadingComments ?? [];
  const seenNodes = new WeakSet(existing);
  const added = [];
  for (const pragma of [
    ...syntheticPragmas.filter(item => !matchedSynthetic.has(item)
      && (syntheticInput.has(item) || !positionedContent.has(commentContentKey(item)))),
    ...resolvedPositioned,
  ]) {
    if (alreadyPrinted(pragma) || seenNodes.has(pragma)) continue;
    seenNodes.add(pragma);
    added.push(pragma);
  }
  applyHoistedComments(program, leadingNodes, firstComments, existing, added, resolvedStayed, code, baseOffset);
}

export default function plugin(api, options) {
  const { types } = api;
  const caller = api.caller?.(context => context?.name);
  let babelTargets;
  const getBabelTargets = typeof api.targets === 'function' ? () => babelTargets ??= api.targets() : null;
  const stateKey = Symbol('core-js-file');
  let idle = createFilePlugin(api, options, getBabelTargets, caller);
  const spares = [];
  // Re-entered AST nodes carry answers and rendered marks from their earlier file.
  // Keep the warm context for ordinary fresh trees, but give the same Program a fresh one.
  const usedPrograms = new WeakSet();

  // Babel prints the value of a shorthand default, skipping comments on its key.
  // Share those comment objects with the value before the final generator runs.
  function inheritShorthandDefaultComments({ node }) {
    if (node.shorthand && node.value?.type === 'AssignmentPattern') types.inheritsComments(node.value.left, node.key);
  }

  // Babel reuses a plugin instance across concurrent or nested files. A file owns its
  // binding state through post(), including the late helper sweep and import flush.
  // Keep one completed state warm for sequential files. A burst can reuse the rest
  // while they are live without pinning its peak number of contexts afterwards.
  return {
    name: 'core-js@4',
    pre(...args) {
      hoistLeadingFileComments(this.file);
      let state = idle;
      idle = null;
      while (!state && spares.length) state = spares.pop().deref();
      if (usedPrograms.has(this.file.path.node)) state = null;
      usedPrograms.add(this.file.path.node);
      state ??= createFilePlugin(api, options, getBabelTargets, caller);
      this[stateKey] = state;
      return state.pre.apply(this, args);
    },
    visitor: {
      ObjectProperty: inheritShorthandDefaultComments,
      Program: { exit(path, pass) {
        return this[stateKey]?.visitor?.Program.exit.call(this, path, pass);
      } },
    },
    post(...args) {
      const state = this[stateKey];
      try {
        const result = state.post.apply(this, args);
        if (idle) spares.push(new WeakRef(idle));
        idle = state;
        return result;
      } finally {
        this[stateKey] = null;
      }
    },
  };
}

// One native binding context. Configuration cache queries belong to the outer factory;
// creating a context during an overlapping transform cannot reopen Babel's config cache.
function createFilePlugin(api, options, getBabelTargets, caller) {
  // every clone in this plugin goes through the range-preserving wrapper: babel's own `cloneNode`
  // drops the source offsets the provider's positional rules read (see `rangePreservingTypes`)
  const { types: babelTypes, traverse, version: babelVersion } = api;
  const t = rangePreservingTypes(babelTypes);
  const legacyParens = generatorWorkarounds(babelVersion);

  // Search with the running traversal's visitor keys. Older or separately resolved types
  // may not share its stop token; the accumulated answer still holds after a complete walk.
  function containsNode(root, matches) {
    let found = false;
    traverse.cheap(root, node => {
      if (found ||= matches(node)) return babelTypes.traverseFast.stop;
    });
    return found;
  }

  // babel 8 keys a path by its parent path, so the pure walk keeps the var-scope owners
  // (`withTraversalCaches`); babel 7 keys it by the parent node and re-parents it
  const pathsKeepParent = Number.parseInt(babelVersion, 10) >= 8;
  // set at program entry, read by the late-bound compat callbacks below
  let currentSynthSwap = null;
  // late-bound like `currentSynthSwap`: the file's opt-out directives, which the shared canon reads
  // through the adapter (`isOptedOut`)
  let currentIsDisabled = null;
  // late-bound like `currentSynthSwap`: the usage visitors exist only inside the program visit,
  // and the emitters reach their handled-marks release through here
  let currentUsageVisitors = null;
  // Three states: `false` disables handoff (multi-plugin/preset pass or after `preTraverse`),
  // `null` enables handoff with no active question, object holds the live destructure question.
  let pendingDestructureQuestion = null;

  // `getPolyfillBindingEntry` / `getPolyfillBindingHint` read `injector` lazily (assigned in
  // Program enter, declared below) - same late-binding closure pattern as `createASTHelpers`
  // / `createBabelAdapter`. entry path resolves polyfilled-static aliases (`const from =
  // Array.from` after rewrite). hint covers BOTH pure-import bindings (`_Array$from` -> entry
  // `array/from` -> hint `Array`) AND alias-only bindings (`_globalThis` registered via
  // `registerGlobalAlias`, no standalone entry path) so the proxy-global recognizer reaches
  // `extends g.Array<...>` after the in-place `globalThis` -> `_globalThis` rewrite
  const typeResolvers = createResolveNodeType(node => node?.type, t, {
    // a GUARDED alias registration (refused flow-trust) must not feed the type channel: its
    // hint would narrow member types over a flow the registration explicitly refused to trust
    // `useStart` (the use-site node's start) anchors the injector's name-keyed view
    // positionally: a USER-named body-extract record serves only inside its hosting scope span,
    // and `useBinding` (the binding the use reads) to that binding alone
    getPolyfillBindingEntry(scope, name, useStart = null, useBinding = null) {
      return usableAliasInfo(injector?.getBindingInfo?.(name, useStart, useBinding))?.entry ?? null;
    },
    getPolyfillBindingHint(scope, name, useStart = null, useBinding = null) {
      return usableAliasInfo(injector?.getBindingInfo?.(name, useStart, useBinding))?.hint ?? null;
    },
    isReassignedBinding(name, binding) { return injector?.isReassignedBinding?.(name, binding) ?? false; },
    // A rendered declaration can outlive its native binding. Babel keeps source binding names
    // in its reference registry; the injector also knows memos appended without registration.
    // Unbound globals are in neither set and must not trigger a scan of every enclosing body.
    getScopeBinding(scope, name, path = null) {
      // Our reserved import UIDs have no declaration until flush. Their injector hint
      // is already authoritative; rebuilding one would rescan the whole body per use.
      return scope?.getBinding(name) ?? (path && (scope?.hasReference(name) || injector?.getMemoDeclarator(name))
        && !injector?.isOwnPassPureBinding(name)
        ? rebuildLaggedScopeBinding(path, name, scope) : null);
    },
    // `adapter` (and its per-file `mutatedStatics`) is created below; the closure only runs during
    // traversal, after init, so the deferred reference is safe
    isMutatedStatic: (object, key, read) => adapter.isMutatedStaticSlot(object, key, read),
    isWrittenContainerSlot: (...args) => adapter.isWrittenContainerSlot(...args),
    getDecisionAdapter: () => adapter,
    spellsMemberKey: key => memberKeyNames?.has(key) ?? true,
    nestedTSRuntimeDeclarations: () => nestedTSRuntimeDeclarations ?? true,
  });
  const {
    resolveClaimableComputedKeyName,
    resolvePropertyObjectType,
    resolveForOfResolvedElement,
    forgetDestructureReceiverTypes,
    primeDestructureReceiverTypes,
    resolveNodeType,
    resolvedType,
    toHint,
  } = typeResolvers;

  const {
    resolver,
    createDebugOutput,
    method,
    absoluteImports: absoluteImportsOption,
    importStyle: importStyleOption,
  } = createPolyfillResolver(options, {
    typeResolvers,
    // the per-file mutation census the ENTRY choice consults (a ctor whose members cannot be
    // named carries its own statics); `adapter` is built below, so the closure defers like the
    // type layer's twin above
    isMutatedStatic: (object, key) => adapter.isMutatedStatic(object, key),
    // ... and its escape twin, one file-wide answer per ctor NAME, off the same census
    isEscapedCtor: (name, heldInSlot, own) => escapedCtorNames?.has(name, heldInSlot, own) === true,
    handsOutCtor: (name, cls) => escapedCtorNames?.handsOut(name, cls) === true,
    readsUnnamedStatic: name => escapedCtorNames?.readsUnnamedStatic(name) === true,
    astPredicates: {
      isMemberLike: path => path.isMemberExpression() || path.isOptionalMemberExpression(),
      isSpreadElement: node => t.isSpreadElement(node),
    },
    getBabelTargets,
  });

  const isWebpack = caller === 'babel-loader';
  const absoluteImports = absoluteImportsForHost(absoluteImportsOption, caller);
  const {
    getCoreJSEntry,
    getModulesForEntry,
    staticEntryNeedsReceiver,
    isEntryNeeded,
    isEntryAvailable,
    isEntryCarried,
    globalEntryIsProvided,
    mode,
    packages,
    pkg,
    resolvePure: resolvePureUnfiltered,
    resolvePureOrGlobalFallback,
    resolveUsage,
  } = resolver;
  // pre-pass result: set of `"ObjectName.keyName"` strings the user mutated somewhere in
  // the current file (`Array.from = X`, `[Array.from] = X`, `delete Array.from`, ...).
  // factory-scoped so the resolvePure filter and the adapter getter see the per-file value
  let mutatedStatics = null;
  // typing asks a YES/NO about ONE namespace, and the cheap census the shared walk already produced
  // answers it: its target roots are a SUPERSET of what a scoped walk could attribute, so a namespace
  // none of them names is provably untouched, and an over-report only degrades a narrow (over-inject,
  // the safe direction in usage-global). the scoped pre-pass stays where its completeness is required.
  // the READING of those roots is the provider's - `adapter.isMutatedStaticSlot`
  let mutationRoots = null;
  // the census's container-slot record, held in its own per-file slot rather than read off the
  // census: the mutation pre-pass shares the read canons, and those consult this record - so the
  // window it runs in must not see it, or the walk that REGISTERS a patch through a written slot
  // bails on the very record its own writes feed. the unplugin twin nulls the same pair
  let writtenContainerSlots = null;
  let containerSlotIndex = null;
  // the census's member-key names, which gate the type layer's install walk (`spellsMemberKey`): set
  // with the slots above, after the pre-pass, as the unplugin twin sets its own - the window between
  // reads the gate open in both emitters
  let memberKeyNames = null;
  // does the file declare a TS runtime binding below its top level (the census's
  // `nestedTSRuntimeDeclarations`)? set with the census, before any scoped walk asks a binding
  let nestedTSRuntimeDeclarations = null;
  let fileCensus = null;
  let prePassSites = null;
  // the census's escape half, by NAME. Its sets also key AST-bearing escape-walk caches,
  // so the answer must be released with the rest of the census after each file.
  let escapedCtorNames = null;
  let lateEscapeProgram = null;

  // Siblings can introduce a constructor after the source census. Refresh only when a late
  // entry question asks for escapes, before that traversal substitutes the new references.
  // A shallow Program owns the new census: the source tree keeps its pristine flow tables.
  function refreshLateCtorEscapes() {
    if (lateEscapeProgram) {
      const { program, selectedInits } = lateEscapeProgram;
      lateEscapeProgram = null;
      const source = escapedCtorNames;
      const late = collectFileCensus(program, [
        escapedCtorReferencesReducer({
          packages,
          isOptedOut: currentIsDisabled,
          selectedInits,
          publishBindingFacts: false,
        }),
      ], { isolated: true }).escapedCtorNames;
      escapedCtorNames = {
        has: (name, held, own) => source?.has(name, held, own) === true || late.has(name, held, own),
        handsOut: (name, cls) => source?.handsOut(name, cls) === true || late.handsOut(name, cls),
        readsUnnamedStatic: name => source?.readsUnnamedStatic(name) === true || late.readsUnnamedStatic(name),
      };
      // Earlier source reads already share one minted binding. Widen its entry in place,
      // rather than mint a second constructor binding for a sibling's newly opaque use.
      for (const [sourcePath, name] of injector.pureImports) {
        const entry = sourcePath.slice(mode.length + 1);
        if (!NARROW_ENTRY.test(entry)) continue;
        const info = injector.getBindingInfo(name);
        const result = resolvePure({ kind: 'global', name: info.hint }, null);
        if (result && result.entry !== entry) injector.promotePureImport(entry, result.entry);
      }
    }
  }
  // a static the user monkey-patches must never bind to the frozen receiver-less import:
  // every pipeline (member emission, destructure props, param synth) resolves through this
  // filter, so the read keeps flowing through the substituted constructor instead - save a read
  // the write does not speak for (`isDeoptedStaticRead`): the detect it computes from and a read
  // running before every write of the pair, which take what this build serves. `read` - the read where the
  // caller holds it apart from `path` (the adapter's `served`)
  function resolvePure(meta, path, read = undefined) {
    return isDeoptedStaticRead({ meta, adapter, path, read }) ? null : resolvePureUnfiltered(meta, path);
  }

  let injector, importStyle, format, debugOutput;
  function instanceLookup(entry, hint, path, key, prototypeWriter) {
    return estreeToBabel(renderInstanceLookup(
      entry,
      hint,
      path,
      adapter,
      (subpath, name) => injector.addPureImport(subpath, name).name,
      key,
      null,
      prototypeWriter,
    ));
  }
  // one debug note per DEOPTED global name per file (fired lazily at the first suppressed read)
  let deoptNotedNames = new Set();
  function noteDeoptedGlobal(name) {
    if (deoptNotedNames.has(name)) return;
    deoptNotedNames.add(name);
    debugOutput?.warn(mutatedSlotLeftNativeWarning(name));
  }

  const {
    isInTypeAnnotation,
    deoptionalizeDanglingOptionalParent,
    emitGuardedClaim,
    isRenderedPlanTail,
    navGuardTestNode,
    collapseKeptNavValueNode,
    collapseClaimlessCallRootedNav,
    collapseShortCircuitNavInPlace,
    destructureProbeNode,
    prepareDestructureProbe,
    renderWriteHostProbeGuard,
    renderResolvedStaticClaimNode,
    flushKeptNavCollapseAt,
    keptNavHopClaimSuppressed,
    flushKeptNavCollapses,
    markThrowingExtraction,
    generateRef,
    generateLocalRef,
    generateUnusedId,
    cloneHost,
    isWrappedInParens,
    normalizeOptionalChain,
    inheritConsumedMemberComments,
    replaceInstanceLike,
    replaceInstanceChainCombined,
    replaceCallWithSimple,
    withSideEffects,
    reset: resetASTHelpers,
  } = createASTHelpers(t, {
    instanceLookup,
    getInjector: () => injector,
    getAdapter: () => adapter,
    typeResolvers,
    resolvePureGlobalEntry(name, path = null) {
      return resolvePure({ kind: 'global', name }, path);
    },
    resolvePureStaticEntry(object, key, path = null) {
      return resolvePure({ kind: 'property', object, key, placement: 'static' }, path);
    },
    resolvePurePrototypeEntry(object, key, path = null) {
      return resolvePure({ kind: 'property', object, key, placement: 'prototype' }, path);
    },
    // late-bound like getInjector: the per-file injector exists only inside the program visit
    injectPureGlobal(entry, hintName) {
      return injector.addPureImport(entry, hintName);
    },
    // late-bound like the injector - the synth-swap emitter exists only inside the program visit.
    // only its receiver-collapse half is wanted here, for a chain the guard channel found no real
    // probe on
    // the detector marks a claimed receiver's hops handled because the claim's render owns them.
    // an emitter that re-emits the receiver BY IDENTITY breaks that premise, so it says so here and
    // the hops claim for themselves on the re-visit
    releaseHandledNode(node) {
      currentUsageVisitors?.[USAGE_VISITORS_RELEASE_HANDLED]?.(node);
    },
    collapseReceiverHops(receiver, path, { hopsOnly = false } = {}) {
      const swap = currentSynthSwap?.();
      return swap && path?.scope
        ? swap.collapseProxyGlobalReceiver(receiver, { hopsOnly, aliasCtx: { scope: path.scope, adapter, path } })
        : null;
    },
  });

  // Per-binding-context adapter: each active file reads its own `injector`.
  // `method` lets the shared resolver gate the receiver-drop soundness check to usage-pure
  const adapter = createBabelAdapter({
    traverse,
    getInjector: () => injector,
    nestedTSRuntimeDeclarations: () => nestedTSRuntimeDeclarations ?? true,
    method,
    isOptedOut: (node, receiver = false) => !!currentIsDisabled?.(node, receiver),
    getNativeRealmReads: () => fileCensus?.nativeRealmReads,
    // the build's backing of a global or static (`served`), and the set it is configured for (`available`)
    resolvePure,
    globalEntryIsProvided,
    isEntryCarried,
    isEntryAvailable,
    getMutatedStatics: () => mutatedStatics,
    getWrittenContainerSlots: () => writtenContainerSlots,
    getContainerSlotIndex: () => containerSlotIndex,
    getMutationRoots: () => mutationRoots,
    getPackages: () => packages,
    resolveStaticKey: typeResolvers.resolveClaimableComputedKeyName,
    parameterCallSites: typeResolvers.parameterCallSites,
    collectBindingReferences: typeResolvers.collectBindingReferences,
    returnedObjectStaysLocal: typeResolvers.returnedObjectStaysLocal,
    resolveConstantSelection: typeResolvers.resolveConstantSelection,
  });

  // forward references into `createClassHelpers` below: assigned once, right after that call and
  // before any traversal, so the optional-chain deopt check can resolve `super.from?.()` to its
  // inherited static and reject an own-member shadow of `this.X`
  let resolveSuperStaticFn = null;
  let isShadowedByClassOwnMemberFn = null;
  // dead Optional*-typed links (optional: false) around a swapped receiver print with a
  // parenthesized chain boundary under babel codegen where the unplugin emitter spells plain -
  // retype them in BOTH directions from the slot, stopping at a genuine `?.`
  function retypeDeadOptionalLinks(path) {
    for (let p = path; p && isOptionalNode(p.node) && !p.node.optional; p = p.parentPath) {
      deoptionalizeAstNode(p.node);
      // An argument or computed key enters a different chain, even when its parent is Optional*.
      if (p.parentPath?.node.object !== p.node && p.parentPath?.node.callee !== p.node) break;
    }
    for (let d = path.node.object; d && isOptionalNode(d) && !d.optional; d = d.object ?? d.callee) {
      deoptionalizeAstNode(d);
    }
  }

  // Supply this file's mutation and class context to the shared optional-erasure decision.
  function skipPolyfillableOptional(node, scope, path) {
    return isPolyfillableOptional({
      node,
      scope,
      path,
      adapter,
      resolve: meta => resolvePure(meta, path),
      resolveSuperStatic: resolveSuperStaticFn,
      mutatedSet: mutatedStatics,
      isShadowedByClassOwnMember: isShadowedByClassOwnMemberFn,
    });
  }

  return {
    name: 'core-js@4',
    /* eslint-disable max-statements -- IIFE encapsulates plugin closure state + helpers
       coordinating per-file lifecycle (initFile / programExit / postHook). synth-swap
       pipeline lives in `internals/synth-swap-emitter.js`; destructure pipeline lives
       in `internals/destructure-emitter.js`. remaining inner functions are tightly coupled
       to closure state (skippedNodes / debugOutput / disabledLines) and inline by design */
    ...(() => {
      let skippedNodes = new WeakSet();
      // the user selections the detect pass found partly dead, with what usage-pure folds each to once
      // its claims rendered - keyed by source span, which a copy an emission took of one keeps, so the
      // copy folds as its original does; a node without a span is keyed by itself
      let deadSelections = new Map();
      // did a claim stand where its value is discarded? its render may then leave as a fold's answer does
      let discardedClaims = false;
      let originalBodyNodes = new WeakSet();
      let exitedBodyNodes = null;
      let sourceGlobalUses = new WeakMap();
      let hasSiblingPlugins = false;
      let sweepAfterExit = false;

      // does the LATE paren pass have work on our OWN tree? the early pass answers it and OVERWRITES
      // this - the `true` is the reset value (`resetPerFilePrimitives`), so a file that never reaches
      // that pass at all (pre bailed on a destroyed Program, and with it `programExit`) still takes
      // the full walk. never OR the answer into it: the reset already made it true
      let parensPending = true;
      let disabledLines = null;
      let skipFile;
      // per-file count of modules injected by entry expansion - a non-zero count means the
      // emitted import block breaks the directive prologue, making `0;` placeholders moot
      let entryModulesInjected = 0;
      // entry import paths collected in entry-global pass 1, decided as a BATCH in pass 2 (after the
      // TOTAL module count is known) via the shared `resolveBatchDirectivePromotionPolicy` - so a
      // zero-module entry near the prologue can't see an incremental `0` and emit a spurious `0;`
      let entryDirectiveCandidates = [];
      // synth-swap pipeline: receivers accumulated as the visitor walks, drained at
      // programExit. factory in `internals/synth-swap-emitter.js`. instantiated per-file
      // in `initFile` so closure-captured `skippedNodes` ref stays in sync with the
      // freshly-allocated WeakSet
      let synthSwap;
      currentSynthSwap = () => synthSwap;
      currentIsDisabled = isDisabled;

      function isDisabled(node, receiver = false) {
        return skipFile || !!fileCensus?.nativeRealmReads?.(node)
          || (disabledLines !== null && isDisabledByLines(node, disabledLines, null, receiver));
      }
      // the opt-outs this pass honoured reach the next pass through the printed tree: the canon
      // (`disableDirectiveAnchors`) names every outermost covered node the reprint would leave
      // without its directive, and this binding leads it the way babel's generator lays comments -
      // as the NEAREST comment of the node's own leading run, which is also where it reads whether
      // the author's directive already stands there. appended by hand: `t.addComment` prepends a
      // leading comment, and a directive with a comment under it covers that comment's line.
      // runs at the last reachable point (`post()`), on the tree the generator prints
      function anchorDisableDirectives(programNode) {
        if (!disabledLines || !programNode) return;
        function isLed(node) {
          const run = node.leadingComments;
          const comment = run?.at(-1);
          if (!comment || !isNextLineDisableDirective(comment.value)) return false;
          // A moved directive keeps its source gap; attached text alone does not prove coverage.
          const covered = directiveCoveredLine(comment);
          return covered === null || covered === node.loc?.start.line;
        }
        for (const node of disableDirectiveAnchors({ ast: programNode, disabledLines, isLed })) {
          (node.leadingComments ??= []).push({ type: 'CommentLine', value: ` ${ DISABLE_NEXT_LINE_DIRECTIVE }` });
        }
      }

      const {
        injectModulesForEntry,
        injectModulesForModeEntry,
        outputDebug,
      } = createModuleInjectors({
        mode,
        getModulesForEntry,
        getDebugOutput() { return debugOutput; },
        injectGlobal: moduleName => injector.addGlobalImport(moduleName),
        // the report reads the injector once the file is done, so a per-file injector is read late
        getEmitted: () => injector?.emittedPolyfills() ?? [],
      });

      function injectPureImport(entry, hint) {
        return injector.addPureImport(entry, hint);
      }

      function handleSymbolIterator(path, { sideEffects, receiverEffectCount, symbolReceiverProxyRoot, keepSymbolReceiver }) {
        // polyfill helper loses `super`-binding (reads ancestor prototype's iterator, not
        // current class's); let the native runtime form stand for `super[Symbol.iterator]`
        if (t.isSuper(path.node.object)) return;
        // peel `arr[Symbol.iterator]!()` etc. so the call parent is recognised. resolve the entry +
        // viability BEFORE skipping the computed key below: if the get-iterator(-method) entry is
        // excluded we bail, leaving the `Symbol.iterator` KEY for the regular static-symbol rewrite
        // (`globalThis.Symbol.iterator` -> `_Symbol$iterator`), which subsumes the proxy-global root.
        // skipping it first then bailing stranded a raw `globalThis` (ie:11 ReferenceError) / left the
        // broken `_globalThis.Symbol.iterator` (`_globalThis.Symbol` is undefined in the pure variant)
        const callerPath = peelParenAndTSSlotPath(path);
        // the MEMBER and the caller above it, the one convention all three callers now use -
        // the resolver peels the callee itself, so a seal or a TS wrapper needs no compensation
        const entry = resolveSymbolIteratorEntry(path.node, callerPath.parent);
        if (!isEntryNeeded(entry)) return;
        const rootPlan = planSymbolReceiverRoot(symbolReceiverProxyRoot, {
          sideEffects,
          receiverEffectCount,
          resolvePure: meta => resolvePure(meta, path),
        });
        if (rootPlan) {
          const root = renderSymbolReceiverRoot(rootPlan, {
            injectImport: (rootEntry, hint) => injectPureImport(rootEntry, hint).name,
            embed: node => hostSlot(t.cloneNode(node)),
          });
          path.node.object = estreeToBabel(root.receiver);
          sideEffects = root.sideEffects?.map(hostSlotNode);
          receiverEffectCount = root.receiverEffectCount;
          if (root.optional) {
            path.node.type = 'OptionalMemberExpression';
            path.node.optional = true;
          }
        }
        // a proxy-global receiver DEEPER than the immediate symbol hop (`(c++, globalThis.self).Array.prototype
        // [Symbol.iterator]`) is not covered by symbolReceiverProxyRoot (it resolves only the hop directly before
        // the symbol); collapse it through the shared receiver collapse so it matches unplugin - a raw
        // `globalThis.self` off the deeper chain reads undefined off-engine. no-op once already collapsed
        if (!keepSymbolReceiver && synthSwap && path.scope
          && (path.node.object?.type === 'MemberExpression' || path.node.object?.type === 'OptionalMemberExpression')) {
          const collapsedRecv = synthSwap.collapseProxyGlobalReceiver(path.node.object, { aliasCtx: { scope: path.scope, adapter, path } });
          if (collapsedRecv) path.node.object = collapsedRecv;
        }
        if (path.node.computed) {
          // meta.sideEffects carries the key prefix; a side-effecting receiver is hoisted ahead of
          // it by the emit (hoistReceiverSE) so order holds. skip the SequenceExpression TAIL (the
          // Symbol.iterator member) + wrappers so it is not also polyfilled in place
          let cur = peelNestedSequenceExpressions(path.node.property).tail;
          while (cur) {
            skippedNodes.add(cur);
            if (TRANSPARENT_EXPR_WRAPPER_TYPES.has(cur.type)) cur = cur.expression;
            else break;
          }
        }
        const id = injectPureImport(entry, symbolIteratorHint(entry));
        // thread `meta.sideEffects` through to the replacement helpers. detect-usage
        // captures SE during dispatch (e.g. inline-call receiver `(() => arr)()[Symbol.iterator]()`
        // where the SE-bearing receiver is the MemberExpression object); without forwarding,
        // those effects silently dropped when the parent call gets rewritten
        if (entry === 'get-iterator') replaceCallWithSimple(path, id, skipPolyfillableOptional, sideEffects, receiverEffectCount);
        else replaceInstanceLike({ path, id, skipOptional: skipPolyfillableOptional, sideEffects, receiverEffectCount });
      }

      // destructure rewrite pipeline (parameter-default synth-swap entry, top-level extraction,
      // nested proxy-global flatten, catch-clause receiver). instantiated per-file in `initFile`
      // so closure-captured per-file state stays in sync; public `handleObjectPropertyResult` /
      // `extractCatchClause` become local consts so existing call sites stay unchanged
      let destructureEmit;

      const {
        resolveStaticInheritedMember,
        isInheritedStaticLookup,
        isInStaticContext,
        isShadowedByClassOwnMember,
        reset: resetClassHelpers,
      } = createClassHelpers({
        t,
        adapter,
        resolveKey: sharedResolveKey,
        staticThisIsClosed: typeResolvers.staticThisIsClosed,
        descendantShadowsStatic: typeResolvers.descendantShadowsStatic,
        getInjector: () => injector,
        attachUnionExtras: attachMemberUnionExtras,
        containerReceiverName: staticContainerReceiverName,
        resolvePure,
      });
      // wire the forward references so the top-level optional-chain deopt check can resolve
      // supers and reject own-static shadows of `this.X`
      resolveSuperStaticFn = resolveStaticInheritedMember;
      isShadowedByClassOwnMemberFn = isShadowedByClassOwnMember;

      const usageGlobalCallback = createUsageGlobalCallback({
        adapter,
        resolveUsage,
        injectModulesForModeEntry,
        staticEntryNeedsReceiver,
        isDisabled,
        resolveStaticInheritedMember,
        isInheritedStaticLookup,
        isInStaticContext,
        isShadowedByClassOwnMember,
        enumerateFallbackBranches(meta, path) {
          return enumerateFallbackDestructureBranches(meta, path, adapter, { resolvePure, followIndirection: true });
        },
      });

      // any detached ancestor puts our node outside the live AST - polyfill emission
      // would land nowhere. verify each link still occupies its prior position in the parent
      // via direct index lookup (`parent[listKey][key]`); avoids the O(N) `list.includes`
      // per ancestor that ballooned into O(depth*width) on deep member-chains in large files.
      // `slot !== cur.node` catches babel's stale path keys after sibling `.remove()`: when
      // babel hasn't re-indexed yet, `cur.key` may still point at the array slot but the
      // slot now contains a different node (or `undefined` after the splice)
      function isOrphaned(path) {
        let cur = path;
        for (; cur?.parentPath; cur = cur.parentPath) {
          if (cur.removed) return true;
          // grandparent removed leaves parent dangling - parent's `.node` survives but it's
          // no longer reachable from the program tree. without this check we'd polyfill into
          // dead branches that sibling plugins already amputated
          if (cur.parentPath.removed) return true;
          const parentNode = cur.parentPath.node;
          if (!parentNode) return true;
          // A shared node can occupy the new slot while this path still writes its retired container.
          if (!cur.listKey && cur.container !== parentNode) return true;
          const slot = cur.listKey ? parentNode[cur.listKey]?.[cur.key] : parentNode[cur.key];
          if (slot !== cur.node) {
            // a stale LIST index is NOT an orphan: a sibling insert (e.g. a memoize `var _ref;`
            // pushed ahead of this statement) shifts the container, and babel@8 re-keys cached
            // ancestor paths lazily, so `cur.key` can point past the node while it still lives at
            // a new index. fall back to membership - a genuine remove/replace (node absent from
            // the list, or any non-list slot mismatch) stays orphaned
            if (cur.listKey && parentNode[cur.listKey]?.includes(cur.node)) continue;
            return true;
          }
        }
        // root: a sibling plugin may have installed a new Program (`file.ast.program = clone`)
        // while keeping the old tree reachable through our cached paths. the slot-check above
        // never hit Program because it has no parentPath. compare against the file's current
        // program node - stale roots produce orphan emission into a detached AST. a
        // `currentProgram ? ... : false` ternary would default to "not orphan" whenever
        // the hub / file / ast / program chain is undefined - missing the case where the
        // sibling plugin REMOVED `file.ast.program` outright (rare but plausible in test
        // harnesses or aggressive AST swaps). comparing directly lets the inequality run
        // anyway: an absent program slot won't match our cur.node, flagging orphan correctly.
        // when the path itself is `cur === null` (parentPath walk exhausted), `cur?.node` is
        // undefined and matches a likewise-undefined program, returning false - still treats
        // truly synthetic root-less paths as live to avoid suppressing legitimate emissions
        return cur?.node !== path.hub?.file?.ast?.program;
      }

      function shouldSkipPath(path) {
        // DETACHMENT is this leg's own question - babel reports it as a stale container or an
        // orphaned path; the four SHAPE questions are the shared ones
        return (path.parentPath && !path.parentPath.container) || isOrphaned(path)
          || claimIsInert({ node: path.node, path, isDisabled, skippedNodes, isInTypeAnnotation });
      }

      // detect `(recv)?.inner?.(args).outer(args)` with polyfillable instance inner+outer;
      // resolve inner via callee path so `[].at` -> `_atMaybeArray` (not generic `_at`)
      function findInnerPolyChain(path) {
        if (!path.isOptionalMemberExpression()) return null;
        const outerCaller = peelParenAndTSSlotPath(path);
        // a GET tail over the same chain (`recv.m?.().at`) combines too: the standalone emit
        // memoizes the callee and rebuilds the optional call off it, which resolves the inner
        // method-get on a bare `_ref` and so loses the receiver type the chain still carries
        const parentCall = t.isCallExpression(outerCaller.parent) || t.isOptionalCallExpression(outerCaller.parent)
          ? outerCaller.parent : null;
        const outerCall = parentCall?.callee === outerCaller.node ? parentCall : null;
        // user parens on the callee END the chain: the outer call runs on whatever the chain
        // produced, so a short-circuited chain must make it THROW. combining folds that call's
        // arguments into the guard's alternate and returns void 0 instead - stand down and let the
        // paren-lookup emit, which keeps the call outside the ternary, take the shape. the
        // unplugin declines the same shape
        if (outerCall && isWrappedInParens(outerCaller)) return null;
        // rare but possible wrappers: ParenthesizedExpression (babel's
        // `createParenthesizedExpressions: true`) and ChainExpression (ESTree shape);
        // peel both or `(arr)?.at?.(0)` / `(arr?.at?.(0))` miss the inner-chain match
        let current = peelSkippableWrapperPath(path.get('object'));
        // outer call's immediate (wrapper-peeled) receiver. when the descent below crosses
        // non-optional Member/Call hops (`.map(...)` / `.slice(...)`) to reach the optional
        // inner, this differs from the inner - the combine then threads the surviving hops
        // onto the memoized inner result instead of dropping them (value corruption)
        const outerObjectNode = current.node;
        while (isOptionalNode(current.node)) {
          if (current.node.optional) break;
          current = peelSkippableWrapperPath(current.isOptionalMemberExpression() ? current.get('object') : current.get('callee'));
        }
        if (!current.isOptionalCallExpression() || !current.node.optional) return null;
        const callee = current.get('callee');
        const calleeNode = callee.node;
        if (calleeNode?.type !== 'MemberExpression' && calleeNode?.type !== 'OptionalMemberExpression') return null;
        const methodKey = memberKeyName(calleeNode);
        if (methodKey === null) return null;
        // `super.X?.().Y(args)` would lift `super` into a `(_ref = super)` memo on the
        // OR-chain template, but `super` is not a primary expression and the codegen
        // throws at parse time. let `super` chains fall through to the instance
        // transform's dedicated super-call handling instead
        if (calleeNode.object?.type === 'Super') return null;
        const meta = { kind: 'property', object: null, key: methodKey, placement: 'prototype' };
        const { result } = resolvePureOrGlobalFallback(meta, callee);
        if (result?.kind !== 'instance') return null;
        return {
          innerCallee: calleeNode,
          innerCalleePath: callee,
          innerArgs: current.node.arguments,
          innerKey: methodKey,
          innerEntry: result.entry,
          innerHintName: result.hintName,
          chainStartNode: current.node,
          hasHops: current.node !== outerObjectNode,
          outerIsCall: !!outerCall,
          // the combine SPLICES this call's memo into the hops above it, so their own dispatch
          // later resolves a receiver that no longer spells the chain - carry the pre-splice type
          // across, the way `annotateCallReturnType` does for a replaced callee. without it a hop
          // degrades to the generic helper (`_at`) where the same chain WITHOUT the `?.` resolves
          // the narrowed one (`_atMaybeArray`), and unplugin - which resolves hops off the
          // original path - keeps the narrowed one either way
          chainStartType: resolveNodeType(current),
        };
      }

      // mark the chain-combine's consumed inner pieces skipped (the optional call, its method
      // member, and the method key) so re-traversal won't re-process them as a standalone call
      // (a dead `_ref` via extractCheck). the receiver subtree (innerCallee.object) stays
      // VISITABLE so its proxy-globals (`globalThis` -> `_globalThis`), statics (`Array.from` ->
      // `_Array$from`), and nested polyfillable chains (`a.flat?.()`) still substitute - matching
      // the single-call path, including through a TS-cast wrapper (`(globalThis as any).flat?.()`):
      // the memo reuses the original receiver node, so leaving its inner proxy-global visitable
      // lets the Identifier visitor substitute it (`_ref = _globalThis as any`) instead of stranding
      // a raw global. unplugin's combined-chain delegates to the same receiver resolver for parity
      function markCombinedChainConsumed({ chainStartNode, innerCallee }) {
        skippedNodes.add(chainStartNode);
        skippedNodes.add(innerCallee);
        if (innerCallee.property) skippedNodes.add(innerCallee.property);
      }

      function replaceInheritedStatic(path, id, meta) {
        const callerPath = peelParenAndTSSlotPath(path);
        const callParent = callerPath.parentPath;
        const call = (callParent?.isCallExpression() || callParent?.isOptionalCallExpression())
          && callParent.node.callee === callerPath.node ? callParent.node : null;
        if (meta.inheritedFallbackOwner) {
          const keyEffect = meta.inheritedKeyEffect && hostSlot(path.node.property);
          if (keyEffect) path.get('property').replaceWith(t.stringLiteral(meta.key));
          const selection = renderInheritedFallbackReceiver(
            meta,
            hostSlot(path.node.object),
            id,
            call,
            {
              keyEffect,
              optional: path.node.optional,
              mintRef: () => generateRef(path.scope, path.node).name,
              nativeStatic: (owner, key) => injector.nativeStaticCapture(owner, key, (entry, hint) => injectPureImport(entry, hint).name),
              injectImport: (entry, hint) => injectPureImport(entry, hint).name,
            },
          );
          if (selection.leadingArgs) call.arguments.unshift(...selection.leadingArgs.map(estreeToBabel));
          if (selection.value) {
            path.replaceWith(estreeToBabel(selection.value));
            return;
          }
          path.get('object').replaceWith(estreeToBabel(selection.object));
          if (selection.optional) path.node.optional = true;
          else retypeDeadOptionalLinks(path);
          return;
        }
        if (call) {
          const { call: replacement, effects } = renderInheritedStaticCall(
            meta,
            hostSlot(id),
            call.arguments,
            node => hostSlot(t.cloneNode(node)),
          );
          callParent.replaceWith(withSideEffects(estreeToBabel(replacement), effects));
        } else {
          peelParenAndTSSlotPath(path).replaceWith(withSideEffects(id, meta.inheritedReadEffects ?? meta.sideEffects));
        }
      }

      // `X in Y` rewrite. The branch decision and side-effect harvest live in the shared
      // planInExpression; here we only render the chosen shape into babel AST
      const foldedInTests = new WeakSet();
      function handleInExpression(meta, path) {
        // the wrap below re-queues the test it keeps; without this it would wrap its own wrap
        if (foldedInTests.has(path.node)) return;
        const plan = planInExpression({
          meta,
          left: path.node.left,
          right: path.node.right,
          isEntryNeeded,
          resolveFallback: m => resolvePureOrGlobalFallback(m, path),
          receiverType: !meta.object && meta.key && !meta.symbolSourced
            ? resolveNodeType(path.get('right')) : null,
          parent: path.parentPath?.node ?? null,
          ctx: { scope: path.scope, adapter, path },
        });
        if (plan.kind === 'noop') return;
        const rendered = renderInExpressionPlan(plan, {
          injectImport: (entry, hint) => injectPureImport(entry, hint).name,
          embed: hostSlot,
          cloneSource: () => t.cloneNode(path.node),
        });
        if (rendered.swapLeft) {
          // swap only the LHS in place so the RHS keeps its visited state (not re-traversed)
          path.get('left').replaceWith(estreeToBabel(rendered.swapLeft));
          if (rendered.leadingSe.length) {
            path.replaceWith(t.sequenceExpression([
              ...rendered.leadingSe.map(effect => estreeToBabel(effect)),
              path.node,
            ]));
          }
          return;
        }
        const replacement = estreeToBabel(rendered.replace);
        // the kept membership test is re-queued by `replaceWith`; without the mark it would wrap
        // its own wrap. the helper form CONSUMES the operand the way `in` did, so a guard rendered
        // for the operand's own chain must stay INSIDE the argument - climbing out of the call
        // answers `undefined` where the source throws, and strands the memo it built
        if (plan.kind === 'fold-after-test') foldedInTests.add(replacement.expressions[0]);
        if (rendered.throwsAtTail) {
          markThrowingExtraction(replacement.type === 'SequenceExpression'
            ? replacement.expressions.at(-1) : replacement);
        }
        path.replaceWith(replacement);
      }

      // the instance rewrite REPLACES the parent call (`arr.at(0)` -> `_atMaybeArray(arr).call(arr, 0)`),
      // so the type it resolved to is gone from the tree the next member above reads: capture it
      // BEFORE the rewrite and hand it back after. the COMBINED render replaces a different path
      // than the one held here, so it takes the type as an argument and stamps its own replacement
      // Discarded call values have no consumer to inherit this stamp.
      function captureInstanceCallType(path) {
        const callerPath = peelParenAndTSSlotPath(path);
        const callParent = callerPath.parentPath;
        const isCallParent = (callParent?.isCallExpression() || callParent?.isOptionalCallExpression())
          && callParent.node.callee === callerPath.node;
        const type = isCallParent && !valueIsDroppedAt(callParent) ? resolveNodeType(callParent) : null;
        return type ? { callParent, type } : null;
      }

      function reattachInstanceCallType(captured) {
        if (captured?.callParent?.node) resolvedType.set(captured.callParent.node, captured.type);
      }

      // stash return type on CallExpression before callee replacement so downstream
      // resolveNodeType can still determine e.g. Promise.all -> Array
      function annotateCallReturnType(path) {
        const callerPath = peelParenAndTSSlotPath(path);
        const callParent = callerPath.parentPath;
        if (!(callParent?.isCallExpression() || callParent?.isOptionalCallExpression())
          || callerPath.parent.callee !== callerPath.node || valueIsDroppedAt(callParent)) return;
        const type = resolveNodeType(callParent);
        if (type) resolvedType.set(callParent.node, type);
      }

      // runtime ctor guard render: the DECISION (static entry, callee-ness, optional-call
      // bail, ctor comparator) is the shared provider plan; this only builds the AST -
      // `(M === _Map ? _Map$groupBy : M.groupBy)`. A raw callee binds `this`, or its call
      // stays in the branch when argument timing needs it. The raw branch is skip-marked:
      // the re-queued traversal must neither re-enter this handler nor substitute the raw static.
      // The raw member is the guard's live fallback - a narrow would corrupt the untaken flow.
      const guardedNarrowRendered = new WeakSet();
      function emitGuardedStaticNarrow(meta, path) {
        const memberNode = path.node;
        if (guardedNarrowRendered.has(memberNode)) return true;
        const plan = planGuardedStaticNarrow({
          memberNode,
          parent: peelParenAndTSSlotPath(path).parentPath?.node,
          meta,
          path,
          resolvePure,
          adapter,
          injectorState: injector,
        });
        if (!plan) return false;
        if (plan.bail) return true;
        if (plan.captureReceiver) plan.recvIdent = generateRef(path.scope, memberNode);
        const hopBase = plan.captureHopBase ? generateRef(path.scope, memberNode) : plan.receiverHop?.object;
        // the receiver hop the guard absorbed is captured PLAIN - its `?.` is answered once, above the
        // whole render, by the short-circuit the plan hoists over that hop's own base
        const captureSource = plan.receiverHop
          ? t.memberExpression(t.cloneNode(hopBase), t.cloneNode(plan.receiverHop.property), plan.receiverHop.computed)
          : plan.captureReceiver && t.cloneNode(plan.captureReceiver, true);
        // an effectful sequence prefix on the receiver runs ONCE, ahead of the test, exactly where
        // the source runs it - so the raw branch reads off the bare identifier instead of re-running
        // the sequence (`(n++, M === _Map ? _Map$groupBy : M.groupBy)`), and so it does off the left
        // of a selection the build decides, its dead right gone with the render. the member's own `?.`
        // stays on that read unless a hoisted guard answers it
        const readProperty = memberNode.computed ? t.cloneNode(memberNode.property) : t.identifier(memberNode.property.name);
        const readNode = !(plan.seqPrefix.length || plan.captureReceiver || plan.decidedSelection) ? memberNode
          : memberNode.optional && !plan.hoisted
            ? t.optionalMemberExpression(t.cloneNode(plan.recvIdent), readProperty, memberNode.computed, true)
            : t.memberExpression(t.cloneNode(plan.recvIdent), readProperty, memberNode.computed);
        // a hoisted chain guard has already proved the receiver, so the raw branch drops the `?.`
        // the source wrote on the hop - the tail above it rides inside the guard's live branch
        const plainRead = plan.hoisted && readNode === memberNode
          ? t.memberExpression(
            t.cloneNode(memberNode.object),
            memberNode.computed ? t.cloneNode(memberNode.property) : t.identifier(memberNode.property.name),
            memberNode.computed,
          )
          : readNode;
        guardedNarrowRendered.add(memberNode);
        // the whole chain is the canon's fold - one branch per candidate ctor, innermost-last.
        // the test reads the USER's binding, so its identifier is skipped like the raw branch's:
        // left live, the identifier visitor swapped it for the ponyfill wherever the binding NAME
        // is a global one (`var Map = Map`), and the test became `_Map === _Map` - constant true
        const callPath = plan.callInBranches ? peelParenAndTSSlotPath(path).parentPath : null;
        function mintTailRef() {
          return generateRef(path.scope, memberNode).name;
        }
        const narrow = estreeToBabel(renderCtorIdentityNarrow(plan, hostSlot(plainRead), {
          call: callPath?.node,
          ctx: { scope: path.scope, path, adapter, injectorState: injector },
          embed: node => hostSlot(t.cloneNode(node)),
          cloneCall: (source, callee, args, optional) => ({
            ...t.cloneNode(source),
            type: 'CallExpression',
            callee,
            arguments: args,
            optional,
          }),
          injectImport: (entry, hintName) => injectPureImport(entry, hintName).name,
          captureReceiver: plan.captureReceiver && !plan.hoistInsideCapture ? hostSlot(captureSource) : null,
          mintTailRef,
          spellRecv: () => {
            const testRecv = t.cloneNode(plan.recvIdent);
            skippedNodes.add(testRecv);
            return hostSlot(testRecv);
          },
        }));
        // the plan's continuation rides inside the live branch and the short-circuit is spelled once
        // above the whole thing; the replaced path climbs with it. the tail steps are REBUILT, never
        // reused - the source spelling carries a `?.` the guard has already answered
        let tailPath = path;
        let hoisted = narrow;
        if (plan.chainTail.length) {
          for (const step of plan.chainTail) {
            let up = tailPath.parentPath;
            while (up?.node && up.node !== step) up = up.parentPath;
            if (up?.node) tailPath = up;
          }
          if (!plan.branchTail) hoisted = estreeToBabel(renderGuardedChainTail(plan.chainTail, hostSlot(narrow), {
            cloneHost,
            cloneCall: (step, built) => callExpression(built, step.arguments.map(argument => hostSlot(t.cloneNode(argument))), {
              optional: step.optional === true,
            }),
            bindTail: !!plan.bindTail,
            mintRef: mintTailRef,
          }));
        }
        // the short-circuit tests the value the source's own `?.` guards: the hop's base where the
        // RECEIVER spelling carries it, the receiver itself otherwise - and where that receiver is a
        // capture, the test rides inside the capture sequence, after the memo it reads
        if (plan.hoisted) {
          const renderGuard = plan.deleteHost && !plan.branchTail ? renderDeleteShortCircuitGuard : renderShortCircuitGuard;
          const probe = plan.captureHopBase
            ? t.assignmentExpression('=', t.cloneNode(hopBase), t.cloneNode(plan.receiverHop.object))
            : t.cloneNode(hopBase ?? plan.recvIdent);
          const absent = renderSealedCallFallback(plan.sealedCall, {
            embed: argument => hostSlot(t.cloneNode(argument)),
            deleted: !!plan.deleteHost,
          });
          hoisted = estreeToBabel(renderGuard(nullFirstGuardTest(hostSlot(probe)), hostSlot(hoisted), absent));
        }
        if (plan.hoistInsideCapture) {
          hoisted = estreeToBabel(renderCapturedReceiver(
            hostSlot(t.cloneNode(plan.recvIdent)),
            hostSlot(captureSource),
            hostSlot(hoisted),
          ));
        }
        const guard = plan.seqPrefix.length
          ? t.sequenceExpression([...plan.seqPrefix.map(expr => t.cloneNode(expr)), hoisted]) : hoisted;
        t.traverseFast(plainRead, n => skippedNodes.add(n));
        // Old generators need explicit grouping when the guard replaces the operand of
        // `expr<T>`. The guard contains no await or yield that regenerator would have to explode.
        if (plan.deleteHost) plan.deleteHost.replaceWith(guard);
        else if (tailPath !== path) tailPath.replaceWith(guard);
        else if (callPath) callPath.replaceWith(guard);
        else if (legacyParens.instantiation && path.parentPath?.node?.type === 'TSInstantiationExpression'
          && instantiationSlotNeedsParens(guard)) path.replaceWith(t.parenthesizedExpression(guard));
        else path.replaceWith(guard);
        return true;
      }

      // the RAW branch of a guarded read is a member this very rule would narrow again on re-entry -
      // built and marked handled in one place, for the sole-prop render and every read of a split
      function markedRawBranch(readPlan, key) {
        const raw = t.memberExpression(t.cloneNode(readPlan.recvIdent), t.identifier(key));
        t.traverseFast(raw, node => skippedNodes.add(node));
        return raw;
      }

      // the residual the shared rename yields, in this leg's declarator - marked handled whole, since
      // the source's own props are gone from it
      function restResidualDeclarator(patternNode, plan) {
        const id = renameSplitPropsToSentinels(patternNode, () => generateUnusedId().name);
        const residual = t.variableDeclarator(id, t.cloneNode(plan.recvIdent));
        t.traverseFast(residual, node => skippedNodes.add(node));
        return residual;
      }

      // the DESTRUCTURED spelling of the same read (`const { groupBy: g } = M`): the guard renders as
      // the declarator's value, which is equivalent down to the throw - on a nullish receiver the raw
      // branch dereferences it exactly as the pattern would. a multi-prop pattern splits as the shared
      // plan admits it, including scalar defaults and proven effect-free computed keys
      function emitGuardedDestructureNarrow(meta, prop) {
        const pattern = prop.parentPath;
        const host = pattern?.parentPath;
        const admitted = planGuardedDestructureNarrow({
          propNode: prop.node,
          patternNode: pattern?.node,
          hostNode: host?.node,
          // the statement question is this leg's own: its parser records parens as `extra`, so the
          // TS-wrapper climb is what reaches the host's real statement
          hostInStatement: !!host?.isAssignmentExpression()
            && !!peelParenAndTSSlotPath(host).parentPath?.isExpressionStatement(),
          meta,
          path: prop,
          resolvePure,
          adapter,
        });
        if (!admitted) return false;
        const { plan, split, restResidual, bindingName, hostKind, nested, capture, captureFirst, keepPatternLive, detach } = admitted;
        if (nested) {
          const declaration = nested.host.parentPath;
          if (capture && destructureEmit.unwrapExportedHost(declaration)) return true;
          if (!captureFirst
            && destructureEmit.renderNestedParamSynth({ prop, meta, fallbackOnBail: !!capture })) return true;
          if (!capture) return false;
          const rendered = renderNestedKeyedPatternCapture(capture, {
            mintRef: () => (hostKind === 'declarator' ? generateLocalRef(prop.scope) : generateRef(prop.scope, prop.node)).name,
            mintUnused: declared => {
              const id = generateUnusedId();
              return (declared ? injector.generateDeclaredRef(prop.scope, prop.node, id) : id).name;
            },
            embed: hostSlot,
            narrow: plan,
            split,
            assignment: hostKind !== 'declarator',
            preserveResult: hostKind === 'assignment-value',
            injectImport: (entry, hintName) => injectPureImport(entry, hintName).name,
          });
          if (rendered.expression) {
            const expression = estreeToBabel(rendered.expression);
            for (const [index, element] of rendered.elements.entries()) {
              if (element.guarded) t.traverseFast(expression.expressions[index + 1], node => skippedNodes.add(node));
            }
            nested.host.replaceWith(expression);
            return true;
          }
          const captured = estreeToBabel(rendered.capture);
          const elements = rendered.elements.filter(element => element.declarator);
          const extracted = elements.map(element => estreeToBabel(element.declarator));
          for (const [index, element] of elements.entries()) {
            if (element.guarded) t.traverseFast(extracted[index], node => skippedNodes.add(node));
          }
          destructureEmit.installCaptureDeclarators(nested.host, [captured, ...extracted]);
          return true;
        }
        // a captured receiver (`const { groupBy } = box.C`) is read once into a ref the guard tests
        const captureSource = plan.captureReceiver && t.cloneNode(plan.captureReceiver, true);
        if (captureSource) plan.recvIdent = generateRef(prop.scope, prop.node);
        const rawBranch = markedRawBranch(plan, meta.key);
        const narrow = !split && estreeToBabel(renderCtorIdentityNarrow(plan, hostSlot(rawBranch), {
          injectImport: (entry, hintName) => injectPureImport(entry, hintName).name,
          spellRecv: () => hostSlot(t.cloneNode(plan.recvIdent)),
          captureReceiver: captureSource && detach !== 'after' ? hostSlot(captureSource) : null,
          mintRef: () => generateRef(prop.scope, prop.node).name,
          embed: node => hostSlot(t.cloneNode(node, true)),
        }));
        const value = plan.seqPrefix.length
          ? t.sequenceExpression([...plan.seqPrefix.map(expr => t.cloneNode(expr)), narrow]) : narrow;
        if (detach) {
          let anchor = hostKind === 'declarator' ? host : destructureEmit.hostStatementPath(host);
          const wrapBodyless = hostKind !== 'declarator' && hostKind !== 'assignment-value'
            && !Array.isArray(anchor.container);
          if (hostKind !== 'assignment-value' && !Array.isArray(anchor.container)
            && !(wrapBodyless && isBodylessStatementSlot(anchor.parentPath?.node, anchor.node))) return false;
          if (captureSource) {
            admitted.registerCapture(injector);
            host.node[hostKind === 'declarator' ? 'init' : 'right'] = detach === 'before' ? t.cloneNode(plan.recvIdent)
              : estreeToBabel(renderCapturedReceiver(
                hostSlot(t.cloneNode(plan.recvIdent)),
                hostSlot(captureSource),
                hostSlot(t.cloneNode(plan.recvIdent)),
              ));
          }
          const bindings = hostKind === 'declarator' ? releaseMovedBindings(host, [bindingName]) : null;
          removePatternSlot(prop);
          if (hostKind === 'assignment-value') {
            host.replaceWith(estreeToBabel(renderDestructureAssignments([{ name: bindingName, value: hostSlot(value) }], {
              residual: hostSlot(t.cloneNode(host.node, true)),
              detach,
              receiver: hostSlot(t.cloneNode(plan.recvIdent)),
            })));
            return true;
          }
          if (wrapBodyless) anchor = destructureEmit.blockWrappedHostStatement(host);
          const placed = hostKind === 'declarator'
            ? t.variableDeclarator(t.identifier(bindingName), value)
            : t.expressionStatement(t.assignmentExpression('=', t.identifier(bindingName), value));
          const inserted = hostKind === 'declarator' && detach === 'before' ? destructureEmit.insertHostDeclarator(host, placed)
            : detach === 'before' ? anchor.insertBefore(placed) : anchor.insertAfter(placed);
          if (bindings) rebindMovedBindings(inserted, host.parentPath.node.kind, bindings);
          return true;
        }
        // a MULTI-prop pattern becomes one read per prop, in source order, each taking its own guard:
        // the plan answered for all of them, so nothing here waits on a later visit
        if (split) {
          const reads = split.map((item, index) => estreeToBabel(renderCtorIdentityNarrow(
            captureSource ? { ...item.plan, recvIdent: plan.recvIdent } : item.plan,
            hostSlot(markedRawBranch(captureSource ? plan : item.plan, item.key)),
            {
              injectImport: (entry, hintName) => injectPureImport(entry, hintName).name,
              spellRecv: () => hostSlot(t.cloneNode(captureSource ? plan.recvIdent : item.plan.recvIdent)),
              captureReceiver: captureSource && index === 0 ? hostSlot(captureSource) : null,
              mintRef: () => generateRef(prop.scope, prop.node).name,
              embed: node => hostSlot(t.cloneNode(node, true)),
            },
          )));
          if (hostKind === 'declarator') {
            const declaration = host.parentPath;
            const at = declaration.node.declarations.indexOf(host.node);
            const bindings = releaseMovedBindings(host, Object.keys(host.getBindingIdentifiers()));
            declaration.node.declarations.splice(
              at,
              1,
              ...split.map((item, index) => t.variableDeclarator(t.identifier(item.name), reads[index])),
              // the REST reads the same receiver BEHIND the reads, with every consumed key renamed
              // to a sentinel so it still gathers exactly what the source left it
              ...restResidual ? [restResidualDeclarator(pattern.node, plan)] : [],
            );
            rebindMovedBindings(declaration, declaration.node.kind, bindings);
            if (split.some(item => item.defaultValue)) declaration.requeue();
          } else {
            host.replaceWith(estreeToBabel(renderDestructureAssignments(
              split.map((item, index) => ({ name: item.name, value: hostSlot(reads[index]) })),
              {
                receiver: hostKind === 'assignment-value' ? hostSlot(t.cloneNode(plan.recvIdent)) : null,
              },
            )));
          }
          return true;
        }
        if (hostKind === 'declarator') {
          const bindings = releaseMovedBindings(host, Object.keys(host.getBindingIdentifiers()));
          host.node.id = keepPatternLive ? prop.node.value : t.identifier(bindingName);
          host.node.init = value;
          rebindMovedBindings(host, host.parentPath.node.kind, bindings);
        } else if (hostKind === 'assignment-statement') {
          host.node.left = keepPatternLive ? prop.node.value : t.identifier(bindingName);
          host.node.right = value;
        } else {
          host.replaceWith(t.sequenceExpression([
            t.assignmentExpression('=', keepPatternLive ? prop.node.value : t.identifier(bindingName), value),
            t.cloneNode(plan.recvIdent),
          ]));
        }
        if (keepPatternLive) {
          // The guard already supplies the constructor's slots. Revisit source expressions
          // in the moved pattern, including defaults, without mirroring its receiver again.
          for (const item of prop.node.value.properties) skippedNodes.add(item);
          host.requeue();
        } else if (plan.destructureDefault) host.requeue();
        return true;
      }

      function replaceRepeatedGlobal(path, name) {
        const node = renderRepeatedGlobalRead(
          { kind: 'global', name },
          path,
          adapter,
          resolvePure,
          (entry, hint) => injectPureImport(entry, hint).name,
          () => generateRef(path.scope, path.node).name,
        );
        if (!node) return false;
        path.replaceWith(estreeToBabel(node));
        return true;
      }

      function usagePureCallback(meta, path) {
        if (shouldSkipPath(path)) return;
        // JSX tag reaches here via ReferencedIdentifier; a JSX slot cannot host a renamed
        // Identifier, and `<_Map/>` would call the polyfill as a React component at runtime

        if (meta.kind === 'in') return handleInExpression(meta, path);

        // walk past TS wrappers to detect `delete obj.at!` / `delete (obj.at as any)`
        if (isDeleteTarget(peelParenAndTSSlotPath(path).parentPath?.node)) return;

        // a pass over our own output must not claim the member again - the shared census
        // family (provider own-output), ahead of EVERY route: the guarded-narrow render's
        // alternate deliberately keeps this very read, and re-claiming nests the guard.
        // BOTH spellings ask the whole family: the other leg's parser calls an optional member a
        // plain one, so asking a single census here answered a different question per LEG about one
        // source - and an optional claim's receiver carries our renders just the same (a stored
        // guard read through `?.`, whose `?.` the first pass deliberately kept)
        if (ownRepeatedGlobalRead(meta, path, ownOutputTests(injector))) return;
        if ((path.isMemberExpression() || path.isOptionalMemberExpression())
          && ownEmittedNavClaim(path.node, path, ownOutputTests(injector), adapter, meta)) return;
        if (path.isObjectProperty() && (ownEmittedPatternClaim(path, ownOutputTests(injector), adapter)
          || sentinelAlreadyProcessed(path, { node: path.node, meta, injector }))) return;

        if (meta.guardedAliasHint && (path.isObjectProperty()
          ? emitGuardedDestructureNarrow(meta, path) : emitGuardedStaticNarrow(meta, path))) return;

        let inheritedStatic = false;
        if (meta.kind === 'property') {
          if (path.isObjectProperty()) {
            if (meta.fromFallback && patternSlotTarget(path.node.value)?.type === 'ObjectPattern'
              && isFunctionParamDestructureParent(path.parentPath) && destructureEmit.captureParameterInstance(path)
              || destructureEmit.tryPatternMirror({ prop: path, meta })
              || destructureEmit.capturePatternForExtraction({ prop: path, meta })) return;
            if (patternClaimIsRealmHop(path, meta, { adapter, resolvePure })) return;
            // Static and iterator claims can destructure the imported/helper value;
            // a fallback must reach its per-branch mirror even without a resolved entry.
            // Other pattern-valued hops leave their claims to the children.
            if (!propBindingIdentifier(path.node.value) && !t.isAssignmentPattern(path.node.value)
              && !spelledWriteSlot(path.node.value) && !meta.fromFallback
              && !patternStaticNeedsExtraction(path, meta, { resolvePure, mode })
              && !isSymbolIteratorPatternClaim(path.node, isSourcedSymbolIteratorMeta(meta) ? SYMBOL_ITERATOR_PURE_RESULT.entry : null)) {
              return;
            }
            // ConditionalExpression / LogicalExpression init - resolver may pick a branch
            // whose key isn't viable as static (Promise.from, WeakMap.groupBy, ...) and bail
            // before reaching handleObjectPropertyResult. dispatch fromFallback up front so
            // per-branch synth-swap fires regardless of which branch the resolver picked
            // ... unless every value the selection can yield IS the realm: it names ONE object, so the
            // prop resolves like a plain proxy receiver and keeps the ordinary route, which is what
            // binds it an ENTRY - this dispatch hands the per-branch swap a meta with none, by design.
            // on the per-branch route such a selection spells ONE arm as a literal and leaves the
            // other reading the realm natively, which is the arm a browser takes
            const realmInit = meta.fromFallback && destructureHostInitNode(path);
            if (meta.fromFallback && !(realmInit && realmSelectionCollapseOperand(
              realmInit,
              { adapter, injectorState: injector, scope: path.scope, path },
            ))) {
              return destructureEmit.handleObjectPropertyResult({
                prop: path,
                meta,
                kind: null,
                entry: null,
                hintName: null,
              });
            }
          } else {
            if (!path.isMemberExpression() && !path.isOptionalMemberExpression()) return;
            // `path.isReferenced()` drops grandparent - pass it explicitly
            // `isForXWriteTarget` marks every same-shape member in a for-of/in BODY (not just the head) as
            // part of the write set. `isMemberWriteHost` adds the immediate write hosts (`=` / update / `delete` /
            // destructuring) AND climbs TS-cast / paren wrappers: a cast-wrapped LHS (`(globalThis.window.Set as
            // any) = fn`) reads as `isReferenced` above (the cast IS a read position), so without it the member
            // whole-swaps to the imported `_Set` const - reassigning a frozen import
            // `isMemberWriteHost` covers update operands too (`(obj.at)++` - the rewrite would
            // be a function call receiver, not writable), climbing the same wrapper set
            if (isForXWriteTarget(path, adapter) || isMemberWriteHost(path)) {
              // The shared patch serves one read before the conditional fallback write.
              const patch = planLogicalSlotPatch(meta, path, {
                tests: ownOutputTests(injector),
                skippedNodes,
                resolvePure,
                ctx: { path, scope: path.scope, adapter, injectorState: injector },
              });
              if (patch) {
                const product = renderLogicalSlotPatch(patch, {
                  injectImport: (entry, hint) => injectPureImport(entry, hint).name,
                  cloneReceiver: node => t.cloneNode(node, true),
                  mintRef: () => generateRef(path.scope, path.node).name,
                  embed: hostSlot,
                });
                path.node.object = estreeToBabel(product.receiver);
                path.node.property = estreeToBabel(product.property);
                patch.hostPath.replaceWith(estreeToBabel(product.expression));
              }
              return;
            }
            // shadow check for `this.X` - polyfill would bypass the user's own member
            // (e.g. `class C extends Array { at() {} foo() { this.at(0) } }`)
            // shared `isThisReceiver` peels parens / TS wrappers / chain so `(this).at(0)`,
            // `(this as any).at(0)`, `this!.at(0)` reach the same shadow detection
            if (isThisReceiver(path.node.object) && isShadowedByClassOwnMember(path, meta.key)) return;
            // Named classes and unshadowed super/static-this share the captured base
            // lookup. Cache the verdict so the instance-fallback bail does not re-walk.
            inheritedStatic = isInheritedStaticLookup(path, meta);
            const inheritedMeta = inheritedStatic ? resolveStaticInheritedMember(path, meta.key) : null;
            // `extends MyPromise` (user-aliased pure import) - map binding to global hint.
            // carry through `meta.sideEffects` from the original resolution: SE from
            // computed-key `super[(fn(), 'X')]()` or SequenceExpression receiver must be
            // preserved through the super-to-static remap, not dropped
            if (inheritedStatic) meta = remapInheritedStaticMeta(injector, meta, inheritedMeta);
            if (inheritedStatic && !meta) return;
            // re-check mutation gate AFTER remap: the pre-remap `meta.object` was null
            // (this-receiver, kind='property' but unresolved); remap fills it with the super
            // class name. without the re-check, `this.from(arr)` inside `class C extends Array`
            // silently bypasses user's `Array.from = ...` monkey-patch
            // this-receiver dispatch cannot route through the substituted constructor object
            // (the patch lives on the namespace, not the prototype chain) - keep the bail
            if (inheritedStatic && isDeoptedStaticRead({ meta, adapter, path })) return;
            // the tag slot may hold a TS wrapper over the member (`(arr.at as any)\`x\`` - the
            // wrapper survives in babel's AST): climb to the tagged-template host; the shared
            // predicate unwraps its tag slot, so the identity subsumes the old `path.key` check
            if (isTaggedTemplateTag(peelParenAndTSSlotPath(path).parentPath?.node, path.node, meta.placement)) return;
            // provenance gate: a string-spelled key (`arr['Symbol.iterator']`) is a plain
            // property read and stays raw
            if (isSourcedSymbolIteratorMeta(meta)) {
              return handleSymbolIterator(path, meta);
            }
          }
        }

        // a SLOT-mutated global name is DEOPTED (see the slot-deopt model in the provider's
        // mutation pre-pass): the file writes the name itself, so its reads stay verbatim on
        // the live binding - save a read running before every write (`isDeoptedGlobalSlotRead`)
        if (isDeoptedGlobalSlotRead(meta, adapter, path)) {
          if (!replaceRepeatedGlobal(path, meta.name)) noteDeoptedGlobal(meta.name);
          return;
        }
        const { result, fallback } = resolvePureOrGlobalFallback(meta, path);
        // inherited-static lookup where the member doesn't exist as static on the super class:
        // `class C extends Array { static foo() { this.at(0) } }` - `at` is instance-only on
        // Array. `fallback` path would rewrite `this.at(0)` to `_Array.at(0)`, but `_Array.at`
        // is undefined (no static). skip fallback + bail; runtime `this.at(...)` throws on the
        // user's side rather than being silently miswired into a dead polyfill call
        inheritedStatic ||= !!meta.inheritedFallbackOwner;
        if (inheritedStatic && !result) return;
        const fallbackPlan = fallback && planStaticFallbackReceiver(path.node, meta, fallback, { scope: path.scope, adapter, path }, {
          resolvePure: m => resolvePure(m, path),
          resolveGlobal: ({ name }) => resolvePure({ kind: 'global', name }, path),
          mintedAliasRef: name => injector?.getBindingInfo?.(name)?.minted === true,
        });
        if (fallbackPlan) {
          if (fallbackPlan.kind === 'retain') {
            // The declined member no longer owns this receiver's independent claim.
            if (fallbackPlan.release) currentUsageVisitors?.[USAGE_VISITORS_RELEASE_HANDLED]?.(fallbackPlan.release);
            return;
          }
          const receiverPath = fallbackPlan.sequence
            ? peelSkippableWrapperPath(path.get('object')).get('expressions').at(-1)
            : meta.placement === 'prototype'
              ? peelSkippableWrapperPath(path.get('object')).get('object') : path.get('object');
          // The receiver proof may erase this member's guard. An optional call
          // above it still guards the raw method, whose value was not replaced.
          if (fallbackPlan.definedReceiverRead) deoptionalizeAstNode(fallbackPlan.definedReceiverRead);
          if (fallbackPlan.kind === 'guard') {
            const { guard, target } = fallbackPlan;
            collapseKeptNavValueNode(guard, path, { observed: true });
            const receiver = renderStaticFallbackReceiver(fallbackPlan, {
              injectImport: (entry, hintName) => injectPureImport(entry, hintName).name,
              cloneHost: source => t.cloneNode(source),
              embed: hostSlot,
            });
            receiverPath.replaceWith(estreeToBabel(receiver));
            normalizeOptionalChain(path, false);
            retypeDeadOptionalLinks(path);
            const test = nullFirstGuardTest(navGuardTestNode(guard, path, null, { detached: true }), { embed: hostSlot });
            const deleteHost = deleteOverOpenContinuation(target.node, target.parentPath);
            const guarded = estreeToBabel(deleteHost
              ? renderDeleteShortCircuitGuard(test, hostSlot(deleteHost.node.argument))
              : renderShortCircuitGuard(test, hostSlot(target.node)));
            (deleteHost ?? target).replaceWith(withSideEffects(guarded, fallbackPlan.prefix));
            return;
          }
          if (fallbackPlan.hadChainAssign) collapseKeptNavValueNode(receiverPath.node, path, { immediate: true });
          receiverPath.replaceWith(estreeToBabel(renderStaticFallbackReceiver(fallbackPlan, {
            injectImport: (entry, hintName) => injectPureImport(entry, hintName).name,
            cloneHost: node => t.cloneWithoutRetiring(node),
            embed: hostSlot,
          })));
          normalizeOptionalChain(path, false);
          if (fallbackPlan.hadChainAssign) retypeDeadOptionalLinks(path);
          return;
        }
        if (!result) {
          // [Symbol.iterator] in destructuring: resolve returns null, use getIteratorMethod.
          // gated on symbol provenance - a string-spelled key stays a plain property read
          if (path.isObjectProperty() && isSourcedSymbolIteratorMeta(meta)) {
            destructureEmit.handleObjectPropertyResult({ prop: path, meta, ...SYMBOL_ITERATOR_PURE_RESULT });
          }
          // an ALIAS-rooted proxy-hop chain whose leaf is NON-polyfilled (`const g = globalThis; new
          // g.self.Array(3)` / `g['self'].Array.isArray(...)`) has no leaf usage and no `kind:'global'`
          // trigger on the alias root - and a NAME-rooted chain THROUGH a kept store the same way
          // (`(v = globalThis.window?.self)?.window.X` - the name's own trigger renders the store,
          // never the hops above it): the redundant hop survives, reading an undefined hop off the
          // alias off-engine (ie:11 / Node). `isAliasProxyHopChain` is the provider detection;
          // peel to the root path and collapse (which self-gates on the hop and the store again)
          const aliasCtx = path.scope ? { scope: path.scope, adapter, path } : null;
          // the CALL-rooted twin of the alias arm below: a proxy nav rooted in an inline-resolvable
          // call whose leaf polyfills nothing (`(() => globalThis)().window.self.userSlot`) has no
          // claim to drive any channel here, so the hops rode raw - a native `self` read where the
          // ponyfill is the point, and the unplugin leg collapsed the same source through its own
          // suppressed-hop callback (its visitor reaches the hops this leg's subtree-skip hides)
          if (collapseClaimlessCallRootedNav(path, meta)) return;
          // a WRITE host consumes the nav without claiming it, so no claim channel leads a render
          // here - and the receiver's own probe still owes the guard that every READING consumer of
          // the same nav gets, on both emitters (`(eff(), null == _globalThis.window ? void 0 :
          // _self).Array.prototype.at = 1`). the write target itself is untouched
          if (renderWriteHostProbeGuard(path)) return;
          if (synthSwap && isAliasProxyHopChain(path.node, aliasCtx)) {
            let rootPath = path;
            while (rootPath.isMemberExpression() || rootPath.isOptionalMemberExpression()) rootPath = rootPath.get('object');
            // a hop a nav-collapse render already emitted keeps the shape the plan chose - re-run
            // here it would collapse against a receiver the plan never picked
            if (isRenderedPlanTail(rootPath.parentPath?.node)) return;
            // the hop collapse refuses a short-circuitable nav (the probe canon) - render the
            // kept-nav plan in place there, or a raw polyfillable hop key strands off a
            // defined receiver (`window['self']` - the web.self class miss)
            // ... but never where the value flows into a DESTRUCTURING pattern: that read is the
            // claim channel's, and it memoizes the probe (`null == (_ref = ga.window) ? void 0 :
            // _at(_ref.Array.prototype)`) exactly as it does for a BARE root and for a plain read
            // off this same alias. collapsing here preempted it and spelled the alias branch's fold
            // instead - one receiver, two spellings, chosen by which channel got there first
            if (!synthSwap.collapseProxyHopRoot(rootPath, aliasCtx, { keptSeqHopFold: true })
              && !destructuredValueAbove(path)) collapseShortCircuitNavInPlace(memberChainEndPath({ path, unwrap: unwrapRuntimeExpr }));
          }
          return;
        }

        const { entry, kind, hintName } = result;

        // a proxy-global root (`globalThis`) navigating a NON-pure leaf through redundant proxy hops
        // (`globalThis.self.Array`) must collapse the hops, else the bare identifier swap leaves
        // `_globalThis.self.Array` reading an undefined `.self` off the global off-engine (ie:11 / Node).
        // a pure-ctor leaf is whole-swapped by the synth-swap path; a bare root collapses to nothing.
        // a memo-rebuilt nav into a MUTATED landing (`_ref.self.self.Set`, ctor slot patched) roots
        // at a plugin ref that never gets its own global meta, so the root-anchored collapse has no
        // identifier site to fire from - drive it from the ref; the natural member swap would
        // otherwise respell the guarded read off the always-defined ponyfill instead of dropping
        // the hops onto the guarded ref. non-mutated ref-rooted navs keep their natural handling
        // (receiver-independent ctor substitution and the leaf ponyfill swap)
        if (kind === 'global' && !path.isObjectProperty()) {
          // the walk to the ROOT steps through what stands BETWEEN two hops - a TS cast, a paren
          // node, a sequence tail - by the shared root walk's own peel (`receiverSequenceTailKeys`
          // replays `peelReceiverSequenceTail`). stopped at the first wrapper, the `delete` fold
          // below took a mid-run member for the root and landed the hop's own ponyfill where the
          // paren twin lands the root binding (`delete (f().window as any).self.k` -> `_self.k`).
          // what wraps the root itself stays on the path, for the carrier reads below
          let chainRootPath = path;
          while (chainRootPath.isMemberExpression() || chainRootPath.isOptionalMemberExpression()) {
            const objectPath = chainRootPath.get('object');
            const keys = receiverSequenceTailKeys(objectPath.node);
            const core = keys.length ? objectPath.get(keys.join('.')) : objectPath;
            chainRootPath = core.isMemberExpression() || core.isOptionalMemberExpression() ? core : objectPath;
          }
          // a hop a nav-collapse render already emitted keeps the shape the plan chose. asked at
          // the CHAIN ROOT, the node whose object is the render - the same anchor the sibling arm
          // above uses. asking it at `path` instead would miss a single-hop render, whose object
          // already IS the emitted leaf
          if (isRenderedPlanTail(chainRootPath.parentPath?.node)) return;
          const drivePath = chainRootPath.isIdentifier() && injector?.getMemoWrite?.(chainRootPath.node.name)
            && mutatedStaticLandingVerdict({ path, scope: path.scope, adapter, mutatedSet: mutatedStatics }) === 'yes'
            ? chainRootPath : path;
          if (synthSwap?.collapseProxyHopRoot(
            drivePath,
            path.scope ? { scope: path.scope, adapter, path } : null,
            { keptSeqHopFold: true },
          )) return;
          const chainRootCore = unwrapRuntimeExpr(chainRootPath.node);
          // the call-rooted twin of the hop-collapse drive: a claim on a proxy HOP whose chain
          // roots in an inline-resolvable call has no root-identifier visit to fold from, so the
          // claimless channel owns the run - fired at the chain END, and only where navigation
          // CONTINUES above this claim (`f().self.customUserSlot` with the slot mutated folds
          // onto the root ponyfill, the identifier twin's bytes; a terminal PROBE keeps its slot
          // over the deepest ponyfill the run hands it, the claim canon)
          if (chainRootCore?.type === 'CallExpression' && memberProxyHopName(path.node)) {
            // anchored at the member ABOVE the last consecutive proxy hop, not the chain top:
            // an ordinary mid-chain key (`...self.callRootBox.list` - the mutated slot) ends
            // the all-proxy run the channel folds, and everything above it reads off the base
            let callChainEnd = path;
            for (let up = callChainEnd.parentPath;
              (up?.isMemberExpression?.() || up?.isOptionalMemberExpression?.())
              && unwrapRuntimeExpr(up.node.object) === callChainEnd.node
              && memberProxyHopName(callChainEnd.node);
              up = callChainEnd.parentPath) callChainEnd = up;
            if (callChainEnd !== path && collapseClaimlessCallRootedNav(callChainEnd, meta)) return;
          }
          // the hop collapse refused a short-circuitable nav (the probe canon): render the
          // kept-nav plan in place at the chain END, or a raw polyfillable hop key strands
          // off a defined receiver (`window['self']` - the web.self class miss)
          // the same chain walk the kept-nav verdict uses; `unwrap` steps the TS wrappers between
          // hops (a BARE wrapper `nav!.X` erases and the short-circuit survives, a PARENTHESIZED
          // layer seals - the member above parses PLAIN, so the render keeps the source's throw
          // semantics by node type)
          // ... and THROUGH a sequence the run stands in: the sequence hands its last operand on, so
          // the member reading it is this run's consumer and the render belongs there. anchored at
          // the sequence instead, this channel lands the run's bare ROOT and leaves the probe hop
          // raw off it (`(eff(), _globalThis.window?.self).Array` - a native `self` read in exactly
          // the realms the ponyfill answers for), where the other leg lowers the guard
          const chainEnd = memberChainEndPath({ path, unwrap: unwrapRuntimeExpr, throughSequenceTail: true });
          if (chainEnd !== path && !synthSwap?.ownsReceiver(chainEnd.node)
            && collapseShortCircuitNavInPlace(chainEnd)) return;
        }

        if (path.isObjectProperty()) {
          destructureEmit.handleObjectPropertyResult({ prop: path, meta, kind, entry, hintName });
        } else {
          const ctor = meta.selectedWriter?.constructorPure;
          const id = kind === 'instance' ? instanceLookup(entry, hintName, path, meta.key, meta.prototypeWriter)
            : inheritedStatic ? injectPureImport(ctor?.entry ?? entry, ctor?.hintName ?? hintName) : null;
          if (kind === 'static' && id) inheritConsumedMemberComments(id, path.node);
          // a WRITE host is never a read: the member is being assigned, updated or DELETED, so swapping
          // it changes what the statement acts on - `delete X.flat.name` became `delete _nameMaybeFunction(...)`,
          // whose operand is a CALL, so the delete stopped deleting anything at all. the property-meta
          // branch has carried this bail from the start; the instance one never did
          // the member that IS the delete OPERAND is never read - swapping it changed what the statement
          // acts on (`delete X.flat.name` became `delete _nameMaybeFunction(...)`, whose operand is a
          // CALL, so the delete stopped deleting anything). only the target: the members BELOW it are
          // read on the way there and keep their claims (`flat` above still swaps)
          if (kind === 'instance' && (isForXWriteTarget(path, adapter) || isMemberWriteHost(path)
            || isDeleteOperand(path))) return;
          if (kind === 'instance') {
            // a SE-wrapped proxy-global RECEIVER (`(c++, globalThis.self).Array.prototype.flat`) is skipped by
            // the natural visitors: the provider marks the wrapped root handled (expecting a collapse), but the
            // bare-receiver collapse runs in the secondary Identifier visit, which the handled-mark suppresses.
            // collapse the receiver's proxy hops explicitly - climb to its proxy root (a SequenceExpression keeps
            // its consuming member directly above, so the shared collapse needs no sequence-walk) and route
            // through the same `collapseProxyHopRoot` the alias-hop-chain branch uses. without this the emit reads
            // off a raw `(c++, globalThis.self).Array.prototype` whose `.self` is undefined off-engine (ie:11)
            if (synthSwap && path.scope) {
              // peel transparent wrappers (parens / TS cast / non-null) while climbing so a TS-wrapped receiver
              // (`((c++, globalThis.self).Array.prototype as any).flat`) reaches its proxy root and collapses
              // its hops like the unwrapped form, instead of leaving `_globalThis.self` (undefined off-engine,
              // diverging from unplugin which drops it)
              let recvRoot = peelSkippableWrapperPath(path.get('object'));
              while (recvRoot.isMemberExpression() || recvRoot.isOptionalMemberExpression()) {
                recvRoot = peelSkippableWrapperPath(recvRoot.get('object'));
              }
              // ... and where the hop collapse refuses the nav (a live `?.` over the probe), the
              // guard render owns it: the dispatch memoizes this receiver, and a raw hop frozen in
              // that memo is the very read the ponyfill exists for
              // ... and where a SEQUENCE stands around that nav the hop drive cannot reach it at
              // all (its climb walks members): the guard render lands in the sequence's own tail,
              // and a raw hop frozen in this dispatch's memo is the read the ponyfill exists for
              if (!synthSwap.collapseProxyHopRoot(recvRoot, {
                scope: path.scope,
                adapter,
                path,
                // the hop key is named by the same claim-safe resolver detection uses: without it a
                // hop spelled by a TS enum member stays a RAW realm read here while every other
                // spelling of that key collapses, and a stripped realm has no such slot to read
                resolveStaticKey: (node, scope, keyPath) => resolveClaimableComputedKeyName(node, scope, keyPath),
              })
                // Ordinary sequences belong to the dispatch's receiver preparation.
                // Only a read through a seal inside the sequence must settle before capture.
                && recvRoot.isSequenceExpression()
                && chainReadsThroughSeal(recvRoot.node, m => resolvePure(m, path), { scope: path.scope, adapter, path })) {
                collapseShortCircuitNavInPlace(memberChainEndPath({ path, unwrap: unwrapRuntimeExpr }));
              }
            }
            const innerChain = findInnerPolyChain(path);
            if (innerChain) {
              const { innerEntry, innerHintName, innerCalleePath, innerKey } = innerChain;
              const innerId = instanceLookup(innerEntry, innerHintName, innerCalleePath, innerKey);
              markCombinedChainConsumed(innerChain);
              // pass `meta.sideEffects` through: outer-key computed SE (e.g.
              // `(arr?.at?.(0))[(fn(), 'map')](x => x)`) was captured by detect-usage but
              // dropped when the inner-chain rewrite replaced the parent expression with a
              // conditional. SequenceExpression wrap preserves the SE in source order
              replaceInstanceChainCombined(path, id, {
                ...innerChain,
                innerId,
                sideEffects: meta.sideEffects,
                outerReturnType: captureInstanceCallType(path)?.type,
                skipOptional: skipPolyfillableOptional,
              });
              return;
            }
            // capture pre-mutation Type object for the parent CallExpression and re-attach
            // post-replacement. parallel to static branch's `annotateCallReturnType` but
            // post-replace - instance rewrite REPLACES the parent CallExpression entirely
            // (`arr.concat(x)` -> `_concatMaybeArray(arr).call(arr, x)`), losing any pre-set
            // annotation; static rewrite only swaps the callee identifier so the parent
            // node persists. without this type-cache downstream `arr2.at(-1)` (where `arr2 =
            // arr.concat(x)`) falls back to generic `_at` because the rewritten init shape
            // (`_concatMaybeArray(arr).call(arr, x)`) isn't recognized by `resolveNodeType`.
            const captured = captureInstanceCallType(path);
            replaceInstanceLike({
              path,
              id,
              skipOptional: skipPolyfillableOptional,
              sideEffects: meta.sideEffects,
              receiverEffectCount: meta.receiverEffectCount,
            });
            reattachInstanceCallType(captured);
          } else if (inheritedStatic) {
            // Bind inherited calls to their subclass; extracted reads stay unbound.
            replaceInheritedStatic(path, id, meta);
          } else {
            const wasOptional = path.node.optional;
            const proxyHopClaim = kind === 'global' && POSSIBLE_GLOBAL_OBJECTS.has(hintName)
              && isMemberAccessNode(path.node);
            const replacePath = proxyHopClaim ? proxyHopSwapSlotPath(path) : peelParenAndTSSlotPath(path);
            for (const product of resolvedStaticClaimRoutes({
              kind,
              hintName,
              entry,
              meta,
              aliasCtx: { scope: path.scope, adapter, path },
              resolvePure: m => resolvePure(m, path),
              deletion: () => canCollapseDeletedNavigation({
                hosted: deleteHostAboveChain(path, path.node, unwrapRuntimeExpr),
                mutationPath: path,
                guardNode: path.scope ? memberChainEndPath({ path, unwrap: unwrapRuntimeExpr }).node : null,
                aliasCtx: { scope: path.scope, adapter, path },
                resolvePure: m => resolvePure(m, path),
              }),
            })) {
              if (product.kind === 'written-store') {
                if (product.effects) replacePath.replaceWith(renderResolvedStaticClaimNode(product));
                else synthSwap.refreshKeptStore(path, product.store);
                return;
              }
              if (product.kind === 'guard') {
                if (!product.object) continue;
                annotateCallReturnType(path);
                const guardedId = injectPureImport(entry, hintName);
                if (kind === 'static') inheritConsumedMemberComments(guardedId, path.node);
                if (emitGuardedClaim({
                  path,
                  replacePath,
                  id: guardedId,
                  guardObject: product.object,
                  sideEffects: meta.sideEffects,
                  receiverEffectCount: meta.receiverEffectCount,
                  proxyRootClaim: product.proxyRoot,
                  probe: product.probe,
                  substituteGlobal(name) {
                    const resolved = resolvePure({ kind: 'global', name }, path);
                    return resolved ? injectPureImport(resolved.entry, resolved.hintName) : null;
                  },
                })) return;
                continue;
              }
              if (product.kind === 'collapse') {
                annotateCallReturnType(path);
                replacePath.replaceWith(t.cloneNode(product.node));
                return;
              }
              if (product.kind === 'settle') {
                collapseKeptNavValueNode(product.receiver, path, { immediate: true });
                continue;
              }
              annotateCallReturnType(path);
              const replacement = renderResolvedStaticClaimNode(product);
              if (kind === 'static') inheritConsumedMemberComments(
                replacement.expressions?.at(-1) ?? replacement,
                path.node,
                false,
                replacement.expressions ? replacement : null,
              );
              replacePath.replaceWith(replacement);
              if (product.live) return;
              if (product.foldAbove) {
                const fold = unbackedRealmHopFoldAbove(
                  replacePath,
                  replacePath.node,
                  { adapter, resolvePure: m => resolvePure(m, path) },
                  { deleted: product.deletedRun },
                );
                if (fold) fold.path.replaceWith(fold.effects.length
                  ? t.sequenceExpression([...fold.effects.map(effect => t.cloneNode(effect)), t.cloneNode(fold.node)])
                  : t.cloneNode(fold.node));
              }
              normalizeOptionalChain(replacePath, !wasOptional);
              if (wasOptional) deoptionalizeDanglingOptionalParent(replacePath);
              return;
            }
          }
        }
      }

      function entryGlobalCallback({ source, entry, local }, path) {
        // synthesized-by-sibling imports lack `loc`; skip to avoid double-processing an
        // entry another plugin pre-injected (same user-facing entry -> duplicate module
        // side-effects). surface the skip through debug so users understand why an entry
        // in the output didn't expand into individual modules
        if (!path.node.loc) {
          debugOutput?.warn(`skipped location-less entry import "${ source }" (likely sibling-plugin synthesized)`);
          return;
        }
        // sibling plugin may have detached the path between detect-entries scanning the
        // body and our callback firing (rare race: another entry-detector running ahead
        // and removing siblings invalidates path indices). `path.remove()` on a stale
        // path throws "We can't replace this node, we've already been removed". the
        // orphan guard mirrors `shouldSkipPath`'s `isOrphaned` check used by the
        // usage-* visitors, applied here so entry-global has equivalent staleness handling
        if (isOrphaned(path)) return;
        // the entry-global pass hands us every specifier-less import; mark only actual
        // core-js entries so `import 'lodash'` doesn't mask "entry not found"
        debugOutput?.markEntryFound();
        if (local) {
          const modules = getModulesForEntry(entry);
          injector.recordLocalEntry(modules);
          const loads = renderLocalEntry(path.node, modules, injector.pkg, injector.absoluteImports);
          if (loads.length) {
            const prefix = localEntryPrefix(path.node, { adapter, scope: path.scope, path });
            path.replaceWithMultiple([...prefix.map(value => t.expressionStatement(value)), ...loads.map(node => estreeToBabel(node))]);
            return;
          }
        } else entryModulesInjected += injectModulesForEntry(entry);
        // DEFER the remove / `0;`-promotion decision to the pass-2 batch (below): the directive-
        // promotion view must be the file's TOTAL injected count, not the incremental subset visible
        // when THIS entry is processed left-to-right. module injection only REGISTERS (the body is
        // unchanged until `flush()`), so this path stays valid for pass 2
        entryDirectiveCandidates.push(path);
      }

      // entry-global pass 2: partition every collected entry into remove / `0;`-promotion through the
      // shared batch resolver, fed the TOTAL injected-module count, as in unplugin.
      // `body.indexOf` reads the live (pre-flush) order; module imports flush after
      function applyEntryDirectivePromotions(programPath) {
        if (!entryDirectiveCandidates.length) return;
        const { body } = programPath.node;
        const nodeToPath = new Map();
        const candidateIndices = [];
        for (const path of entryDirectiveCandidates) {
          const idx = body.indexOf(path.node);
          if (idx === -1) continue;
          nodeToPath.set(path.node, path);
          candidateIndices.push(idx);
        }
        candidateIndices.sort((a, b) => a - b);
        const { toRemove, toReplaceWithNoop } = resolveBatchDirectivePromotionPolicy({
          body,
          candidateIndices,
          injectedImportsBreakPrologue: entryModulesInjected > 0,
        });
        const replaceSet = new Set(toReplaceWithNoop);
        for (const node of [...toRemove, ...toReplaceWithNoop]) {
          const path = nodeToPath.get(node);
          if (!path) continue;
          // indirect-require SE prefix preservation takes precedence: `(spy(), require)('core-js/...')`
          // passes detection via the SequenceExpression tail peel, but raw removal drops `spy()`. the
          // emitted prefix statements already break the prologue, so no `0;` placeholder is needed; a
          // side-effect-free prefix (`(0, require)(...)`) yields none and drops as expected
          const sePrefix = localEntryPrefix(node, { scope: path.scope, adapter, path });
          if (sePrefix.length) {
            path.replaceWithMultiple(sePrefix.map(e => t.expressionStatement(e)));
          } else if (replaceSet.has(node)) {
            path.replaceWith(t.expressionStatement(t.numericLiteral(0)));
          } else {
            // Babel transfers comments to siblings on removal. The last entry has no
            // sibling yet: imports flush later, so the program must retain its comments.
            if (body.length === 1) t.inheritsComments(programPath.node, node);
            path.remove();
          }
        }
      }

      const isPure = method === 'usage-pure';
      function usageCallback(meta, path) {
        const global = meta.kind === 'global' ? meta.name : meta.object;
        if (isKnownGlobalName(global)) {
          // A sibling can keep the member node while changing its key or removing a shadow.
          // Record the static only when the original usage actually resolved to this global.
          const use = hasSiblingPlugins && path.node.object?.name === global ? `${ global }.${ memberKeyName(path.node) }` : global;
          if (lateEscapeProgram && sourceGlobalUses.get(path.node) !== use) refreshLateCtorEscapes();
          else if (!lateEscapeProgram) sourceGlobalUses.set(path.node, use);
        }
        return isPure ? injector.dispatchPureUsage(meta, path, usagePureCallback) : usageGlobalCallback(meta, path);
      }
      const commonVisitorOptions = {
        adapter,
        parameterCallSites: typeResolvers.parameterCallSites,
        onUsage: usageCallback,
        method,
        isEntryAvailable: isEntryNeeded,
        toHint,
        resolvedType,
        resolvePure,
        // the part of a selection the build never evaluates is no usage: it is skipped - and seeded
        // skipped for the post-sweep, which re-dispatches referenced globals on its own - and a fold
        // the core asks for waits for the claims: folding HERE would reshape a receiver a claim still
        // pairs (an IIFE argument, a destructure init)
        onDeadBranch(path, dead) {
          if (dead.skip) {
            t.traverseFast(path.node[dead.skip], node => skippedNodes.add(node));
            path.skipKey(dead.skip);
          }
          if (dead.fold !== null) deadSelections.set(nodePositionKey(path.node) ?? path.node, dead);
        },
        onDiscardedClaim() {
          discardedClaims = true;
        },
        // detection names a computed member key through the TYPE layer's resolver rather than a
        // copy of its enum fold - one name, one resolver
        resolveStaticKey: (node, scope, path) => resolveClaimableComputedKeyName(node, scope, path),
        withDestructureQuestion(propNode, scope, run) {
          if (pendingDestructureQuestion === false) return run();
          const previous = pendingDestructureQuestion;
          pendingDestructureQuestion = {
            prop: propNode,
            scope,
            generation: currentBindingLookupGeneration(),
          };
          try {
            return run();
          } finally {
            pendingDestructureQuestion = previous;
          }
        },
      };
      // hops the detector suppressed while the meta KEEPS its receiver path: they survive into the
      // output, so this emitter still renders them (the marking only guards the unplugin emitter)
      const keptProxyHops = new WeakSet();
      // the kept-nav hooks render AHEAD of the claim channel - they fire from the detector's own
      // suppression points, so the inert test every claim runs never reaches them and the file's
      // opt-out has to be asked here. without it `core-js-disable-next-line` over a STORED nav was
      // honoured by the other emitter and ignored by this one
      function keptNavHookOptedOut(path) {
        return isDisabled(path.node);
      }
      const usageVisitors = method !== 'entry-global' ? createUsageVisitors({
        ...commonVisitorOptions,
        keptProxyHops: isPure ? keptProxyHops : undefined,
        // 'plan': the deferred flush owns the render; an ASSIGNMENT (the stored canon): the
        // value collapses IN PLACE right now - the guard channel is live but no claim fired,
        // and nothing else would spell the kept value (`(k = ((globalThis.window.self)))?.X`
        // renders `k = null == _globalThis.window ? void 0 : _self` like its claimed twin)
        suppressKeptNavHop: isPure ? path => {
          if (keptNavHookOptedOut(path)) return false;
          const owned = keptNavHopClaimSuppressed(path);
          if (!owned) return false;
          if (owned === 'plan' || owned === 'guard-test') return true;
          return collapseKeptNavValueNode(owned, path, { immediate: true });
        } : undefined,
        // the same stored canon from the nav's proxy-global ROOT (the identifier visit is the
        // one place the member subtree-skip cannot hide): the funnel plans the kept value and
        // reports whether it rendered - every other shape falls through to the normal claim
        // EVERY store on the value spine, not only the innermost: a nav can be kept twice
        // (`ntm = (ntw = globalThis).window?.self`), and the inner write - whose value is the bare
        // root - carries no navigation for the plan to render, so stopping there left the outer
        // store's hops raw
        findKeptNavRoot: isPure ? storedUserAssignmentOf : undefined,
        suppressKeptNavRoot: isPure ? (path, firstStore) => {
          if (keptNavHookOptedOut(path)) return false;
          const seen = new Set();
          let rendered = false;
          let stored = firstStore;
          for (let at = path; stored && !seen.has(stored);) {
            seen.add(stored);
            rendered = !!collapseKeptNavValueNode(stored, path, { immediate: true }) || rendered;
            while (at?.node && at.node !== stored) at = at.parentPath;
            at = at?.parentPath;
            stored = storedUserAssignmentOf(at);
          }
          return rendered;
        } : undefined,
        onSuppressedProxyHop: isPure ? path => {
          if (keptNavHookOptedOut(path)) return;
          // the node ITSELF as well as its parent: a render whose alternate ends in a tail hop
          // (`_self.window` under the guard) is re-entered ON that hop, and the drive then folded
          // a hop the plan deliberately kept - our own output, re-collapsed one step further than
          // the other leg ever spells it
          if (isRenderedPlanTail(path.node) || isRenderedPlanTail(path.parentPath?.node)) return;
          // the chain walk and the two verdicts it carries - the nav must be CONSUMED by a step
          // above it, and a POLYFILLED dispatch there owns the receiver itself (it memoized and
          // rebuilt the call, so a render over its callee would strip the invocation's receiver) -
          // are the SAME questions the unplugin emitter asks, so the walk is shared. only the key
          // reader and the polyfill lookup stay dialect-local
          const chainEnd = keptNavChainEndPath({
            path,
            keyOf: memberKeyName,
            resolvesProperty: (key, endPath) => !!resolvePure({ kind: 'property', key }, endPath),
          });
          // the live probe inside a pending synth still needs its own global substitution,
          // but this drive must leave the registered receiver attached for the synth's drain.
          if (!chainEnd || synthSwap?.ownsReceiver(chainEnd.node)) return;
          // a QUEUED kept-nav plan owns the assignment's whole emission - a fold or render
          // firing inside its span detaches the nodes the deferred flush renders from; the
          // stored canon (an owning ASSIGNMENT comes back) renders the kept value in place
          const owned = keptNavHopClaimSuppressed(path);
          if (owned === 'plan') return;
          if (owned) {
            collapseKeptNavValueNode(owned, path, { immediate: true });
            return;
          }
          // same precedence the meta-driven arm keeps: the hop COLLAPSE owns every chain it can
          // take, and only the navs it refuses - the short-circuiting probe - earn the render
          const hopCtx = path.scope ? { scope: path.scope, adapter, path } : null;
          if (synthSwap?.collapseProxyHopRoot(path, hopCtx)) return;
          collapseShortCircuitNavInPlace(chainEnd);
        } : undefined,
        suppressProxyGlobals: isPure,
        walkAnnotations: !isPure,
        // gates proxy-global receiver suppression on the member resolving to a real pure
        // replacement (usage-pure only - usage-global never suppresses proxy receivers)
        resolveMeta: isPure ? resolvePure : undefined,
      }) : null;
      currentUsageVisitors = usageVisitors;
      // usage-pure already has walkAnnotations=false, matching the helper-pass config;
      // usage-global diverges (annotations needed for usage, not helpers) and needs its own
      const helperVisitors = isPure ? usageVisitors
        : method !== 'entry-global' ? createUsageVisitors({
          ...commonVisitorOptions,
          suppressProxyGlobals: false,
          walkAnnotations: false,
        }) : null;

      // Babel expands and removes visitor aliases on the first helper traversal.
      const lateMemberHandler = helperVisitors?.['MemberExpression|OptionalMemberExpression'];

      // --- init: per-file state reset ---

      function foldGeneratorSyntax(path) {
        // A sibling can introduce type syntax after the source census. Older generators
        // also compensate plain JS optional chains, even in a file with no TypeScript.
        return (fileCensus?.hasTypeScript !== false || path.hub.file.opts.plugins.length > 1
          || path.hub.file.opts.presets?.length || legacyParens.tag || legacyParens.newCallee || legacyParens.wrappedChain)
          && foldInstantiationsPass(path, legacyParens, traverse.cheap, adapter.parameterPropertyVisitors);
      }

      function initFile(path, file) {
        const isInternalCoreJS = !!path.hub.file.opts.filename && isCoreJSFile(path.hub.file.opts.filename, packages);
        const { comments } = path.hub.file.ast;
        // babel lifts directives into Program.directives, so body[0] is already post-prologue.
        // `directives === true` signals `disable-file` - collapse both skip sources into one write.
        // body[0] may be a sibling-plugin-synthesized node WITHOUT `.start` (helper class
        // declaration, generator helper, etc.); using its undefined start would trip
        // `parseDisableDirectives`'s "no firstStmtStart -> file-wide disable" branch on any
        // top-of-file directive comment, producing a false-positive whole-file skip. scan
        // for the first body node that carries a real `.start` so the boundary check stays
        // anchored at user code
        const firstStmtStart = path.node.body.find(n => n?.start !== undefined)?.start;
        const directives = isInternalCoreJS ? null : parseDisableDirectives({
          comments,
          offsetToLine: undefined,
          firstStmtStart,
          ast: path.node,
        });
        const fileDisabled = directives === true;
        skipFile = isInternalCoreJS || fileDisabled || isDeclarationFile(path.hub.file.opts.filename);
        disabledLines = fileDisabled ? null : directives;
        // Directives precede every census: a retained read on an opted-out subtree is never served.
        // Ask the format owner with the filename and the goal babel actually parsed with. Only
        // a declared SCRIPT speaks there: `module` is babel's default, not a statement about the file.
        // The verdict is not written back onto `path.node.sourceType`: the tree is a foreign
        // pipeline's, and the module transforms reading it after us key on that field
        const formatOptions = {
          id: path.hub.file.opts.filename,
          program: path.node,
          declaredSourceType: path.node.sourceType,
          // A preceding Babel preset may already have lowered this .mjs tree to CommonJS.
          // Its explicit host format outranks the original filename, just as in a bundler.
          moduleType: path.node.sourceType === 'script'
            && path.hub.file.get('@babel/plugin-transform-modules-*') === 'commonjs' ? 'javascript/dynamic' : null,
          importStyleOption,
          // only this method removes an ESM statement, and only the entry shape it recognises; a
          // statement the author opted out of is not removed either, so it still holds the spelling
          consumesESM: method === 'entry-global'
            ? node => isConsumedEntryImport(node, getCoreJSEntry, isDisabled)
            : null,
        };
        // ONE raw walk collects format, name reservation and shape facts. The format reducer
        // publishes FIRST, after collection: subsequent results and scoped walks consult the
        // strictness model, which memoises its answer per node. Computed on the
        // PRISTINE tree: every consumer either reads it at this same point, or (ctor-alias
        // gate, after the minifier split) is invariant to the split - the split only
        // re-parents existing expression nodes into their own statements. Entry-global collects
        // format and minifier-sequence facts; the remaining reducers belong to the usage lanes
        let hasTypeScript = false;
        function publishFormat(moduleFormat) {
          format = resolveModuleFormat({ ...formatOptions, moduleFormat });
        }
        const singlePluginPass = file.opts.plugins.length <= 1 && !file.opts.presets?.length;
        if (!singlePluginPass || !methodReadsUsageCensus(method)) clearProgramBindingFacts(path.node, true);
        const plainEntry = method === 'entry-global' && collectPlainEntryCensus(path.node, publishFormat);
        fileCensus = plainEntry || collectFileCensus(path.node, [
          {
            visit(node) { hasTypeScript ||= node.type.startsWith('TS'); },
            result() { return { hasTypeScript }; },
          },
          moduleFormatReducer(publishFormat),
          minifierSequenceReducer(),
          ...methodReadsUsageCensus(method) ? [
            memberKeyNamesReducer(),
            ctorAliasShapesReducer(),
            mutationShapesReducer(packages, isPure),
            escapedCtorReferencesReducer({
              packages,
              isOptedOut: disabledLines?.size ? isDisabled : null,
              preserveRealmReads: isPure,
              // Babel ASTs can be mutated and re-transformed (`cloneInputAst: false`), so keep
              // the regular binding-write scan instead of skipping it from first-pass facts.
              publishWriteFacts: false,
              publishNoTSParamProps: singlePluginPass,
            }),
            restSentinelNamesReducer(),
            proxyWriteOriginsReducer(),
            nestedTSRuntimeDeclarationsReducer(),
            patternOrderReducer(),
          ] : [],
        ], { entry: method === 'entry-global' });
        // the minifier-sequence split lands before any usage / entry visitor sees the program, and
        // after the directives were read: a `-next-line` over a collapsed statement spans the whole
        // statement the author wrote, so every product stays covered. gated below skipFile so a
        // `core-js-disable-file` directive, internal core-js source or a declaration file is
        // returned verbatim, not rewritten (entry-global needs it too - a `require('core-js/...')`
        // collapsed into a comma sequence - so the gate is `!skipFile`, not the narrower entry
        // exclusion below)
        if (!skipFile) splitMinifierSequence(path, t, fileCensus);
        nestedTSRuntimeDeclarations = fileCensus.nestedTSRuntimeDeclarations ?? null;
        pendingDestructureQuestion = singlePluginPass ? null : false;
        // pre-walk for monkey-patches, consulted by `usagePureCallback` before substituting
        // `Object.key` reads - so the INJECTION-policy slot stays usage-pure only, exactly as
        // before: a global-flavor bail there would drop an import instead of adding one.
        // internal core-js files don't need it either (they manage their own globals).
        // reset FIRST: the read canons the pre-pass shares consult the live slot through the
        // adapter, and the previous file's set must not gate this file's collection
        mutatedStatics = null;
        writtenContainerSlots = null;
        escapedCtorNames = null;
        const prePass = !skipFile && method !== 'entry-global'
          ? collectPrePassSites(
            path,
            adapter,
            fileCensus,
            (node, scope, keyPath) => resolveClaimableComputedKeyName(node, scope, keyPath),
            {
              collectMutations: isPure,
              collectDestructures: isPure ? fileCensus.hasDestructureSource : fileCensus.hasCtorAliasShapes,
            },
          ) : null;
        prePassSites = prePass?.sites ?? [];
        mutatedStatics = prePass?.mutated ?? null;
        escapedCtorNames = fileCensus.escapedCtorNames ?? null;
        mutationRoots = isInternalCoreJS ? null : fileCensus.mutationRoots ?? null;
        writtenContainerSlots = fileCensus.writtenContainerSlots ?? null;
        containerSlotIndex = fileCensus.containerSlotIndex ?? null;
        memberKeyNames = fileCensus.memberKeyNames ?? null;
        importStyle = format.importStyle;
        injector = new ImportInjector({
          t,
          programPath: path,
          adapter,
          pkg,
          packages,
          mode,
          importStyle,
          absoluteImports,
          emitsGlobalModules: method !== 'usage-pure',
        });
        // every install's never-run answer is settled on the tree as the source wrote it, before a render
        // rebuilds the node an install stands in
        settleCensusWrites({ mutatedSet: mutatedStatics, adapter });
        if (isPure && !skipFile) {
          escapedCtorNames = selectedCtorEscapes(path, adapter, fileCensus, { packages, isOptedOut: currentIsDisabled });
        }
        // user-owned global-object property names: in a script-scope output a top-level
        // `var <name>` temp ALIASES `globalThis.<name>`, so a temp write would clobber the
        // user's slot. `program.globals` only sees unbound identifier REFERENCES - property
        // keys never land there (and a re-routed reference drops out of it). reserve the
        // Identifier keys of bare proxy-global members (reads AND writes; shadow-blind
        // over-approximation only shifts temp numbering) plus the mutated slot names (covers
        // `Object.defineProperty(self, 'X', ...)`-style writes with no member-key spelling).
        // mirrors unplugin, whose raw-AST name scan reserves every identifier-shaped name
        if (methodReadsUsageCensus(method)) {
          injector.seedReservedNames(fileCensus.memberKeyNames);
          injector.seedReservedNames(mutatedGlobalSlotNames(mutatedStatics));
        }
        skippedNodes = new WeakSet();
        deadSelections = new Map();
        discardedClaims = false;
        // re-instantiate per-file so the emitter's closure-captured `skippedNodes` ref
        // points to the freshly-allocated WeakSet (skippedNodes is reassigned, not mutated)
        synthSwap = createSynthSwapEmitter({
          adapter,
          resolveStaticKey: (node, scope, keyPath) => resolveClaimableComputedKeyName(node, scope, keyPath),
          injectPureImport,
          injector,
          resolvePure,
          skippedNodes,
          t,
        });
        destructureEmit = createDestructureEmitter({
          adapter,
          instanceLookup,
          generateRef,
          paramDefaultNeverOverridden: typeResolvers.paramDefaultNeverOverridden,
          parameterCallSites: typeResolvers.parameterCallSites,
          resolveStaticKey: (node, scope, keyPath) => resolveClaimableComputedKeyName(node, scope, keyPath),
          resolvePure,
          generateLocalRef,
          generateUnusedId,
          getDebugOutput: () => debugOutput,
          injector,
          injectPureImport,
          isDisabled,
          isEntryNeeded,
          resolvePropertyObjectType,
          forgetDestructureReceiverTypes,
          primeDestructureReceiverTypes,
          resolveForOfResolvedElement,
          resolveNodeType,
          toHint,
          skippedNodes,
          synthSwap,
          t,
          resolvedType,
          markThrowingExtraction,
          consumeDestructureQuestion(propNode) {
            if (!pendingDestructureQuestion || pendingDestructureQuestion.prop !== propNode) return null;
            const { scope, generation } = pendingDestructureQuestion;
            pendingDestructureQuestion = null;
            return generation === currentBindingLookupGeneration() ? scope : null;
          },
          destructureProbeNode,
          prepareDestructureProbe,
          collapseKeptNavValueNode,
        });
        // drop per-file AST-keyed caches so memory is deterministic under long-running
        // dev-server / HMR (WeakMap would eventually GC, but this makes the bound explicit)
        typeResolvers.reset();
        resetASTHelpers();
        resetClassHelpers();
        // usage-pure shares one visitor instance (commonVisitorOptions match), reset skips dupe
        usageVisitors?.[USAGE_VISITORS_RESET]?.();
        if (helperVisitors && helperVisitors !== usageVisitors) helperVisitors[USAGE_VISITORS_RESET]?.();
        typeResolvers.primeStaticReceiverClosures(path);
        debugOutput = createDebugOutput?.() ?? null;
        // the format owner's two reports, emitted here because the debug sink is only allocated
        // now: what the source SPELLS is settled well before any of it reaches the tree
        if (format.requireDeclined) {
          debugOutput?.warn('the file binds `require` itself, so the injected imports stay ESM');
        }
        if (format.sourceIsMixed) {
          debugOutput?.warn('the source mixes ESM and CommonJS, so its output is mixed whatever the injection spells');
        }
        deoptNotedNames = new Set();
        // entry-global handles re-emit through its own entry scan.
        if (!skipFile && method !== 'entry-global') {
          const removed = new Set();
          const local = new Set();
          injector.latePureNamespaces = scanExistingCoreJSImports(path.node, {
            getProgramScope: () => path.scope,
            importStyle,
            absoluteImports,
            packages,
            pkg,
            mode,
            adapter,
            isDisabled,
            // the user's global import is REMOVED here and re-emitted through
            // `addGlobalImport`, so nothing may suppress it as already-present
            onLocalRequire: node => local.add(node),
            onGlobalImport: (mod, node, modPkg) => {
              injector.addGlobalImport(mod, modPkg);
              removed.add(node);
            },
            // a user binding the file WRITES through is poisoned as a dedup target - the
            // canonical binding view also sees TS-wrapped writes missed by Babel's tracker
            onPureImport: (entry, name, sourceMode, initialized, shadowedHome) => injector.registerUserPureImport(entry, name, {
              mode: sourceMode,
              initialized,
              shadowedHome,
              reassigned: !!adapter.getBinding({ scope: path.scope, name, path })?.constantViolations?.length,
            }),
          });
          // a re-parse of our own pure output carries rest/SE-key sentinels already in place -
          // adopt the census' sentinel-position names so the dispatcher skip re-arms, exactly
          // as unplugin's post pass does (the sentinel names co-occur with pure imports; a
          // file with none has nothing to adopt from). Prior output can use another flavor;
          // the current flavor's dedup targets do not enumerate all recognizable source imports.
          if (method === 'usage-pure' && fileCensus?.restSentinelNames?.size
            && ownOutputTests(injector).programMayHoldOwnOutput(path.node)) {
            injector.adoptUnusedNames(fileCensus.restSentinelNames);
          }
          if (removed.size || local.size) {
            const terminator = removedPrologueTerminator(path.node.body, removed);
            for (const stmt of path.get('body')) {
              if (!removed.has(stmt.node) && !local.has(stmt.node)) continue;
              // an indirect-require removal keeps its side-effect prefix (callee's AND an outer comma
              // sequence's - `0, (spy(), require)('core-js/X')` keeps `spy()`), same helper the entry path
              // uses; the emitted prefix statements stay VISITED so a polyfillable use inside them
              // (`(arr.includes(1), require)(...)`) still injects. a side-effect-free prefix drops whole
              const sePrefix = localEntryPrefix(stmt.node, { scope: stmt.scope, adapter, path: stmt });
              if (local.has(stmt.node)) sePrefix.push(entryRequireTail(stmt.node));
              if (sePrefix.length) stmt.replaceWithMultiple(sePrefix.map(e => t.expressionStatement(e)));
              else if (stmt.node === terminator) stmt.replaceWith(t.expressionStatement(t.numericLiteral(0)));
              else {
                if (path.node.body.length === 1) t.inheritsComments(path.node, stmt.node);
                stmt.remove();
              }
            }
          }
          // Body surgery can reparent a retained require prefix. Rebind only the host lane;
          // mutation classification stays the source verdict collected before import registration.
          if ((removed.size || local.size) && prePassSites.length) {
            prePassSites = collectPrePassSites(path, adapter, fileCensus, null, {
              collectMutations: false,
              collectDestructures: true,
            }).sites;
          }
          // mutated-key enrichment runs AFTER the scan registers the user's existing pure imports, so
          // `injectPureImport` dedups a mutated key against a same-entry user import instead of emitting
          // a duplicate (scan-before-enrich, mirroring unplugin). pure-only: it pins pure entries
          if (method === 'usage-pure') {
            enrichMutatedStatics({ mutatedStatics, resolvePure: resolvePureUnfiltered, injectPureImport });
          }
          // early ctor-alias registration (visit-order independence): a member use textually
          // BEFORE its alias write (a hoisted-var read, an earlier-defined closure body) is
          // visited before the destructure emitter would register the alias - pre-register every
          // destructure-of-global site through the same trust gates, so the guarded/static narrow
          // decision reads a complete table on every visit. runs on the post-split AST so
          // minifier-collapsed shapes register like their split forms. BOTH usage modes: pure
          // folds through the hints, usage-global resolves its injections through them - without
          // the table a split-anchor / hoisted-var alias drops the injection (the unsafe direction)
          if (fileCensus.hasCtorAliasShapes && prePassSites.length) {
            withTraversalCaches(false, () => {
              for (const site of prePassSites) {
                if (!isDisabled(site.path.node)) registerAliasPrePassSite({ ...site, adapter, injector });
              }
            });
          }
        }
      }

      // augment a visitor set with the unconditional proxy-hop trigger: an anchored plan must
      // fire even when NO leaf resolves (`{ Map: { customY } } = globalThis` - the point is
      // the re-anchored residual), so leaf-driven dispatch alone cannot cover it. lives in
      // the MAIN traversal - the dedicated normalize pre-pass traverse is retired - AND in the
      // Program:exit re-walks (helper bodies, retained loop headers), whose cloned subtrees the main
      // pass never saw; without it such a host keeps its raw hop while the plain form re-anchors.
      // the flatten is a usage-pure receiver rewrite, so gate HERE like `withCatchExtractor` -
      // every caller routes through this single point and usage-global stays untouched
      function withProxyHopTrigger(visitors) {
        if (!isPure) return visitors;
        return rejectDetachedPaths(mergeVisitors(visitors, {
          'VariableDeclarator|AssignmentExpression': {
            enter(path) {
              destructureEmit.noteOwnedComments(path);
              destructureEmit.tryFlattenProxyHopHost(path, true);
            },
            // probed-anchor guard retypes land at the HOST's exit: every per-prop channel of
            // the pattern has dispatched by then (the traversal-time resolvable spelling never
            // leaks), and a sibling plugin's later lowering (preset-env destructuring in a
            // composed pipeline) clones the emitted node - a Program-exit flush would retype
            // the orphaned original and lose the guard
            exit(path) {
              destructureEmit.tryFlattenProxyHopHost(path);
              destructureEmit.flushProbedAnchorSwaps(path.node);
              if (path.isAssignmentExpression()) {
                if (path.node.left.type === 'ObjectPattern') destructureEmit.finishPartialAssignmentProbe(path);
                // Requeue kept navigation so the remaining merged passes still visit it.
                flushKeptNavCollapseAt(path);
              }
            },
          },
        }));
      }

      // augment a visitor set with the CatchClause extractor so a catch binding still gets its
      // destructure-derived instance polyfill in the contexts the main traversal doesn't reach:
      // sibling-injected helper bodies and retained loop headers. `destructureEmit` is read lazily
      // so the per-file emitter is always current.
      // catch extraction is a usage-pure-only body-extract rewrite; usage-global only adds
      // side-effect imports and must NOT restructure a catch param, so gate HERE - this is the
      // single point every caller (helper-body re-traversal, retained-header re-walk) routes through,
      // so none can attach it in usage-global. without the gate, a sibling-injected helper catch
      // (`catch ({ at, ...rest })`) reachable from reTraverseHelperBodies gets needlessly rewritten
      function withCatchExtractor(visitors) {
        if (!isPure) return visitors;
        return {
          ...visitors,
          TSModuleBlock: rememberNamespacePatterns,
          CatchClause: path => destructureEmit.extractCatchClause(path),
          ForOfStatement: path => destructureEmit.extractLoopLeft(path),
          ForInStatement: path => destructureEmit.extractLoopLeft(path),
        };
      }

      // every pass that walks source-shaped nodes - the main pre-traverse, which also visits the
      // side effects a destructure lift plants ahead of its host, and the retained-header re-walk -
      // needs the SAME augmented set. compose it once instead of rebuilding the merged visitor object
      const usageWalkVisitors = usageVisitors ? withProxyHopTrigger(withCatchExtractor(usageVisitors)) : null;

      // a `for` header is the one destructure host with no statement slot: its init is RETAINED
      // in the loop header instead of being lifted ahead of the host and visited there. every
      // emitter that collapses a receiver plants RAW clones of the harvested side effects -
      // copies taken before the main traversal reached their source - and relies on the
      // substrate re-visiting them, which only happens where the host lifts. walk the recorded
      // headers with the same visitors the drain uses, so a `for`-hosted claim polyfills its own
      // re-emitted effects like every other position instead of shipping them raw. the emitter
      // records the hosts as it dispatches, so this costs nothing on a file that has none
      function rewalkRetainedForInits() {
        const hosts = destructureEmit?.retainedForInitHosts;
        if (!hosts?.size) return;
        if (usageWalkVisitors) {
          for (const forStatement of hosts) {
            if (forStatement.node?.init) forStatement.get('init').traverse(usageWalkVisitors);
          }
        }
        hosts.clear();
      }

      // --- pre(): main traverse before other plugins (TS types alive, destructuring intact) ---

      // every pre-phase entry point shares this preamble. defensive - a sibling plugin may have
      // destroyed Program before our pre fires. primitive-state reset BEFORE the early-return so a
      // missing initFile leaves the plugin in a known-clean shape rather than carrying state across
      // files (see `resetPerFilePrimitives` docstring for the full rationale). returns whether the
      // file was INITIALIZED - callers read `skipFile` themselves, because a skipped file still has
      // its own fresh injector while an uninitialized one would leave the PREVIOUS file's in place
      function beginFile(path, file) {
        resetPerFilePrimitives();
        if (!path?.node) return false;
        initFile(path, file);
        // the body-resident prologue AS THE SOURCE WROTE IT, before any entry replacement or head
        // insertion of ours: a `'use client'` a sibling transform re-emitted as a raw statement is a
        // directive here and must stay first, while a same-valued string BELOW an import never was
        // one and must not be promoted into the prologue
        injector?.recordSourcePrologue(path.node.body);
        return true;
      }

      function preTraverse(path, file) {
        if (!beginFile(path, file) || skipFile) return;
        // the HOST rewrite, ahead of detection: a realm-selecting destructure init names ONE object,
        // so every meta below resolves against that object instead of against a branch of it, and no
        // route has to unpick a selection the plan has already declared dead
        if (isPure) {
          prepareRepeatedRealmReads(
            path,
            mutatedStatics,
            adapter,
            escapedCtorNames,
            injector,
            replaceRepeatedGlobal,
            usageVisitors['MemberExpression|OptionalMemberExpression'],
          );
          for (const site of prePassSites) destructureEmit.collapseRealmSelectingHost(site.path);
        }
        prePassSites = null;
        hasSiblingPlugins = path.hub.file.opts.plugins.length > 1;
        const visitors = hasSiblingPlugins ? siblingUsageVisitors : mainUsageVisitors;
        function walk() {
          return path.traverse(visitors);
        }
        withTraversalCaches(!isPure, walk, { pathsKeepParent, stableParameterProperties: true });
        destructureEmit.pruneEmptiedHostDeclarators();
        destructureEmit.prepareSplitLiftedPrefixes();
        destructureEmit.splitFlatMultiDecls();
        if (restoreNamespacePatternExports(path.node, hostSlot, estreeToBabel)) path.scope.crawl();
        destructureEmit.flushForInitCarries();
        // the sentinel `var`s a discarded-element render owes, asked of the finished tree
        destructureEmit.flushDiscardedElementSentinels();
        destructureEmit.unexportSentinelDeclarations(path);
        // AFTER the split canon: a host that renders its declarator late (the retained `for`
        // header) has planted its SE clones by now, and BEFORE the flush so the walk's own
        // imports still make this batch
        rewalkRetainedForInits();
        destructureEmit.rehomeOwnedComments();
        // emit visitor-collected imports BEFORE synth-swap apply: each flush unshift's
        // at program top, so imports added between flushes land ABOVE the previous batch.
        // keeps synth-swap imports on top - the two-phase emission ordering existing
        // fixtures encode
        injector?.flush();
        // drain registered synth-swap receivers BEFORE other plugins run their visitors:
        // sibling transforms (transform-parameters extracting param defaults to body var
        // declarations, transform-destructuring rewriting ObjectPatterns) typically clone
        // AST nodes, breaking node-identity lookup. applying here lets the synth literal
        // ride along with whatever rewrite happens downstream. programExit's apply pass
        // handles any synth-swap registrations from `reTraverseHelperBodies` (sibling-
        // injected nodes), idempotent via per-pending `applied` flag
        synthSwap?.apply(path);
        foldDeadSelections(path);
        injector?.flush();
        injector?.localizeVarlessRefs();
        // snapshot AFTER flush so programExit's reTraverseHelperBodies skips
        // already-traversed nodes (our flushed imports, lifted SE statements) and only
        // visits sibling-plugin-injected helper bodies (class transforms, destructuring,
        // etc.) that were spliced after our pre-pass. snapshotting before flush would
        // re-traverse our own injected imports redundantly
        originalBodyNodes = new WeakSet(path.node.body);
        clearProgramBindingFacts(path.node, true);
        pendingDestructureQuestion = false;
      }

      // --- Program.exit ---

      // re-traverse helper-injected body nodes (class/spread/destructuring transforms).
      // runs BEFORE synth-swap drain: helper-visitors queue polyfill imports for identifiers
      // that synth-swap could then consume. reversing the order would emit synth-swap
      // against a pre-scan state that misses helper-injected globals.
      // include CatchClause extractor so sibling-injected `catch ({at}) {...}` inside
      // helper bodies still gets extracted for polyfill dispatch. extractor is idempotent
      // so even if helperVisitors === usageVisitors already re-visited a catch, no harm.
      // catch-clause coverage is attached HERE and in usage-pure pre() but NOT in usage-global
      // pre(): only usage-pure has the body-extract rewrite that synthesises destructure-derived
      // catch-clause bindings (`catch ({ at }) -> catch (_err) { const at = _err.at; ... }`),
      // so usage-global has nothing for the extractor to consume there.
      // skip when `originalBodyNodes` is null - that's a `core-js-disable-file` path
      // where preTraverse early-returned before the snapshot was taken (multi-file batch:
      // the previous file's postHook nullified `originalBodyNodes`); without the guard
      // `null.has(...)` throws TypeError on every body child here
      function reTraverseHelperBodies(path) {
        if (!originalBodyNodes) return;
        const known = exitedBodyNodes ?? originalBodyNodes;
        if (path.node.body.every(node => known.has(node))) return;
        const helpers = path.get('body').filter(child => !known.has(child.node));
        // Babel visits queued class helpers after Program.exit, even after CommonJS has consumed
        // our imports. Materialize its typeof helper before that boundary when a queued use needs it.
        const { file } = path.hub;
        if (!file.declarations.typeof && file.opts.plugins.some(sibling => sibling.key === 'transform-typeof-symbol')) {
          let needed = false;
          for (const helper of helpers) {
            helper.traverse({
              UnaryExpression(at) {
                if (at.node.operator !== 'typeof') return;
                if (at.parentPath.isBinaryExpression() && t.EQUALITY_BINARY_OPERATORS.includes(at.parent.operator)) {
                  const other = at.getOpposite();
                  if (other.isStringLiteral() && other.node.value !== 'object' && other.node.value !== 'symbol') return;
                }
                needed = true;
                at.stop();
              },
            });
            if (needed) break;
          }
          if (needed) {
            const [head] = path.node.body;
            file.addHelper('typeof');
            if (path.node.body[0] !== head) helpers.unshift(path.get('body.0'));
          }
        }
        // A sibling lowering can replace a user loop as well as add helpers. Its removed
        // binding paths cannot answer the late walk; no crawl is needed without new nodes.
        WRAPPED_WRITE_NAMES.delete(path.node);
        path.scope.crawl();
        // The late escape census runs on the first introduced global. A preceding helper can
        // trigger it before we visit a later helper's `typeof Symbol === "function" ? Symbol : {}`.
        // Record the live initializer for the census. Keep the original tree for static detection.
        if (isPure) lateEscapeProgram.selectedInits = selectedCtorInitializers(helpers, adapter);
        const helperWithCatch = withProxyHopTrigger(withCatchExtractor(helperVisitors));
        for (const helper of helpers) helper.traverse(helperWithCatch);
      }

      // the partly dead user selections still standing once the claims rendered fold to what they yield
      // - an operand, kept a value in its slot (`foldedOperandNeedsValue`), or the value a decided test
      // answers: a claim owns the selection it reads and has already dropped what never runs where it took
      // the rest. a fold to what performs nothing (`performsNothing`: a literal, `void` of one, a binding
      // this build minted) is an answer, and so is what a claim standing where its value is discarded
      // rendered that performs nothing (`renderPerformsNothing`: `'from' in Array;` is `true`). an answer
      // leaves the place discarding it - through any transparent wrapper, parens and TS casts alike - once
      // the walk is out of that place, the unplugin leg's order: a sequence ahead of its value, save one its
      // slot needs (`sequenceElementsKept`), and a listed statement holding nothing else, save one whose
      // leaving would promote the next statement into a directive (`leaveAnswerStatements`) - no bare
      // `false;`, `true;` or `_Set;` stays
      function foldDeadSelections(programPath) {
        if (!deadSelections.size && !discardedClaims) return;
        const answers = new WeakSet();
        const lists = new Map();
        function isAnswer(value, path) {
          const inner = peelTransparentExpr(value);
          return answers.has(inner)
            || renderPerformsNothing(inner, { adapter, scope: path.scope, path, injectorState: injector });
        }
        // the walk stands only where a fold may act (`foldWalkReach`), and in what a fold puts in place
        const reach = foldWalkReach(programPath.node, {
          isDecided: node => deadSelections.has(nodePositionKey(node) ?? node),
          injectorState: injector,
        });
        programPath.traverse({
          enter(path) {
            if (reach && !reach.has(path.node)) path.skip();
          },
          'LogicalExpression|ConditionalExpression'(selection) {
            const dead = deadSelections.get(nodePositionKey(selection.node) ?? selection.node);
            if (!dead) return;
            const { fold, slot } = dead;
            const operand = typeof fold === 'boolean' ? t.booleanLiteral(fold) : selection.node[fold];
            const replacement = foldedOperandNeedsValue(operand, slot) ? t.sequenceExpression([t.numericLiteral(0), operand]) : operand;
            const ctx = { adapter, scope: selection.scope, path: selection, injectorState: injector };
            if (performsNothing(operand, ctx)) answers.add(peelTransparentExpr(replacement));
            reach?.add(replacement);
            selection.replaceWith(replacement);
          },
          SequenceExpression: { exit(sequence) {
            const { expressions } = sequence.node;
            const kept = sequenceElementsKept(expressions, element => isAnswer(element, sequence), () => pathValueSlot(sequence));
            if (kept === expressions) return;
            if (kept.length > 1) sequence.node.expressions = kept;
            else sequence.replaceWith(kept[0]);
          } },
          ExpressionStatement: { exit(statement) {
            if (!statement.inList || !isAnswer(statement.node.expression, statement)) return;
            let list = lists.get(statement.container);
            if (!list) {
              list = { parentPath: statement.parentPath, listKey: statement.listKey, answers: new Map() };
              lists.set(statement.container, list);
            }
            list.answers.set(statement.node, statement);
          } },
        });
        for (const [container, list] of lists) leaveAnswerStatements(container, list);
      }

      // Imports emitted earlier may leave with the answers they served. Only source
      // statements can prevent directive promotion or inherit a removed answer's comments.
      function leaveAnswerStatements(container, { answers, parentPath, listKey }) {
        const ours = new Set(injector?.survivingEmittedNodes(container));
        const body = ours.size ? container.filter(node => !ours.has(node)) : container;
        const indices = [];
        for (let at = 0; at < body.length; at++) if (answers.has(body[at])) indices.push(at);
        const removed = new Set(leavingAnswerStatements(body, indices));
        if (!removed.size) return;
        for (let at = 0; at < body.length;) {
          if (!removed.has(body[at])) {
            at++;
            continue;
          }
          const first = at;
          while (at < body.length && removed.has(body[at])) at++;
          const next = body[at];
          const previous = body[first - 1];
          const blocked = new Set(next ? next.leadingComments : previous?.trailingComments);
          const pending = [];
          // A later leading attachment takes the same comment from earlier statements.
          // Trailing attachments keep their order and never displace an earlier one.
          for (let index = at - 1; index >= first; index--) {
            const { leadingComments, trailingComments } = body[index];
            for (const comments of [trailingComments, leadingComments]) {
              for (let i = (comments?.length ?? 0) - 1; i >= 0; i--) {
                if (!blocked.has(comments[i])) pending.push(comments[i]);
              }
            }
            if (leadingComments) for (const comment of leadingComments) blocked.add(comment);
          }
          if (!pending.length) continue;
          pending.reverse();
          if (next) next.leadingComments = [...pending, ...next.leadingComments ?? []];
          else if (previous) previous.trailingComments = [...previous.trailingComments ?? [], ...pending];
          else parentPath.node.innerComments = [...parentPath.node.innerComments ?? [], ...pending];
        }
        let write = 0;
        for (const node of container) if (!removed.has(node)) container[write++] = node;
        container.length = write;
        // A sibling can inspect cached binding paths before visiting this list.
        // Refresh surviving keys once and detach the discarded statement paths.
        parentPath.get(listKey);
        for (const node of removed) {
          const path = answers.get(node);
          path.removed = true;
          path.shouldSkip = true;
          path.node = null;
        }
      }

      // one whole-program post-sweep for built-ins a sibling transform injects AFTER our pre-pass.
      // BOTH methods need it: usage-pure SUBSTITUTES the introduced reference (`Promise`->`_Promise`),
      // usage-global INJECTS the side-effect import - either way the reference surfaced after pre() ran,
      // so the primary pass never saw it:
      //   - raw globals (regenerator mutating a node in-place to `Promise`, `using` referencing
      //     `SuppressedError`). a sibling-introduced bare global lands here whenever it is not otherwise
      //     covered; current transforms happen to put such globals in helper bodies (swept by
      //     reTraverseHelperBodies) or beside instance methods that pull the constructor in transitively,
      //     but neither is guaranteed, so this is the backstop - an isolated bare-global reference (no
      //     helper, no co-located method) reaches a polyfill ONLY through here
      //   - statics inlined into an EXISTING statement (babel@8 emits `Object.assign(...)` for object
      //     spread under setSpreadProperties; the rest-spread plugin skips it, so pre() never saw it).
      //     A sibling can reuse a node or its position. Compare the live static with
      //     its original spelling and honor any source position preserved by the sibling.
      // Syntax dependencies introduced in usage-global, such as Promise for async, use the same walk.
      function postSweepIntroduced(path) {
        // entry-global has no usage visitor (it replaces an entry import, never detects usage), so
        // there is nothing to sweep - skip the whole-program walk
        if (!lateMemberHandler) return;
        const isHandled = usageVisitors?.[USAGE_VISITORS_IS_HANDLED];
        const helperHandled = helperVisitors?.[USAGE_VISITORS_IS_HANDLED];
        function isGlobalIdentifier(node) {
          return node.type === 'Identifier' && isKnownGlobalName(node.name);
        }
        // Nested statements get their own check when Babel reaches them. Leave
        // deep expressions to Babel rather than recursing through an arbitrary AST.
        function mayHoldGlobal(node, depth = 0) {
          if (!node) return false;
          if (depth === 32 || depth > 0 && babelTypes.isStatement(node) || isGlobalIdentifier(node)) return true;
          const keys = babelTypes.VISITOR_KEYS[node.type];
          if (!keys) return true;
          return keys.some(key => {
            const child = node[key];
            return Array.isArray(child) ? child.some(item => mayHoldGlobal(item, depth + 1)) : mayHoldGlobal(child, depth + 1);
          });
        }
        // A replacement without its own location still shares a positioned parent's
        // opt-out. Children carrying their own locations retain their own directives.
        function inheritsOptOut(at) {
          return disabledLines?.size && !at.node.loc
            && isDisabledByLines(at.findParent(parent => !!parent.node.loc)?.node, disabledLines);
        }
        // A sibling may remove a shadow without replacing the use or its enclosing scope.
        let refreshed;
        let introducedOrigins;
        function refreshIntroducedScope(at) {
          if (!refreshed?.has(at.scope.path.node)) {
            invalidateScopeVarIndex(at, refreshed ??= new WeakSet());
          }
        }
        let lateSyntax = hasSiblingPlugins && syntaxVisitors;
        if (lateSyntax && disabledLines?.size) {
          lateSyntax = Object.fromEntries(Object.entries(lateSyntax).map(([kind, visit]) => [kind, at => {
            if (!inheritsOptOut(at)) visit(at);
          }]));
        }
        const visitors = {
          Statement(statement) {
            if (lateSyntax) return;
            const { node } = statement;
            const relevant = statement.parent === path.node ? containsNode(node, isGlobalIdentifier) : mayHoldGlobal(node);
            if (!relevant) statement.skip();
          },
          'MemberExpression|OptionalMemberExpression'(member) {
            const obj = member.node.object;
            // gate the object on `isKnownGlobalName`, NOT shape alone: the plugin's own synthetic
            // members (`_globalThis.Array` proxy chains, `_Array$from.call` substitution wrappers)
            // ALSO present as `<Identifier>.<static>` with the object unresolved by `getBinding`
            // (the injected import binding is invisible to scope) - shape cannot tell them from a
            // sibling-introduced `Object.assign`. requiring the object to be a real polyfillable
            // global excludes those synth names (`_globalThis` / `_Array$from` are not globals);
            // the handler then makes the polyfillability call (bails on already-handled / no-polyfill)
            if (obj?.type !== 'Identifier' || !isKnownGlobalName(obj.name)) return;
            const introduced = hasSiblingPlugins
              ? sourceGlobalUses.get(member.node) !== `${ obj.name }.${ memberKeyName(member.node) }`
              : typeof member.node.start !== 'number';
            if (introduced && !member.scope.getBinding(obj.name) && !shouldSkipPath(member) && !inheritsOptOut(member)) {
              if (hasSiblingPlugins) refreshIntroducedScope(member);
              lateMemberHandler(member);
            }
          },
          Identifier(idPath) {
            // This sweep claims globals alone; local and minted names need no scope lookup.
            if (!isKnownGlobalName(idPath.node.name)) return;
            if (!idPath.isReferencedIdentifier()) return;
            // A read already served by its parent owns no independent global here.
            if (isHandled?.(idPath.node) || helperHandled?.(idPath.node)) return;
            const { name } = idPath.node;
            const original = sourceGlobalUses.get(idPath.node);
            const introduced = hasSiblingPlugins && original !== name;
            if (introduced) refreshIntroducedScope(idPath);
            // adapter.hasBinding (vs raw `getBindingIdentifier`) folds in TS-runtime shadows
            // estree-toolkit & babel scope miss (`enum`, `namespace`, `const enum`,
            // `import X = require()`) plus type-only TSImportEquals filtering. pass `idPath`
            // explicitly so the TS-runtime walk anchors at the reference site (catches
            // `function f() { enum Map; ... }` shadowing); without it the walk anchors at the
            // Program scope and misses nested TS-runtime bindings
            if (adapter.hasBinding({ scope: idPath.scope, name: idPath.node.name, path: idPath })) return;
            if (isExportSpecifierLocal(idPath)) return;
            // Sibling transforms introduce reads. The primary pass already handles writes
            // in usage-global, and usage-pure cannot write to an import binding. Older Babel
            // versions also report wrapped assignments as references.
            if (isInUpdateOperand(idPath.parentPath) || isAssignOrForXWriteTargetPath(idPath)) return;
            // same predicate as the primary visitor - skip disabled / type-annotation /
            // delete-target positions so this sweep doesn't overrule their exclusions
            if (shouldSkipPath(idPath) || inheritsOptOut(idPath)) return;
            // mirror `handleIdentifier` - TS type-only positions never need a polyfill
            if (isTSTypeOnlyIdentifierPath(idPath)) return;
            usageCallback({ kind: 'global', name }, idPath);
            if (original !== false) return;
            let source = peelParenAndTSSlotPath(idPath);
            while (source.parentPath.isLogicalExpression()
              || source.parentPath.isConditionalExpression() && source.key !== 'test'
              || source.parentPath.isSequenceExpression() && source.parent.expressions.at(-1) === source.node) {
              source = peelParenAndTSSlotPath(source.parentPath);
            }
            const parent = source.parentPath;
            const origin = parent.isReturnStatement() ? parent.getFunctionParent()
              : parent.isArrowFunctionExpression() && source.key === 'body' ? parent
              : parent.isVariableDeclarator() && source.key === 'init' ? source : null;
            if (origin?.node) {
              introducedOrigins ??= new Map();
              if (!introducedOrigins.has(name)) introducedOrigins.set(name, new WeakSet());
              introducedOrigins.get(name).add(origin.node);
            }
          },
        };
        withTraversalCaches(!isPure, () => path.traverse(lateSyntax ? mergeVisitors(visitors, lateSyntax) : visitors));
        // A newly exposed value can reach an earlier use through a return or alias.
        // Check its actual producer: unrelated lowered code may deliberately read a native static.
        if (introducedOrigins) withTraversalCaches(!isPure, () => path.traverse({
          'MemberExpression|OptionalMemberExpression'(member) {
            const key = memberKeyName(member.node);
            let origin;
            for (const [name, producers] of introducedOrigins) {
              if (key !== null && !hasOwnStaticDefinition(name, key)) continue;
              if (!origin) {
                const receiver = peelSkippableWrapperPath(peelSkippableWrapperPath(member.get('object')).resolve());
                origin = receiver.isCallExpression() || receiver.isOptionalCallExpression()
                  ? resolveInlineCalleeFunction({
                    node: receiver.node,
                    seen: new Set(),
                    ctx: { scope: receiver.scope, path: receiver, adapter },
                  }, { allowIdentityParam: true })?.node
                  : receiver.node;
              }
              if (!producers.has(origin)) continue;
              if (shouldSkipPath(member) || inheritsOptOut(member)) return;
              if (!isPure && key !== null) usageGlobalCallback({ kind: 'property', object: name, key, placement: 'static' }, member);
              else {
                lateMemberHandler(member);
                return;
              }
            }
          },
        }));
      }

      function programExit(path) {
        if (!injector) return;
        // kept nav-collapse mutations land after every claim resolver has seen the source chain
        flushKeptNavCollapses();
        // Catch instantiations a sibling introduced before our exit. Disabled files are
        // reprinted too, so check before the injection bail. Explicit parens wait for post().
        parensPending = foldGeneratorSyntax(path);
        // probed-anchor destructure inits retype into their guard spelling at the same point
        destructureEmit?.flushProbedAnchorSwaps();
        // skipFile (`core-js-disable-file` directive or internal core-js source) means
        // pre() early-returned without a snapshot; running the postHook walk would
        // re-traverse helper bodies that the primary pass intentionally skipped, queue
        // synth-swap entries against an unflushed receiver map, and flush imports the
        // user explicitly suppressed. exit clean so no polyfill leaks into a disabled file
        if (skipFile) return;
        lateEscapeProgram = { program: path.node };
        resetClassHelpers();
        reTraverseHelperBodies(path);
        // helper-body re-traversal may have touched fresh multi-decl declarations
        destructureEmit.pruneEmptiedHostDeclarators();
        destructureEmit.prepareSplitLiftedPrefixes();
        destructureEmit.splitFlatMultiDecls();
        if (restoreNamespacePatternExports(path.node, hostSlot, estreeToBabel)) path.scope.crawl();
        destructureEmit.flushForInitCarries();
        // the sentinel `var`s a discarded-element render owes, asked of the finished tree
        destructureEmit.flushDiscardedElementSentinels();
        destructureEmit.unexportSentinelDeclarations(path);
        destructureEmit.joinBodylessVarBlocks(path, containsNode);
        rewalkRetainedForInits();
        destructureEmit.rehomeOwnedComments();
        // Run the backstop once, after a later sibling can edit the same node. Module
        // transforms consume our injected imports in their exit and need them before it.
        if (hasSiblingPlugins && !this.file.get('@babel/plugin-transform-modules-*')) {
          const { plugins } = this.file.opts;
          const current = plugins.findIndex(sibling => sibling.key === this.key);
          sweepAfterExit = current !== -1 && plugins.slice(current + 1).some(sibling => sibling.visitor.Program?.exit?.length);
        }
        if (!sweepAfterExit) finishUsage(path);
        exitedBodyNodes = new WeakSet(path.node.body);
      }

      function finishUsage(path) {
        resetClassHelpers();
        postSweepIntroduced(path);
        // drain deferred synth-swap receivers via program walk - finds receivers via
        // node-identity WeakMap regardless of where sibling plugins (transform-parameters
        // extracting param defaults to body var declarations) moved them. `?.` symmetric
        // with the preTraverse call at the head of program() - both gated on the same
        // factory-time conditional that may leave `synthSwap` undefined
        synthSwap?.apply(path);
        foldDeadSelections(path);
        injector?.flush();
        finalizeInjector();
        injector?.prepareHoistedRequires(path.node, node => path.pushContainer('body', node));
        // a moved head no claim took up goes back, once the flush has placed its refs
        restoreIdleRelocations(path.node);
        // a file that injected nothing prints as written: the wrapper splices are undone
        restoreUnclaimedFlattens(path.node, injector);
      }

      // --- post(): detect sibling CJS transform ---

      function postHook() {
        if (sweepAfterExit) finishUsage(this.file.path);
        // LAST reachable point: `post()` runs after every sibling's `Program:exit`, so a shape a
        // later-ordered sibling inserted is compensated here or nowhere. ahead of the injector bail -
        // a skipped file is reprinted just the same
        restoreParenCompensations(
          this.file?.path,
          parensPending ? null : originalBodyNodes,
          legacyParens,
          adapter.parameterPropertyVisitors,
        );
        anchorDisableDirectives(this.file?.path?.node);
        if (!injector) return;
        if (debugOutput && importStyleOption === undefined && !format.markers.hasCJS) {
          // Only our surviving imports can be stranded by a sibling's CommonJS rewrite.
          // Exclude them when checking what became of the source body.
          const { body } = this.file.path.node;
          const ours = new Set(injector.survivingEmittedNodes(body));
          if ([...ours].some(isESMMarkerStatement)
            && detectCommonJS({ type: 'Program', sourceType: 'script', body: body.filter(node => !ours.has(node)) })) {
            debugOutput.warn(
              'a sibling plugin rewrote the file body to CommonJS after our last flush; the '
              + 'polyfill imports it did not reach are still ESM. set `importStyle: "require"` '
              + 'or order core-js after the module transform',
            );
          }
        }
        // outputDebug AFTER potential warning add so format() includes the late-CJS diagnostic.
        // then release the file's state before the context can serve another file
        outputDebug();
        releaseFile();
      }

      // Final pruning reads the rewritten tree. The next file's census needs Babel's
      // source reference lists again. Its own pre-pass answers are still reset after census.
      function releaseFile() {
        typeResolvers.reset();
        injector = synthSwap = destructureEmit = skippedNodes = originalBodyNodes = exitedBodyNodes = debugOutput = null;
        // The census holds written value nodes, the directive candidates hold paths,
        // and a selection without a source span is keyed by the node itself.
        lateEscapeProgram = sourceGlobalUses = null;
        hasSiblingPlugins = false;
        pendingDestructureQuestion = null;
        prePassSites = fileCensus = escapedCtorNames = mutatedStatics = mutationRoots = null;
        writtenContainerSlots = containerSlotIndex = memberKeyNames = format = disabledLines = null;
        entryDirectiveCandidates.length = 0;
        deadSelections.clear();
      }

      // every per-file slot that is NOT heap-allocated, in one place: postHook nulls the
      // heap-allocated members (injector, synthSwap, destructureEmit, debugOutput) explicitly and
      // leaves the rest intact across files, so they are reset here, before any early return - a
      // multi-file batch where `initFile` skips (path.node missing) must not carry the PREVIOUS
      // file's `skipFile=true`, or its format verdict, into the next file's programExit
      function resetPerFilePrimitives() {
        skipFile = false;
        fileCensus = null;
        disabledLines = null;
        entryModulesInjected = 0;
        pendingDestructureQuestion = null;
        entryDirectiveCandidates = [];
        importStyle = format = null;
        originalBodyNodes = null;
        exitedBodyNodes = null;
        sweepAfterExit = false;
        sourceGlobalUses = new WeakMap();
        lateEscapeProgram = null;
        parensPending = true;
        skippedNodes = new WeakSet();
        deadSelections = new Map();
        discardedClaims = false;
        nestedTSRuntimeDeclarations = null;
      }

      // post-flush import-region housekeeping: canonical-sort the union of all flushed
      // polyfill imports (across pre + post-synth batches) into compat-data order;
      // normalize arrow-expression-body to block + lift trailing-`_ref` params into
      // `var _ref;`; drop refs that no remaining body site reads; re-anchor ref
      // declarations below the import region. ORDER MATTERS: normalize THEN prune so
      // prune walks the post-normalize scope bindings (arrow params are still params
      // pre-normalize; prune only sees block-scoped vars). shared between the main
      // `programExit` and entry-global's `post()` so both modes produce the same
      // canonical layout regardless of sibling-plugin import-injection timing
      function finalizeInjector() {
        if (!injector) return;
        injector.reorderImportRegion();
        injector.localizeVarlessRefs();
        injector.normalizeArrowRefParams();
        // Source reference lists describe the removed patterns. Final receiver proofs
        // use the existing reference census over the rewritten tree instead.
        typeResolvers.reset({ currentTreeReferences: true });
        injector.pruneUnusedRefs();
        injector.pruneUnusedPureImports();
        injector.reorderRefsAfterImports();
      }

      // wrap a plugin-lifecycle handler (pre / post / programExit / Program.exit visitor)
      // so any thrown error carries the brand before re-propagation. the file is babel's to name:
      // `@babel/core` (7 and 8 alike) prefixes `<filename>: ` - or `unknown file: ` - to every
      // error leaving pre / traverse / post, so a file tag of our own printed the path twice.
      // visitor handlers receive `this === pluginPass` from babel just like pre/post, so the
      // same wrapper covers all four call shapes
      function withBrand(fn) {
        return function wrappedHandler(...args) {
          try {
            return fn.apply(this, args);
          } catch (error) {
            tagError(error);
            throw error;
          }
        };
      }

      // --- mode-specific plugin objects ---

      // every pre/post handler below is a named function expression, not an arrow, because it needs
      // babel's `this` (`this === pluginPass`, carrying `.file.path`); an arrow would inherit the
      // enclosing IIFE-scope `this` and drop the file

      if (method === 'entry-global') {
        return {
          pre: withBrand(function entryGlobalPre() {
            // an uninitialized file must not reach the flush below: the injector would still be the
            // PREVIOUS file's, and flushing it emits into a program it does not belong to
            if (!beginFile(this.file.path, this.file)) return;
            if (!skipFile) {
              const paths = this.file.path.get('body');
              scanEntryLoads(
                this.file.path.node,
                { adapter, getCoreJSEntry, isDisabled },
                entry => entryGlobalCallback(entry, paths[entry.index]),
              );
              applyEntryDirectivePromotions(this.file.path);
            }
            // entry-global reprints the file like every babel mode but runs no usage traversal, so
            // the fold has no earlier mount here and this is its only one - OUTSIDE the skip,
            // because a disabled file is reprinted just the same and would otherwise be handed back
            // unparsable. the paren half runs in this mode's `post`, like everywhere else
            parensPending = foldGeneratorSyntax(this.file.path);
            injector.flush();
            // snapshot AFTER compensating AND after the flush, for the same reason the usage path
            // snapshots there: the flush inserts the import block, and nodes missing from the set
            // read as sibling-inserted. without a snapshot at all this mode has none, so its post
            // pass would re-walk the whole file it just finished walking
            originalBodyNodes = new WeakSet(this.file.path.node.body);
          }),
          post: withBrand(function entryGlobalPost() {
            // the twin of `postHook`'s first line, for the same reasons spelled out there: last
            // reachable point, and ahead of every bail because a skipped file is reprinted too
            restoreParenCompensations(
              this.file?.path,
              parensPending ? null : originalBodyNodes,
              legacyParens,
              adapter.parameterPropertyVisitors,
            );
            anchorDisableDirectives(this.file?.path?.node);
            injector?.flush();
            // shared with the main `programExit` tail (`finalizeInjector`): canonical-sort
            // the import region across all flushes and lift trailing arrow-`_ref` params
            // so sibling-plugin imports inserted between our flushes don't leak above the
            // sorted polyfill region
            finalizeInjector();
            outputDebug();
            releaseFile();
          }),
        };
      }

      const syntaxVisitors = method === 'usage-global' ? createSyntaxVisitors({
        injectModulesForModeEntry,
        injectModulesForEntry,
        isDisabled,
        isWebpack,
      }) : null;
      const mainUsageVisitors = isPure ? usageWalkVisitors : mergeVisitors(usageVisitors, syntaxVisitors);
      // Compose before Babel expands the shared visitors during the first file.
      // Only a value whose local declaration disappears can expose an existing
      // consumer. A native fallback preserved by lowering is still the same read.
      const siblingUsageVisitors = mergeVisitors({
        ReferencedIdentifier(at) {
          const { name } = at.node;
          if (at.key !== 'object' && at.key !== 'callee' && hasStaticDefinitions(name)
            && adapter.hasBinding({ name, scope: at.scope, path: at })) sourceGlobalUses.set(at.node, false);
        },
      }, mainUsageVisitors);

      return {
        pre: withBrand(function usagePre() {
          preTraverse(this.file.path, this.file);
        }),
        visitor: { Program: { exit: withBrand(programExit) } },
        post: withBrand(postHook),
      };
    })(),
    /* eslint-enable max-statements -- close defer-block opened above */
  };
}
