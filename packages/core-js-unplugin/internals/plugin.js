import * as oxc from 'oxc-parser';
import { pushMultimap } from '@core-js/polyfill-provider/helpers/pattern-matching';
import { traverse } from 'estree-toolkit';
import { restSentinelNamesReducer } from '@core-js/polyfill-provider/detect-usage/own-output';
import {
  BRACE_STATEMENT_HOST_TYPES,
  SINGLE_STATEMENT_SLOTS,
  SKIPPABLE_WRAPPER_TYPES,
  chainValueSlot,
  clearProgramBindingFacts,
  collectFileCensus,
  collectPlainEntryCensus,
  createTypeAnnotationChecker,
  foldedOperandNeedsValue,
  isDeoptedStaticRead,
  isForXWriteTarget,
  buildScopeReassignmentIndex,
  isForXStatement,
  isMemberWriteHost,
  isSloppyAtPath,
  isStatementPosition,
  isThisReceiver,
  leavingAnswerStatements,
  memberKeyNamesReducer,
  nestedTSRuntimeDeclarationsReducer,
  patternOrderReducer,
  rememberNamespacePatterns,
  methodReadsUsageCensus,
  withTraversalCaches,
  runsWithoutOwnVarSlot,
  sequenceElementsKept,
  sortedPrefixLength,
  mutatedGlobalSlotNames,
  varScopeBlockOfBinding,
  peelParenAndTSParentPath,
  peelTransparentExpr,
  performsNothing,
  prologueEndIndex,
  renderPerformsNothing,
  isConsumedEntryImport,
  isTSTypeOnlyIdentifierPath,
  resolveModuleFormat,
  moduleFormatReducer,
  usableAliasInfo,
  markUnwrappedParameterProperty,
  removedPrologueTerminator,
  walkAstNodes,
  nodePositionKey,
} from '@core-js/polyfill-provider/helpers/ast-patterns';
import {
  enrichMutatedStatics,
  escapedCtorReferencesReducer,
  mergeMutatedStatics,
  mutationShapesReducer,
  prepareRepeatedRealmReads,
  selectedCtorEscapes,
  settleCensusWrites,
  snapshotMutatedStatics,
} from '@core-js/polyfill-provider/detect-usage/mutations';
import {
  createClassHelpers,
  ctorAliasShapesReducer,
  proxyWriteOriginsReducer,
} from '@core-js/polyfill-provider/helpers/class-walk';
import { brand, tagError } from '@core-js/polyfill-provider/helpers/error-tag';
import {
  absoluteImportsForHost,
  isCoreJSFile,
  isDeclarationFile,
  resolveImportPath,
} from '@core-js/polyfill-provider/helpers/path-normalize';
import {
  DISABLE_NEXT_LINE_DIRECTIVE,
  buildOffsetToLine,
  buildOffsetToLineColumn,
  directiveCoveredLine,
  disableDirectiveAnchors,
  isLineBoundDisableDirective,
  isNextLineDisableDirective,
  lineDisableDirectiveText,
  leadingFileComments,
  mergeVisitors,
  parseDisableDirectives,
  isDisabledByLines,
} from '@core-js/polyfill-provider/helpers/source-scan';
import { createResolveNodeType } from '@core-js/polyfill-provider/resolve-node-type';
import { createPolyfillResolver } from '@core-js/polyfill-provider/resolver';
import { createModuleInjectors } from '@core-js/polyfill-provider/plugin-options/inject';
import { createUsageGlobalCallback } from '@core-js/polyfill-provider/plugin-options/usage-callback';
import {
  attachMemberUnionExtras,
  enumerateFallbackDestructureBranches,
  restoreIdleRelocations,
  restoreUnclaimedFlattens,
  staticContainerReceiverName,
} from '@core-js/polyfill-provider/detect-usage/destructure';
import { resolveKey as sharedResolveKey } from '@core-js/polyfill-provider/detect-usage/resolve';
import {
  minifierSequenceReducer,
  planMinifierSequenceSplit,
  replaceSequenceStatements,
} from '@core-js/polyfill-provider/destructure-host-shape';
import { entryCall, entryRequireTail, scanExistingCoreJSImports } from '@core-js/polyfill-provider/detect-usage/entries';
import { nodeType, types } from './estree-compat.js';
import { planEntries } from './detect-entry.js';
import applyEntryProgram, { extractEntrySideEffectPrefixes, injectImportStatements } from './entry.js';
import { markMemberCallComments, printProgram } from './print.js';
import { composeInputSourceMap, readInputSourceMap } from './source-maps.js';
import ImportInjector, { flushIntoProgram } from './import-injector.js';
import createAstDestructureEmitter from './destructure.js';
import createAstUsagePureCallback from './usage-pure.js';
import { markSubtreeSkipped } from './nav-spine.js';
import { stampReplacementSpan } from './emit-shared.js';
import {
  cloneNode,
  expressionStatement,
  literal,
  restoreNamespacePatternExports,
  sequenceExpression,
  renderRepeatedGlobalRead,
} from '@core-js/polyfill-provider/render';
import {
  closestVisibleNativeBinding,
  withoutPhantomDeclarationViolations,
  collectPrePassSites,
  registerAliasPrePassSites,
  createEstreeAdapter,
  createUsageVisitors,
  createSyntaxVisitors,
  claimLive,
  rejectDetachedPaths,
} from './detect-usage.js';
import {
  bindingNamesReducer,
  hasCoreJSImport,
  isChunkLoaderBundler,
  KNOWN_BUNDLERS,
  sourceDialectOf,
  splitOption,
  stripLeadingBOMs,
  optionalCallInstantiationCallee,
} from './plugin-helpers.js';
import SnapshotCache from './snapshot-cache.js';
import { liftSfcLangSuffix } from './sfc-shapes.js';

// estree-toolkit consumes a binding pattern in exactly ONE place - `findVisiblePathsInPattern`,
// which its scope crawler reaches only from the slots it models: the `params` of the three node
// types that own a scope, plus a catch param, a declarator id, a for-x left and an assignment
// left. A pattern anywhere else reaches the generic identifier crawler instead, where an
// `Identifier` under `RestElement`, `ArrayPattern` or `AssignmentPattern` throws and aborts the
// whole file's transform. So the property to compensate is "this node's params are NOT walked as
// a pattern", never a list of type names: every type-level function shape TS has qualifies, from
// `TSFunctionType` in a plain `type F = (...a: any[]) => void` to an overload head
const PARAM_PATTERN_SCOPE_OWNERS = new Set([
  'ArrowFunctionExpression',
  'FunctionDeclaration',
  'FunctionExpression',
]);

// a params list is emptied by CONTAINER, keeping the param node itself: what the type layer reads
// off such a param is its own `type` and `typeAnnotation` - `Parameters<typeof fn>[N]` on a rest
// param yields the element type only while the param is still spelled `RestElement` - while
// everything the crawler could reach lives strictly inside those containers, so blanking them is
// both closed over the nesting and lossless - the walker reads a fixed key list for every node
// type it defines and only falls back to every own key for the ones it does not, so a TS
// annotation hanging off a defined node is never descended into at all. That is why an annotation
// under a declarator id or a real function param cannot abort the crawl however deep its own
// signatures nest, and why the blanked container's own annotation stays out of reach as well.
// What must NOT be touched is a param that is not a
// pattern at all: a type-argument list (`ReturnType<typeof f>`) and a type-parameter list
// (`<T = (...a: any[]) => void>`) also spell their members `params` in this dialect
function blankPatternInterior(node) {
  let param = node;
  // an initializer is a syntax error in every type-level param list, and the accessibility
  // wrapper carries nothing a type reader wants, so both peel to what they wrap
  while (param?.type === 'AssignmentPattern' || param?.type === 'TSParameterProperty') {
    param = param.type === 'AssignmentPattern' ? param.left : param.parameter;
  }
  switch (param?.type) {
    case 'RestElement': return { ...param, argument: null, name: param.argument?.name };
    case 'ArrayPattern': return { ...param, elements: [] };
    case 'ObjectPattern': return { ...param, properties: [] };
    default: return param;
  }
}

// the node TYPE stays as parsed: retyping an ambient head to a body-bearing `FunctionDeclaration`
// makes an overload head indistinguishable from its implementation, which widens `f()` over the
// heads babel resolves through the impl
// exported for the cross-parser test harness: any consumer that builds estree-toolkit SCOPES over a
// TS AST needs this same pass first, or a bodyless signature with a pattern parameter aborts the
// crawl before its own visitors run
// `restorations`: the neutralization is a DETECTION convenience, but the print sees the
// same tree, and a blanked rest argument or an
// unwrapped parameter-property would print corrupted TS. every mutation records its undo
// and source position, so the print tail can also restore parameters cloned by a render
export function neutralizeUnwalkedParamPatterns(node, restorations = null) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node.params) && !PARAM_PATTERN_SCOPE_OWNERS.has(node.type)) {
    neutralizeSignatureParameters(node, restorations);
    // fall through: `returnType` and `typeParameters` of the same node carry their own
    // type-level signatures, and a defaulted type parameter is reached by the crawler too
  }
  // a constructor parameter-property with a default (`constructor(public m = 1)`) parses as
  // `TSParameterProperty { parameter: AssignmentPattern }`; `findVisiblePathsInPattern` has no
  // `TSParameterProperty` case, so the pattern inside it is left to the generic crawler and throws
  // even though the constructor itself owns a scope. a plain AssignmentPattern param (no
  // accessibility wrapper) walks fine, so unwrap to the inner pattern in place - the default
  // expression survives (so usage inside it like `= new WeakMap()` is still detected), and
  // accessibility / readonly modifiers are irrelevant to polyfill detection.
  // The wrapper's own decorators (TS legacy `@inject() public m = 1`) move with it: they were
  // reachable only because the wrapper is a node type the walker does not define, so it walked
  // every slot; the shape they land on IS defined, which is exactly the case the decorator
  // compensation covers by hand
  if (node.type === 'TSParameterProperty' && node.parameter?.type === 'AssignmentPattern') {
    unwrapParameterProperty(node, restorations);
    neutralizeUnwalkedParamPatterns(node, restorations);
    return;
  }
  if (Array.isArray(node)) {
    for (const child of node) neutralizeUnwalkedParamPatterns(child, restorations);
    return;
  }
  // eslint-disable-next-line no-restricted-syntax -- perf: AST hot path, plain objects
  for (const key in node) neutralizeUnwalkedParamPatterns(node[key], restorations);
}

// Signatures without a runtime scope must hide their pattern interiors from the crawler.
// This rare edit is separate from the recursive walk over ordinary syntax.
function neutralizeSignatureParameters(node, restorations) {
  for (let i = 0; i < node.params.length; i++) {
    const original = node.params[i];
    const blanked = blankPatternInterior(original);
    if (blanked === original) continue;
    if (restorations) {
      restorations.undo.push(() => { node.params[i] = original; });
      restorations.copies.set(`${ blanked.type }:${ nodePositionKey(blanked) }`, { original });
    }
    node.params[i] = blanked;
  }
}

// Unwrap a defaulted parameter property for detection, then restore its wrapper around
// the rewritten inner parameter, including its original decorators.
function unwrapParameterProperty(node, restorations) {
  const { decorators } = node;
  const inner = node.parameter;
  const saved = { ...node };
  restorations?.undo.push(() => {
    // the walk may have REWRITTEN inside the unwrapped parameter (a polyfillable default):
    // the wrapper restores around what it produced, never around the pre-walk snapshot -
    // that would silently drop the emission
    const mutated = { ...node };
    if (decorators?.length) delete mutated.decorators;
    for (const key of Object.keys(node)) delete node[key];
    Object.assign(node, saved);
    node.parameter = mutated;
  });
  for (const key of Object.keys(node)) delete node[key];
  Object.assign(node, inner);
  markUnwrappedParameterProperty(node);
  if (decorators?.length) node.decorators = decorators;
  restorations?.copies.set(`${ node.type }:${ nodePositionKey(node) }`, { original: saved, property: true });
}

// 1-based `line:col` from oxc's first label via shared offset->line+column helper.
// null when label.start is missing or out of range so the caller can skip the location chunk
export function formatLabelLocation(label, code) {
  const pos = buildOffsetToLineColumn(code)(label?.start);
  return pos && `${ pos.line }:${ pos.column }`;
}

// walk past parens, chain expressions, and TS wrappers - they all forward to
// whatever wraps them, so the semantic parent is past them
function semanticParentNode(metaPath) {
  return peelParenAndTSParentPath(metaPath, SKIPPABLE_WRAPPER_TYPES)?.node;
}

function nonEmptyString(value) {
  return typeof value === 'string' && value.length ? value : null;
}

// Keep disable-line and disable-next-line attached to the same read after rewriting or lowering.
// The printer places a covered statement's directive immediately above it. A standalone
// declaration can also carry a directive from inside its pattern when each level has one
// property; moving it above siblings would disable unrelated reads. Loop headers have no
// separate statement for a declarator. Babel preserves a trailing key comment on the
// lowered member read. Pin the key before the paired lowering and keep the author's
// placement when this is the only pass over the file.
function anchorDisableDirectives({ ast, comments, code, offsetToLine, disabledLines }, pass) {
  if (!disabledLines || disabledLines === true) return null;
  const anchored = new Map();
  const removed = new Set();
  const anchorText = `// ${ DISABLE_NEXT_LINE_DIRECTIVE }`;
  function leadingDirective(comment) {
    return comment.value.trim() === 'core-js-disable-line' ? anchorText
      : lineDisableDirectiveText(comment, true);
  }
  // the covered line of a sole-prop chain, walking single-property patterns down from the
  // declarator's id: the first level whose sole property opens on a covered line; null when a
  // level has siblings or none is covered
  function soleChainCoveredLine(pattern) {
    for (let level = pattern; level?.type === 'ObjectPattern' && level.properties.length === 1;) {
      const [prop] = level.properties;
      if (typeof prop.start !== 'number') return null;
      const line = offsetToLine(prop.start);
      if (disabledLines.has(line)) return line;
      level = prop.value?.type === 'AssignmentPattern' ? prop.value.left : prop.value;
    }
    return null;
  }
  // Standalone sole-property declarations can carry their directive on the statement.
  function hoistTarget(node, parent) {
    if (parent?.type === 'ExportNamedDeclaration' && parent.declaration === node) return parent;
    return isStatementPosition(node, parent) ? node : null;
  }
  // the line-bound directives by the line each one COVERS (the next line for `-next-line`, its own
  // for `-line`), indexed once: both channels below ask "which directives cover this line" per
  // node, and a scan of the comment list per node is quadratic on a file that opts out per statement
  const coveringByLine = new Map();
  if (comments) for (const comment of comments) {
    if (!isLineBoundDisableDirective(comment.value)) continue;
    const covered = directiveCoveredLine(comment, offsetToLine);
    if (covered === null) continue;
    if (!coveringByLine.has(covered)) coveringByLine.set(covered, []);
    coveringByLine.get(covered).push(comment);
  }
  function pinLoopKeys(pattern, root = pattern) {
    while (pattern?.type === 'AssignmentPattern' || pattern?.type === 'RestElement') {
      pattern = pattern.left ?? pattern.argument;
    }
    if (pattern?.type === 'ArrayPattern') for (const element of pattern.elements) pinLoopKeys(element, root);
    if (pattern?.type !== 'ObjectPattern') return;
    for (const prop of pattern.properties) {
      if (prop.type !== 'Property') continue;
      if (typeof prop.start === 'number') {
        // Babel carries a trailing key comment to the lowered member read, even in a loop head.
        const covering = coveringByLine.get(offsetToLine(prop.start));
        if (covering) for (const comment of covering) {
          if (comment.start < root.start || comment.end > root.end) continue;
          prop.disabledLoopKey = lineDisableDirectiveText(comment, false);
          anchored.set(prop, []);
          removed.add(comment);
        }
      }
      pinLoopKeys(prop.value, root);
    }
  }
  if (coveringByLine.size) walkAstNodes({ root: ast, visit(node, parent) {
    if (pass === 'pre' && (node.type === 'ForStatement' || isForXStatement(node))) {
      const head = peelTransparentExpr(node.left ?? node.init);
      if (head?.type === 'VariableDeclaration') for (const declarator of head.declarations) pinLoopKeys(declarator.id);
      else pinLoopKeys(head?.type === 'AssignmentExpression' ? head.left : head);
    }
    if (node.type === 'VariableDeclaration' && node.declarations.length === 1) {
      const target = hoistTarget(node, parent);
      const line = target ? soleChainCoveredLine(node.declarations[0].id) : null;
      if (line !== null) {
        const covering = coveringByLine.get(line);
        if (covering) for (const comment of covering) {
          if (!anchored.has(target)) anchored.set(target, []);
          anchored.get(target).push(leadingDirective(comment));
          removed.add(comment);
        }
      }
    }
  } });
  function ownDirectiveText(node) {
    // A lifted prefix has a zero-width statement at the declaration's insertion point.
    // Its expression still owns the source directive; leaving that comment on the cursor
    // would move it past the new binding and onto an unrelated statement.
    const source = node.type === 'ExpressionStatement' && node.start === node.end ? node.expression : node;
    if (typeof source.start !== 'number') return anchorText;
    const line = offsetToLine(source.start);
    const covering = coveringByLine.get(line) ?? [];
    // Babel can put the semicolon after a trailing disable-line on its own line.
    // The statement takes the directive with it when the next print moves that semicolon.
    const trailing = covering.find(comment => !isNextLineDisableDirective(comment.value) && (source !== node
      ? comment.start >= source.end && /^[\s,;]*$/.test(code.slice(source.end, comment.start))
      : node.type === 'VariableDeclaration' && source.start <= comment.start && comment.end <= source.end
        && /^[\s;\]]*$/.test(code.slice(comment.end, source.end))));
    if (trailing) removed.add(trailing);
    // the directive standing directly above the node: a `-next-line` covering its line with nothing
    // but whitespace or opening parens between them. Splitting a parenthesized sequence
    // gives its first operand a statement host after those parens.
    const own = covering.find(comment => isNextLineDisableDirective(comment.value)
      && comment.end <= source.start && /^[\s(]*$/.test(code.slice(comment.end, source.start)));
    if (!own) return trailing ? leadingDirective(trailing) : anchorText;
    removed.add(own);
    return code.slice(own.start, own.end);
  }
  function retainsLoopLine(node) {
    if (node.type !== 'ForStatement' || node.init?.type !== 'VariableDeclaration' || typeof node.start !== 'number') return false;
    // A lowered inline initializer can still carry its own trailing disable-line.
    // Moving it ahead of the loop would disable every following initializer and its body.
    return coveringByLine.get(offsetToLine(node.start))?.some(comment => !isNextLineDisableDirective(comment.value) && node.init.declarations.some(declaration => declaration.init?.end <= comment.start && /^[\t ]*$/.test(code.slice(declaration.init.end, comment.start))));
  }
  for (const node of disableDirectiveAnchors({ ast, disabledLines, offsetToLine, isLed: retainsLoopLine, settled: anchored })) {
    anchored.set(node, [ownDirectiveText(node)]);
  }
  return anchored.size ? { anchored, removed } : null;
}

// The WASM entry only exposes the standard parser. Eager transfer on native hosts
// reads slices from the original string, while the standard parser replaces lone surrogates.
function parseSource(id, code, lang, sourceType, showSemanticErrors = false) {
  if (oxc.rawTransferSupported?.() && code.isWellFormed()) {
    try {
      // eslint-disable-next-line node/no-sync -- the transform consumes the tree synchronously
      return oxc.parseSync(id, code, { lang, sourceType, showSemanticErrors, rawTransfer: true });
    } catch { /* The runtime may refuse the transfer buffer even on a supported platform. */ }
  }
  // eslint-disable-next-line node/no-sync -- the fallback has the same synchronous contract
  return oxc.parseSync(id, code, { lang, sourceType, showSemanticErrors });
}

// disable-directive state for a (code, ast, comments) snapshot: the offset->line mapper
// plus the parsed line set. `disable-file` only counts above any code - a `'use strict'`
// prologue can precede it, so directives before the cutoff are skipped
function parseDisableState(code, ast, comments) {
  const offsetToLine = buildOffsetToLine(code);
  const firstNonDirective = ast.body[prologueEndIndex(ast.body)];
  const disabledLines = parseDisableDirectives({ comments, offsetToLine, firstStmtStart: firstNonDirective?.start, ast });
  return { offsetToLine, disabledLines };
}

// oxc frames whole lines and the visible lines of multi-line spans, so past this size a frame
// dumps too much source (a minified line, a wide multi-line span) instead of pointing into it
const MAX_CODEFRAME_LENGTH = 4096;

// codeframe is preferred (ASCII pointer with line:col baked in) while it fits
// MAX_CODEFRAME_LENGTH; labels are the fallback so a bundler-less caller still sees WHERE the
// syntax broke. helpMessage tails both paths
function buildParseErrorBody(error, code) {
  const tail = nonEmptyString(error.helpMessage);
  const codeframe = nonEmptyString(error.codeframe);
  // The native frame counts LF. Use the parser label for other ECMAScript line breaks.
  if (codeframe && codeframe.length <= MAX_CODEFRAME_LENGTH && !/[\u2028\u2029]|\r(?!\n)/.test(code)) {
    return tail ? `${ codeframe }\n${ tail }` : codeframe;
  }
  const label = error.labels?.[0];
  const chunks = [];
  if (label) {
    const loc = formatLabelLocation(label, code);
    if (loc) chunks.push(`at ${ loc }`);
    const msg = nonEmptyString(label.message);
    if (msg) chunks.push(msg);
  }
  if (tail) chunks.push(tail);
  return chunks.join('\n');
}

function combineHeadAndBody(head, body) {
  return body ? `${ head }\n${ body }` : head;
}

// warn-path: bundler's `this.warn` hook receives the message standalone, so the brand lives inline
export function formatParseErrorForWarn({ id, error, code }) {
  return combineHeadAndBody(brand(`could not parse ${ id }: ${ error.message }`), buildParseErrorBody(error, code));
}

// throw-path: bundler-less callers rely on `runTransform`'s outer catch to stamp
// `[core-js] [${ id }]` via `tagError`. self-prefixing would double-up the tag
export function formatParseErrorForThrow({ error, code }) {
  return combineHeadAndBody(`could not parse: ${ error.message }`, buildParseErrorBody(error, code));
}

export default function createPlugin(options) {
  // per-instance type resolvers - guardsCache/resolveCache WeakMaps don't leak across
  // plugin instances. shared between transforms WITHIN one instance is safe because
  // Node.js JS is single-threaded; Vite/Rollup contracts serialize transforms per plugin.
  // genuine parallelism (worker_threads, parallel test runs) instantiates separate plugins
  // so each gets its own typeResolvers - no cross-worker mutation race.
  // `currentInjector` is the active per-transform injector, owned by this plugin instance
  // (not module-global). runTransformInner save/restore the slot via try/finally so a
  // re-entrant inner transform leaves the outer's injector intact. adapter and typeResolvers
  // share the same getter so they always see the same per-transform binding state.
  // contract: the save/restore (`previousInjector = currentInjector; ...; finally
  // { currentInjector = previousInjector; }`) is sync-only. async visitor callbacks would
  // observe the WRONG injector after their await point if introduced later - oxc is sync
  // and all current visitors are sync. enforce by inspection
  let currentInjector = null;
  // The active file owns both directive coverage and the native reads its guards observe.
  let currentReadPolicy = null;
  const [bundler, providerOptions] = splitOption(options, 'bundler');
  const estreeAdapter = createEstreeAdapter({
    getInjector: () => currentInjector,
    nestedTSRuntimeDeclarations: () => currentNestedTSRuntimeDeclarations ?? true,
    method: providerOptions.method,
    isOptedOut: (node, receiver = false) => !!currentReadPolicy?.isDisabled(node, receiver),
    getNativeRealmReads: () => currentReadPolicy?.nativeRealmReads,
    // the build's backing of a global or static (`served`), and the set it is configured for (`available`);
    // the resolver's half is destructured below, so it is read lazily like `getPackages`
    resolvePure,
    globalEntryIsProvided: name => globalEntryIsProvided(name),
    isEntryCarried: entry => isEntryCarried(entry),
    isEntryAvailable: entry => isEntryAvailable(entry),
    getMutatedStatics: () => currentMutatedStatics,
    getWrittenContainerSlots: () => currentWrittenContainerSlots,
    getContainerSlotIndex: () => currentContainerSlotIndex,
    getMutationRoots: () => currentMutationRoots,
    // lazy: `packages` is destructured from the resolver below; transforms run after
    getPackages: () => packages,
    resolveStaticKey: (...args) => typeResolvers.resolveClaimableComputedKeyName(...args),
    parameterCallSites: (...args) => typeResolvers.parameterCallSites(...args),
    collectBindingReferences: (...args) => typeResolvers.collectBindingReferences(...args),
    returnedObjectStaysLocal: (...args) => typeResolvers.returnedObjectStaysLocal(...args),
    resolveConstantSelection: (...args) => typeResolvers.resolveConstantSelection(...args),
  });
  const typeResolvers = createResolveNodeType(nodeType, types, {
    // guarded alias hints must not feed the type channel - see the babel twin
    // `useStart` and `useBinding` anchor the injector's name-keyed view - see the babel twin
    getPolyfillBindingEntry(scope, name, useStart = null, useBinding = null) {
      return usableAliasInfo(currentInjector?.getBindingInfo?.(name, useStart, useBinding))?.entry ?? null;
    },
    getPolyfillBindingHint(scope, name, useStart = null, useBinding = null) {
      return usableAliasInfo(currentInjector?.getBindingInfo?.(name, useStart, useBinding))?.hint ?? null;
    },
    isReassignedBinding: (name, binding) => currentInjector?.isReassignedBinding?.(name, binding) ?? false,
    // a monkey-patched static no longer returns its known type - drop the static-call return narrow
    // to generic so a patched `Array.from(x).at(0)` isn't type-locked to `_atMaybeArray`
    isMutatedStatic: (object, key, read) => estreeAdapter.isMutatedStaticSlot(object, key, read),
    isWrittenContainerSlot: (...args) => estreeAdapter.isWrittenContainerSlot(...args),
    getDecisionAdapter: () => estreeAdapter,
    spellsMemberKey: key => currentMemberKeyNames?.has(key) ?? true,
    nestedTSRuntimeDeclarations: () => currentNestedTSRuntimeDeclarations ?? true,
    getCensusReferenceNodes: () => currentReferenceNodesByName,
    // estree-toolkit OVER-HOISTS `namespace N { export var x }` bindings to the enclosing
    // program / function scope and files a class static block's on the class scope - a raw
    // lookup surfaced the block's twin for a use OUTSIDE the block and narrowed the outer
    // binding to the WRONG flavor. position-aware (the mirror of the detect adapter's
    // over-hoist filter): with a use path, the block's binding only shadows uses INSIDE its
    // block; without one (path-less resolver routes) it is dropped conservatively - generic
    // dispatch, never a wrong narrow. babel scopes both blocks correctly and keeps the
    // factory's raw default
    getScopeBinding(scope, name, path = null) {
      // shared visible-binding canon (the walk the detect adapter runs): a case-block lexical or
      // over-hoisted namespace binding that doesn't cover the use continues the lookup ABOVE it,
      // so an outer same-name binding the use actually reads still narrows (babel scopes these
      // regions natively). `path` keeps frame-scope lookups position-aware among same-name shadows
      const binding = closestVisibleNativeBinding(scope, name, path);
      if (!binding) return binding;
      // the traversal has yet to reach a later declaration, so its path has no scope. a declarator stands in the
      // scope that declares its name, and so does a parameter
      if (binding.path?.type === 'VariableDeclarator' || binding.kind === 'param') binding.path.scope ??= binding.scope;
      // a namespace- or static-block-scoped binding consulted WITHOUT a position cannot prove the
      // use sits inside its block - drop conservatively (generic dispatch, never a wrong narrow)
      if (!path && varScopeBlockOfBinding(binding)) return null;
      // drop estree-toolkit's phantom declaration-violations (over-hoisted namespace twin,
      // for-init self) so the resolver's reassignment gates don't abandon a sound narrow
      // babel performs; path-preserving, so real reassignment paths still reach
      // `findPrecedingBlockAssignment`
      return withoutPhantomDeclarationViolations(binding);
    },
  });

  // the host names itself through upstream unplugin's `framework`, and that union is wider than
  // the bundlers this package ships for: an unknown value degrades to generic handling
  // (`isWebpack = false`) instead of hard-crashing every transform, and says so once
  if (bundler !== undefined && bundler !== null && !KNOWN_BUNDLERS.has(bundler)) {
    const list = [...KNOWN_BUNDLERS].map(b => `'${ b }'`).join(', ');
    // eslint-disable-next-line no-console -- first-run diagnostic
    console.warn(brand(`unknown bundler ${ JSON.stringify(bundler) } - falling back to generic handling (supported: ${ list })`));
  }

  const {
    resolver,
    createDebugOutput,
    method,
    absoluteImports: absoluteImportsOption,
    importStyle: importStyleOption,
  } = createPolyfillResolver(providerOptions, {
    typeResolvers,
    // the per-file mutation census the ENTRY choice consults - see the babel twin
    isMutatedStatic: (object, key) => estreeAdapter.isMutatedStatic(object, key),
    // ... and its escape twin, one file-wide answer per ctor NAME, off the same census
    isEscapedCtor: (name, heldInSlot, own) => currentEscapedCtorNames?.has(name, heldInSlot, own) === true,
    handsOutCtor: (name, cls) => currentEscapedCtorNames?.handsOut(name, cls) === true,
    readsUnnamedStatic: name => currentEscapedCtorNames?.readsUnnamedStatic(name) === true,
    isGlobalInjected: providerOptions.method === 'usage-global' && !providerOptions.shouldInjectPolyfill
      && !providerOptions.include && !providerOptions.exclude ? name => currentInjector?.globalImports.has(name) === true : null,
    astPredicates: {
      isMemberLike: path => path.node?.type === 'MemberExpression',
      isSpreadElement: node => node?.type === 'SpreadElement',
    },
  });

  const snapshots = new SnapshotCache({ debug: !!createDebugOutput });
  const absoluteImports = absoluteImportsForHost(absoluteImportsOption, bundler);
  const {
    mode,
    pkg,
    packages,
    getModulesForEntry,
    staticEntryNeedsReceiver,
    getCoreJSEntry,
    isEntryAvailable,
    isEntryCarried,
    globalEntryIsProvided,
    isEntryNeeded,
    resolveUsage,
    resolvePure: resolvePureUnfiltered,
    resolvePureOrGlobalFallback,
  } = resolver;
  // per-transform mutated-statics set, readable by the factory-scoped adapter / resolvePure
  // filter (the transform-local const cannot be closed over from here)
  let currentMutatedStatics = null;
  // the census's escape half, by NAME - strings alone, so the per-file tree stays releasable
  let currentEscapedCtorNames = null;
  // typing asks a YES/NO about ONE namespace, and the cheap census the shared walk already produced
  // answers it: its target roots are a SUPERSET of what a scoped walk could attribute, so a namespace
  // none of them names is provably untouched, and an over-report only degrades a narrow (over-inject,
  // the safe direction in usage-global). the scoped pre-pass stays where its completeness is required
  let currentMutationRoots = null;
  let currentWrittenContainerSlots = null;
  let currentContainerSlotIndex = null;
  // the census's member-key names, which gate the type layer's install walk (`spellsMemberKey`)
  let currentMemberKeyNames = null;
  // does the file declare a TS runtime binding below its top level (the census's
  // `nestedTSRuntimeDeclarations`)? gates every binding lookup's climb for one
  let currentNestedTSRuntimeDeclarations = null;
  let currentReferenceNodesByName = null;
  // a static the user monkey-patches must never bind to the frozen receiver-less import:
  // every pipeline (member emission, destructure props, param synth) resolves through this
  // filter, so the read keeps flowing through the substituted constructor instead - save a read
  // the write does not speak for (`isDeoptedStaticRead`): the detect it computes from and a read
  // running before every write of the pair, which take what this build serves. `read` - the read where the
  // caller holds it apart from `path` (the adapter's `served`)
  function resolvePure(meta, path, read = undefined) {
    return isDeoptedStaticRead({ meta, adapter: estreeAdapter, path, read }) ? null : resolvePureUnfiltered(meta, path);
  }
  // `isWebpack` here is a behavior flag for the chunk-loader contract (see
  // `isChunkLoaderBundler` for the bundler set + rationale)
  const isWebpack = isChunkLoaderBundler(bundler);

  // Reserve the generation before parsing so a declined pre also supersedes its predecessor.
  function beginSnapshot(id, environment, request) {
    const entry = {};
    snapshots.store(id, entry, environment, request);
    return entry;
  }

  function runTransform(code, id, pass = 'single', environment = '', hostOptions = {}) {
    try {
      // thread the host's context through to runTransformInner so a warning reaches the
      // bundler's diagnostic channel. Only `warn` is required (see esbuildSetup in host-loading.js).
      // injector save/restore happens INSIDE runTransformInner so early-returns before
      // its installation point don't disturb a re-entrant outer transform's slot
      return runTransformInner.call(this, code, id, pass, environment, hostOptions);
    } catch (error) {
      tagError(error, id);
      throw error;
    }
  }

  // pipeline orchestrator: shared pre-amble (parse, injector setup, scan, sentinel recognition,
  // module-injector wiring, finalize closure) then mode dispatch through inner functions
  // (`runEntryGlobal` / `runUsageGlobal` / `runUsagePure`) which close over the pre-amble
  // state. mode bodies kept as inner functions for closure sharing - extracting them to
  // top-level would force passing 12+ closures explicitly with no readability gain
  // eslint-disable-next-line max-statements -- pipeline orchestrator + mode dispatcher
  function runTransformInner(code, id, pass, environment, hostOptions) {
    // defensive guard for direct callers (bundlers always pass valid strings)
    if (typeof code !== 'string' || typeof id !== 'string') return null;
    if (isCoreJSFile(id, packages)) return null;
    // a declaration file emits nothing to polyfill - see `isDeclarationFile`
    if (isDeclarationFile(id)) return null;
    // entry-global resolves `import 'core-js'` once per file; neither defer-imports nor
    // snapshot inheritance apply. wrapper only dispatches pass='single' for this method,
    // but defensively pin it here so direct callers (tests, bespoke integrations) can't
    // end up with an empty output from `deferImports=true` suppressing resolution.
    if (method === 'entry-global') pass = 'single';
    // usage-pure rewrites source text in `pre` (e.g. `arr.flat()` -> `_flat(arr).call(arr)`),
    // so its pre output references the polyfill binding. emit that import INLINE in pre rather
    // than deferring it to post: a post pass that bails (a `core-js-disable-file` directive or
    // other skip-eligibility appearing between passes) or runs without the pre snapshot
    // (persistent-cache eviction, fresh worker, `--force`) would otherwise leave the pre rewrite
    // dangling with no import -> ReferenceError. inline imports keep pre's output self-contained
    // and re-detectable: post re-scans them as existing and dedups (see ImportInjector's pure-import
    // difference against `existingPureImports`), so the combined set stays single-emitted.
    // usage-global only injects side-effect imports (no text rewrite), so a dropped post leaves a
    // missing polyfill rather than a dangling reference - it keeps deferring so post emits the
    // canonical merged side-effect block once
    const deferImports = pass === 'pre' && method !== 'usage-pure';
    const pending = pass === 'pre' ? beginSnapshot(id, environment, hostOptions.request) : null;
    let inherit = null;
    // did the inherited pre-pass actually rewrite the source (and thus emit a content-bearing
    // map)? a no-op pre (usage-global detection only) emits no map, so post must NOT chain
    let inheritedPreRewrote = false;
    let inheritedMutatedStatics = null;
    let inheritedMutatedOutCode = null;

    // strip bundler query/hash suffix before passing the id to oxc-parser - oxc infers
    // the parser language from the extension and would otherwise see e.g. `tsx?import`
    // and reject the TypeScript syntax silently. SFC virtual ids embed the language hint
    // INSIDE the query (`?vue&type=script&lang=ts`); `liftSfcLangSuffix` recovers it onto
    // the post-strip id so the right parser fires
    const cleanId = liftSfcLangSuffix(id);
    // The id and explicit host supply the parse goal; a loader can override its syntax dialect. What the
    // file IS, and how the injection is spelled, are the format owner's below, and they read
    // the body this parse produces.
    const sourceDialect = sourceDialectOf(cleanId, hostOptions.loader, hostOptions.moduleType);
    // strip leading BOM(s) before parsing - oxc rejects BOM-prefixed shebangs, and
    // offsetting AST positions would corrupt every transform. The output does NOT carry a
    // BOM (babel alignment); the map restores first-line columns and the exact input below.
    // `stripLeadingBOMs` drops the whole leading run so a sibling plugin's per-pass prepend
    // doesn't leave residual BOM bytes mid-prefix
    const originalSource = code;
    code = stripLeadingBOMs(code);

    // peek-then-commit: read snapshot WITHOUT removing it so a sibling-plugin-injected
    // `// core-js-disable-file` directive between pre and post (caught by `parseDisableDirectives`)
    // can bail without leaking pre's deferred imports. `snapshots.take(id)` commits only AFTER
    // the disable check passes - bail paths leave the snapshot intact for a subsequent retry
    if (pass === 'post') {
      const stored = snapshots.peek(id, environment, hostOptions.request);
      hostOptions.requires = stored.requires?.slice();
      hostOptions.stale = stored.stale;
      inherit = stored.snapshot;
      inheritedPreRewrote = stored.preRewroteSource;
      inheritedMutatedStatics = stored.mutatedStatics;
      inheritedMutatedOutCode = stored.mutatedOutCode ?? null;
    }
    // the resolver's AST-keyed WeakMap caches describe the tree we are about to replace, so
    // they go before the parse. `createClassHelpers` is per-transform-fresh below; only the
    // persistent resolver needs clearing here
    typeResolvers.reset();
    const checkGoal = !sourceDialect.esm && sourceDialect.parseGoal === 'module';
    let parsed = parseSource(cleanId, code, sourceDialect.lang, sourceDialect.parseGoal, checkGoal);
    let [fatal] = parsed.errors?.filter(e => e.severity === 'Error') ?? [];
    // Retry unpinned ids only after an error. Semantic checks expose strict-only failures
    // such as legacy octals and duplicate parameters; CommonJS also allows a top-level return.
    // A successful Script is never re-read as Module: `await(import(x))` can call a function
    // named `await` there. Explicit ESM hosts and otherwise `.mjs` / `.mts` remain pinned.
    if (fatal && !sourceDialect.esm) {
      for (const retryGoal of ['script', 'commonjs', 'module']) {
        if (retryGoal === sourceDialect.parseGoal) continue;
        const retried = parseSource(cleanId, code, sourceDialect.lang, retryGoal, checkGoal);
        if (!retried.errors?.some(e => e.severity === 'Error')) {
          [parsed, fatal] = [retried, undefined];
          break;
        }
      }
    }
    // Semantic diagnostics select a valid alternate goal, not a new typechecking gate.
    // OXC also reports TS declaration/implementation errors that this binding leaves to tsc.
    // If no goal fixes the error, retain the original syntax parser's acceptance and diagnostics.
    if (fatal && checkGoal) {
      parsed = parseSource(cleanId, code, sourceDialect.lang, sourceDialect.parseGoal);
      [fatal] = parsed.errors?.filter(e => e.severity === 'Error') ?? [];
    }
    if (fatal) {
      // emit a tagged breadcrumb so the user knows core-js saw the bad source first.
      // a caller without a `warn` hook (direct tests / bare invocations - index.js hands one in
      // for every bundler) gets a throw instead, so the breadcrumb propagates
      // rather than silently dropping the file
      if (typeof this?.warn !== 'function') throw new Error(formatParseErrorForThrow({ error: fatal, code }));
      this.warn(formatParseErrorForWarn({ id, error: fatal, code }));
      return null;
    }
    const { comments, program: ast } = parsed;
    const stayedPragmaValues = new Map();
    const leadingPragmas = leadingFileComments(comments, code, ast.hashbang?.end, true, 0, stayedPragmaValues);
    const printComments = stayedPragmaValues.size
      ? comments.map(comment => {
        const next = stayedPragmaValues.get(comment);
        return next !== undefined && next !== comment.value ? { ...comment, value: next } : comment;
      })
      : comments;

    // the disable directives are read off the PRISTINE tree, ahead of the minifier split below:
    // a `-next-line` over a collapsed statement spans the whole statement the author wrote, so
    // every product it splits into stays covered (the babel leg reads them in this order too)
    const { offsetToLine, disabledLines } = parseDisableState(code, ast, comments);
    if (disabledLines === true) return null; // entire file disabled
    // commit the peeked snapshot now that disable-check passed. the entire-file-disabled bail
    // and the fatal-parse bail both keep the snapshot in cache so a retry (sibling-plugin re-
    // emit, watchChange re-run) can still consume it - `take()` only after both checks pass
    if (pass === 'post') snapshots.take(id, environment, hostOptions.request);

    // Usage builds scopes up front. Entry prepares only if its prefix extraction needs scopes.
    // Only TS parser languages can produce signatures whose patterns the crawler cannot walk.
    const readsCensus = methodReadsUsageCensus(method);
    const patternRestorations = sourceDialect.lang === 'jsx' ? null : { undo: [], copies: new Map() };
    if (readsCensus && patternRestorations) neutralizeUnwalkedParamPatterns(ast, patternRestorations);

    // the format owner answers both halves at once, from the id, the body and the goal the parse
    // actually used. the write-back is load-bearing in BOTH directions - a CommonJS id can carry
    // ESM, and a Module parse can still yield a script by its body. the LANGUAGE half lands here,
    // never the emission option. `ast.sourceType` still carries the accepted parse goal here:
    // `script` may run bare, while `commonjs` explicitly supplies a function wrapper.
    const formatOptions = {
      id: cleanId,
      program: ast,
      declaredSourceType: ast.sourceType,
      // An unpinned, markerless require-output file can share its top level with another script.
      mayRunAsScript: !sourceDialect.esm && importStyleOption === 'require',
      moduleType: hostOptions.moduleType,
      importStyleOption,
      // only this method removes an ESM statement, and only the entry shape it recognises; a
      // statement the author opted out of is not removed either, so it still holds the spelling
      consumesESM: method === 'entry-global'
        ? node => isConsumedEntryImport(node, getCoreJSEntry, isDisabled)
        : null,
    };
    let format;

    const readPolicy = { isDisabled, nativeRealmReads: null };
    function isDisabled(node, receiver = false) {
      return !!readPolicy.nativeRealmReads?.(node)
        || disabledLines !== null && isDisabledByLines(node, disabledLines, offsetToLine, receiver);
    }

    // pre-walk for `Object.key` monkey-patches. cheap single AST traversal; result consulted
    // by `usagePureCallback` before substituting matching property reads. the polyfill import
    // is a `const` binding - user's mutation reaches the original global but not the import,
    // so substituting reads after a `[Array.from] = X` / `Array.from = X` would silently
    // diverge from the un-transformed source's behavior. usage-global is unaffected (polyfill
    // installs on the same global slot, user's mutation overlays cleanly)
    // the shared read canons consult the live `currentMutatedStatics` slot through the adapter;
    // a re-entrant inner transform must not see the outer file's set while collecting - null the
    // slot for exactly the collection window
    // ONE raw walk collects format, name reservation and shape facts before the minifier split.
    // The format reducer publishes FIRST, after collection: subsequent results and scoped walks
    // must see the resolved language goal before consulting the memoised strictness model.
    // Entry-global collects format and minifier-sequence facts; the remaining reducers belong to the usage lanes
    const optionalCalls = [];
    function publishFormat(moduleFormat) {
      format = resolveModuleFormat({ ...formatOptions, moduleFormat });
      ast.sourceType = format.sourceType;
    }
    const plainEntry = !readsCensus && collectPlainEntryCensus(ast, publishFormat);
    if (!readsCensus) clearProgramBindingFacts(ast, true);
    const fileCensus = plainEntry || collectFileCensus(ast, [
      moduleFormatReducer(publishFormat),
      minifierSequenceReducer(),
      // Only TS/TSX can contain the instantiations collected by this raw census.
      ...sourceDialect.lang !== 'jsx' && code.includes('?.') ? [{
        visit(node) {
          if (node.type === 'CallExpression' && optionalCallInstantiationCallee(node)) optionalCalls.push(node);
        },
        result() { return {}; },
      }] : [],
      // Capture the source ranges a pure rewrite may consume before any nodes are replaced.
      ...method === 'usage-pure' && comments.length ? [{
        visit(node) {
          if (node.type === 'CallExpression') markMemberCallComments(node, comments, code);
          if (node.type !== 'AssignmentPattern') return;
          const first = sortedPrefixLength(comments, comment => comment.start < node.left.end);
          if (first < comments.length && comments[first].start < node.end) {
            (ast.defaultCommentSpans ??= []).push([node.right.start, node.end]);
          }
        },
        result() { return {}; },
      }] : [],
      ...readsCensus ? [
        bindingNamesReducer(),
        escapedCtorReferencesReducer({
          packages,
          isOptedOut: disabledLines?.size ? isDisabled : null,
          preserveRealmReads: method === 'usage-pure',
          collectReferenceNodes: method === 'usage-global',
          publishWriteFacts: method === 'usage-global',
          publishNoTSParamProps: !patternRestorations?.undo.length,
        }),
        restSentinelNamesReducer(),
        memberKeyNamesReducer(),
        mutationShapesReducer(packages, method === 'usage-pure'),
        ctorAliasShapesReducer(),
        proxyWriteOriginsReducer(),
        nestedTSRuntimeDeclarationsReducer(),
        patternOrderReducer(),
      ] : [],
    ], { entry: !readsCensus });
    readPolicy.nativeRealmReads = fileCensus.nativeRealmReads;
    // Apply only the indexed positions, before any scoped walk. The census keeps the original
    // operands; splitting only re-parents them. Product spans preserve directive and entry sites.
    let splitChanged = false;
    const minifierPlan = planMinifierSequenceSplit(ast, { census: fileCensus, onDropLiteral() { splitChanged = true; } });
    const listEdits = new Map();
    for (const { statements, host, key, statement, products } of minifierPlan) {
      if (statements) {
        if (!listEdits.has(statements)) listEdits.set(statements, new Map());
        listEdits.get(statements).set(statement, products);
      } else {
        host[key] = { type: 'BlockStatement', body: products };
        splitChanged = true;
      }
    }
    replaceSequenceStatements(listEdits);
    const { importStyle } = format;
    // ONE scoped pre-pass walk carries both lanes: the mutation classification and the ctor-alias
    // sites registered further below. the alias lane rides along for BOTH usage methods, so the
    // walk runs whenever either lane has something to collect
    const prePassArgs = {
      ast,
      adapter: estreeAdapter,
      census: fileCensus,
      resolveStaticKey: (node, scope, path) => typeResolvers.resolveClaimableComputedKeyName(node, scope, path),
      collectMutations: method === 'usage-pure',
      isDisabled: method === 'usage-pure' || method === 'usage-global' ? isDisabled : null,
    };
    let prePass = null;
    // the census's verdict on nested TS runtime declarations gates every binding lookup's climb for one
    // (`wrapScopeBindingLookup`), the pre-pass's included: held for that window here, and with the other
    // per-transform slots below
    const outerNestedTSRuntimeDeclarations = currentNestedTSRuntimeDeclarations;
    currentNestedTSRuntimeDeclarations = fileCensus.nestedTSRuntimeDeclarations ?? null;
    // Disabled writes already choose native constructor identity during this prepass.
    const outerReadPolicy = currentReadPolicy;
    currentReadPolicy = readPolicy;
    try {
      // mutation collection is INJECTION policy only, so usage-pure only: a global-flavor bail here
      // would drop an import instead of adding one. the typing side asks the same data separately
      // and lazily (below)
      if (method === 'usage-pure') {
        // BOTH per-file records the shared read canons consult are hidden for this window: the
        // mutation set for the reason above, and the container-slot record because the walk that
        // REGISTERS a patch through a written slot would otherwise bail on the very record its own
        // writes feed. a re-entrant inner transform used to read the OUTER file's map here
        const outerMutatedStatics = currentMutatedStatics;
        const outerEscapedCtorNames = currentEscapedCtorNames;
        const outerWrittenContainerSlots = currentWrittenContainerSlots;
        const outerContainerSlotIndex = currentContainerSlotIndex;
        currentMutatedStatics = null;
        currentEscapedCtorNames = null;
        currentWrittenContainerSlots = null;
        currentContainerSlotIndex = null;
        try {
          prePass = collectPrePassSites(prePassArgs);
        } finally {
          currentMutatedStatics = outerMutatedStatics;
          currentEscapedCtorNames = outerEscapedCtorNames;
          currentWrittenContainerSlots = outerWrittenContainerSlots;
          currentContainerSlotIndex = outerContainerSlotIndex;
        }
      } else if (prePassArgs.isDisabled) prePass = collectPrePassSites(prePassArgs);
    } finally {
      currentNestedTSRuntimeDeclarations = outerNestedTSRuntimeDeclarations;
      currentReadPolicy = outerReadPolicy;
    }
    let mutatedStatics = prePass?.mutated ?? null;
    // pre+post: union PRE's mutation set into post's own recompute. the keys are semantic
    // slot names, so they survive sibling rewrites of the receiver text that the prepass
    // cannot re-derive - babel's CJS lowering between the phases turns the pre-substituted
    // `_globalThis.Map = shim` into `_g.default.Map = shim`, and losing the taint would
    // substitute ponyfills over the user's runtime patch. union, not replace: a sibling
    // may also INTRODUCE mutation shapes after pre
    if (inheritedMutatedStatics?.size) {
      mutatedStatics = mergeMutatedStatics(inheritedMutatedStatics, mutatedStatics, {
        sameOutput: typeof inheritedMutatedOutCode === 'string' && inheritedMutatedOutCode === originalSource,
      });
    }

    // Fallback diagnostics below share the debug output created after resolver setup.
    let debugOutput = null;
    let retainedPureEntries;
    const injector = new ImportInjector({
      pkg,
      packages,
      mode,
      emitsGlobalModules: method !== 'usage-pure',
      absoluteImports,
      importStyle,
      inherit,
    });
    // typeResolvers' `getPolyfillBindingEntry` AND estreeAdapter's `polyfillHint` close over the
    // plugin instance's `currentInjector` slot; `resolvePure` + the adapter close over the
    // `currentMutatedStatics` slot. save/restore ALL per-transform slots together via try/finally
    // (closing at runTransformInner's tail) so a re-entrant inner transform leaves the outer's slots
    // intact - the early-return guards above (typeof/isCoreJSFile/disable-file/parse-fail) run BEFORE
    // the save and never touch them. every slot the adapter exposes belongs to the set, including
    // the written-container map: a slot left behind by an inner transform outlives the file it
    // describes. cross-transform AST node identity won't carry through (ASTs differ per transform),
    // so resolver's WeakMap caches don't observe the swap. `import _Promise from
    // '.../constructor'; _Promise.resolve(1)` recognises `_Promise` as a proxy-global for the
    // Promise constructor and rewrites to `_Promise$resolve(1)` (matches babel adapter behavior)
    const previousInjector = currentInjector;
    const previousReadPolicy = currentReadPolicy;
    const previousMutatedStatics = currentMutatedStatics;
    const previousEscapedCtorNames = currentEscapedCtorNames;
    const previousMutationRoots = currentMutationRoots;
    const previousWrittenContainerSlots = currentWrittenContainerSlots;
    const previousContainerSlotIndex = currentContainerSlotIndex;
    const previousMemberKeyNames = currentMemberKeyNames;
    const previousNestedTSRuntimeDeclarations = currentNestedTSRuntimeDeclarations;
    const previousReferenceNodesByName = currentReferenceNodesByName;
    const previousClassStaticHost = estreeAdapter.resolveClassStaticHost;
    currentInjector = injector;
    currentReadPolicy = readPolicy;
    currentMutatedStatics = mutatedStatics;
    currentEscapedCtorNames = fileCensus.escapedCtorNames ?? null;
    currentMutationRoots = fileCensus.mutationRoots ?? null;
    currentWrittenContainerSlots = fileCensus.writtenContainerSlots ?? null;
    currentContainerSlotIndex = fileCensus.containerSlotIndex ?? null;
    currentMemberKeyNames = fileCensus.memberKeyNames ?? null;
    currentNestedTSRuntimeDeclarations = fileCensus.nestedTSRuntimeDeclarations ?? null;
    currentReferenceNodesByName = method === 'usage-global' && !splitChanged && !listEdits.size
      ? fileCensus.referenceNodesByName ?? null : null;
    try {
      // The source census reserves bindings and references at every nesting level,
      // including names declared by an earlier pass.
      const { names: bindingNames, restSentinelNames } = fileCensus;
      // every install's never-run answer is settled on the tree as the source wrote it, before a render
      // rebuilds the node an install stands in
      settleCensusWrites({ mutatedSet: mutatedStatics, adapter: estreeAdapter });
      if (readsCensus) injector.seedReservedNames(bindingNames);
      // user-owned global-object slot names the raw identifier scan above misses: computed
      // STRING-key member spellings (`globalThis['_ref']`) and string-key mutator writes
      // (`Object.defineProperty(self, '_ref', ...)`) - a script-scope `var _ref` temp would
      // alias and clobber the slot
      if (readsCensus) injector.seedReservedNames(fileCensus.memberKeyNames);
      injector.seedReservedNames(mutatedGlobalSlotNames(mutatedStatics));
      // a rest-destructure sentinel is DECLARED by the rewritten pattern itself
      // (`{ polyKey: _unusedN, ...rest }`), so it comes from the census' sentinel-position names
      // (bound there, read nowhere) and the injector validates the generator shape before
      // re-arming its idempotency skip. that question - "did WE emit this sentinel" - has
      // nothing to do with the phase: gated on `post`, a re-transform of our own output (the
      // ordinary pass is `single`) re-extracted the previous sentinel as a live binding and
      // minted a fresh one, growing the file on every pass. and it is a question of POSITION,
      // not of name shape: a user's `var _unused = 1`, or a `{ at: _unused2, ...rest }` whose
      // `_unused2` is read, adopted on the shape alone, silenced a rest-destructure rewrite
      if (readsCensus && hasCoreJSImport(ast, packages)) injector.adoptUnusedNames(restSentinelNames);
      // the change tracker: body surgery and node normalization leave no text trace,
      // so the abstain decision reads these
      let astSweptImports = false;
      let astNormalized = false;
      let deferredImportSyntax;
      let deferredLoads;
      let programPath = prePass?.programPath;
      if (method !== 'entry-global') {
        const removed = new Set();
        const local = new Set();
        let programReassignments = null;
        function ensureProgramScope() {
          if (!programPath) {
            traverse(ast, {
              $: { scope: true },
              Program(path) {
                programPath = path;
                this.stop();
              },
            });
          }
          return programPath.scope;
        }
        injector.latePureNamespaces = scanExistingCoreJSImports(ast, {
          getProgramScope: ensureProgramScope,
          adapter: estreeAdapter,
          importStyle,
          absoluteImports,
          previousImports: absoluteImports && inherit?.importStyle === importStyle ? inherit.importInfoByName : null,
          isDisabled,
          mode,
          // the user's global import is REMOVED here and re-emitted through `addGlobalImport`,
          // so nothing may suppress it as already-present. the DEFER pass leaves user global
          // imports COMPLETELY alone (no removal, no registration): its own emission is
          // deferred to post, so removing here would strand the file import-less if the post
          // pass never lands (evicted snapshot / sibling bail / watch-mode re-run)
          onLocalRequire: node => local.add(node),
          onGlobalImport: (mod, node, modPkg) => {
            if (deferImports) {
              // Post consumes this statement. Its load syntax is not a usage, but
              // an indirect require's effect prefix still runs and needs detection.
              (deferredLoads ??= new Set()).add(node);
              return;
            }
            injector.addGlobalImport(mod, modPkg);
            removed.add(node);
          },
          // a user binding the file WRITES through is poisoned as a dedup target - the
          // census' assignedNames is the reassignment fact this leg has (babel reads its
          // scope's constantViolations for the same gate)
          onPureImport(entry, name, sourceMode, initialized, shadowedHome) {
            // A pre-emitted import still belongs in the report when its name cannot be reused at an early call.
            if (createDebugOutput && inherit?.pure.get(`${ sourceMode }/${ entry }`) === name) {
              (retainedPureEntries ??= new Set()).add(entry);
            }
            let reassigned = false;
            if (fileCensus.assignedNames?.has(name)) {
              const binding = estreeAdapter.getBinding({ scope: ensureProgramScope(), name, path: programPath });
              const declarator = binding?.node?.type === 'VariableDeclarator' ? binding.node : null;
              programReassignments ??= buildScopeReassignmentIndex(ast, isSloppyAtPath(programPath));
              reassigned = !binding || !!binding.constantViolations?.length
                || Boolean(programReassignments.get(name)?.some(site => site !== declarator));
            }
            injector.registerUserPureImport(entry, name, {
              mode: sourceMode,
              initialized,
              shadowedHome,
              reassigned,
            });
          },
          packages,
          pkg,
        });
        if (deferredLoads) {
          const prefixes = extractEntrySideEffectPrefixes(ast, deferredLoads, estreeAdapter, programPath);
          deferredImportSyntax = new Set();
          for (const node of deferredLoads) walkAstNodes({
            root: node,
            visit(part) {
              if (prefixes.get(node)?.includes(part)) return false;
              deferredImportSyntax.add(part);
            },
          });
        }
        if (removed.size || local.size) {
          // a plain import / require splices from the AST too - `await import(...)` would otherwise drag
          // Promise polyfills via the syntax visitor after its statement is gone from output. an indirect-
          // require (`0, (spy(), require)('core-js/X')`) keeps its side-effect prefix (outer sequence AND
          // callee) as bare statements via the same rewriter the entry path uses; the node STAYS in the
          // AST re-pointed at that prefix, so the syntax visitor still polyfills any usage inside the kept
          // prefix (`(arr.includes(1), require)(...)` -> `es.array.includes` injected)
          const replacements = new Map();
          const terminator = removedPrologueTerminator(ast.body, removed);
          const edits = removed.union(local);
          const prefixes = extractEntrySideEffectPrefixes(ast, edits, estreeAdapter, programPath);
          for (const node of edits) {
            const sePrefix = prefixes.get(node) ?? [];
            if (local.has(node)) sePrefix.push(entryRequireTail(node));
            if (sePrefix.length) {
              const [first, ...rest] = sePrefix;
              node.expression = first;
              replacements.set(node, [node, ...rest.map(expressionStatement)]);
            } else if (node === terminator) {
              node.expression = literal(0);
              replacements.set(node, [node]);
            }
          }
          astSweptImports = true;
          ast.body = ast.body.flatMap(node => edits.has(node) ? replacements.get(node) ?? [] : [node]);
        }
      }
      // the one report of a `pre+post` file goes out at post, off a collector of its own: every note
      // pre could make, post makes again from its own parse of pre's output
      debugOutput = createDebugOutput?.() ?? null;
      // the format owner's two reports, emitted once the debug sink exists. the babel leg says the
      // same words through the same channel: what the source SPELLS is one answer, and a user
      // comparing the two legs must not have to read two different diagnostics for it
      if (format.requireDeclined) {
        debugOutput?.warn('the file binds `require` itself, so the injected imports stay ESM');
      }
      if (format.sourceIsMixed) {
        debugOutput?.warn('the source mixes ESM and CommonJS, so its output is mixed whatever the injection spells');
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
        getEmitted() {
          const entries = injector.emittedPolyfills();
          return retainedPureEntries ? [...new Set([...entries, ...retainedPureEntries])] : entries;
        },
      });

      // resolve a bare global name (`Array`, `Promise`, `globalThis`) to its pure polyfill
      // binding info; null when not polyfillable as a global. shared between the usage-pure
      // callback and the destructure emitter
      // the destructure plans hold the pattern slot, never a path to it - and need none: the ENTRY a
      // ctor resolves to is a per-FILE answer, the same one every other reference to the name gets
      function resolveGlobalPolyfill(name) {
        const pure = resolvePure({ kind: 'global', name }, null);
        return pure && pure.kind !== 'instance' ? pure : null;
      }

      function injectPureImport(entry, hint) {
        return injector.addPureImport(entry, hint);
      }

      // shared mutated-key enrichment: see `enrichMutatedStatics` for the model
      if (method === 'usage-pure') {
        enrichMutatedStatics({
          mutatedStatics,
          resolvePure: resolvePureUnfiltered,
          injectPureImport: (entry, hint) => injectPureImport(entry, hint),
        });
      }
      // early ctor-alias registration (visit-order independence) - see the babel twin. BOTH
      // usage modes: pure folds through the hints, usage-global resolves its injections. the sites
      // rode the pre-pass walk; registration waits for the injector it writes into and for the
      // mutated-static enrichment above, which feeds the very hints it registers through
      if (prePass?.aliasSites.length) {
        withTraversalCaches(false, () => registerAliasPrePassSites(prePass.aliasSites, { adapter: estreeAdapter, injector }));
      }

      // Normalize indexed optional calls before every method's emitter. The source parens
      // remain around the operand, preserving trailing comments and the later lowering's this.
      // Removed import subtrees can still be indexed; editing them is inert and body surgery
      // has already invalidated the scoped root. Retained prefixes keep these same node objects.
      for (const node of optionalCalls) {
        if (isDisabled(node)) continue;
        const instantiation = optionalCallInstantiationCallee(node);
        if (!instantiation) continue;
        let holder = node;
        let key = 'callee';
        while (holder[key] !== instantiation) {
          holder = holder[key];
          key = 'expression';
        }
        node.typeArguments = instantiation.typeArguments;
        holder[key] = instantiation.expression;
        astNormalized = true;
      }

      // A removed literal or a new block changes the output even without imports. Merely
      // regrouping live statements would reprint our own rest assignments on their next pass.
      const surgeryChanged = astNormalized || astSweptImports || splitChanged;
      const isInTypeAnnotation = createTypeAnnotationChecker();

      // write-position bails for a property member usage: a for-x head target, and every other
      // write host the shared predicate enumerates - assignment LHS (compound included: the read
      // could be polyfilled, but the write would hit the const polyfill binding, so both halves
      // bail together), update operand, `delete` target (the consumer needs the SLOT), and the
      // destructuring write-only contexts. the other leg asks exactly this pair; spelled as its
      // own disjunction here it was one rule in two places, and only a probe told them apart
      function memberWritePositionBails(metaPath) {
        return isForXWriteTarget(metaPath, estreeAdapter) || isMemberWriteHost(metaPath);
      }

      // entry-global: the detection and disposition policy (`planEntries`) applied as body
      // surgery and printed. the debug report emits once per file (single pass), after the
      // surgery, so it lists the module set that landed
      function runEntryGlobal() {
        const plan = planEntries(ast, { adapter: estreeAdapter, getCoreJSEntry, getModulesForEntry, injectModulesForEntry, isDisabled });
        // `found` mirrors babel's answer: a module-import input re-expands to itself -
        // this engine reprints like babel does, and the structural gate holds it to that
        // baseline rather than bailing to the untouched bytes
        if (!plan.found) {
          outputDebug();
          return surgeryChanged ? finalizeAst() : null;
        }
        debugOutput?.markEntryFound();
        const required = hostOptions.onRequire && new Set();
        for (const [node, modules] of plan.local) {
          injector.recordLocalEntry(modules);
          if (required) {
            const call = entryCall(node);
            if (call.type !== 'AwaitExpression' && !call.optional) for (const name of modules) required.add(name);
          }
        }
        if (required) for (const name of required) {
          hostOptions.onRequire(resolveImportPath(injector.pkg, `modules/${ name }`, injector.absoluteImports, 'require'), false);
        }
        applyEntryProgram({
          program: ast,
          plan,
          modules: injector.globalImports,
          importStyle,
          pkg: injector.pkg,
          absoluteImports: injector.absoluteImports,
          adapter: estreeAdapter,
          prepareScope: patternRestorations
            ? () => neutralizeUnwalkedParamPatterns(ast, patternRestorations) : null,
        });
        outputDebug();
        return finalizeAst();
      }

      // the print tail: the output does NOT re-emit a stripped BOM (babel's generator
      // carries none and bundlers strip it before the final artifact), but `sourcesContent`
      // keeps the user's ORIGINAL bytes - BOM included - because devtools compare it to disk
      // the directive re-anchor result (see `anchorDisableDirectives`): the print emits the
      // anchored texts verbatim and the loc-attached originals drop. The anchors are keyed by
      // node, so printing reads them after scope work and idle relocations have finished.
      let directiveAnchors = null;
      // Restore originals before their clones, including nested signatures. Source positions
      // survive cloning; only parameter slots can hold a neutralized copy. Parameter-property
      // wrappers keep the clone's rewritten default, not the old initializer from the snapshot.
      // No extra walk is needed when preparation did not change any parameters.
      function restoreNeutralizedPatterns() {
        if (!patternRestorations) return;
        const { undo, copies } = patternRestorations;
        if (!undo.length) return;
        for (let i = undo.length - 1; i >= 0; i--) undo[i]();
        undo.length = 0;
        walkAstNodes({ root: ast, visit(node) {
          if (!Array.isArray(node.params)) return;
          for (let i = 0; i < node.params.length; i++) {
            const param = node.params[i];
            const saved = copies.get(`${ param.type }:${ nodePositionKey(param) }`);
            if (!saved || param === saved.original) continue;
            const restored = cloneNode(saved.original);
            if (saved.property) {
              restored.parameter = { ...param };
              if (param.decorators?.length) {
                restored.decorators = param.decorators;
                delete restored.parameter.decorators;
              }
            }
            node.params[i] = restored;
          }
        } });
        copies.clear();
      }
      // the anchors, off the restored tree: a property of a PARAMETER pattern is blanked for the
      // crawl, and an anchor keyed on the blanked copy would never meet its node in the printer
      function computeDirectiveAnchors() {
        restoreNeutralizedPatterns();
        directiveAnchors = anchorDisableDirectives({ ast, comments: printComments, code, offsetToLine, disabledLines }, pass);
      }
      function finalizeAst() {
        injector.prepareHoistedRequires(ast);
        if (!directiveAnchors) computeDirectiveAnchors();
        const inputMap = readInputSourceMap(comments, id);
        // Report only the finalized dependency registry, after pure-import pruning. The host
        // validates external require protocols against its actual resolution and output format.
        if (hostOptions.onRequire && !deferImports && importStyle === 'require') {
          for (const moduleName of injector.globalImports) {
            hostOptions.onRequire(resolveImportPath(
              injector.globalImportPackages.get(moduleName) ?? injector.pkg,
              `modules/${ moduleName }`,
              injector.absoluteImports,
            ), false);
          }
          for (const source of injector.pureImports.keys()) {
            if (!injector.existingPureImports.has(source)) {
              hostOptions.onRequire(resolveImportPath(injector.pkg, source, injector.absoluteImports), true);
            }
          }
        }
        const printed = printProgram({
          program: ast,
          comments: printComments.filter(comment => !directiveAnchors?.removed.has(comment) && !inputMap?.comments.has(comment)),
          source: code,
          originalSource,
          id,
          jsx: sourceDialect.jsx,
          anchoredComments: directiveAnchors?.anchored ?? null,
          leadingPragmas,
        });
        let { map } = printed;
        const outCode = printed.code;
        if (inputMap) map = composeInputSourceMap(map, inputMap.map);
        // pre+post chaining: the bundler chains through pre's content-bearing map, so the
        // post map omits sourcesContent after printing.
        if (!inputMap && pass === 'post' && inherit && inheritedPreRewrote) delete map.sourcesContent;
        return { code: outCode, map };
      }

      // the finalize() pre-store twin for the ast runners: what pre hands post is its INJECTOR
      // state, never its tree - emission mutates that tree in place and only the detection
      // conveniences carry an undo ledger, so post re-parses its own input
      function storeAstPreSnapshot(preRewroteSource, preOutCode = originalSource) {
        const mutatedSnapshot = snapshotMutatedStatics(mutatedStatics);
        Object.assign(pending, {
          snapshot: injector.snapshot(),
          preRewroteSource,
          mutatedStatics: mutatedSnapshot,
          mutatedOutCode: mutatedSnapshot ? preOutCode : null,
          requires: hostOptions.requires,
        });
      }
      if (method === 'entry-global') return runEntryGlobal();

      const {
        resolveStaticInheritedMember,
        isInheritedStaticLookup,
        isInStaticContext,
        isShadowedByClassOwnMember,
      } = createClassHelpers({
        t: types,
        adapter: estreeAdapter,
        resolveKey: sharedResolveKey,
        staticThisIsClosed: typeResolvers.staticThisIsClosed,
        descendantShadowsStatic: typeResolvers.descendantShadowsStatic,
        getInjector: () => injector,
        attachUnionExtras: attachMemberUnionExtras,
        containerReceiverName: staticContainerReceiverName,
        resolvePure,
      });

      // Reuse an existing scoped pre-pass only while its tree is intact. Import surgery
      // can replace a path's container or expression; optional-call normalization replaces
      // its callee. Those paths need a new context, not merely another cached scope crawl.
      // Each path traversal owns its skip marks; semantic cache windows stay with the caller.
      function walkUsage(visitors) {
        if (programPath && !astSweptImports && !astNormalized) programPath.traverse(visitors);
        else traverse(ast, visitors);
      }

      // usage-global mode
      function collectUsageGlobal() {
        const usageGlobalCallback = createUsageGlobalCallback({
          adapter: estreeAdapter,
          resolveUsage,
          injectModulesForModeEntry,
          staticEntryNeedsReceiver,
          isDisabled,
          resolveStaticInheritedMember,
          isInheritedStaticLookup,
          isInStaticContext,
          isShadowedByClassOwnMember,
          enumerateFallbackBranches(meta, path) {
            return enumerateFallbackDestructureBranches(meta, path, estreeAdapter, { resolvePure, followIndirection: true });
          },
        });

        const usageVisitors = createUsageVisitors({
          adapter: estreeAdapter,
          parameterCallSites: typeResolvers.parameterCallSites,
          // detection names a computed member key through the TYPE layer's resolver rather than a
          // copy of its enum fold - one name, one resolver
          resolveStaticKey: (node, scope, path) => typeResolvers.resolveClaimableComputedKeyName(node, scope, path),
          onUsage: usageGlobalCallback,
          method,
          isEntryAvailable: isEntryNeeded,
          resolvePure,
        });
        const syntaxVisitors = createSyntaxVisitors({
          injectModulesForModeEntry,
          injectModulesForEntry,
          isWebpack,
          isDisabled: deferredImportSyntax ? node => deferredImportSyntax.has(node) || isDisabled(node) : isDisabled,
        });

        withTraversalCaches(true, () => walkUsage(mergeVisitors({
          $: { scope: true },
          Program(path) { injector.rootScope = path.scope; },
          ...usageVisitors,
        }, syntaxVisitors)));
      }

      // usage-global: the shared provider collection, the sweep's body
      // surgery already applied above, imports spliced in and printed. in `pre` the collection
      // rides the snapshot and the merged side-effect block lands ONCE in post (the
      // deferImports rule) - pre prints only what the sweep / normalization already changed.
      // the report goes out from the pass that emits, once the imports are in: post carries
      // pre's union, so a report from both passes would double-print every diagnostic
      function runUsageGlobal() {
        collectUsageGlobal();
        if (pass === 'pre') {
          computeDirectiveAnchors();
          const preChanged = surgeryChanged || !!directiveAnchors;
          if (!preChanged) {
            storeAstPreSnapshot(false);
            return null;
          }
          const out = finalizeAst();
          storeAstPreSnapshot(true, out?.code ?? originalSource);
          return out;
        }
        if (!injector.globalImports.size && !surgeryChanged) {
          outputDebug();
          return null;
        }
        injectImportStatements({
          program: ast,
          modules: injector.globalImports,
          importStyle,
          pkg: injector.pkg,
          absoluteImports: injector.absoluteImports,
        });
        outputDebug();
        return finalizeAst();
      }
      if (method === 'usage-global') return runUsageGlobal();

      // usage-pure (see usage-pure.js): shared detection visitors,
      // babel-blueprint emission; an unported class bails to the raw spelling, never to a
      // silently-wrong rewrite. pass-aware like its usage-global sibling: pre emits inline
      // (the self-contained rule) and stores the injector union, post dedups via the
      // existing-import re-scan
      function runUsagePure() {
        // `keepLive`: effect subtrees a render RE-EMITS BY IDENTITY - a consumed span's skip marks walk around
        // them, so their claims still land in place wherever the walk reaches them live (the keep-live carve)
        const keepLive = new Set();
        const skippedNodes = Object.assign(new WeakSet(), { keepLive });
        // the user selections the detect pass found partly dead, with what each folds to once the drain rendered -
        // keyed by source span, which a copy the drain took of one keeps, so the copy folds as its original does;
        // a node without a span is keyed by itself
        const deadSelections = new Map();
        // did a claim stand where its value is discarded? its render may then leave as a fold's answer does
        let discardedClaims = false;
        // a `_unused` sentinel carries its own declarator, so the flush owes it no `var` - but
        // it SHARES the minted-name family and must be in the census, or a sentinel the drain
        // dropped strands its slot and the survivors never renumber
        const astRefNames = [];
        const astRenameOnly = [];
        const astRefOrder = [];
        let memoProgramPath;
        let astRewrote = false;
        // the `var` block lands at the top of the nearest enclosing BLOCK (babel's scope.push
        // placement - an if/catch body hosts its own refs); an expression-bodied arrow has no
        // block yet, so the FUNCTION node is recorded and the flush converts it; a use inside
        // PARAMS skips its function (the param scope cannot see body vars)
        // the canonical single-statement slots MINUS `LabeledStatement`: a label names the
        // statement it wraps, so a block minted in that slot would sit INSIDE the label and a
        // `continue` past the memo would re-enter it - the ref belongs outside the label.
        // An unbraced if creates no Babel scope either; its refs use the enclosing scope.
        const BODYLESS_HOST_SLOTS = new Map([...SINGLE_STATEMENT_SLOTS]
          .filter(([type]) => type !== 'LabeledStatement' && type !== 'IfStatement'));
        function refHostOf(metaPath) {
          for (let from = metaPath, cur = metaPath.parentPath; cur; from = cur, cur = cur.parentPath) {
            const { type } = cur.node ?? {};
            // a NAMESPACE body owns a var scope of its own (it compiles to an IIFE), so it
            // hosts the block exactly like a function body would
            if (BRACE_STATEMENT_HOST_TYPES.has(type)) {
              if (from.listKey === 'params' || from.key === 'params') continue;
              return { hostBlock: cur.node };
            }
            // a BODYLESS statement slot (a block-less loop / if body): babel's scope.push
            // creates the block, so the flush wraps the slot the same way
            const slots = BODYLESS_HOST_SLOTS.get(type);
            if (slots) {
              const slot = slots.find(key => cur.node[key] === from.node);
              // a `var` statement in the slot hoists its own bindings out of it, so the ref
              // block does too - bracing there would be a block nobody needs
              if (slot && from.node?.type !== 'BlockStatement'
                && !(from.node?.type === 'VariableDeclaration' && from.node.kind === 'var')) {
                return { hostBodyless: { parent: cur.node, slot } };
              }
            }
            if (type === 'FunctionDeclaration' || type === 'FunctionExpression' || type === 'ArrowFunctionExpression') {
              if (from.listKey === 'params' || from.key === 'params') continue;
              return { hostFunction: cur.node };
            }
          }
          return {};
        }
        const refFacade = {
          // an `_unused` sentinel for an ASSIGNMENT-position rename: it needs a real
          // declaration (`var _unused;`), which the flush hosts like any declared ref
          declareUnusedRef(metaPath) {
            const name = injector.generateUnusedName();
            astRefNames.push({ name, ...refHostOf(metaPath), varless: runsWithoutOwnVarSlot(metaPath), path: metaPath });
            return name;
          },
          // a DUPLICATED subtree (a destructure receiver copy) carries the refs the walk
          // already planted inside it: a ref hosted by a FUNCTION of the copy has no
          // declaration there (the original's `var` sits in the original's own body), so it
          // re-mints against the copy's host. a ref at the copy's top level keeps its name -
          // its declaration is the shared enclosing scope and the two reads are sequential
          recloneDeclaredRefs(root) {
            const known = new Set(astRefNames.map(entry => entry.name));
            if (!known.size) return;
            const renamesByHost = new Map();
            (function walk(node, hostFn) {
              if (!node || typeof node !== 'object' || !node.type) return;
              const isFn = node.type === 'FunctionDeclaration' || node.type === 'FunctionExpression'
                || node.type === 'ArrowFunctionExpression';
              const scopeFn = isFn ? node : hostFn;
              if (node.type === 'Identifier' && hostFn && known.has(node.name)) {
                if (!renamesByHost.has(hostFn)) renamesByHost.set(hostFn, new Map());
                const renames = renamesByHost.get(hostFn);
                if (!renames.has(node.name)) {
                  const fresh = injector.generateDeclaredRef();
                  renames.set(node.name, fresh);
                  astRefNames.push(hostFn.body?.type === 'BlockStatement'
                    ? { name: fresh, hostBlock: hostFn.body } : { name: fresh, hostFunction: hostFn });
                }
                node.name = renames.get(node.name);
                return;
              }
              // eslint-disable-next-line no-restricted-syntax -- perf: AST hot path, plain objects
              for (const key in node) {
                const value = node[key];
                if (Array.isArray(value)) for (const item of value) walk(item, scopeFn);
                else walk(value, scopeFn);
              }
            })(root, null);
          },
          generateDeclaredRef(metaPath) {
            const name = injector.generateDeclaredRef();
            // the host is recorded as a NODE (block or function), never a body: the emission
            // may still replace an expression-bodied arrow's direct body node, so which body
            // hosts the `var` block is the flush's decision, made on the final tree
            astRefNames.push({ name, ...refHostOf(metaPath), varless: runsWithoutOwnVarSlot(metaPath), path: metaPath });
            return name;
          },
        };
        // Early claims finish before a render moves their source nodes. This walk alone
        // remembers completion; another phase parses new nodes and starts independently.
        // Files with no early claims need no node set or per-visit membership lookup.
        const completedClaims = { nodes: null };
        const destructureEmit = createAstDestructureEmitter({
          adapter: estreeAdapter,
          injector: refFacade,
          injectorState: injector,
          injectPureImport,
          markRewrite() { astRewrote = true; },
          skippedNodes,
          markSubtreeSkipped,
          claimLive: (nodes, at) => claimLive(walkVisitors, nodes, at, completedClaims),
          program: ast,
          resolvePure,
          resolveGlobalPolyfill,
          mintUnusedName() {
            const name = injector.generateUnusedName();
            astRenameOnly.push(name);
            return name;
          },
          // a drain-minted `_ref` joins the family CENSUS and renumbers with the rest, in print
          // order. what makes that work is the ONE exception the census draws: a generated memo
          // DECLARATION hoists above the statement it serves, so it ranks at its first READ, not
          // at its binding id - babel numbers the receiver memo at the point of the second read,
          // between the guards of the two properties that need it (`collectInjectorCensus`)
          mintRefName() {
            const name = injector.generateLocalRef();
            astRefOrder.push(name);
            return name;
          },
          paramDefaultNeverOverridden: typeResolvers.paramDefaultNeverOverridden,
          parameterCallSites: typeResolvers.parameterCallSites,
          resolveStaticKey: (node, scope, path) => typeResolvers.resolveClaimableComputedKeyName(node, scope, path),
          resolveNodeType: typeResolvers.resolveNodeType,
          resolvePropertyObjectType: typeResolvers.resolvePropertyObjectType,
          primeDestructureReceiverTypes: typeResolvers.primeDestructureReceiverTypes,
          resolveForOfResolvedElement: typeResolvers.resolveForOfResolvedElement,
          resolvedType: typeResolvers.resolvedType,
          toHint: typeResolvers.toHint,
          isDisabled,
          getDebugOutput: () => debugOutput,
        });
        const callback = createAstUsagePureCallback({
          adapter: estreeAdapter,
          destructureEmit,
          getDebugOutput: () => debugOutput,
          injector: refFacade,
          injectPureImport,
          isDisabled,
          isInTypeAnnotation,
          markRewrite() { astRewrote = true; },
          isShadowedByClassOwnMember,
          isThisReceiver,
          memberWritePositionBails,
          isInheritedStaticLookup,
          resolveStaticInheritedMember,
          isMutatedStatics: (m, p) => isDeoptedStaticRead({ meta: m, adapter: estreeAdapter, path: p }),
          injectorState: injector,
          isEntryAvailable: isEntryNeeded,
          resolveGlobalPolyfill,
          resolveNodeType: typeResolvers.resolveNodeType,
          resolvedType: typeResolvers.resolvedType,
          toHint: typeResolvers.toHint,
          resolvePure,
          resolvePureOrGlobalFallback,
          semanticParentNode,
          skippedNodes,
        });
        const usageVisitorOptions = {
          adapter: estreeAdapter,
          completedClaims,
          // the part of a selection the build never evaluates is no usage: it is skipped, and a fold the
          // core asks for waits for the drain - folding HERE would reshape a receiver a claim still
          // pairs (an IIFE argument, a destructure init)
          onDeadBranch(path, dead) {
            if (dead.skip) {
              markSubtreeSkipped(skippedNodes, path.node[dead.skip]);
              path.get(dead.skip).skip();
            }
            if (dead.fold !== null) deadSelections.set(nodePositionKey(path.node) ?? path.node, dead);
          },
          onDiscardedClaim() {
            discardedClaims = true;
          },
          parameterCallSites: typeResolvers.parameterCallSites,
          // detection names a computed member key through the TYPE layer's resolver rather than a
          // copy of its enum fold - one name, one resolver
          resolveStaticKey: (node, scope, path) => typeResolvers.resolveClaimableComputedKeyName(node, scope, path),
          method,
          walkAnnotations: false,
          isEntryAvailable: isEntryNeeded,
          resolveMeta: resolvePure,
          resolvePure,
        };
        // everything the walk fires below the root - what `claimLive` fires ahead of it, too
        const walkVisitors = mergeVisitors(rejectDetachedPaths({
          TSModuleBlock: rememberNamespacePatterns,
          CatchClause(path) { destructureEmit.extractCatchClause(path); },
          ForOfStatement(path) { destructureEmit.extractLoopLeft(path); },
          ForInStatement(path) { destructureEmit.extractLoopLeft(path); },
        }, completedClaims), createUsageVisitors({
          ...usageVisitorOptions,
          onUsage: (meta, path) => injector.dispatchPureUsage(meta, path, callback),
        }));
        // Usage handlers own descendants only; the traversal adds its root setup without
        // re-merging every descendant handler. A pure walk keeps only rewrite-safe facts.
        withTraversalCaches(false, () => walkUsage({
          ...walkVisitors,
          $: { scope: true },
          Program(path) {
            injector.rootScope = path.scope;
            typeResolvers.primeStaticReceiverClosures(path);
            if (fileCensus.heldCtorSelections?.size) {
              currentEscapedCtorNames = selectedCtorEscapes(path, estreeAdapter, fileCensus, {
                packages,
                isOptedOut: disabledLines?.size ? isDisabled : null,
              });
            }
            prepareRepeatedRealmReads(path, mutatedStatics, estreeAdapter, currentEscapedCtorNames, injector, (target, name) => {
              const read = renderRepeatedGlobalRead(
                { kind: 'global', name },
                target,
                estreeAdapter,
                resolvePure,
                injectPureImport,
                () => refFacade.generateDeclaredRef(target),
              );
              if (!read) return false;
              target.replaceWith(read);
              astRewrote = true;
              return true;
            }, walkVisitors.MemberExpression);
            // A sibling can replace a pre-emitted import while keeping its name.
            // Only restore a missing declaration. An occupied name belongs to post's source.
            if (inherit?.pure) for (const [source, name] of inherit.pure) {
              if (injector.pureImports.get(source) !== name || injector.existingPureImports.has(source)
                || !(path.scope.hasBinding(name) || fileCensus.declaresName(name))) continue;
              const info = injector.getPureImport(name);
              injector.forgetPureImport(source, name);
              // A wrapper owns its local copies. Free uses left outside it still need the old import.
              const free = path.scope.getGlobalBinding(name)?.references
                .filter(ref => !(ref.parent.type === 'ExportSpecifier' && ref.parentPath.parent.source)
                  && !isTSTypeOnlyIdentifierPath(ref) && !estreeAdapter.hasBinding({ scope: ref.scope, name, path: ref }));
              if (free?.length) {
                const replacement = injector.addPureImport(source.slice(mode.length + 1), info?.hint ?? name.slice(1));
                for (const ref of free) {
                  if (ref.parent.type === 'Property' && ref.parent.shorthand) ref.parent.shorthand = false;
                  ref.node.name = replacement;
                }
              }
            }
            memoProgramPath = path;
          },
        }), { pathsKeepParent: true, stableParameterProperties: true });
        withTraversalCaches(false, () => destructureEmit.drain());
        restoreNamespacePatternExports(ast);
        // the partly dead user selections still standing fold to what they yield - an operand, kept a
        // value in its slot (`foldedOperandNeedsValue`), or the value a decided test answers: a claim owns
        // the selection it reads and has already dropped what never runs where it took the rest. one walk,
        // children first: a selection in another's live operand folds before the one yielding it, and no
        // fold searches the tree from its root. a fold to what performs nothing (`performsNothing`) is an
        // answer, and so is what a claim standing where its value is discarded rendered that performs
        // nothing (`renderPerformsNothing`). an answer leaves the place discarding it - through any
        // transparent wrapper, parens and TS casts alike - the babel leg's rule: a sequence ahead of its
        // value as the walk leaves the sequence, save one its slot needs (`sequenceElementsKept`), and a
        // listed statement holding nothing else once the walk is done, save one whose leaving would promote
        // the next statement into a directive (`leavingAnswerStatements`, asked per list of every answer it
        // holds at once)
        if (deadSelections.size || discardedClaims) {
          const answers = new Set();
          const answersByList = new Map();
          // the nodes the walk stands in, root first
          const chain = [];
          const foldCtx = { injectorState: injector };
          function isAnswer(value) {
            const inner = peelTransparentExpr(value);
            return answers.has(inner) || renderPerformsNothing(inner, foldCtx);
          }
          function leaveFold(node, parent, key, listKey) {
            const slots = listKey === null ? parent : parent?.[listKey];
            if (node.type === 'ExpressionStatement') {
              if (listKey !== null && isAnswer(node.expression)) pushMultimap(answersByList, slots, key);
              return;
            }
            if (node.type === 'SequenceExpression') {
              const kept = sequenceElementsKept(node.expressions, isAnswer, () => chainValueSlot(chain));
              if (kept === node.expressions) return;
              const [first] = kept;
              if (kept.length > 1) node.expressions = kept;
              else slots[key] = first;
              astRewrote = true;
              return;
            }
            // a statement or a wrapper can share a selection's span: only the selection itself folds
            const dead = parent && (node.type === 'LogicalExpression' || node.type === 'ConditionalExpression')
              && deadSelections.get(nodePositionKey(node) ?? node);
            if (!dead) return;
            const operand = typeof dead.fold === 'boolean' ? literal(dead.fold) : node[dead.fold];
            const folded = foldedOperandNeedsValue(operand, dead.slot) ? sequenceExpression([literal(0), operand]) : operand;
            const replacement = stampReplacementSpan(folded, node);
            slots[key] = replacement;
            if (performsNothing(operand, foldCtx)) answers.add(peelTransparentExpr(replacement));
            astRewrote = true;
          }
          walkAstNodes({
            root: ast,
            visit(node) {
              chain.push(node);
              return true;
            },
            leave(node, parent, key, listKey) {
              leaveFold(node, parent, key, listKey);
              chain.pop();
            },
          });
          for (const [list, indices] of answersByList) {
            const left = new Set(leavingAnswerStatements(list, indices));
            if (!left.size) continue;
            let write = 0;
            for (const statement of list) if (!left.has(statement)) list[write++] = statement;
            list.length = write;
            astRewrote = true;
          }
        }
        restoreUnclaimedFlattens(ast, injector);
        const collected = injector.pureImports.size || injector.globalImports.size || astRefNames.length;
        // A disabled claim alone still needs reprinting before sibling lowering can drop its
        // comment. Only test for anchors here: restoring parameters or retaining these node
        // keys before the scope-building flush and relocation undo would invalidate them.
        if (!astRewrote && !collected && !surgeryChanged
          && !(pass === 'pre' && anchorDisableDirectives({ ast, comments, code, offsetToLine, disabledLines }, pass))) {
          // pre stores its work in the snapshot and the post pass carries the union (finalize's rule)
          if (pass === 'pre') storeAstPreSnapshot(false);
          else outputDebug();
          return null;
        }
        // Final receiver proofs must see the surviving reads, including moved captures,
        // rather than the source patterns kept by the scope tracker's reference lists.
        typeResolvers.reset({ currentTreeReferences: true });
        flushIntoProgram({
          injector,
          program: ast,
          refNames: astRefNames,
          renameOnly: astRenameOnly,
          refOrder: astRefOrder,
          memoReuseContext: { adapter: estreeAdapter, path: memoProgramPath },
        });
        // a moved head no claim took up goes back, once the flush has placed its refs
        restoreIdleRelocations(ast);
        // after the flush pruned what nothing reads: the report lists the emission, and the post
        // pass of a `pre+post` file lists pre's imports with it (the injector union it inherited)
        if (pass !== 'pre') outputDebug();
        const out = finalizeAst();
        // usage-pure emits its imports inline in pre (the self-contained `deferImports`
        // rule above): the snapshot still carries the injector union, so post
        // re-scans them as existing, dedups, and resumes name allocation where pre stopped
        if (pass === 'pre') storeAstPreSnapshot(true, out?.code ?? originalSource);
        return out;
      }
      if (method === 'usage-pure') return runUsagePure();
      return null;
    } finally {
      currentInjector = previousInjector;
      currentReadPolicy = previousReadPolicy;
      currentMutatedStatics = previousMutatedStatics;
      currentEscapedCtorNames = previousEscapedCtorNames;
      currentMutationRoots = previousMutationRoots;
      currentWrittenContainerSlots = previousWrittenContainerSlots;
      currentContainerSlotIndex = previousContainerSlotIndex;
      currentMemberKeyNames = previousMemberKeyNames;
      currentNestedTSRuntimeDeclarations = previousNestedTSRuntimeDeclarations;
      currentReferenceNodesByName = previousReferenceNodesByName;
      estreeAdapter.resolveClassStaticHost = previousClassStaticHost;
    }
  }

  return {
    name: 'core-js-unplugin',
    transform: runTransform,
    beginSnapshot,
    // the same refusal as `runTransformInner`'s, over the configured packages, for the hosts'
    // admission: a bundler then never hands core-js's own modules to a stage
    isCoreJSFile: id => isCoreJSFile(id, packages),
    // released by the unplugin wrapper in `buildEnd` to bound snapshot retention in
    // long-running dev servers where a pre pass ran but the matching post was skipped
    // (tree-shake, sibling bail, module invalidation)
    reset() {
      snapshots.reset();
    },
    // per-file snapshot invalidation. unplugin wrapper wires this to Vite/Rollup
    // `watchChange(id)` hook so a single file edit drops only its own snapshot
    // (not the whole cache). prevents unbounded growth in HMR sessions
    invalidateSnapshot(id) {
      snapshots.invalidate(id);
    },
  };
}
