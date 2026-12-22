import { ORPHAN_REF_PATTERN } from './injector-base.js';
import { findNamespaceMemberValue } from './helpers/class-walk.js';
import { pureImportSubpath } from './helpers/path-normalize.js';
import knownBuiltInReturnTypes from '@core-js/compat/known-built-in-return-types' with { type: 'json' };
import {
  bindingDeclarationPath,
  isTSRuntimeBindingDeclaration,
  isTSTypeOnlyIdentifierPath,
  SINGLE_STATEMENT_SLOTS,
  STATEMENT_LIST_HOST_TYPES,
  capturedPatternSource,
  markCapturedKeyedPattern,
  markCapturedPatternSource,
  markRenderedProbeRead,
  isCapturedKeyedPattern,
  allProxySelectingInit,
  aliasEscaped,
  aliasSlotWritten,
  arrayLiteralSlotValue,
  bodyRunsAtInvocation,
  argumentOverridesSlot,
  assignmentValueDiscarded,
  discardedSequenceElement,
  callArgumentMayBeObserved,
  computedKeyHasSideEffects,
  forOfHeadIterableElements,
  findNearestVarScopeOwner,
  findNodeSlot,
  FUNCTION_LIKE_NODE_TYPES,
  functionScopeBindsVarOrFunction,
  collectFileCensus,
  flattenBranchingValueNodes,
  foldedPropertyKeyName,
  followConstLiteralAlias,
  getMinifierSequenceExpressions,
  isPristineProxyGlobal,
  proxySurfaceIdentifier,
  isMutatedGlobalSlot,
  isQuietLiteralOperand,
  isPropertyNode,
  isMemberAccessNode,
  spelledWriteSlot,
  staticMemberKeyName,
  isMemberWriteHost,
  isRestProperty,
  isStatementPosition,
  installedWriteValue,
  mayHaveSideEffects,
  noReassignmentReachesUsage,
  propBindingIdentifier,
  observableSequenceElements,
  objectLevelPairedProperty,
  ownRelocatedHeadElement,
  patternBoundAliasSlotInit,
  patternKeepsEffectfulKey,
  patternSlotTarget,
  patternSlotCertainDefault,
  propertyKeyName,
  prototypeChainMayLend,
  provablyPrecedes,
  pureImportSourceEntry,
  parameterStaticSource,
  paramListReadsName,
  pairedArrayWrapInitElement,
  pathOfNode,
  positionalElements,
  resolveCallArgument,
  readRunsDeferredWithin,
  throwCatchHandler,
  statementListOf,
  subtreeContainsNode,
  patternFullyConsumed,
  proxySelectingBranchKey,
  peelIifeReturnTarget,
  peelNestedSequenceExpressions,
  peelTransparentExpr,
  peelToExpressionStatement,
  canSplitDestructureExport,
  isBodylessStatementSlot,
  isForInitDeclaration,
  runsWithoutOwnVarSlot,
  runsAtImmediateInvocation,
  unwrapParens,
  unwrapRuntimeExpr,
  walkAstNodes,
  walkPatternIdentifiers,
  valueMayBeNullish,
  followConstIdentifierInit,
  noteRenderRetiredWrites,
  POSSIBLE_GLOBAL_OBJECTS,
} from './helpers/ast-patterns.js';
import {
  arrowFunctionExpression,
  assignmentExpression,
  binaryExpression,
  blockStatement,
  callExpression,
  cloneNode,
  conditionalExpression,
  expressionStatement,
  hostSlotNode,
  identifier,
  literal as valueLiteral,
  logicalExpression,
  memberFromKeyName,
  memberExpression,
  objectExpression,
  objectPattern,
  objectProperty,
  objectGetter,
  nullFirstGuardTest,
  renderCtorIdentityNarrow,
  renderInstanceDefaultGuard,
  renderInstanceLookup,
  renderNativeGet,
  renderResidualAnchor,
  renderKeyedDestructureRead,
  renderObjectRestAfterRead,
  renderPositionalDestructurePlan,
  renderSynthSlotRead,
  sequenceExpression,
  synthEntryKey,
  variableDeclaration,
  variableDeclarator,
  voidZero,
} from './render.js';
import {
  agreeingTernaryArm,
  discardedIdentifierMayThrow,
  computedKeyWellKnownSymbolName,
  globalProxyMemberName,
  isPureNavReceiver,
  isKnownStaticGlobal,
  isStaticPlacement,
  memberTargetTakesExtraction,
  resolveKey,
  resolveStringKey,
  peelReceiverSequenceTail,
  proxyGlobalRootName,
  proxyReceiverValueCanBeUndefined,
  resolveObjectName,
  servedRead,
} from './detect-usage/resolve.js';
import {
  carriedInitReceiverNode,
  decidedRunningOperand,
  decidedRunningValue,
  discardRescueNodesWithReads,
  isReReadableSurfaceNav,
  destructureKeyRunsCode,
  destructurePropLeafMeta,
  orderedClaimCapture,
  patchedStaticReceiver,
  planNestedKeyedPatternCapture,
  flattenFallbackBranches,
  guardedRealmSelection,
  isReReferenceableAcrossReads,
  isReReferenceableReceiver,
  isConstantLiteralReceiver,
  patternComputedKeysSynthSafe,
  PATTERN_CHAIN_TYPES,
  parameterUsesArguments,
  pairedDefaultArm,
  buildNestedParamSynthPlan,
  constructorRestIndex,
  destructurePatternHostPath,
  renderSynthTree,
  synthPropDedupKey,
  receiverValueNeverNullish,
  residualInitRunsEffects,
  destructureResidualFirst,
  staticContainerReceiverName,
  wrapperElementNavPlacement,
} from './detect-usage/destructure.js';
import { resolve as resolveBuiltIn } from './index.js';
import { NATIVE_STATIC_OWNERS, SYMBOL_ITERATOR_PURE_RESULT, isSourcedSymbolIteratorMeta } from './detect-usage/globals.js';

export { isBodylessStatementSlot, planNestedKeyedPatternCapture };

// shape classification for destructure hosts (VariableDeclaration / AssignmentExpression
// inside ExpressionStatement): the parser-agnostic booleans both plugins consume -
// `isExport` / `isForInit` / `isBodyless` / `isMultiDecl` - and the plan of the one host
// rewrite both plugins owe ahead of detection, the minifier-sequence split. everything here
// operates on raw AST nodes, so callers pass nodes from either babel paths or estree-toolkit
// paths; the surgery that lands a plan in the host tree is each binding's own

// the shape a bodyless slot takes back from its drain: ONE statement stays bare, several brace a
// block - unless the host is a `var` declaration and every statement declares: those join as the
// declarators of ONE `var`, the slot's own statement (babel's shape; a memo minted `const` rides
// along as `var`, the function-scoped binding the other leg declares there too).
// `embed` preserves host nodes at the render boundary, after classifying their shapes.
export function bodylessSlotReplacement(hostNode, statements, embed = node => node) {
  if (statements.length === 1) return embed(statements[0]);
  if (statements.length && hostNode?.type === 'VariableDeclaration' && hostNode.kind === 'var'
    && statements.every(stmt => stmt.type === 'VariableDeclaration')) {
    return variableDeclaration('var', statements.flatMap(stmt => stmt.declarations.map(embed)));
  }
  return blockStatement(statements.map(embed));
}

export { isForInitDeclaration } from './helpers/ast-patterns.js';

// classify a VariableDeclaration host's enclosing context. returns the parser-agnostic
// booleans the plugin's strategy planner consumes:
//   isExport     - declaration is wrapped in `export` (`ExportNamedDeclaration`)
//   isForInit    - declaration is the init slot of a `for` loop
//   isBodyless   - declaration sits in an unbraced body slot (if/while/...) -
//                  block-wrapping needed when emitting multiple statements
//   isMultiDecl  - declaration has multiple declarators (`let a, b, c`)
// the three shapes are mutually exclusive by construction: an `ExportNamedDeclaration` parent is not
// a statement-slot host at all, and a for-INIT slot is not the for's `body` slot - so `isBodyless`
// needs no gate on the other two
export function classifyVariableDeclarationHost({ declaration, declarationParent }) {
  return {
    isExport: declarationParent?.type === 'ExportNamedDeclaration',
    isForInit: isForInitDeclaration(declarationParent, declaration),
    isBodyless: isBodylessStatementSlot(declarationParent, declaration),
    isMultiDecl: declaration.declarations.length > 1,
  };
}

// Place a nested leaf's flat twin without crossing another declarator. An outer object
// sibling requires a separate statement at the declaration's end. Exports retain their
// existing route. A paired array element belongs to the shared array plan, the only
// caller that asks (`pairing`) for its nav placement. Any other caller reaches the host
// after that plan declined it: a twin written into the element only re-enters the plan,
// and one beside the declaration binds the leaf after later declarators, so the host
// keeps its native pattern. A pairing the host cannot place (an assignment's right side)
// is declined too: as a plain object host its twin would drop the other elements.
// Assignment callers supply the already-admitted discarded statement; its leaf checks
// are `assignmentTwinLeafAdmitted`. A hop keyed by an effect keeps its level. This query
// neither rewrites nor registers the host.
export function planNestedLeafHost(walk, assignmentStatement = null, { pairing = false } = {}) {
  if (assignmentStatement === false) return null;
  const { declarator } = walk;
  const wrapper = pairing && walk.wrapper && unwrapRuntimeExpr(declarator?.node?.init) === walk.wrapperRoot ? walk.wrapper : null;
  if (walk.wrapper && !wrapper) return null;
  const navPlacement = wrapper ? wrapperElementNavPlacement(walk) : null;
  const siblingLevel = !wrapper && walk.climbed.slice(1).some(level => level.pattern.properties.length > 1);
  const pattern = declarator?.node?.id ?? declarator?.node?.left;
  if (wrapper ? !navPlacement || walk.hostPattern?.node?.properties?.length !== 1
    : pattern?.type !== 'ObjectPattern' || (pattern.properties.length !== 1 && !siblingLevel)) return null;
  const declaration = assignmentStatement ?? declarator.parentPath;
  if (!assignmentStatement && (declaration?.node?.type !== 'VariableDeclaration'
    || declaration.parentPath?.node?.type === 'ExportNamedDeclaration')) return null;
  const parent = declaration.parentPath?.node;
  const forInit = isForInitDeclaration(parent, declaration.node);
  const bodyless = !forInit && !statementListOf(parent);
  if (bodyless && !isBodylessStatementSlot(parent, declaration.node)) return null;
  if (siblingLevel && (forInit || bodyless)) return null;
  // an assignment has no declaration to split the hop into: its twin replaces the whole target, and
  // the siblings at the kept level - their keys' effects and bindings - would leave with it
  if (siblingLevel && assignmentStatement) return null;
  const declarators = declaration.node.declarations ?? [];
  const index = declarators.indexOf(declarator.node);
  if (wrapper && !forInit && index !== 0 && index !== declarators.length - 1) return null;
  if (siblingLevel && index !== declarators.length - 1) return null;
  // a hop KEYED by an effect keeps its level: the twin reads the hop by the key's value, and the effect
  // would leave with the pattern that spelled it
  if (walk.climbed.some(level => level.prop?.computed && mayHaveSideEffects(level.prop.key))) return null;
  return { declaration, wrapper, navPlacement, siblingLevel, forInit, bodyless };
}

// The leaf an assignment statement's flat twin takes: several plain bindings, no rest, and no key
// whose effect must run between the claims. An effect-free computed key folds like a plain one or
// stays in the residual.
export function assignmentTwinLeafAdmitted(leafPattern, ctx = null) {
  return leafPattern.properties.length > 1 && leafPattern.properties.every(item => !isRestProperty(item)
    && !computedKeyHasSideEffects(item, ctx) && patternSlotTarget(item.value)?.type === 'Identifier');
}

// A loop-head extraction cannot re-read an element after its neighbours have evaluated: they may
// replace its binding. A later pattern also reads in source order, after the earlier extraction.
// Capture the positions once, then let each element's own declarations consume its captured value.
// This query declines captured array rest and opaque spreads. Native rest bindings stay native. A forced capture can retain
// a literal spread whose expanded positions are statically known, or one after
// every captured position when its caller proves that prefix is fixed. A sole live
// object-element default stays on its native position before its own method reads.
export function planArrayWrapperCapture({
  getterClaim = null,
  pattern,
  init,
  force = false,
  restPattern = null,
  adapter = null,
  injectorState = null,
  nestedOnly = false,
  trailingSpread = false,
  ctx = null,
}) {
  if (restPattern && restPattern.properties?.at(-1)?.type !== 'RestElement'
    && !restPattern.properties?.some(prop => computedKeyHasSideEffects(prop, ctx))) return null;
  const array = peelTransparentExpr(init);
  if (pattern?.type !== 'ArrayPattern' || !init || (!force && array?.type !== 'ArrayExpression')) return null;
  // The declaration fallback captures the positions of a literal wrapper whose element carries an
  // opaque NESTED claim (a call, a member, a selection - anything but an object literal, which keeps
  // its slot pairing and carried initializer) before a sibling can stage an extraction. The whole
  // literal is captured, so every element reads once, in source order, ahead of the per-element
  // patterns - a sibling beside the claim rides the same capture (`[{ y: { at } }, tail] = [mk(),
  // eff()]`), and a wrapper nested one level deeper descends to its own element.
  if (nestedOnly && !wrapperCarriesOpaqueNestedClaim(pattern, array, ctx)) return null;
  const elements = [];
  function collectCaptureElements(level, value, path = []) {
    // When the getter must run, its return proves only the fresh arrays along
    // the claimed path. Leave sibling iterators in their original order.
    const literal = peelTransparentExpr(getterClaim ? peelNestedSequenceExpressions(value).tail : value);
    if (((!force || getterClaim) && literal?.type !== 'ArrayExpression')
      || level.elements.some(element => element?.type === 'RestElement')
      || (!getterClaim && literal?.elements?.some(element => element?.type === 'SpreadElement')
        && (!force || !positionalElements(literal.elements)
          && (!trailingSpread
            || literal.elements.findIndex(element => element?.type === 'SpreadElement') < level.elements.length)))) return false;
    return level.elements.every((slot, index) => {
      if (!slot) return true;
      const position = [...path, index];
      const source = literal?.type === 'ArrayExpression' ? resolveCallArgument(
        literal.elements,
        index,
        adapter?.isMutatedStaticSlot ?? adapter?.isMutatedStatic,
      ) : null;
      if (slot.type === 'ArrayPattern') {
        const saved = elements.length;
        if (collectCaptureElements(slot, source, position)) return true;
        if (!getterClaim || subtreeContainsNode(slot, getterClaim)) return false;
        // An opaque sibling must run its own iterator at the original position.
        elements.length = saved;
      }
      // A sole live default stays on its captured position. A later element's default could
      // observe an earlier method binding, whose extraction runs after this capture.
      const deadDefault = slot.type === 'AssignmentPattern' && deadDefaultElementPattern(slot, source, ctx);
      const element = slot.type === 'AssignmentPattern'
        ? deadDefault || (force && !path.length && level.elements.length === 1
          && slot.left.type === 'ObjectPattern' ? slot.left : null) : slot;
      if (!element) return false;
      // Realm rest patterns already have a receiver mirror that keeps their static siblings.
      if (element === restPattern && source && adapter && allProxySelectingInit(source, { adapter, injectorState })) return false;
      const id = element.type === 'RestElement' ? element.argument : element;
      let nativeBinding = false;
      if (id?.type === 'Identifier' && ctx?.path?.node?.type === 'VariableDeclarator') {
        const binding = adapter?.getBinding?.({ scope: ctx.scope, name: id.name, path: ctx.path });
        const declaration = bindingDeclarationPath(binding)?.node;
        const frame = findNearestVarScopeOwner(ctx.path)?.node;
        const refs = ['let', 'const'].includes(binding?.kind) && declaration?.id
          && subtreeContainsNode(declaration.id, element)
          ? adapter.collectBindingReferences?.(ctx.path, id.name, { closed: true }) : null;
        nativeBinding = !!frame && !!refs && refs.every(ref => isTSTypeOnlyIdentifierPath(ref)
          || !readRunsDeferredWithin(ref, frame) && provablyPrecedes(ctx.path.node, ref.node));
      }
      elements.push({
        pattern: element,
        index: position[0],
        path: position,
        ...slot.type === 'AssignmentPattern' && !deadDefault ? { defaultValue: slot } : {},
        ...nativeBinding && { nativeBinding },
      });
      return true;
    });
  }
  if (!collectCaptureElements(pattern, array)) return null;
  // ... an effect-free sole element needs no capture of its own - unless it is the opaque nested
  // claim the fallback exists for: a member element (`[h.g]`) is a getter a re-read would fire twice
  if (!elements.length || (!force && !nestedOnly && array.elements.every(element => !mayHaveSideEffects(element))
    && elements.length === 1)) return null;
  return { pattern, init, elements };
}

// the pattern an array-wrapper ELEMENT with a DEFAULT destructures off the slot it pairs: the
// default's left where the paired value makes that default DEAD - the element then reads the value
// exactly as its flat twin does. a BORN or OPEN arm answers null: the default may run, and the
// mirror plan, reading the same verdict, owns it
export function deadDefaultElementPattern(element, source, ctx) {
  return element?.type === 'AssignmentPattern' && element.left?.type === 'ObjectPattern' && source && ctx
    && pairedDefaultArm(source, ctx) === 'dead' ? element.left : null;
}

// does a literal wrapper hold, at some element, a nested keyed pattern over an OPAQUE value - the
// shape the declaration fallback captures? the pattern and the literal pair position for position
// (a spread shifts them, a default re-reads a missing slot), a nested wrapper descends to its own
// element, and the claim's slot is a value the source COMPUTES - a call, a member (a getter a
// re-read would fire twice), a selection, a kept write. A bare name keeps its existing pairing and capture routes
// (`[rec]`, `[globalThis]` - the user-key twin off the global object must stay native), and an
// object literal pairs by key already
function wrapperCarriesOpaqueNestedClaim(pattern, array, ctx) {
  if (array?.type !== 'ArrayExpression' || pattern.elements.length !== array.elements.length
    || array.elements.some(element => element?.type === 'SpreadElement')
    || pattern.elements.some(element => element?.type === 'AssignmentPattern' || element?.type === 'RestElement')) return false;
  return pattern.elements.some((element, index) => {
    const source = array.elements[index];
    if (!element || !source) return false;
    if (element.type === 'ArrayPattern') return wrapperCarriesOpaqueNestedClaim(element, peelTransparentExpr(source), ctx);
    const value = peelTransparentExpr(peelNestedSequenceExpressions(peelTransparentExpr(source)).tail);
    const opaque = value?.type === 'CallExpression' || value?.type === 'OptionalCallExpression'
      || value?.type === 'MemberExpression' || value?.type === 'OptionalMemberExpression'
      || value?.type === 'ConditionalExpression' || value?.type === 'LogicalExpression' || value?.type === 'AssignmentExpression';
    return opaque && element.type === 'ObjectPattern'
      && planNestedKeyedPatternCapture({ pattern: element, init: source, force: true, ctx })?.leafPattern.properties.length === 1;
  });
}

// Reuse only a stable name from the original literal position. The full RHS still runs
// before any pattern read; a member value always keeps its one property access. A selection
// the build decides is the value of it that runs, behind an effect prefix too (`decidedRunningValue`),
// as a name spelled alone there is reused. A live default selects a new value in the capture;
// its source name cannot stand in for that value, even when reading the name is stable.
export function reusableArrayCaptureReceiver(capture, element, ctx) {
  if (element.defaultValue) return null;
  const receiver = element.path.reduce((node, index) => pairedArrayWrapInitElement(
    unwrapRuntimeExpr(node)?.elements ?? [],
    index,
  ), capture.init);
  const tail = unwrapRuntimeExpr(ctx?.adapter ? decidedRunningValue(receiver, ctx) : peelNestedSequenceExpressions(receiver).tail);
  return tail?.type === 'Identifier' && isReReferenceableAcrossReads(tail, ctx) ? tail : null;
}

// A later claim can consume every read of an object capture. The final memo census
// then keeps its original coercion as an empty pattern, without an unused binding,
// while that target still belongs to a native pattern rather than lowered code.
function capturedPatternRef(name, pattern) {
  const ref = identifier(name);
  if (pattern.type === 'ObjectPattern') ref.extra = { corejsObjectCapture: true };
  return ref;
}

// The capture and the per-element declarations share each required snapshot. A reused receiver
// keeps its RHS evaluation at the original slot, without a binding there. `embed`
// is the binding's source-node boundary; the patterns move rather than being interpreted here, and
// `retain` places them where a binding's `embed` copies, so a kept leaf keeps its node identity.
// A rest keeps its native collection in the capture and binds its argument at the source slot.
export function renderArrayWrapperCapture(plan, { mintRef, embed = node => node, retain = embed }) {
  const refs = new Map();
  const nativeBindings = new Set();
  const reusedReceivers = new Set();
  const defaulted = new Set();
  const elements = plan.elements.map(element => {
    const ref = element.nativeBinding
      ? (element.pattern.type === 'RestElement' ? element.pattern.argument : element.pattern).name
      : element.receiver?.name ?? (element.receiverUnused ? null : mintRef());
    refs.set(element.pattern, ref);
    if (element.nativeBinding) nativeBindings.add(element.pattern);
    if (element.receiver) reusedReceivers.add(element.pattern);
    if (element.defaultValue) defaulted.add(element.pattern);
    const { pattern } = element;
    // Capture the raw element. Its default runs at the original binding, after earlier property reads.
    const defaultedPattern = pattern.type === 'AssignmentPattern';
    const binding = defaultedPattern ? pattern.left : pattern.type === 'RestElement' ? pattern.argument : pattern;
    return {
      ...element,
      ref,
      declarator: element.receiverUnused || element.nativeBinding ? null : variableDeclarator(
        retain(binding),
        defaultedPattern ? renderInstanceDefaultGuard({
          call: identifier(ref),
          defaultValue: retain(pattern.right),
          reread: identifier(ref),
          defaultName: binding.name,
        }) : identifier(ref),
      ),
    };
  });
  function capturePattern(pattern) {
    if (!pattern) return null;
    // A dead default leaves with its pattern; a live one still runs in the captured position.
    const source = refs.has(pattern) ? pattern : pattern.type === 'AssignmentPattern' && refs.has(pattern.left) ? pattern.left : null;
    if (nativeBindings.has(source)) return pattern;
    if (reusedReceivers.has(source)) return null;
    if (source && refs.get(source) === null) return objectPattern([]);
    const ref = source ? refs.get(source) : undefined;
    if (ref) return pattern.type === 'RestElement' ? { ...pattern, argument: identifier(ref) }
      : defaulted.has(source) ? { ...pattern, left: capturedPatternRef(ref, source) } : capturedPatternRef(ref, source);
    if (pattern.type === 'ArrayPattern') return { ...pattern, elements: pattern.elements.map(capturePattern) };
    // a keyed level above the positions: only its last property leads down, the rest stay as written
    if (!plan.keyed?.has(pattern)) return pattern;
    if (pattern.type === 'AssignmentPattern') return { ...pattern, left: capturePattern(pattern.left) };
    const hop = pattern.properties.at(-1);
    return { ...pattern, properties: [...pattern.properties.slice(0, -1), { ...hop, value: capturePattern(hop.value) }] };
  }
  return {
    capture: variableDeclarator(embed(capturePattern(plan.pattern)), embed(plan.init)),
    elements,
  };
}

// Render the complete array host. A capture keeps each element's original value;
// its native fragments and independent reads then follow source property order.
// Bindings supply imports, memo names, source embedding and comment attachments only.
export function renderArrayDestructurePlan(plan, {
  kind,
  init,
  embed,
  retain = embed,
  read,
  injectImport,
  mintRef,
  mintDeclaredRef,
  mintUnused,
  decorate = node => node,
}) {
  if (plan.array.keyedCapture) {
    const rendered = renderNestedKeyedPatternCapture(plan.array.keyedCapture, { mintRef, embed });
    return [rendered.capture, ...rendered.elements.map(element => element.declarator)]
      .map(declarator => expressionStatement(assignmentExpression('=', declarator.id, declarator.init)));
  }
  function extract(extraction, receiver) {
    let value = extraction.narrow ? renderCtorIdentityNarrow(extraction.narrow, memberFromKeyName(cloneNode(receiver), extraction.key), {
      injectImport,
      spellRecv: () => cloneNode(receiver),
    }) : read(extraction, receiver);
    if (extraction.defaultNode) {
      const memo = mintDeclaredRef();
      value = renderInstanceDefaultGuard({
        assignedRef: identifier(memo),
        call: value,
        reread: identifier(memo),
        defaultValue: embed(extraction.defaultNode),
        defaultName: extraction.localName,
      });
    }
    return decorate(
      plan.array.assignment
        ? expressionStatement(assignmentExpression('=', embed(extraction.targetNode), value))
        : plan.array.joinResidual ? variableDeclarator(embed(extraction.targetNode), value)
          : variableDeclaration(kind, [variableDeclarator(embed(extraction.targetNode), value)]),
      extraction.prop,
      plan.array.inlineExports?.has(extraction.localName),
    );
  }
  if (plan.array.interleavedIterator) {
    const { receiver, extraction, claimPattern, tailPattern, tail, claimIndex } = plan.array.interleavedIterator;
    const value = mintRef();
    const index = mintRef();
    const iteratorRef = mintRef();
    const resultRef = mintRef();
    // This route admits only plain keys. The retained pattern owns their source comments.
    const mappedKey = synthEntryKey({ lookupKey: propertyKeyName(extraction.prop) }, { resolvedSpelling: true });
    const mappedValue = objectExpression([
      objectProperty(mappedKey.key, read(extraction, identifier(value)), { computed: mappedKey.computed }),
    ]);
    const mapper = arrowFunctionExpression([identifier(value), identifier(index)], conditionalExpression(
      binaryExpression('===', identifier(index), valueLiteral(claimIndex)),
      mappedValue,
      identifier(value),
    ));
    const iterator = callExpression(identifier(injectImport('get-iterator', 'getIterator')), [embed(receiver)]);
    const mapped = callExpression(identifier(injectImport('iterator/map', 'map')), [iterator, mapper]);
    const result = callExpression(memberFromKeyName(identifier(iteratorRef), 'next'), []);
    const yielded = conditionalExpression(
      memberFromKeyName(identifier(resultRef), 'done'),
      voidZero(),
      memberFromKeyName(identifier(resultRef), 'value'),
    );
    return [
      variableDeclaration(kind, [variableDeclarator(identifier(iteratorRef), mapped)]),
      variableDeclaration(kind, [variableDeclarator(identifier(resultRef), result)]),
      variableDeclaration(kind, [variableDeclarator(retain(claimPattern), yielded)]),
      variableDeclaration(kind, [variableDeclarator(retain({ ...tailPattern, elements: [tail] }), identifier(iteratorRef))]),
    ];
  }
  if (plan.array.capture) {
    const captured = renderArrayWrapperCapture(plan.array.capture, { mintRef, embed, retain });
    if (plan.array.normalize) {
      return [captured.capture, ...captured.elements.map(element => element.declarator).filter(Boolean)].map(
        declarator => plan.array.assignment
          ? expressionStatement(assignmentExpression('=', declarator.id, declarator.init))
          : variableDeclaration(kind, [declarator]),
      );
    }
    const plannedElements = new Map(plan.array.elements.map(element => [element.sourceNode ?? element.node, element]));
    const result = plan.array.expression ? identifier(mintDeclaredRef()) : null;
    const capture = plan.array.assignment
      ? expressionStatement(assignmentExpression(
        '=',
        captured.capture.id,
        result ? assignmentExpression('=', result, captured.capture.init) : captured.capture.init,
      ))
      : variableDeclaration(kind, [captured.capture]);
    return [
      capture,
      ...captured.elements.flatMap(element => {
        const planned = plannedElements.get(element.pattern);
        if (planned.kind === 'verbatim') return !element.declarator ? [] : [
          plan.array.assignment
          ? expressionStatement(assignmentExpression('=', element.declarator.id, element.declarator.init))
          : variableDeclaration(kind, [element.declarator]),
        ];
        const groups = [];
        for (const child of planned.children) {
          if (plan.array.positional && child.kind === 'verbatim'
            && groups.at(-1)?.kind === 'verbatim') groups.at(-1).props.push(child.prop);
          else groups.push(child.kind === 'verbatim' ? { ...child, props: [child.prop] } : child);
        }
        function renderLeaf(receiver, children = groups) {
          return children.flatMap(child => {
            // a kept leaf MOVES off the replaced source: it re-dispatches against a minted ref, and
            // only its own node still holds the receiver type the source answered
            // Each residual owns a fresh canonical receiver, not a host embedding or a shared node.
            if (child.kind === 'verbatim') {
              const pattern = objectPattern((child.props ?? [child.prop]).map(retain));
              const value = cloneNode(receiver);
              return [plan.array.assignment
                ? expressionStatement(assignmentExpression('=', pattern, value))
                : variableDeclaration(kind, [variableDeclarator(pattern, value)])];
            }
            if (child.keyedCapture) {
              // An identifier here is this render's element capture or immutable import.
              // A nested navigation still needs one GetValue before the computed key.
              const keyed = renderNestedKeyedPatternCapture({ ...child.keyedCapture, init: receiver }, {
                mintRef,
                embed,
                receiverRef: receiver?.name,
              });
              const fragments = [{ declarator: keyed.capture }, ...keyed.elements];
              return fragments.flatMap(fragment => {
                if (fragment.pattern === child.keyedCapture.leafPattern) {
                  return renderLeaf(identifier(fragment.ref), child.children);
                }
                return [plan.array.assignment
                  ? expressionStatement(assignmentExpression('=', fragment.declarator.id, fragment.declarator.init))
                  : variableDeclaration(kind, [fragment.declarator])];
              });
            }
            const reads = child.extractions.map(extraction => extract(extraction, child.nested
              ? child.nestedKeys.reduce(memberFromKeyName, cloneNode(receiver)) : cloneNode(receiver)));
            if (plan.array.capturedKey && child.sentinel) {
              const sentinel = objectProperty(embed(child.prop.key), identifier(mintUnused()), { computed: child.prop.computed });
              reads.unshift(variableDeclaration(kind, [variableDeclarator(objectPattern([sentinel]), cloneNode(receiver))]));
            }
            return reads;
          });
        }
        if (planned.positional) {
          const rendered = renderPositionalDestructurePlan(planned, { kind, refName: element.ref, mintRef, embed, renderLeaf });
          return [...rendered.leading, ...rendered.body, ...rendered.trailing];
        }
        let receiver = element.ref ? (planned.nestedKeys ?? []).reduce(memberFromKeyName, identifier(element.ref)) : null;
        const leading = [];
        // Element identifiers are already captured or proved reusable by the source plan.
        // Only a shared member hop needs another capture before its child reads.
        if (planned.nested && planned.children.length > 1 && receiver?.type !== 'Identifier') {
          const ref = identifier(mintRef());
          leading.push(variableDeclaration(kind, [variableDeclarator(ref, receiver)]));
          receiver = ref;
        }
        return [...leading, ...renderLeaf(receiver)];
      }),
      ...result ? [expressionStatement(cloneNode(result))] : [],
    ];
  }
  const refs = new Map();
  const memos = plan.array.memos.map(receiver => {
    const ref = mintRef();
    refs.set(receiver, ref);
    return variableDeclaration(plan.array.inDeclaration ? kind : 'const', [variableDeclarator(identifier(ref), embed(receiver))]);
  });
  const extracted = plan.extractions.map(extraction => extract(
    extraction,
    refs.has(extraction.receiver) ? identifier(refs.get(extraction.receiver)) : embed(extraction.receiver),
  ));
  const leading = plan.array.leading.map(node => expressionStatement(embed(node)));
  if (plan.array.dropsResidual) return [
    ...leading,
    ...plan.array.discarded.map(node => expressionStatement(embed(node))),
    ...memos,
    ...extracted,
  ];
  const residualInit = cloneNode(init);
  unwrapRuntimeExpr(residualInit).elements = plan.array.initElements.map(node => refs.has(node)
    ? identifier(refs.get(node)) : cloneNode(node));
  const residualPattern = { ...plan.array.residualPattern, elements: [...plan.array.residualPattern.elements] };
  for (const element of plan.array.elements) {
    const sentinels = element.children?.filter(child => child.sentinel).map(child => child.prop);
    if (!sentinels?.length) continue;
    let pattern = residualPattern.elements[element.index];
    pattern = {
      ...pattern,
      properties: pattern.properties.map(prop => sentinels.includes(prop)
        ? { ...prop, value: identifier(mintUnused()), shorthand: false } : prop),
    };
    residualPattern.elements[element.index] = pattern;
  }
  const residual = variableDeclarator(embed(residualPattern), embed(residualInit));
  if (plan.array.joinResidual) {
    const { before, after, exported } = plan.array.joinResidual;
    return [
      ...before.length ? [decorate(variableDeclaration(kind, before.map(retain)), null, exported)] : [],
      ...leading,
      ...memos,
      decorate(variableDeclaration(kind, [
        ...plan.array.after ? [residual, ...extracted] : [...extracted, residual],
        ...after.map(retain),
      ]), null, exported),
    ];
  }
  const declaration = variableDeclaration(kind, [residual]);
  return [...leading, ...memos, ...plan.array.after ? [declaration, ...extracted] : [...extracted, declaration]];
}

// the constructor a keyed capture's LEAF ref holds, as `{ ref, ctorName }`, or null: a proven static
// claim read off the leaf level names its receiver, and the null-check the render may put around an
// outer key must not hide it from the re-detected leaf. `rendered` is the capture render's result.
// a capture of a SELECTION (`cnd && { Array }`, also through the ref an array capture bound to its
// element) or through an inner default binds whichever arm ran, and the claim names one arm only: its
// leaf ref names no constructor there. `ctx` is the host's `{ scope, adapter, path }`
export function capturedLeafCtorAlias({ capture, rendered, leafPattern, kind, meta, ctx }) {
  if (kind !== 'static' || meta?.placement !== 'static' || !meta.object || meta.guardedAliasHint
    || (meta.chainAssignInsertAt !== null && meta.chainAssignInsertAt !== undefined)) return null;
  let value = capture.init;
  const binding = value?.type === 'Identifier' ? ctx.adapter?.getBinding?.({ scope: ctx.scope, name: value.name, path: ctx.path }) : null;
  if (binding) value = patternBoundAliasSlotInit(binding, value.name, ctx) ?? value;
  if (capture.ancestors?.some(level => level.defaultValue) || flattenBranchingValueNodes([value]).length > 1) return null;
  const ref = rendered.elements.find(element => element.pattern === leafPattern)?.ref;
  return typeof ref === 'string' ? { ref, ctorName: meta.object } : null;
}

// the CONSTRUCTOR a keyed capture reads off the PRISTINE realm, as its pure binding, or null.
// Capturing `{ Promise: _ref } = _globalThis` binds whatever the realm holds, which on an engine
// without that constructor is nothing at all - and a guard over that ref then turns the missing
// native into a throw where the constructor's own ponyfill would have answered. Asked of a
// SINGLE-key capture only, because a deeper one keeps its own per-level receivers. The KEY half is
// the surface-read canon's: a proxy-global name is a HOP rather than a claim, and a MUTATED slot
// keeps the user's replacement, which is the value the read owes
export function capturedRealmCtorPure({ capture, scope, adapter, path, resolveGlobalPolyfill }) {
  if (!capture || capture.ancestors.length !== 1 || !resolveGlobalPolyfill) return null;
  const [level] = capture.ancestors;
  if (level.prop.computed || level.defaultValue) return null;
  const key = foldedPropertyKeyName(level.prop);
  const init = unwrapRuntimeExpr(installedWriteValue(capture.init));
  if (key === null || POSSIBLE_GLOBAL_OBJECTS.has(key) || init?.type !== 'Identifier') return null;
  if (capture.rest && !constructorRestIndex({ name: key, patternNode: capture.leafPattern, resolveGlobalPolyfill })) return null;
  // the alias canon names the receiver: a direct proxy global, a plugin-managed alias, or a binding
  // whose init peels to one (`const g = globalThis`) - and a shadowed name answers null there
  const realm = proxyGlobalRootName({ node: init, scope, adapter, path });
  if (!realm || !isPristineProxyGlobal(adapter, realm)) return null;
  if (!adapter.isMutatedStatic?.(realm, key)) return resolveGlobalPolyfill(key);
  const writer = path && adapter.repeatedGlobalWriter?.(key, path, level.prop);
  const pure = writer && resolveGlobalPolyfill(key);
  return pure ? { ...pure, writer, key } : null;
}

// A computed constructor hop is read before any of the bindings it supplies, and
// before later native siblings. Keep those reads in the source declaration's own slot.
export function renderOrderedRealmKeys(plan, { init, mintRef, mintUnused, injectImport, embed }) {
  const root = plan.realmRootPure ? injectImport(plan.realmRootPure.entry, plan.realmRootPure.hintName) : mintRef();
  const declarations = [];
  const privateNames = [];
  const prefix = [];
  const publicReads = [];
  function emit(id, value, privateName = null, retainedProp = null) {
    if (!plan.inlineRealmExport) {
      declarations.push(variableDeclarator(id, value));
      return;
    }
    // TS and Babel publish namespace bindings at different points. Keep one
    // exported destructuring declaration so each lowerer retains its own timing.
    if (privateName) {
      privateNames.push(variableDeclarator(identifier(privateName)));
      prefix.push(assignmentExpression('=', id, value));
      return;
    }
    publicReads.push({ id, value: prefix.length ? sequenceExpression([...prefix, value]) : value, retainedProp });
    prefix.length = 0;
  }
  if (!plan.realmRootPure) emit(identifier(root), embed(init), root);
  function captured(prop, value, receiver) {
    const alias = plan.orderedRealmKeys.get(prop);
    if (prop.value.type === 'AssignmentPattern') value = { type: 'AssignmentPattern', left: value, right: embed(prop.value.right) };
    else if (alias) {
      // The native presence check must survive a second usage-pure pass over this default.
      const present = callExpression(identifier(injectImport('reflect/has', 'Reflect$has')), [identifier(receiver), valueLiteral(alias)]);
      const missing = conditionalExpression(present, voidZero(), identifier(root));
      value = { type: 'AssignmentPattern', left: value, right: receiver === root ? missing
        : conditionalExpression(binaryExpression('===', identifier(receiver), identifier(root)), missing, voidZero()) };
    }
    return objectProperty(embed(prop.key), value, { computed: prop.computed });
  }
  function render(items, receiver, realm = null) {
    for (let item of items) {
      if (realm) {
        const [extraction] = item.extractions;
        const raw = memberFromKeyName(identifier(receiver), item.keyName);
        emit(identifier(extraction.localName), renderCtorIdentityNarrow(
          { ...extraction.narrow, realm: identifier(realm), servesMissingOwner: true },
          raw,
          { injectImport, spellRecv: () => identifier(receiver), mintRef },
        ));
        continue;
      }
      const chain = [];
      while (item.kind === 'rebuilt' && !item.repeatedConstructor && item.children.length === 1
        && !item.children[0].repeatedConstructor && !plan.orderedRealmKeys.has(item.children[0].prop)) {
        chain.push(item.prop);
        [item] = item.children;
      }
      const { prop } = item;
      if (item.repeatedConstructor) {
        const name = mintRef();
        const key = prop.computed ? embed(prop.key) : valueLiteral(foldedPropertyKeyName(prop));
        const [slot] = renderKeyedDestructureRead({
          receiverName: receiver,
          binding: identifier(name),
          reuseReceiver: true,
          keys: [],
          read: renderNativeGet(identifier(receiver), key),
        });
        emit(slot.id, slot.init, name);
        render(item.children, name, receiver);
        continue;
      }
      const next = item.kind === 'rebuilt' ? mintRef() : item.kind === 'consumed' ? mintUnused() : null;
      let property = next === null ? embed(prop) : captured(prop, identifier(next), receiver);
      for (const outer of chain.toReversed()) property = captured(outer, objectPattern([property]), receiver);
      emit(objectPattern([property]), identifier(receiver), next, item.kind === 'verbatim' ? prop : null);
      if (item.kind === 'rebuilt') render(item.children, next);
      else if (item.kind === 'consumed') for (const extraction of item.extractions) {
        emit(
          extraction.targetNode ? embed(extraction.targetNode) : identifier(extraction.localName),
          identifier(injectImport(extraction.entry, extraction.hint)),
        );
      }
    }
  }
  render(plan.outerProps, root);
  if (plan.inlineRealmExport) {
    // Keep the original nesting of public bindings. Babel publishes them in
    // breadth-first order after the pattern completes; TypeScript publishes as it reads.
    // Each private read runs in a slot default, in the original lexical environment.
    let next = 0;
    function project(pattern) {
      const props = [];
      const slots = [];
      for (const [index, prop] of pattern.properties.entries()) {
        const slot = publicReads[next];
        const target = patternSlotTarget(prop.value);
        let value, source;
        if (slot?.retainedProp !== prop && target.type === 'ObjectPattern') {
          const nested = project(target);
          value = target === prop.value ? nested.id : { ...embed(prop.value), left: nested.id };
          source = nested.init;
        } else {
          // A retained property still performs its own key, default and nested reads.
          // A scalar has already been served by its entry at the same source position.
          const binding = slot.retainedProp ? slot.id : objectPattern([objectProperty(identifier('value'), embed(prop.value))]);
          value = { type: 'AssignmentPattern', left: binding, right: slot.retainedProp ? slot.value
            : objectExpression([objectProperty(identifier('value'), slot.value)]) };
          source = voidZero();
          next++;
        }
        props.push(objectProperty(valueLiteral(index), value));
        slots.push(objectProperty(valueLiteral(index), source));
      }
      return variableDeclarator(objectPattern(props), objectExpression(slots));
    }
    declarations.push(project(plan.pattern));
  }
  return { declarations, privateDeclaration: privateNames.length ? variableDeclaration('var', privateNames) : null };
}

// A split also owns the other hops it moves off the original receiver. Resolve their
// leaves on the source paths, while their constructor or guarded realm is still known.
export function planCaptureSiblings(capture, { hostPath, adapter, resolvePure, planGuardedNarrow, isClaimedProp }) {
  if (!capture?.splitCapture || capture.inlineLeaf || !hostPath || !adapter || !resolvePure) return capture;
  let siblings;
  for (const level of capture.ancestors) {
    if (level.pattern.properties.length < 2) continue;
    // An element capture starts inside the host's array pattern.
    const slot = hostPath.node.type === 'VariableDeclarator' ? 'id' : 'left';
    const levelPath = level.pattern === hostPath.node[slot] ? hostPath.get(slot) : pathOfNode(hostPath, level.pattern);
    if (!levelPath) continue;
    for (const outerPath of levelPath.get('properties')) {
      const outer = outerPath.node;
      const inner = outer.value;
      if (outer === level.prop || isClaimedProp?.(outer) || adapter.isOptedOut?.(outer)) continue;
      const direct = inner?.type === 'Identifier' && capture.ancestors[0] !== level && !outer.computed;
      if (!direct && (inner?.type !== 'ObjectPattern' || !inner.properties.length
        || inner.properties.some(leaf => isRestProperty(leaf) || isClaimedProp?.(leaf)))) continue;
      const innerPath = direct ? levelPath : outerPath.get('value');
      const reads = (direct ? [outerPath] : innerPath.get('properties')).map(path => {
        const prop = path.node;
        if (!isPropertyNode(prop) || prop.computed || prop.value.type !== 'Identifier' || adapter.isOptedOut?.(prop)) return { prop };
        const { meta } = destructurePropLeafMeta({
          prop,
          objectPattern: innerPath,
          path: path.get('key'),
          scope: path.scope,
          adapter,
          resolvePure,
        });
        if (!meta || meta.fromFallback || direct && !meta.capturedStaticAlias?.realm) return { prop };
        if (direct) return { prop, narrow: adapter.repeatedStaticFallback?.(meta, path) };
        if (meta.guardedAliasHint) {
          const narrow = planGuardedNarrow?.({
            meta,
            path,
            adapter,
            resolvePure,
            parent: null,
            memberNode: memberExpression(identifier(''), identifier(meta.key)),
          });
          return narrow && !narrow.bail ? { prop, narrow } : { prop };
        }
        const pure = resolvePure(meta, path);
        if (pure?.kind !== 'static') return { prop };
        // A missing realm constructor cannot be coerced. Keep the empty pattern on native owners.
        const bindExclusion = !NATIVE_STATIC_OWNERS.has(meta.object)
          || isForInitDeclaration(hostPath?.parentPath?.parentPath?.node, hostPath?.parentPath?.node);
        return { prop, pure, bindExclusion };
      });
      if (reads.some(read => read.narrow || read.pure)) (siblings ??= new Map()).set(outer, reads);
      // Splitting the assignment moves the whole constructor pattern off the realm.
      // Choose its namespace here, before the original receiver is replaced by a memo.
      else if (hostPath.node.type === 'AssignmentExpression' && !direct
        && !computedKeyHasSideEffects(outer, { scope: outerPath.scope, path: outerPath, adapter })
        && foldedPropertyKeyName(outer) !== null
        && !NATIVE_STATIC_OWNERS.has(foldedPropertyKeyName(outer))) {
        const { meta } = destructurePropLeafMeta({
          prop: outer,
          objectPattern: levelPath,
          path: outerPath.get('key'),
          scope: outerPath.scope,
          adapter,
          resolvePure,
        });
        if (meta?.guardedAliasHint !== 'globalThis') continue;
        const narrow = planGuardedNarrow?.({
          meta,
          path: outerPath,
          adapter,
          resolvePure,
          parent: null,
          pattern: inner,
          memberNode: memberExpression(identifier(''), identifier(meta.key)),
        });
        if (narrow && !narrow.bail) (siblings ??= new Map()).set(outer, [{ prop: outer, narrow }]);
      }
    }
  }
  return siblings ? { ...capture, siblings } : capture;
}

// Capture the innermost pattern while retaining native outer keys and defaults.
// `anchorPure` supplies the realm constructor at the captured hop, including its full index for rest.
// Assignment renders can delegate the moved leaf to `renderLeaf` and preserve the RHS value.
// An anchored leaf reads the constructor, but a consumed assignment still yields its original RHS.
// A declaration may consume its leaf later. Its marked capture then keeps the hop's
// read and coercion as an empty object pattern when the final memo census finds no reader.
// An earlier queued claim keeps its own write. Its source property leaves this capture,
// and the host ties that claim's receiver to the same captured root.
// eslint-disable-next-line max-statements -- one ordered render composes hops without splitting native read windows
export function renderNestedKeyedPatternCapture(plan, {
  mintRef,
  mintReceiverRef = mintRef,
  mintUnused = mintRef,
  receiverRef = null,
  receiverNode = null,
  embed = node => node,
  narrow = null,
  split = null,
  injectImport = null,
  assignment = false,
  preserveResult = false,
  anchorPure = null,
  renderLeaf = null,
  coerceLeaf = false,
  noteRefAlias = null,
}) {
  markCapturedKeyedPattern(plan.leafPattern);
  const inlineLeaf = plan.inlineLeaf && assignment && renderLeaf && !narrow && !anchorPure;
  const ref = coerceLeaf || inlineLeaf ? null : mintRef();
  let captured = coerceLeaf || inlineLeaf ? objectPattern([]) : capturedPatternRef(ref, plan.leafPattern);
  const nativeSibling = plan.leafPattern.type === 'ObjectPattern'
    && plan.leafPattern.properties.some(prop => patternSlotTarget(prop.value)?.type === 'ObjectPattern');
  // A native nested sibling shares the quiet named hop with its flat twin. Normalize
  // each capture before embedding, whether an earlier claim has already left the host.
  function captureDeclarator(pattern, value, source = value) {
    const hop = nativeSibling && source.type === 'Identifier' && pattern.type === 'ObjectPattern'
      && pattern.properties.length === 1 && pattern.properties[0];
    const direct = hop && !hop.computed && hop.key.type === 'Identifier' && hop.value.type === 'Identifier';
    return variableDeclarator(embed(direct ? hop.value : pattern), direct ? memberFromKeyName(value, hop.key.name) : value);
  }
  // a `hostRest` capture keeps the host level whole, so its rest still excludes the hop it reads once
  for (const level of plan.ancestors.toReversed()) {
    const hop = { ...level.prop, value: level.defaultValue ? { ...level.defaultValue, left: captured } : captured };
    captured = { ...level.pattern, properties: plan.hostRest && level === plan.ancestors[0]
      ? level.pattern.properties.map(item => item === level.prop ? hop : item) : [hop] };
  }
  const elements = (inlineLeaf ? [] : narrow ? plan.leafPattern.properties : [plan.leaf]).map((leaf, index) => {
    if (split?.[index].retained) return {
      guarded: true,
      pattern: plan.leafPattern,
      ref,
      declarator: variableDeclarator(objectPattern([embed(leaf)]), identifier(ref)),
    };
    const value = narrow ? renderCtorIdentityNarrow(
      split?.[index].plan ?? narrow,
      memberExpression(identifier(ref), identifier(leaf.key.name ?? leaf.key.value)),
      {
        injectImport,
        spellRecv: () => identifier(ref),
      },
    ) : ref ? identifier(ref) : voidZero();
    return {
      pattern: plan.leafPattern,
      ref,
      guarded: !!narrow,
      declarator: plan.innerRead ? variableDeclarator(
        embed(plan.innerRead.target),
        callExpression(identifier(injectImport(plan.innerRead.entry, plan.innerRead.hintName)), [value]),
      ) : variableDeclarator(embed(narrow ? leaf.value : plan.leafPattern), value),
    };
  });
  if (assignment && narrow && isMemberAccessNode(patternSlotTarget(plan.leaf?.value))) {
    elements.unshift({ guarded: true, declarator: variableDeclarator(objectPattern([]), identifier(ref)) });
  }
  const { splitCapture } = plan;
  if (splitCapture) {
    let receiver = ref ? capturedPatternRef(ref, plan.leafPattern) : objectPattern([]);
    let inlineAt = plan.ancestors.length - 1;
    for (const [index, level] of plan.ancestors.entries().toArray().toReversed()) {
      const pairedRoot = assignment && !preserveResult && inlineLeaf && plan.pairedRoot?.has(level.prop)
        ? plan.pairedRoot : null;
      // A sole quiet inner hop belongs to the same final read, with no shared receiver.
      const mergeInner = inlineLeaf && index > 0 && level.pattern.properties.length === 1 && !pairedRoot;
      if (mergeInner && index === inlineAt) {
        const innerRead = renderLeaf;
        renderLeaf = base => innerRead(markRenderedProbeRead(renderSynthSlotRead({
          base,
          key: embed(level.prop.key),
          computed: level.prop.computed,
          lookupKey: foldedPropertyKeyName(level.prop),
        })));
        inlineAt--;
        continue;
      }
      // A native sole-key capture already evaluates an allocated wrapper before its key.
      // Its allocation cannot yield null, so storing that wrapper adds no ordering guard.
      const root = unwrapRuntimeExpr(plan.init);
      if (mergeInner || index === 0 && level.pattern.properties.length === 1 && !preserveResult && !inlineLeaf
        && (root?.type === 'ObjectExpression' || root?.type === 'ArrayExpression')) {
        receiver = {
          ...level.pattern,
          properties: [
            {
              ...level.prop,
              value: level.defaultValue
          ? { ...level.defaultValue, left: typeof receiver === 'string' ? identifier(receiver) : receiver }
          : typeof receiver === 'string' ? identifier(receiver) : receiver,
            },
          ],
        };
        if (mergeInner) continue;
        break;
      }
      const outer = pairedRoot ? null : index === 0 ? receiverRef || receiverNode || mintReceiverRef() : mintRef();
      if (typeof outer === 'string' && plan.levelNames?.[index]) noteRefAlias?.(outer, plan.levelNames[index]);
      const ordered = [];
      function renderSibling({ prop: leaf, narrow: guard, pure }, pattern, refName) {
        if (!guard && !pure) return { declarator: variableDeclarator(embed({ ...pattern, properties: [leaf] }), identifier(refName)) };
        const read = guard ? renderCtorIdentityNarrow(guard, renderSynthSlotRead({
          base: identifier(refName),
          key: embed(leaf.key),
          computed: leaf.computed,
          lookupKey: foldedPropertyKeyName(leaf),
        }), {
          injectImport,
          spellRecv: () => identifier(refName),
        }) : identifier(injectImport(pure.entry, pure.hintName));
        return { guarded: !!guard, declarator: variableDeclarator(embed(leaf.value), read) };
      }
      // ... and the level holding the init rejects nothing a proven init can never be
      let receiverCoerced = index === 0
        && keyedReadReceiverProven({ init: plan.init, hostPath: plan.ctx?.path, adapter: plan.ctx?.adapter });
      for (const prop of level.pattern.properties) {
        if (plan.claimedProps?.has(prop)) continue;
        const reads = plan.siblings?.get(prop);
        const direct = reads?.[0]?.prop === prop;
        if (direct && typeof outer === 'string') {
          ordered.push(renderSibling(reads[0], level.pattern, outer));
          continue;
        }
        const sibling = direct ? null : reads;
        const siblingRef = sibling?.some(read => !read.pure) ? mintRef() : null;
        const source = sibling ? {
          ...prop,
          value: siblingRef ? capturedPatternRef(siblingRef, prop.value)
            : sibling[0].bindExclusion ? identifier(mintUnused(assignment)) : objectPattern([]),
        } : prop === level.prop ? {
          ...prop,
          value: level.defaultValue
          ? { ...level.defaultValue, left: typeof receiver === 'string' ? identifier(receiver) : receiver }
          : typeof receiver === 'string' ? identifier(receiver) : receiver,
        } : prop;
        // A later lowering may evaluate the first key before rejecting null. A preceding native
        // pattern already rejected it, so subsequent keys need no initializer guard.
        const outerValue = pairedRoot ? null : typeof outer === 'string' ? identifier(outer) : embed(cloneNode(outer));
        const init = pairedRoot ? embed(pairedRoot.get(prop)) : !receiverCoerced && computedKeyHasSideEffects(prop, plan.ctx)
          ? conditionalExpression(
            nullFirstGuardTest(outerValue),
            memberExpression(typeof outer === 'string' ? identifier(outer) : embed(cloneNode(outer)), valueLiteral(''), { computed: true }),
            typeof outer === 'string' ? identifier(outer) : embed(cloneNode(outer)),
          ) : outerValue;
        if (prop === level.prop && anchorPure && plan.ancestors.length === 1 && injectImport) {
          if (ref) ordered.push({ declarator: variableDeclarator(
            identifier(ref),
            renderResidualAnchor({ anchorPure }, { injectImport }),
          ) });
        } else if (inlineLeaf && index === inlineAt && prop === level.prop) {
          // This read only navigates the captured source; the leaf dispatch owns the claim.
          // Keep source children visitable without claiming the generated slot again.
          const leafReceiver = pairedRoot ? init : markRenderedProbeRead(renderSynthSlotRead({
            base: init,
            key: embed(prop.key),
            computed: prop.computed,
            lookupKey: foldedPropertyKeyName(prop),
          }));
          ordered.push({ expression: renderLeaf(leafReceiver) });
        } else if (!pairedRoot || prop !== level.prop || receiver !== null) {
          const pattern = pairedRoot ? source.value : { ...level.pattern, properties: [source] };
          // Only a root residual reads the capture source; an inner level has its own receiver.
          if (!pairedRoot && index === 0) markCapturedPatternSource(pattern, { node: plan.init, ctx: plan.ctx });
          ordered.push({ guarded: !!sibling && !prop.computed, declarator: captureDeclarator(pattern, init) });
        }
        receiverCoerced = true;
        if (prop === level.prop) ordered.push(...elements);
        if (siblingRef && sibling[0].pure) ordered.push({ declarator: variableDeclarator(objectPattern([]), identifier(siblingRef)) });
        if (sibling) for (const leaf of sibling) ordered.push(renderSibling(leaf, prop.value, siblingRef));
      }
      elements.splice(0, elements.length, ...ordered);
      receiver = outer;
    }
    captured = typeof receiver === 'string' ? identifier(receiver) : receiver;
  }
  // The constructor replaces the captured hop; a coercion-only leaf needs no bound ref.
  const anchorNode = anchorPure && !splitCapture && plan.ancestors.length === 1 && injectImport
    ? renderResidualAnchor({ anchorPure }, { injectImport }) : null;
  if (anchorNode) captured = ref ? capturedPatternRef(ref, plan.leafPattern) : objectPattern([]);
  if (assignment) {
    if (anchorNode && preserveResult) {
      const result = ref ?? mintRef();
      return { elements, expression: sequenceExpression([
        assignmentExpression('=', identifier(result), embed(plan.init)),
        renderLeaf ? renderLeaf(anchorNode) : assignmentExpression('=', embed(plan.leafPattern), anchorNode),
        identifier(result),
      ]) };
    }
    const captureBinding = captured && !(splitCapture && (receiverRef || receiverNode))
      && (preserveResult ? variableDeclarator(embed(captured), anchorNode ?? embed(plan.init))
        : captureDeclarator(captured, anchorNode ?? embed(plan.init), anchorNode ?? plan.init));
    const capture = captureBinding && assignmentExpression('=', captureBinding.id, captureBinding.init);
    const result = preserveResult ? splitCapture ? captured : identifier(mintRef()) : null;
    return {
      elements,
      expression: sequenceExpression([
        ...capture ? [result && !splitCapture ? assignmentExpression('=', result, capture) : capture]
          : splitCapture && (receiverRef || receiverNode) && peelNestedSequenceExpressions(plan.init).prefix.length
            ? [embed(plan.init)] : [],
        ...elements.map(({ declarator, expression, pattern: elementPattern }) => expression
        ?? (renderLeaf && elementPattern === plan.leafPattern ? renderLeaf(ref ? identifier(ref) : null)
          : assignmentExpression('=', declarator.id, declarator.init))),
        ...result ? [cloneNode(result)] : [],
      ]),
    };
  }
  const reusedCapture = splitCapture && (receiverRef || receiverNode) ? elements.shift().declarator : null;
  if (reusedCapture) {
    // Reusing the tail's stable name must still evaluate its initializer prefix before any key.
    const { prefix } = peelNestedSequenceExpressions(plan.init);
    if (prefix.length) reusedCapture.init = sequenceExpression([...prefix.map(embed), reusedCapture.init]);
  }
  return {
    capture: reusedCapture ?? captureDeclarator(captured, anchorNode ?? embed(plan.init), anchorNode ?? plan.init),
    elements,
  };
}

// the constructor or realm a receiver node names: a proxy-global member, a bound name, or a
// container slot the static canon reads
function receiverCtorName(receiver, { scope, adapter, path, rescuesReceiverRead = false }) {
  return globalProxyMemberName({ node: receiver, scope, adapter, path })
    ?? resolveObjectName({ objectNode: receiver, scope, adapter, path })
    ?? staticContainerReceiverName({ node: receiver, scope, adapter, path, rescuesReceiverRead });
}

// Retain a default receiver before reading its properties in source order. Only sole outer
// pattern chains can move as one unit; body hosts keep activation-local captures. A mixed
// directive on a static default keeps both argument paths. Other parameters need closed callers.
// eslint-disable-next-line max-statements -- retained-default admission across native source, caller, catch and loop scopes
function planRetainedDefaultCapture({ propPath, meta, adapter, resolvePure, parameterCallSites, isDisabledProp = null }) {
  const host = destructurePatternHostPath(propPath);
  let wrapper = propPath.parentPath;
  while (wrapper?.node && wrapper.node.type !== 'AssignmentPattern') {
    if (!PATTERN_CHAIN_TYPES.has(wrapper.node.type)) {
      if (wrapper.node !== host?.node || !host.node.params || meta.placement !== 'static') return null;
      wrapper = null;
      break;
    }
    wrapper = wrapper.parentPath;
  }
  const supplied = !wrapper;
  let patternPath = supplied ? host.get('params')[0] : wrapper.get('left');
  if (patternPath.node.type !== 'ObjectPattern' && patternPath.node.type !== 'ArrayPattern') return null;
  let pattern = patternPath.node;
  const ctx = { scope: propPath.scope, adapter, path: propPath };
  const defaultReceiver = unwrapRuntimeExpr(wrapper?.node.right);
  let splitStatic = null;
  let retainsReads = patternKeepsEffectfulKey(pattern, ctx);
  // Repeated native siblings can belong to an ancestor of the claimed leaf. Each
  // level keeps its own reads; a literal mirror would merge those repeated slots.
  for (let level = propPath.parentPath; level?.node; level = level.parentPath) {
    if (level.node.type === 'ObjectPattern') {
      const slots = level.node.properties.map(prop => synthPropDedupKey(prop, ctx));
      if (level.node.properties.some(isRestProperty) || slots.includes(null)) return null;
      const repeated = new Set(slots).size !== slots.length;
      retainsReads ||= repeated;
      // A single property on a mirror cannot serve both a native and a polyfilled read.
      if (level.node === pattern && wrapper && host?.node.params?.[0] === wrapper.node
        && !host.node.async && !host.node.generator && meta.placement === 'static'
        && defaultReceiver?.type === 'Identifier' && defaultReceiver.name === meta.object
        && pattern.properties.every(item => item.value?.type === 'Identifier')
        && pattern.properties.some(prop => isDisabledProp?.(prop))) {
        const disabled = new Set();
        const entries = pattern.properties.map(prop => {
          const key = resolveKey({ node: prop.key, computed: prop.computed, ...ctx, keepsKeyNode: true });
          const optedOut = isDisabledProp(prop);
          if (optedOut) disabled.add(key);
          const pure = typeof key === 'string' && !optedOut && !adapter.isMutatedStatic?.(meta.object, key)
            && resolvePure({ kind: 'property', object: meta.object, placement: 'static', key }, propPath);
          const child = pure?.kind === 'static' ? { ...pure, kind: 'polyfill', static: true, prop } : { kind: 'passthrough' };
          return { prop, key, child };
        });
        if (entries.every(item => typeof item.key === 'string')
          && entries.some(item => disabled.has(item.key) && item.child.static)
          && (!resolvePure({ kind: 'global', name: meta.object }, propPath)
            || entries.every(item => item.child.static || isDisabledProp(item.prop)))) splitStatic = entries;
      }
    }
    if (level.node === pattern) break;
  }
  if (!retainsReads && !splitStatic) return null;
  const arrayWrappers = [];
  let top = wrapper ?? patternPath;
  for (let parent = top.parentPath; parent?.node; parent = top.parentPath) {
    if (parent.node.type === 'ArrayPattern' && parent.node.elements.length === 1 && parent.node.elements[0] === top.node) {
      arrayWrappers.push(parent);
      top = parent;
    } else if (isPropertyNode(parent.node) && parent.node.value === top.node
      && parent.parentPath?.node?.properties?.length === 1) top = parent.parentPath;
    else break;
  }
  let site = host;
  const root = top.node;
  let body = null;
  let assignment = false;
  let kind = 'let';
  let receiverSources = null;
  let receiverCallers = null;
  switch (host?.node?.type) {
    case 'VariableDeclarator':
      if (host.node.id !== root || !canSplitDestructureExport(host)) return null;
      kind = host.parentPath.node.kind;
      if (host.node.init) {
        receiverSources = [host.node.init];
        const placement = classifyVariableDeclarationHost({
          declaration: host.parentPath.node,
          declarationParent: host.parentPath.parentPath?.node,
        });
        if (placement.isForInit || placement.isBodyless) return null;
      } else {
        site = host.parentPath.parentPath;
        if (site?.node?.type !== 'ForOfStatement' || site.node.left !== host.parentPath.node) return null;
        receiverSources = forOfHeadIterableElements(host);
        const names = [];
        walkPatternIdentifiers(root, id => names.push(id.name));
        if (kind !== 'var' && names.some(name => paramListReadsName([site.node.right], name))) return null;
        body = site.node.body;
      }
      break;

    case 'AssignmentExpression':
      if (host.node.left !== root) return null;
      assignment = true;
      receiverSources = [host.node.right];
      break;

    case 'CatchClause':
      if (host.node.param !== root) return null;
      // A sole quiet throw has no other value-producing execution that can reach this catch.
      // General catches remain opaque; their iterators must close around the original reads.
      if (arrayWrappers.length) {
        const block = host.parentPath?.get('block');
        const thrown = block?.get('body')?.[0];
        if (block?.node?.body.length !== 1 || thrown?.node?.type !== 'ThrowStatement'
          || throwCatchHandler(thrown)?.node !== host.node || mayHaveSideEffects(thrown.node.argument, ctx)) return null;
        receiverSources = [thrown.node.argument];
      }
      body = host.node.body;
      break;

    default: if (host?.node?.params?.includes(root)) {
      if (host.node.params.length !== 1 || parameterUsesArguments(adapter, host.node)) return null;
      const names = [];
      walkPatternIdentifiers(root, id => names.push(id.name));
      if (names.some(name => paramListReadsName(host.node.params, name) || functionScopeBindsVarOrFunction(host, name))) return null;
      if (splitStatic) {
        body = host.node.body;
        break;
      }
      const callers = parameterCallSites?.(top, { staticIsMutated: adapter.isMutatedStatic });
      if (!callers?.length || callers.some(({ pairing, callPath, argIndex }) => {
        if (pairing.argsUnknown) return true;
        if (root.type === 'AssignmentPattern') return argumentOverridesSlot(
          pairing.args ?? [],
          argIndex,

          () => adapter.hasBinding({ scope: callPath.scope, name: 'undefined', path: callPath }),
          adapter.isMutatedStaticSlot ?? adapter.isMutatedStatic,
        );
        const argument = resolveCallArgument(pairing.args ?? [], argIndex, adapter.isMutatedStaticSlot ?? adapter.isMutatedStatic);
        return !argument || !supplied && !patternSlotCertainDefault(
          root,
          argument,
          wrapper.node,
          { scope: callPath.scope, adapter, path: callPath },
        );
      })) return null;
      if (callers.some(({ callPath }) => !bodyRunsAtInvocation(host.node, callPath.node, host.parentPath?.node))) return null;
      receiverCallers = callers;
      if (arrayWrappers.length) receiverSources = callers.map(({ pairing, argIndex }) => resolveCallArgument(
        pairing.args ?? [],
        argIndex,
        adapter.isMutatedStaticSlot ?? adapter.isMutatedStatic,
      ));
      if (supplied) {
        receiverSources = callers.map(({ pairing, argIndex }) => resolveCallArgument(
          pairing.args ?? [],
          argIndex,
          adapter.isMutatedStaticSlot ?? adapter.isMutatedStatic,
        ));
      }
      body = host.node.body;
    } else return null;
  }
  // Singleton reads after an array capture would otherwise run after IteratorClose. Born
  // literals use the pristine array iterator; opaque/user iterators keep the native pattern.
  if (arrayWrappers.length && (arrayWrappers.length !== 1 || arrayWrappers[0].node !== root
    || adapter.isMutatedStatic?.('Array.prototype', 'Symbol.iterator') || !receiverSources?.length
    || receiverSources.some(source => unwrapRuntimeExpr(installedWriteValue(source))?.type !== 'ArrayExpression'))) return null;
  // Parameters stay in their existing body boundary; catch/loop captures recreate the head
  // scope around the original body block, so its lexical bindings remain nested inside it.
  const preserveBodyScope = !!body && !host.node.params;
  if (body && !preserveBodyScope) {
    let bodyBindings = false;
    let readsDefaultName = false;
    // Moving a parameter binding into the body can collide with a var from eval.
    let directEval = false;
    walkAstNodes({
      root: body,
      visit(node) {
        readsDefaultName ||= node.type === 'Identifier' && node.name === meta.object;
        bodyBindings ||= node.type === 'VariableDeclaration'
          || node.type === 'FunctionDeclaration' || node.type === 'ClassDeclaration'
          || isTSRuntimeBindingDeclaration(node);
        if (node.type === 'CallExpression' && !node.optional) {
          const callee = unwrapRuntimeExpr(node.callee);
          directEval ||= callee?.type === 'Identifier' && callee.name === 'eval';
        }
      },
    });
    if (directEval || bodyBindings && (!splitStatic || readsDefaultName || pattern.properties.some(item => item.computed))) return null;
  }
  if (splitStatic) {
    // The existing default flag distinguishes an omitted argument from a supplied
    // object. Keep each supplied Get and every computed key at its own position.
    return {
      host,
      site,
      root,
      wrapper: root,
      pattern,
      entries: splitStatic,
      target: { claimedProperties: pattern.properties, nativeReceiver: meta.object },
      kind,
      body,
      ctx,
      expressionBody: body.type !== 'BlockStatement',
    };
  }
  const mirror = buildNestedParamSynthPlan({
    leafPatternPath: propPath.parentPath,
    meta,
    adapter,
    resolvePure,
    parameterCallSites: supplied ? parameterCallSites : null,
    isDisabledProp,
    retainNativeReads: true,
  });
  const defaultNodes = new Set();
  for (const source of supplied ? receiverSources : [wrapper.node.right]) {
    walkAstNodes({ root: source, visit: node => { defaultNodes.add(node); } });
  }
  const patternNodes = new Set();
  walkAstNodes({ root: pattern, visit: node => { patternNodes.add(node); } });
  const targets = mirror?.targets?.filter(item => defaultNodes.has(item.node) && patternNodes.has(item.pattern)
    && item.tree.kind === 'object' && item.claimedProperties.includes(propPath.node)) ?? [];
  const target = supplied ? mirror?.claimedProperties?.includes(propPath.node) && targets.length
    && targets.every(item => item.pattern === targets[0].pattern) ? targets[0] : null
    : targets.length === 1 ? targets[0] : null;
  if (supplied && !target) return null;
  // A default can select a foreign receiver. Only the source-wide claim proof lets its
  // activation flag authorize a pure read; partial selections keep their mirror branches.
  if (target && !mirror.claimedProperties.includes(propPath.node)) return null;
  // Claim-only parameter mirrors already leave key effects inside the native pattern.
  // Moving them into the body would close an enclosing iterator before those effects.
  if (body && target && !target.readProperties.length) return null;
  if (supplied && targets.some(item => item.staticBindings.size !== target.staticBindings.size
    || [...target.staticBindings].some(([prop, entry]) => item.staticBindings.get(prop) !== entry))) return null;
  const source = assignment ? host.node.right : host.node.init;
  let entries;
  if (target) {
    pattern = target.pattern;
    entries = target.tree.entries;
  } else {
    // The ordinary instance capture already owns a live/default receiver join. This
    // specialization only replaces it when the native caller/source leaves the slot empty.
    if (!host.node.params && !patternSlotCertainDefault(root, source, wrapper.node, ctx)) return null;
    patternPath = propPath.parentPath;
    pattern = patternPath.node;
    entries = patternPath.get('properties').map(item => {
      if (isDisabledProp?.(item.node)) return null;
      const leaf = destructurePropLeafMeta({
        prop: item.node,
        objectPattern: patternPath,
        scope: item.scope,
        path: item,
        adapter,
        resolvePure,
      }).meta;
      const pure = leaf && (isSourcedSymbolIteratorMeta(leaf) ? SYMBOL_ITERATOR_PURE_RESULT : resolvePure(leaf, item));
      return {
        slot: synthPropDedupKey(item.node, ctx),
        prop: item.node,
        symbolKey: leaf && isSourcedSymbolIteratorMeta(leaf)
          ? resolvePure({ kind: 'property', object: 'Symbol', key: 'iterator', placement: 'static' }) : null,
        instance: pure?.kind === 'instance' ? pure : null,
        child: { kind: 'passthrough' },
      };
    });
    if (entries.some(entry => !entry) || entries.every(entry => !entry.instance)) return null;
  }
  // A capture under a literal spine leaves no later sibling bindings ahead of its reads.
  // Each array on that spine must use a born literal's pristine iterator.
  const levels = [];
  let capturePath = propPath.parentPath;
  while (capturePath.node !== pattern) capturePath = capturePath.parentPath;
  for (let parent = capturePath.parentPath; capturePath.node !== (wrapper?.node.left ?? root); parent = capturePath.parentPath) {
    if (isPropertyNode(parent?.node) && parent.node.value === capturePath.node
      && parent.parentPath?.node.properties?.length === 1) {
      const key = resolveKey({ node: parent.node.key, computed: parent.node.computed, ...ctx, keepsKeyNode: true });
      if (key === null) return null;
      levels.unshift({ key, array: false });
      capturePath = parent.parentPath;
    } else if (parent?.node.type === 'ArrayPattern' && parent.node.elements.length === 1
      && parent.node.elements[0] === capturePath.node) {
      levels.unshift({ key: '0', array: true });
      capturePath = parent;
    } else return null;
  }
  const pairedSources = new Map();
  let activeArray = arrayWrappers.length && receiverSources.some(item => unwrapRuntimeExpr(installedWriteValue(item)).elements.length);
  for (const sourceNode of supplied ? receiverSources : [wrapper.node.right]) {
    let pairedSource = sourceNode;
    for (const level of levels) {
      pairedSource = unwrapRuntimeExpr(installedWriteValue(pairedSource));
      if (level.array) {
        if (pairedSource?.type !== 'ArrayExpression' || adapter.isMutatedStatic?.('Array.prototype', 'Symbol.iterator')) return null;
        activeArray ||= !!pairedSource.elements.length;
        pairedSource = arrayLiteralSlotValue(pairedSource, level.key);
      } else if (!supplied && level === levels.at(-1)) {
        // The default capture still performs this final read on its original receiver.
        pairedSource = findNamespaceMemberValue(pairedSource, level.key, ctx.scope, adapter, resolveKey, { rescuesRead: true });
        const value = peelNestedSequenceExpressions(pairedSource).tail;
        // A previous pass may already have wrapped the getter result in a method mirror.
        const callee = value?.type === 'CallExpression' && value.arguments.length === 1 && unwrapRuntimeExpr(value.callee);
        if (callee?.type === 'ArrowFunctionExpression' && callee.body.type === 'BlockStatement'
          && ORPHAN_REF_PATTERN.test(callee.params[0]?.name)) return null;
      } else pairedSource = objectLevelPairedProperty(pairedSource, level.key)?.read;
      if (!pairedSource) return null;
    }
    pairedSources.set(unwrapRuntimeExpr(sourceNode), pairedSource);
  }
  // A live array iterator must close after the retained key/read effects. Only local
  // intrinsic array appends with primitive values can run while a capture moves that close.
  let retainedHead = false;
  if (activeArray) {
    const movesIterator = (() => {
      if (adapter.isWrittenContainerSlot?.('', ['return'])
        || [...adapter.mutatedStatics ?? []].some(key => key.startsWith('Array.prototype.')
          || key.startsWith('Object.prototype.'))) return null;
      const calls = [];
      let unsafe = false;
      walkAstNodes({
        root: pattern,
        visit(node, parent) {
          if (FUNCTION_LIKE_NODE_TYPES.has(parent?.type) && (parent.body === node || parent.params?.includes(node))) return false;
          if (node.type === 'CallExpression' && !node.optional) calls.push(node);
          else if (node.type === 'OptionalCallExpression' || node.type === 'NewExpression' || node.type === 'AssignmentExpression'
          || node.type === 'CallExpression' && node.optional
          || node.type === 'UpdateExpression' || node.type === 'AwaitExpression' || node.type === 'YieldExpression'
          || node.type === 'UnaryExpression' && node.operator === 'delete'
          || isMemberAccessNode(node) && parent?.callee !== node && mayHaveSideEffects(node, ctx)) unsafe = true;
        },
      });
      if (unsafe) return null;
      const checked = new Set();
      for (const call of calls) {
        const callee = unwrapRuntimeExpr(call.callee);
        const imported = callee?.type === 'Identifier' && adapter.getBinding({ scope: ctx.scope, name: callee.name, path: propPath });
        const purePush = imported && !imported.constantViolations?.length
          && pureImportSourceEntry(pureImportSubpath(imported.importSource, adapter.packages)) === 'array/instance/push';
        const object = purePush ? call.arguments[0] : callee?.object;
        const argumentsList = purePush ? call.arguments.slice(1) : call.arguments;
        const name = purePush ? 'push' : isMemberAccessNode(callee) && !callee.optional
          && resolveKey({ node: callee.property, computed: callee.computed, ...ctx });
        if (name !== 'push' || object?.type !== 'Identifier'
          || argumentsList.some(arg => !isQuietLiteralOperand(arg) || arg.type === 'RegExpLiteral' || arg.regex)
          || prototypeChainMayLend(name, ctx, ['Array', 'Object'])) return null;
        const binding = adapter.getBinding({ scope: ctx.scope, name: object.name, path: propPath, read: object });
        const born = binding?.node?.init;
        if (binding?.kind !== 'const' || binding.constantViolations?.length || born?.type !== 'ArrayExpression'
          || born.elements.some(item => !item || !isQuietLiteralOperand(item) || item.type === 'RegExpLiteral' || item.regex)) return null;
        if (checked.has(binding.node)) continue;
        const refs = adapter.collectBindingReferences?.(propPath, object.name, { closed: true });
        if (!refs) return null;
        for (const ref of refs) {
          const member = ref.parentPath;
          if (isMemberAccessNode(member?.node) && member.node.object === ref.node && isMemberWriteHost(member)) return null;
          const frame = findNearestVarScopeOwner(ref);
          if (member?.node.type !== 'ExportSpecifier' && receiverCallers?.length
            && !readRunsDeferredWithin(ref, frame?.node)
            && receiverCallers.every(({ callPath }) => {
              let invocation = callPath;
              for (let owner = findNearestVarScopeOwner(invocation); owner?.node !== frame?.node;
                owner = findNearestVarScopeOwner(invocation)) {
                if (!owner?.node.params) return false;
                invocation = runsAtImmediateInvocation(owner);
                if (!invocation) return false;
              }
              return provablyPrecedes(invocation.node, ref.node) && noReassignmentReachesUsage({
                reassignmentNodes: [ref.node],
                usagePath: invocation,
                bindingScopeNode: frame.node,
              });
            }) && !subtreeContainsNode(pattern, ref.node)) continue;
          if (!isMemberAccessNode(member?.node) || member.node.object !== ref.node) return null;
          const key = resolveKey({ node: member.node.property, computed: member.node.computed, scope: ref.scope, adapter, path: ref });
          const invoked = member.parentPath?.node;
          if (key === 'length' && invoked?.callee !== member.node) continue;
          const actualCallee = unwrapRuntimeExpr(invoked?.callee);
          const dispatch = isMemberAccessNode(actualCallee) && !actualCallee.computed && actualCallee.property.name === 'call'
            && actualCallee.object.type === 'CallExpression' ? actualCallee.object : null;
          const importedCallee = dispatch?.callee ?? actualCallee;
          const calledName = importedCallee?.type === 'Identifier'
            && adapter.getBinding({ scope: ref.scope, name: importedCallee.name, path: ref });
          const sourced = calledName && !calledName.constantViolations?.length
            && pureImportSourceEntry(pureImportSubpath(calledName.importSource, adapter.packages)) === `array/instance/${ key }`
            && invoked.arguments[0]?.type === 'Identifier' && invoked.arguments[0].name === object.name
            && (!dispatch || dispatch.arguments.length === 1 && dispatch.arguments[0].type === 'Identifier'
              && dispatch.arguments[0].name === object.name && !prototypeChainMayLend('call', ctx, ['Function', 'Object']));
          const args = sourced ? invoked.arguments.slice(1) : invoked?.arguments;
          if ((key !== 'push' && key !== 'join') || invoked?.type !== 'CallExpression' || !sourced && invoked.callee !== member.node
            || args.some(arg => !isQuietLiteralOperand(arg) || arg.type === 'RegExpLiteral' || arg.regex)
            || prototypeChainMayLend(key, ctx, ['Array', 'Object'])) return null;
        }
        checked.add(binding.node);
      }
      return true;
    })();
    if (!movesIterator) {
      // Closed static callers can keep every native head read and rebind the proven
      // statics after iteration. A claimed leaf default would run too early when stripped.
      if (!host.node.params || !target || !target.staticBindings.size
        || target.staticBindings.size !== target.claimedProperties.length
        || target.staticBindings.keys().some(prop => !mirror.claimedProperties.includes(prop)
          || unwrapRuntimeExpr(prop.value)?.type !== 'Identifier')) return null;
      retainedHead = true;
    }
  }
  if (supplied && !parameterStaticSource(receiverCallers, null, (value, { callPath }) => {
    const name = receiverCtorName(
      peelNestedSequenceExpressions(pairedSources.get(value)).tail,
      { scope: callPath.scope, adapter, path: callPath },
    );
    return name === meta.object || isPristineProxyGlobal(adapter, name) ? name : null;
  }, adapter.isOptedOut)) return null;
  return {
    host,
    site,
    root,
    wrapper: wrapper?.node,
    supplied,
    pattern,
    entries,
    target,
    assignment,
    kind,
    body,
    ctx,
    retainedHead,
    preserveBodyScope,
    expressionBody: !!host.node.params && body?.type !== 'BlockStatement',
  };
}

// Split a default's reads into native one-property patterns. Claimed singleton mirrors run
// in the property's own slot, guarded by the captured default arm; supplied objects retain
// their getters and defaults. Native passthrough reads always use the captured receiver.
function renderRetainedDefaultCapture(plan, {
  mintRef,
  mintDeclaredRef = mintRef,
  injectImport,
  resolveGlobalPolyfill,
  adapter,
  embed = node => node,
  sourceNode = node => node,
  claimProperties = null,
}) {
  if (plan.retainedHead) {
    const statements = plan.target.staticBindings.entries().map(([prop, entry]) => {
      const { name } = propBindingIdentifier(prop.value);
      return expressionStatement(assignmentExpression('=', identifier(name), identifier(injectImport(entry, name))));
    }).toArray();
    // The claims are spent; the original property keys still run in the native head.
    claimProperties?.(plan.target.staticBindings.keys().toArray(), false);
    return { statements };
  }
  const flagName = plan.supplied ? null : (plan.assignment ? mintDeclaredRef : mintRef)();
  const receiverName = (plan.assignment ? mintDeclaredRef : mintRef)();
  function flag() {
    return flagName ? identifier(flagName) : valueLiteral(true);
  }
  function receiver() {
    return identifier(receiverName);
  }
  const synthContext = {
    ...plan.target,
    ...plan.target?.memo || plan.supplied ? { receiverName, receiverIsProxy: false, receiverKeys: null } : {},
    injectImport,
    resolveGlobalPolyfill,
    adapter,
  };
  function capturePattern(node) {
    if (node === plan.pattern) return receiver();
    if (node === plan.wrapper) return {
      ...node,
      left: capturePattern(node.left),
      right: sourceNode(sequenceExpression([assignmentExpression('=', flag(), valueLiteral(true)), embed(node.right)])),
    };
    if (node.type === 'ArrayPattern') return { ...node, elements: node.elements.map(capturePattern) };
    if (node.type === 'ObjectPattern') return {
      ...node,
      properties: node.properties.map(prop => ({ ...prop, value: capturePattern(prop.value) })),
    };
    return node;
  }
  const mutable = flagName ? [variableDeclarator(flag(), valueLiteral(false))] : [];
  const declarations = [];
  const assignments = [];
  function bind(target, source) {
    if (plan.assignment) assignments.push(assignmentExpression('=', target, source));
    else declarations.push(variableDeclarator(target, source));
  }
  function consume(pattern, ref, entries, keyPath = []) {
    bind(objectPattern([]), ref());
    for (const [index, prop] of pattern.properties.entries()) {
      const slot = synthPropDedupKey(prop, plan.ctx);
      const entry = entries[index]?.prop === prop ? entries[index] : entries.find(item => item.slot === slot || item.prop === prop
        || (item.prop && synthPropDedupKey(item.prop, plan.ctx) === slot)
        || item.key === resolveKey({ node: prop.key, computed: prop.computed, ...plan.ctx, keepsKeyNode: true }));
      if (!entry) return false;
      let source = ref();
      let target = null;
      let targetProp = prop;
      let keyEffects = [];
      const instance = entry.instance ?? (entry.child?.kind === 'instance' ? entry.child : null);
      if (instance) {
        // The source key stays in the native pattern; the literal carries only its stable spelling.
        const literalKey = resolveKey({ node: prop.key, computed: prop.computed, ...plan.ctx, keepsKeyNode: true });
        const lookup = renderInstanceLookup(instance.entry, instance.hintName, plan.ctx?.path, adapter, injectImport, literalKey);
        const read = callExpression(lookup, [ref()]);
        const stableKey = entry.symbolKey
          ? identifier(injectImport(entry.symbolKey.entry, entry.symbolKey.hintName)) : valueLiteral(literalKey);
        if (prop.computed && computedKeyHasSideEffects(prop, plan.ctx)) {
          const { prefix, tail } = peelNestedSequenceExpressions(prop.key);
          keyEffects = observableSequenceElements([...prefix, tail], plan.ctx).map(embed);
          targetProp = { ...prop, key: sourceNode(stableKey) };
        }
        // A sole plain binding of a closed parameter default can consume the read
        // directly. A second pass must not dispatch on its mirror again.
        const direct = plan.host.node.params && !plan.supplied && pattern.properties.length === 1
          && !prop.computed && prop.value.type === 'Identifier';
        if (lookup.type === 'Identifier' && !direct) {
          const pureObject = instance.entry === 'get-iterator-method'
            ? objectExpression([objectProperty(stableKey, read, { computed: true })])
            : objectExpression([objectProperty(valueLiteral(literalKey), read)]);
          source = plan.supplied ? pureObject : conditionalExpression(flag(), pureObject, ref());
        } else {
          // The default dispatches; a supplied receiver keeps its native Get in this slot.
          // A native pattern with a private index retains defaults and target reference order.
          const selected = plan.supplied || direct ? read : conditionalExpression(flag(), read, renderNativeGet(ref(), stableKey));
          if (prop.value.type === 'Identifier') {
            target = embed(prop.value);
            source = selected;
          } else {
            target = objectPattern([objectProperty(valueLiteral(0), embed(prop.value))]);
            source = objectExpression([objectGetter(valueLiteral(0), selected)]);
          }
          if (prop.computed && !keyEffects.length) keyEffects = observableSequenceElements([prop.key], plan.ctx).map(embed);
        }
        claimProperties?.([prop, targetProp], false);
      } else if (entry.child.kind === 'object' && (prop.value?.type === 'ObjectPattern')) {
        const innerName = (plan.assignment ? mintDeclaredRef : mintRef)();
        function inner() {
          return identifier(innerName);
        }
        const pureValue = renderSynthTree({ kind: 'passthrough' }, synthContext, [...keyPath, entry.key]);
        const mirrored = objectExpression([objectProperty(valueLiteral(entry.key), pureValue)]);
        const value = plan.supplied ? mirrored : conditionalExpression(flag(), mirrored, ref());
        bind(objectPattern([objectProperty(embed(prop.key), inner(), { computed: prop.computed })]), value);
        if (!consume(prop.value, inner, entry.child.entries, [...keyPath, entry.key])) return false;
        continue;
      } else if (entry.child.kind === 'polyfill' || entry.child.pure || entry.readPure
        || entry.child.kind === 'descended-pattern') {
        if (entry.readPure && prop.computed && computedKeyHasSideEffects(prop, plan.ctx)) {
          const { prefix, tail } = peelNestedSequenceExpressions(prop.key);
          keyEffects = observableSequenceElements([...prefix, tail], plan.ctx).map(embed);
          targetProp = { ...prop, key: sourceNode(identifier(injectImport(entry.symbolKey.entry, entry.symbolKey.hintName))) };
        }
        const mirrored = renderSynthTree({ kind: 'object', entries: [entry] }, synthContext, keyPath);
        source = plan.supplied ? mirrored : conditionalExpression(flag(), mirrored, ref());
        claimProperties?.(plan.target.claimedProperties.filter(item => item === prop || item === entry.child.prop), false);
        if (entry.readPure) claimProperties?.([prop, targetProp], false);
      }
      if (keyEffects.length) source = sequenceExpression([...keyEffects, source]);
      bind(target ?? embed({ ...pattern, properties: [targetProp] }), source);
    }
    return true;
  }
  if (plan.assignment) {
    const resultName = mintDeclaredRef();
    assignments.push(
      assignmentExpression('=', identifier(resultName), embed(plan.host.node.right)),
      assignmentExpression('=', flag(), valueLiteral(false)),
      assignmentExpression('=', embed(capturePattern(plan.root)), identifier(resultName)),
    );
    if (!consume(plan.pattern, receiver, plan.entries)) return null;
    return { expression: sequenceExpression([...assignments, identifier(resultName)]) };
  }
  const headName = plan.body ? mintRef() : null;
  // The disabled slot must see the native method even when a later pass replaces
  // the constructor itself. A missing constructor still leaves the served slots usable.
  const native = plan.target?.nativeReceiver;
  const defaultValue = plan.root.type === 'AssignmentPattern' ? sequenceExpression([
    assignmentExpression('=', flag(), valueLiteral(true)),
    native && resolveGlobalPolyfill(native)
      ? logicalExpression('||', renderNativeGet(
        identifier(injectImport('global-this', 'globalThis')),
        valueLiteral(native),
      ), objectExpression([]))
      : embed(plan.root.right),
  ]) : null;
  declarations.push(plan.root.type === 'AssignmentPattern'
    ? variableDeclarator(embed(capturePattern(plan.root.left)), conditionalExpression(
      binaryExpression('===', identifier(headName), voidZero()),
      defaultValue,
      identifier(headName),
    ))
    : variableDeclarator(embed(capturePattern(plan.root)), plan.body ? identifier(headName) : embed(plan.host.node.init)));
  if (!consume(plan.pattern, receiver, plan.entries)) return null;
  return {
    declarations,
    mutable,
    headName,
    head: plan.body ? plan.root.type === 'AssignmentPattern'
    ? embed({ ...plan.root, left: identifier(headName), right: sourceNode(voidZero()) }) : identifier(headName) : null,
  };
}

// An effectful key cannot keep a sentinel: that reads its getter twice. Split the level
// into native single-property patterns. Rest only admits pristine static-only captures.
// Nested patterns remain native operands, so their iterator/default effects keep their position.
// A mixed static/instance claim uses the supplied identity planner over the captured receiver.
// A captured array element also admits its flat method read after the element's live default.
// Assignment refs in parameters and instance fields receive their own lexical activation
// at the binding's final memo placement.
export function planRetainedObjectCapture(options) {
  if (options.propPath) {
    const defaultCapture = planRetainedDefaultCapture(options);
    return defaultCapture ? { defaultCapture } : null;
  }
  // A prior claim's allocator-owned receiver already belongs to this host's activation.
  // Stable source bindings can also supply the reads, after the original coercion slot.
  // A value the build decides is the operand of it that runs, as written (`decidedRunningOperand`): the
  // capture renders it, effect prefix included, and the plan classifies the value of it (`decidedRunningValue`).
  const init = options.hostPath ? decidedRunningOperand(
    options.init,
    { scope: options.hostPath.scope, adapter: options.adapter, path: options.hostPath },
  ) : options.init;
  const receiver = unwrapRuntimeExpr(init);
  const sourceReceiver = receiver?.type === 'SequenceExpression'
    ? unwrapRuntimeExpr(peelNestedSequenceExpressions(receiver).tail) : receiver;
  const sharedSlot = options.hostPath && runsWithoutOwnVarSlot(options.hostPath);
  const receiverRef = !sharedSlot && receiver?.type === 'Identifier'
    && options.injectorState?.isOwnPassGeneratedName?.(receiver.name) ? receiver.name : undefined;
  const plan = planRetainedObjectCaptureShape({ ...options, init, writtenInit: options.init, receiverRef });
  if (!plan) return null;
  const preserveResult = !options.assignment || !options.hostPath || !assignmentValueDiscarded(options.hostPath);
  // A sole dispatch performs the original receiver read itself. An effectful key can
  // precede only an inert private allocation whose result the host does not expose.
  const ctx = { scope: options.hostPath?.scope, path: options.hostPath, adapter: options.adapter, injectorState: options.injectorState };
  const keyEffects = options.prop?.computed && computedKeyHasSideEffects(options.prop, ctx);
  const target = options.assignment && unwrapRuntimeExpr(patternSlotTarget(options.prop?.value));
  // An initialized local's named target has no evaluation effect before the dispatch.
  const quietTarget = !target || target.type === 'Identifier' || isMemberAccessNode(target)
    && !target.computed && target.object.type === 'Identifier' && !discardedIdentifierMayThrow(target.object, ctx)
    && isReReferenceableAcrossReads(target.object, ctx);
  // The key can replace an ambient realm such as window between coercion and lookup.
  const reuseReceiver = !receiverRef && !sharedSlot
    && !(plan.nestedRest?.singleStatic && !plan.provenReceiver)
    && (sourceReceiver?.type === 'Identifier' || sourceReceiver?.type === 'ThisExpression')
    && (quietTarget || sourceReceiver.type !== 'Identifier' || !discardedIdentifierMayThrow(sourceReceiver, ctx))
    && !(options.assignment && options.entry === 'get-iterator-method' && keyEffects
      && !plan.provenReceiver && POSSIBLE_GLOBAL_OBJECTS.has(sourceReceiver.name))
    && isReReferenceableAcrossReads(sourceReceiver, ctx);
  const inlineReceiver = (!options.assignment || !preserveResult) && options.kind === 'instance' && !plan.narrow
    && !plan.coerceReceiver && plan.pattern?.properties.length === 1 && !plan.rest
    && (quietTarget || isConstantLiteralReceiver(receiver))
    && (!keyEffects || isConstantLiteralReceiver(receiver));
  // A namespace can export the original bindings of a flat capture. A receiver memo,
  // nested capture or rest sentinel would become a public binding of that declaration.
  if (!canSplitDestructureExport(options.hostPath) && !plan.restPure && (plan.capture || plan.arrayCapture
    || plan.nestedRest || plan.rest || !receiverRef && !reuseReceiver && !inlineReceiver)) return { keepsNative: true };
  return {
    ...plan,
    ...plan.capture && { capture: planCaptureSiblings(plan.capture, options) },
    ...receiverRef ? { receiverRef } : {},
    ...reuseReceiver ? sourceReceiver.type === 'Identifier'
      ? { receiverRef: sourceReceiver.name, reuseReceiver: true }
      : { receiverNode: sourceReceiver, reuseReceiver: true } : {},
    ...inlineReceiver ? {
      inlineReceiver: true,
      ...isConstantLiteralReceiver(receiver) ? { provenReceiver: true } : {},
    } : {},
    preserveResult,
  };
}

// eslint-disable-next-line max-statements -- ordered capture admission across flat, nested and array hosts
function planRetainedObjectCaptureShape({
  pattern,
  init,
  writtenInit = null,
  assignment = false,
  prop = null,
  hostPath = null,
  adapter = null,
  resolveNodeType = null,
  injectorState = null,
  kind = 'instance',
  entry = null,
  patternPath = null,
  resolvePure = null,
  resolveStaticProp = null,
  planGuardedNarrow = null,
  resolveStaticKey = null,
  parameterCallSites = null,
  isClaimedProp = null,
  isConsumedProp = null,
  meta: resolvedMeta = null,
  captureKeyOrder = false,
  provenCtorName = null,
  receiverRef = undefined,
  capturedElement = false,
  selectedSlot = null,
}) {
  const ctx = { scope: hostPath?.scope, adapter, path: hostPath };
  if (prop && isClaimedProp?.(prop)) return null;
  const capturedResult = assignment && !!hostPath && !assignmentValueDiscarded(hostPath);
  // The host and the resolution services stay fixed as the capture descends.
  function planChild(options) {
    return planRetainedObjectCapture({
      assignment,
      prop,
      hostPath,
      adapter,
      resolveNodeType,
      injectorState,
      kind,
      entry,
      resolvePure,
      resolveStaticProp,
      isClaimedProp,
      ...options,
    });
  }
  // Compare native constructors directly. A missing or replaced constructor needs a realm check.
  function selectedStatic(slot, object) {
    if (slot?.value?.type !== 'ObjectPattern') return null;
    for (const leaf of slot.value.properties) {
      if (!isPropertyNode(leaf) || adapter?.isOptedOut?.(leaf) || isClaimedProp?.(leaf)) continue;
      const key = resolveStringKey({ node: leaf.key, computed: leaf.computed, ...ctx });
      if (key !== null && resolvePure?.({ kind: 'property', object, key, placement: 'static' }, hostPath)?.kind === 'static') {
        return { leaf, key };
      }
    }
    return null;
  }
  const owner = kind === 'static' && NATIVE_STATIC_OWNERS.has(resolvedMeta?.object) && resolvedMeta.object;
  const realmHop = kind === 'global' && resolvedMeta?.fromFallback && pattern?.properties?.includes(prop)
    && (pattern.properties.length > 1 || prop.value?.properties?.length > 1) && !!selectedStatic(prop, resolvedMeta.key);
  const surface = !selectedSlot && (owner || realmHop) && peelIifeReturnTarget(peelReceiverSequenceTail(init));
  const needsGuard = proxySelectingBranchKey(surface) && !allProxySelectingInit(surface, ctx);
  const rootPattern = hostPath?.node.id ?? hostPath?.node.left;
  const selectedOwner = selectedSlot || owner && needsGuard && rootPattern?.properties?.find(item => item.value?.type === 'ObjectPattern'
    && item.value.properties.includes(prop) && resolveStringKey({ node: item.key, computed: item.computed, ...ctx }) === owner);
  const guardedFallback = selectedOwner || hostPath && resolvedMeta?.fromFallback && pattern?.properties?.includes(prop)
    && (capturedResult || kind === 'static' && !patternComputedKeysSynthSafe({ objectPatternNode: pattern, ...ctx }));
  const fallbackObjects = selectedOwner ? [resolvedMeta.object] : guardedFallback
    ? flattenFallbackBranches({ node: init, key: resolvedMeta.key, ...ctx }).map(meta => meta.object) : [];
  // A captured result retains the source realm value, including a nullable stored proxy.
  // Its constructor claim uses the same identity guard as a discarded anchor's residual.
  const realmSource = init?.type === 'Identifier' && pattern?.properties?.some(isRestProperty)
    && adapter?.mutatedStatics?.size && adapter.getBinding?.({ ...ctx, name: init.name, read: init });
  const repeatedRealm = adapter?.originalRealmCapture?.(pattern)?.realm || realmSource && adapter.originalRealmBinding?.(realmSource);
  const selectedRealm = realmHop && needsGuard;
  const guardedRealm = kind === 'global' && POSSIBLE_GLOBAL_OBJECTS.has(resolvedMeta?.object)
    && (selectedRealm || repeatedRealm
      || capturedResult && proxyReceiverValueCanBeUndefined(installedWriteValue(init), resolvePure, ctx, { observableRead: true }));
  const guardMeta = guardedRealm ? {
    ...resolvedMeta,
    carriesStatics: selectedRealm,
    guardedAliasHint: resolvedMeta.object,
    guardOnly: true,
  } : fallbackObjects.length ? {
    ...resolvedMeta,
    object: null,
    guardedAliasHint: fallbackObjects[0],
    guardedWriteObjects: fallbackObjects,
    guardOnly: true,
  } : resolvedMeta;
  const guarded = !!guardMeta?.guardedAliasHint
    && (kind === 'instance' || guardedFallback || guardedRealm || kind === 'static' && resolvedMeta?.selectedWriter);
  if (guarded && pattern?.type === 'ObjectPattern' && !pattern.properties.includes(prop)) {
    // Even a sole defaulted leaf must share its selected receiver with the identity guard.
    const capture = planNestedKeyedPatternCapture({ pattern, init, allowArray: true, holdsReceiver: true, ctx })
      ?? planNestedKeyedPatternCapture({ pattern, init, force: true, allowArray: true, ctx });
    if (capture && (capture.leafPattern.type === 'ArrayPattern' || capture.leafPattern.properties.includes(prop))) {
      const innerPlan = planChild({
        pattern: capture.leafPattern,
        init,
        patternPath,
        planGuardedNarrow,
        isConsumedProp,
        meta: resolvedMeta,
      });
      if (innerPlan) return { capture, innerPlan, assignment };
    }
  }
  // A relocated head supplies only the root's value. Descended plans already hold their selected
  // hop or element. A decided selection supplies its running value (`decidedRunningValue`).
  const arrayReceiver = (pattern === (hostPath?.node.id ?? hostPath?.node.left) ? ownRelocatedHeadElement(hostPath) : null)
    ?? installedWriteValue(adapter && hostPath ? decidedRunningValue(init, ctx) : init);
  const arrayHost = capturedElement && kind === 'instance' && pattern?.type === 'ArrayPattern'
    && arrayReceiver?.type === 'MemberExpression' ? unwrapRuntimeExpr(installedWriteValue(arrayReceiver.object)) : null;
  const arrayKey = arrayHost?.type === 'ObjectExpression' ? staticMemberKeyName(arrayReceiver) : null;
  const arraySource = arrayKey !== null
    ? peelTransparentExpr(peelNestedSequenceExpressions(
      findNamespaceMemberValue(arrayHost, arrayKey, ctx.scope, adapter, resolveKey, { rescuesRead: true }),
    ).tail)
    : followConstLiteralAlias(arrayReceiver, { scope: hostPath?.scope, adapter, path: hostPath });
  const keyedElement = computedKeyHasSideEffects(prop, ctx) || kind === 'static' && !!resolvedMeta?.object
    && !resolvedMeta.guardedAliasHint && patternKeepsEffectfulKey(pattern, ctx)
    && !adapter?.isMutatedStatic?.('Array.prototype', 'Symbol.iterator');
  // Instance leaves keep their receiver at its native iterated position, through every array
  // level. Statics retain their guard, effectful-key and consumed-result admission.
  const claimElement = guarded || keyedElement || capturedResult || kind === 'instance';
  if (pattern?.type === 'ArrayPattern' && (claimElement || pattern.elements.length === 1)
    && (guarded || arraySource?.type === 'ArrayExpression' && arraySource.elements.length >= 1)) {
    // a slot of a BOUND literal may have been written since its declaration: only an inline one
    // proves an element default dead
    const capture = planArrayWrapperCapture({
      pattern,
      init: arraySource ?? arrayReceiver,
      getterClaim: arrayKey !== null ? prop : null,
      force: true,
      ctx: hostPath && arraySource === arrayReceiver ? { scope: hostPath.scope, adapter, path: hostPath } : null,
    });
    // A literal stored on the way to this host is reachable before its method reads.
    // Its enclosing holder can expose it too; the literal no longer proves inert iteration.
    let storedArray = false;
    if (kind === 'instance' && arrayReceiver?.type === 'ArrayExpression' && hostPath) {
      for (let at = pathOfNode(hostPath, arrayReceiver); at && at.node !== hostPath.node; at = at.parentPath) {
        if (isStatementPosition(at.node, at.parentPath?.node) || FUNCTION_LIKE_NODE_TYPES.has(at.node.type)) break;
        if (at.node.type === 'AssignmentExpression' && at.node.operator === '=') {
          storedArray = true;
          break;
        }
      }
    }
    // An exposed array or a written index may have acquired a getter.
    // Keep those reads in the original pattern.
    const unsafeAlias = kind === 'instance' && (storedArray
      || arraySource !== arrayReceiver && (aliasEscaped(arrayReceiver, adapter, hostPath)
        || capture?.elements.some(element => aliasSlotWritten(arrayReceiver, element.path, adapter, ctx))));
    // the search only locates the element holding the claim; the recursion below plans its leaf
    const element = unsafeAlias ? null : claimElement
      ? capture?.elements.find(({ pattern: candidate }) => candidate.type === 'ObjectPattern' && subtreeContainsNode(candidate, prop))
      : capture?.elements[0];
    const elementPattern = element?.pattern;
    // Keep alias resolution at the read site: the source's literal can belong to an
    // outer scope, and its slots may have been written since its declaration.
    const source = element?.path.reduce((node, index) => arraySource === arrayReceiver && arraySource?.type === 'ArrayExpression'
      ? resolveCallArgument(peelTransparentExpr(node)?.elements ?? [], index, adapter?.isMutatedStaticSlot ?? adapter?.isMutatedStatic)
      : memberExpression(node, valueLiteral(index), { computed: true }), arrayReceiver);
    const elementPlan = elementPattern?.type === 'ObjectPattern'
      && (claimElement || elementPattern.properties.some(isRestProperty)
        || planNestedKeyedPatternCapture({ pattern: elementPattern, init: source, ctx })?.rest)
      && planChild({
        pattern: elementPattern,
        init: source,
        patternPath,
        planGuardedNarrow,
        isConsumedProp,
        meta: resolvedMeta,
        provenCtorName: kind === 'static' && resolvedMeta?.object
          && receiverCtorName(peelNestedSequenceExpressions(source).tail, ctx) === resolvedMeta.object ? resolvedMeta.object : null,
        capturedElement: kind === 'instance',
      });
    if (elementPlan && (claimElement || elementPlan.rest || elementPlan.capture?.rest || elementPlan.nestedRest)) {
      // An empty for-init pattern makes downstream lowering hide the other loop bindings.
      // Keep the existing capture or proven source-name reuse in that declaration slot.
      const receiverUnused = elementPlan.readsReceiver === false && !elementPlan.capture && !elementPlan.arrayCapture
        && !elementPlan.defaultCapture && !elementPlan.nestedRest && !elementPlan.rest
        && !isForInitDeclaration(hostPath?.parentPath?.parentPath?.node, hostPath?.parentPath?.node);
      // Both claimed and native sibling patterns may read a stable source name directly.
      // The shared capture renderer still binds every native leaf in its ordered slot.
      for (const item of capture.elements) {
        if (item.nativeBinding || item === element && (receiverUnused
          || elementPlan.nestedRest?.singleStatic && !elementPlan.provenReceiver)) continue;
        const receiver = reusableArrayCaptureReceiver({ ...capture, init }, item, { ...ctx, injectorState });
        if (receiver) item.receiver = receiver;
      }
      return {
        arrayCapture: {
          ...capture,
          init,
          elements: capture.elements.map(item => item === element && receiverUnused
        ? { ...item, receiverUnused: true } : item),
        },
        elementPlan,
        elementPattern,
        assignment,
      };
    }
  }

  // A keyed hop above an instance's array position stays native before that position is captured.
  // An object hop below a captured element uses the same ordered leaf render. Statics keep their
  // existing consumed-result and effectful-key admission.
  if (!resolvedMeta?.guardedAliasHint && pattern?.type === 'ObjectPattern'
    && (capturedResult || kind === 'instance' || kind === 'static' && resolvedMeta?.object && patternKeepsEffectfulKey(pattern, ctx))
    && !adapter?.isMutatedStatic?.('Array.prototype', 'Symbol.iterator')) {
    const capture = planNestedKeyedPatternCapture({ pattern, init, force: true, allowArray: true, plansLeaf: true, ctx });
    if (capture && (capture.leafPattern.type === 'ArrayPattern'
      || kind === 'instance' && capturedElement && capture.leafPattern.properties.includes(prop))) {
      let source = arrayReceiver;
      for (const level of capture.ancestors) {
        const key = resolveStringKey({ node: level.prop.key, computed: level.prop.computed, ...ctx, bailOnSideEffectKey: true });
        const paired = key === null ? null : objectLevelPairedProperty(
          unwrapRuntimeExpr(installedWriteValue(source)),
          key,
        )?.read;
        source = paired ?? (kind === 'instance' && source && key !== null ? memberFromKeyName(source, key) : null);
        if (!source) break;
      }
      const innerPlan = source && planChild({
        pattern: capture.leafPattern,
        init: source,
        patternPath,
        planGuardedNarrow,
        isConsumedProp,
        meta: resolvedMeta,
        capturedElement: kind === 'instance',
      });
      if (innerPlan) return { capture, innerPlan, assignment };
    }
  }

  if (!init || pattern?.type !== 'ObjectPattern') return null;
  // A selecting receiver with a user branch belongs to the per-branch mirror; one the build decides behind
  // an effect prefix is the value of it that runs (`decidedRunningValue`), as it is without the prefix.
  // A fallback supplies its constructor only on the realm arm. The other arm keeps its own getter.
  const selection = !guardedFallback && (kind === 'static' || kind === 'global' && resolvedMeta?.fromFallback)
    && computedKeyHasSideEffects(prop, ctx)
    ? unwrapRuntimeExpr(adapter && hostPath ? decidedRunningValue(init, ctx) : peelNestedSequenceExpressions(init).tail) : null;
  if ((selection?.type === 'ConditionalExpression' || selection?.type === 'LogicalExpression')
    && !allProxySelectingInit(selection, { ...ctx, injectorState })) return null;
  const guardedPlan = guarded && pattern.properties.includes(prop) && resolvePure ? planGuardedNarrow?.({
    memberNode: memberExpression(identifier(''), identifier(resolvedMeta.key)),
    parent: null,
    pattern: patternSlotTarget(prop.value),
    meta: guardMeta,
    path: hostPath,
    resolvePure,
    adapter,
  }) : null;
  const presence = resolvedMeta?.inheritedFallbackOwner && pattern.properties.includes(prop) && resolvePure?.(resolvedMeta, hostPath);
  const narrow = presence ? {
    missingKey: resolvedMeta.key,
    selectedWriter: resolvedMeta.selectedWriter,
    borrowedStatic: resolvedMeta.borrowedStatic,
    staticPure: presence,
  }
    : guardedPlan && !guardedPlan.bail
    && (guardedRealm || guardedFallback || guardedPlan.instanceFallback?.kind === 'instance') ? guardedPlan : null;
  const rest = pattern.properties.find(isRestProperty);
  if (rest && kind === 'instance') return null;
  // A retained hop and its siblings share one source read. Keep the iterator
  // dispatch at its property position, where earlier writes and later getters can observe it.
  if (entry === 'get-iterator-method' && !pattern.properties.includes(prop)) {
    const { tail } = peelNestedSequenceExpressions(init);
    const literal = tail?.type === 'ObjectExpression';
    const retained = assignment ? !capturedResult && (isPureNavReceiver(tail) || allProxySelectingInit(init, ctx))
      : hostPath && literal && mayHaveSideEffects(init, ctx);
    // When the getter must run on its home object, dispatch on its result even for a single leaf.
    const capture = (retained || literal && (propBindingIdentifier(prop.value)
      || assignment && isMemberAccessNode(unwrapRuntimeExpr(patternSlotTarget(prop.value))))) && planNestedKeyedPatternCapture({
      pattern,
      init,
      prop,
      kind,
      entry,
      ctx,
      plansLeaf: !retained,
      holdsReceiver: retained,
    });
    // A sole declaration leaf can still carry its slot prefix directly. A spread or
    // another initializer effect requires the whole literal before the method read.
    const leaf = !assignment && capture && !capture.splitCapture && pathOfNode(hostPath, prop);
    if (capture && !capture.rest && (!retained || capture.leafPattern.properties.length > 1 || (assignment ? capture.splitCapture
      : !capture.splitCapture && !(leaf && carriedInitReceiverNode({ path: leaf, initNode: init, adapter }))))
      && !capturedRealmCtorPure({ capture, ...ctx, resolveGlobalPolyfill: name => resolvePure?.({ kind: 'global', name }, hostPath) })) {
      return { capture, assignment, innerPlan: { pattern: capture.leafPattern, prop, assignment } };
    }
  }
  // the capture keeps each nested write in its slot: always under rest, and on a discarded
  // assignment wherever a leaf-level item runs code - the extraction canon lands a nested static
  // behind the residual, where a later key or default would still see its target unwritten. A
  // level an earlier channel already took a claim from declines: one binding has dropped that
  // claim from the pattern, the other keeps it until its drain, and only a decline reads alike
  const ordered = orderedClaimCapture({
    pattern,
    init,
    prop,
    kind,
    entry,
    assignment,
    meta: resolvedMeta,
    hostPath,
    isClaimedProp,
    adapter,
    injectorState,
    resolveNodeType,
    resolvePure,
  });
  // the capture names the constructor its meta proves; a meta the arms of a selection answer
  // (`fromFallback`) names only one of the values the receiver can be
  if (ordered && kind === 'static' && !resolvedMeta?.fromFallback) {
    const innerPlan = planChild({
      pattern: ordered.leafPattern,
      init,
      meta: resolvedMeta.selectedWriter ? resolvedMeta : null,
      provenCtorName: resolvedMeta.object,
      capturedElement: true,
    });
    if (innerPlan) {
      if (assignment) for (const item of ordered.leafPattern.properties) {
        if (item === prop || !isPropertyNode(item)) continue;
        const read = { node: item, path: hostPath };
        const ctor = patchedStaticReceiver(resolvedMeta.object, foldedPropertyKeyName(item), read, adapter, resolvePure);
        if (ctor) (innerPlan.patchedSlots ??= new Map()).set(item, ctor);
      }
      return { capture: ordered, assignment, innerPlan: { ...innerPlan, coerceReceiver: true } };
    }
  }
  // A pristine built-in hop can prove the captured leaf's constructor without a
  // constructor index. Keep that native hop and every leaf key in their source slots.
  if (!ordered && kind === 'static' && resolvedMeta?.object && !resolvedMeta.guardedAliasHint
    && patternKeepsEffectfulKey(pattern, ctx)) {
    const capture = planNestedKeyedPatternCapture({ pattern, init, force: true, plansLeaf: true, ctx });
    const source = capture?.ancestors.reduce((value, level) => {
      const key = resolveStringKey({ node: level.prop.key, computed: level.prop.computed, ...ctx, bailOnSideEffectKey: true });
      return value && key !== null ? memberFromKeyName(value, key) : null;
    }, installedWriteValue(init));
    const innerPlan = capture?.leafPattern.properties.includes(prop) && source
      && receiverCtorName(source, ctx) === resolvedMeta.object
      && isReReadableSurfaceNav(source, name => !!injectorState?.getBindingInfo?.(name), { ctx })
      && planChild({
        pattern: capture.leafPattern,
        init: source,
        captureKeyOrder: !assignment && hostPath?.node?.id?.type === 'ObjectPattern',
        provenCtorName: resolvedMeta.object,
      });
    if (innerPlan) return { capture, assignment, innerPlan: { ...innerPlan, coerceReceiver: true } };
  }
  // Known extracted keys keep their source position. A native computed key is captured during its read.
  function restExclusions(primary, key, siblings) {
    return new Map(pattern.properties.filter(item => item !== rest).map(item => [
      item,
      item === primary ? key : siblings?.get(item)?.key
        ?? resolveStringKey({ node: item.key, computed: item.computed, ...ctx, keepsKeyNode: true }),
    ]));
  }
  // A sibling constructor must still see the selection before the capture replaces it with a name.
  const nestedSiblingOwner = selectedOwner && pattern === rootPattern
    && pattern.properties.some(item => item !== selectedOwner && item.value?.type === 'ObjectPattern');
  if ((rest || nestedSiblingOwner) && kind === 'static' && !pattern.properties.includes(prop)) {
    const nested = selectedOwner || pattern.properties.find(item => item.value?.type === 'ObjectPattern'
      && item.value.properties.includes(prop));
    const key = nested ? resolveStringKey({ node: nested.key, computed: nested.computed, ...ctx }) : null;
    if (key !== null && (pattern.properties.length === 2 || selectedOwner || resolvedMeta?.selectedWriter || repeatedRealm)) {
      const source = installedWriteValue(init);
      const receiver = memberFromKeyName(source, key);
      const ctor = selectedOwner ? key : receiverCtorName(receiver, ctx)
        ?? (resolvedMeta?.selectedWriter && resolvedMeta.guardedAliasHint === resolvedMeta.object ? resolvedMeta.object
          : repeatedRealm && resolvedMeta?.object === key ? key
          : resolvedMeta?.selectedWriter && globalProxyMemberName({ node: receiver, ...ctx, compareCapture: true }));
      const inner = ctor && planChild({
        pattern: nested.value,
        init: selectedOwner ? init : receiver,
        selectedSlot: nestedSiblingOwner ? nested : null,
        planGuardedNarrow,
        provenCtorName: selectedOwner ? null : ctor,
        meta: repeatedRealm ? { ...resolvedMeta, inheritedFallbackOwner: receiver }
          : selectedOwner || resolvedMeta?.selectedWriter ? resolvedMeta : null,
        capturedElement: computedKeyHasSideEffects(nested, ctx) || nested.value.properties.length === 1
          && (allProxySelectingInit(source, ctx) || POSSIBLE_GLOBAL_OBJECTS.has(globalProxyMemberName({ node: source, ...ctx }))),
      });
      if (inner) {
        const singleStatic = !!rest && pattern.properties.length === 2 && inner.retainedStatic && !inner.narrow
          && !inner.readStaticSlots && inner.pattern.properties.length === 1;
        const realm = singleStatic && (proxySurfaceIdentifier(source, ctx)
          || isMemberAccessNode(source) && !proxyReceiverValueCanBeUndefined(source, resolvePure, ctx)
            && POSSIBLE_GLOBAL_OBJECTS.has(globalProxyMemberName({ node: source, ...ctx }))) && servedRead(source, ctx);
        // Only a substituted realm can skip the check before the keys and the write.
        const provenReceiver = realm?.substituted && !adapter.isMutatedStaticSlot?.('globalThis', realm.global);
        return {
          pattern,
          init,
          assignment,
          prop: nested,
          provenReceiver,
          rest,
          primaryKey: key,
          exclusions: rest && (selectedOwner || repeatedRealm || resolvedMeta?.selectedWriter || pattern.properties.length > 2)
            ? restExclusions(nested, key) : null,
          siblingStatics: nestedSiblingOwner ? siblingStaticEntries(nested) : null,
          nestedRest: {
            prop: nested,
            plan: inner,
            key,
            singleStatic,
            // Do not coerce a missing owner. A nested empty pattern can also break
            // the scope of a for initializer when Babel lowers the declaration.
            useSentinel: !NATIVE_STATIC_OWNERS.has(ctor)
              || isForInitDeclaration(hostPath?.parentPath?.parentPath?.node, hostPath?.parentPath?.node),
            repeatedRealm,
            servesMissingOwner: repeatedRealm && !!resolvePure({ kind: 'global', name: ctor }, hostPath),
          },
        };
      }
      // ... and a hop the receiver proof refuses (an effectful getter) keeps its one read: the host pattern
      // captures it in place, the rest beside it, and the claim extracts off the captured value
      if (!ctor && resolvedMeta?.object && !resolvedMeta.fromFallback) {
        const capture = planNestedKeyedPatternCapture({ pattern, init, prop, hostRest: true, ctx });
        const leafPlan = capture?.leafPattern.properties.includes(prop) && planChild({
          pattern: capture.leafPattern,
          init,
          provenCtorName: resolvedMeta.object,
        });
        if (leafPlan) return { capture, assignment, innerPlan: { ...leafPlan, coerceReceiver: true } };
      }
    }
  }
  // A consumed assignment yields its original receiver. The existing ordered capture already
  // keeps that receiver once, writes each claimed slot in source order, and yields the memo.
  // A proven nested constructor under an array capture uses the same ordered binding
  // before its parent's rest copy, and so does one under a guarded realm selection, whose capture
  // keeps the read its guard throws at. Ordinary object declarations retain their existing plan.
  const statement = assignment && hostPath ? peelToExpressionStatement(hostPath)?.exprStmt : null;
  // An effectful key on an already-served value needs the ordered continuation.
  // Quiet hops retain their existing anchor and symbol-default routes.
  const servedGlobal = kind === 'global' && keyedElement && init?.type === 'Identifier' && !!injectorState?.getPureImport?.(init.name);
  const consumedHost = !!hostPath
    && (assignment ? !!provenCtorName || !assignmentValueDiscarded(hostPath)
      || (kind !== 'global' || servedGlobal) && discardedSequenceElement(hostPath)
      || !!statement && isBodylessStatementSlot(statement.parentPath?.node, statement.node)
      : !!provenCtorName && (hostPath.node?.id?.type === 'ArrayPattern' || guardedRealmSelection(init, ctx)));
  // a consumed assignment yields its receiver, which the flat twin and the overwrite cannot keep
  // (`orderedClaimCapture` says which hops and leaf levels capture)
  if (ordered && !ordered.flat && kind === 'instance') {
    // A default reads its captured instance slot between the native outer siblings.
    if (!assignment && ordered.splitCapture && ordered.leafPattern.properties.length === 1
      && prop.value?.type === 'AssignmentPattern') {
      return { capture: ordered, assignment, innerPlan: { pattern: ordered.leafPattern, prop, assignment, readsReceiver: true } };
    }
    // the constructor each captured level holds, which a split render's ref for it stands for: a
    // sibling moved onto that ref is re-detected there and resolves its statics through it. a
    // realm level is a hop, not a constructor, and its siblings keep their native reads
    const levelNames = [];
    let receiver = adapter ? unwrapRuntimeExpr(installedWriteValue(init)) : null;
    for (const level of ordered.ancestors) {
      const name = receiver && receiverCtorName(receiver, {
        scope: hostPath?.scope,
        adapter,
        path: hostPath,
        rescuesReceiverRead: true,
      });
      levelNames.push(name && !POSSIBLE_GLOBAL_OBJECTS.has(name) ? name : null);
      const key = level.defaultValue ? null : resolveStringKey({
        node: level.prop.key,
        computed: level.prop.computed,
        ...ctx,
        bailOnSideEffectKey: true,
      });
      receiver = receiver && key !== null ? memberFromKeyName(receiver, key) : null;
    }
    // The capture owns its first hop. Only sibling claims keep their queued writes.
    const claimedProps = assignment && isClaimedProp
      ? new Set(pattern.properties.filter(item => isClaimedProp(item) && item !== ordered.ancestors[0].prop)) : null;
    return { capture: { ...ordered, levelNames, claimedProps }, assignment, init, claimedProps };
  }
  // a source paren around the target is no part of it: the node dialect keeps one as a node
  const target = unwrapParens(patternSlotTarget(prop?.value));
  // ... a slot the extraction canon writes as spelled (a member, an asserted binding) is consumed like a binding.
  // A nested global target captures a used result or a served continuation, not a source bodyless statement.
  const consumed = (consumedHost || capturedElement) && pattern.properties.includes(prop)
    && (target?.type === 'Identifier' || (assignment && !!memberTargetTakesExtraction(prop?.value, { hostPattern: pattern, prop }))
      || assignment && kind === 'global' && (capturedResult || servedGlobal) && target?.type === 'ObjectPattern');
  const nestedDefault = !assignment && pattern.properties.length > 1
    && pattern.properties.some(item => item.value?.type === 'AssignmentPattern' && item.value.left?.type === 'ObjectPattern');
  const symbolPatternCandidate = !assignment && pattern.properties.length > 1
    && pattern.properties.some(item => item.computed && item.value?.type === 'ObjectPattern');

  // the constructor the INIT itself names - what the capture memo holds. never the CLAIM's own
  // receiver: a nested claim names a level BELOW the init, so a name taken from there answers
  // `Array` where the memo holds the realm. the question is about the VALUE the init yields, so an
  // init spelled with its own effect prefix is asked of its tail - left raw, a sequence names
  // nothing and every sibling this render owes went out reading the static natively. memoized -
  // every asker below is on the dispatch path
  let initCtorMemo;
  function initCtorName() {
    if (initCtorMemo === undefined) {
      if (provenCtorName) return initCtorMemo = provenCtorName;
      const value = installedWriteValue(init);
      const receiver = adapter && (consumed || rest)
        ? agreeingTernaryArm(value, hostPath, adapter, { preservesEffects: true }) ?? value : value;
      initCtorMemo = adapter ? resolveObjectName({
        objectNode: receiver,
        scope: hostPath?.scope,
        adapter,
        path: hostPath,
      }) ?? staticContainerReceiverName({
        node: receiver,
        scope: hostPath?.scope,
        adapter,
        path: hostPath,
        rescuesReceiverRead: true,
      }) ?? null : null;
    }
    return initCtorMemo;
  }

  // A constructor with a pure entry supplies the entire rest source from its index.
  // The original receiver's effects still run once; captured ancestors already own theirs.
  const restPure = rest && pattern.properties.includes(prop) && constructorRestIndex({
    name: initCtorName(),
    patternNode: pattern,
    resolveGlobalPolyfill: name => resolvePure?.({ kind: 'global', name }),
  });
  if (restPure && !(hostPath && adapter?.repeatedGlobalWriter?.(initCtorName(), hostPath))) return {
    pattern,
    init,
    assignment,
    rest,
    restPure,
    // A local alias already receives this file's chosen constructor index at its source.
    restSource: !provenCtorName && init?.type === 'Identifier'
      && adapter?.hasBinding({ scope: hostPath?.scope, name: init.name, path: hostPath }) ? init : null,
    restEffects: provenCtorName ? [] : discardRescueNodesWithReads({ node: init, scope: hostPath?.scope, adapter, path: hostPath }),
  };

  // Resolve sibling statics that this capture must emit itself: assignment hosts and rest
  // captures cannot rely on later visitors to recover every claim from the minted receiver.
  // Rest may also retain a known pristine native static. Only binding targets qualify - and, on an
  // assignment host, a MEMBER target the extraction canon admits: the render writes whatever it is.
  function siblingStaticEntries(primary = prop) {
    const ctor = primary === prop ? initCtorName() : null;
    // The primary instance key may have no static branch, while a sibling still needs
    // the source alias's constructor guard before the capture hides its provenance.
    const realmSlot = presence && POSSIBLE_GLOBAL_OBJECTS.has(resolvedMeta.object);
    const repeated = realmSlot || presence && adapter.repeatedGlobalWriter?.(resolvedMeta.object, hostPath);
    if ((!assignment && !rest && !guarded && !provenCtorName && !repeated) || !resolveStaticProp || !resolvePure
      || (!guarded && !repeated && (!ctor || !isStaticPlacement(ctor)))) return null;
    const entries = new Map();
    for (const item of pattern.properties) {
      if (item === primary || !isPropertyNode(item)) continue;
      const nested = (selectedRealm || primary !== prop) && item.value?.type === 'ObjectPattern'
        && !adapter.isOptedOut?.(item) && !isClaimedProp?.(item);
      if (!nested && (primary !== prop || !propBindingIdentifier(item.value)
        && !(assignment && memberTargetTakesExtraction(item.value)))) continue;
      // the key names its slot through the SCOPE-AWARE canon, effects and all: a sibling spelled
      // `[(eff(), 'of')]` or `[K]` reads the same static as the bare `of` beside it, and named by a
      // literal-only reader it stayed on the memo reading that static raw. the key's own effects are
      // replayed by the render below, which is why nothing bails on them here; an effectful identity
      // CALL still declines, since only a consumer keeping the key node where it stands may fold one
      const keyName = resolveKey({ node: item.key, computed: item.computed, ...ctx, keepsKeyNode: true });
      if (nested) {
        const selected = keyName !== null && selectedStatic(item, keyName);
        if (!selected) continue;
        if (NATIVE_STATIC_OWNERS.has(keyName)) {
          const { leaf, key } = selected;
          const child = planChild({
            pattern: item.value,
            init,
            prop: leaf,
            selectedSlot: item,
            kind: 'static',
            planGuardedNarrow,
            meta: { kind: 'property', object: keyName, key, placement: 'static' },
          });
          if (child?.narrow) entries.set(item, { key: keyName, plan: child });
          continue;
        }
      }
      if (realmSlot && keyName !== null) {
        const writer = keyName === resolvedMeta.key ? resolvedMeta.selectedWriter : adapter.repeatedGlobalWriter(keyName, hostPath);
        const pure = writer && resolvePure({ kind: 'global', name: keyName }, hostPath);
        if (pure) {
          entries.set(item, { key: keyName, narrow: { missingKey: keyName, selectedWriter: writer, staticPure: pure } });
          continue;
        }
      }
      if (repeated && !realmSlot && keyName !== null) {
        const sibling = adapter.repeatedStaticFallback({ ...resolvedMeta, key: keyName }, hostPath);
        if (sibling) {
          entries.set(item, { key: keyName, narrow: sibling });
          continue;
        }
      }
      if (guarded && keyName !== null) {
        const siblingNarrow = planGuardedNarrow?.({
          memberNode: memberFromKeyName(identifier(''), keyName),
          parent: null,
          pattern: nested ? item.value : null,
          meta: nested ? { key: keyName, guardedAliasHint: 'globalThis', guardOnly: true, carriesStatics: true }
            : { ...guardMeta, key: keyName },
          path: hostPath,
          resolvePure,
          adapter,
        });
        if (siblingNarrow && !siblingNarrow.bail) entries.set(item, { narrow: siblingNarrow, key: keyName });
        continue;
      }
      const resolved = resolveStaticProp({
        prop: item,
        receiverName: ctor,
        keyName,
        resolvePure: meta => resolvePure(meta) ?? (rest && !adapter?.isMutatedStatic?.(ctor, keyName)
          && item.value.type === 'Identifier' && (resolveBuiltIn(meta)?.kind === 'static'
            || Object.hasOwn(knownBuiltInReturnTypes.staticMethods[ctor] ?? {}, keyName))
          ? { kind: 'static', native: true } : null),
      });
      const takes = (resolved?.localName || resolved?.targetNode)
        && (resolved.pure.entry || (resolved.pure.native && resolved.pure.kind === 'static'));
      if (takes) {
        entries.set(item, { entry: resolved.pure.entry, hint: resolved.pure.hintName, native: resolved.pure.native, key: keyName });
      }
    }
    return entries.size ? entries : null;
  }

  // the route below RE-READS the receiver, which is free only where the init IS that name and
  // nothing else: an effect spelled ahead of it runs again on every re-read, so what the tail
  // names answers the memo's question, never this one
  const initReReadsFree = !peelNestedSequenceExpressions(init).prefix.length
    && isStaticPlacement(initCtorName() ?? '')
    // ... and where the init SPELLS it for free: a user getter typed to that name (`KE.A`) fires again
    && (isReReferenceableReceiver(init) || isReReadableSurfaceNav(
      unwrapRuntimeExpr(init),
      name => !!injectorState?.getBindingInfo?.(name),
      { ctx: { scope: hostPath?.scope, adapter, path: hostPath } },
    ));

  // An extraction beside a SURVIVING residual crosses the keys that residual still performs: ahead
  // of it (an instance dispatch, a static over a quiet init) it overtakes every earlier key, behind
  // it (a static whose init runs code, the residual canon) it trails every later one. The order is
  // observable where either operation of a crossed pair runs code - a member target's setter, a
  // nested pattern's reads, a default or a key that runs, an instance read a user function's or
  // object's own accessor may answer - and only the ordered capture keeps every key in its slot.
  // A potential sibling claim may still decline its route. Where this read can run user code,
  // the capture keeps every crossed key in its slot. Already consumed keys are excluded, including
  // a hop its split twin moves (`isConsumedProp`, asked of the HOST's own pattern only: a nested or
  // element level recursing here carries the host's init, not the value that level reads)
  const keyedStaticGroup = captureKeyOrder && kind === 'static' && pattern.properties.length > 1 && pattern.properties.includes(prop)
    && pattern.properties.some(item => computedKeyHasSideEffects(item, ctx));
  const keyOrderSplit = keyedStaticGroup || ordered?.flat || !!hostPath && !!adapter && !rest && pattern.properties.includes(prop)
    && pattern === (assignment ? hostPath.node?.left : hostPath.node?.id)
    && (extractionCrossesResidualKeys() || assignment && pattern.properties.some(item => computedKeyHasSideEffects(
      item,
      { scope: hostPath.scope, adapter, path: hostPath },
    )));
  function extractionCrossesResidualKeys() {
    const index = pattern.properties.indexOf(prop);
    const ahead = !destructureResidualFirst([], { init, ...ctx, captured: kind === 'instance' });
    const crossed = pattern.properties.filter(item => item !== prop && pattern.properties.indexOf(item) < index === ahead
      && !isClaimedProp?.(item) && !isConsumedProp?.(item));
    if (!crossed.length) return false;
    // A running initializer must be captured before binding the claim. Leaving the
    // whole residual first would let a later default or getter read that binding in TDZ.
    if (!ahead) return crossed.some(item => {
      const siblingKind = siblingClaimKind(item);
      return computedKeyHasSideEffects(item, ctx) || siblingKind !== 'static' && siblingKind !== 'global';
    });
    const claimRuns = destructureKeyRunsCode(prop, ctx) || claimReadRunsCode();
    return crossed.some(item => {
      const runs = destructureKeyRunsCode(item, ctx);
      if (!assignment && !runs && !claimRuns) return false;
      const siblingKind = siblingClaimKind(item);
      // A native getter can observe a preceding assignment to an existing binding.
      return claimRuns || !siblingKind || runs && siblingKind !== 'static';
    });
  }
  function claimReadRunsCode() {
    if (kind !== 'instance') return false;
    // A known constructor is still a function/object: an instance helper reads its own
    // property, whose getter must stay between the surviving source keys.
    const type = resolveNodeType?.(hostPath.get?.(assignment ? 'right' : 'init'));
    return !type?.constructor || type.constructor === 'Function' || type.constructor === 'Object';
  }
  function siblingClaimKind(item) {
    if (!isPropertyNode(item) || !resolvePure) return null;
    const levelPath = patternPath ?? hostPath.get?.(assignment ? 'left' : 'id');
    const { meta } = destructurePropLeafMeta({
      prop: item,
      objectPattern: levelPath,
      scope: hostPath.scope,
      path: levelPath,
      adapter,
      resolvePure,
      resolveStaticKey,
      parameterCallSites,
    });
    return meta ? resolvePure(meta)?.kind ?? null : null;
  }

  // A nested extraction stays between the outer siblings instead of overtaking their getters. An
  // assignment host re-spells an instance receiver in its overwrite, so it takes the capture wherever
  // reading the init again runs code (`KE.A` fires its getter a second time) - the residual canon's question.
  const nestedSibling = (!assignment || (kind === 'instance' && !!adapter
    && residualInitRunsEffects({ init, scope: hostPath?.scope, adapter, path: hostPath })))
    && (kind === 'instance' || (kind === 'static' && computedKeyHasSideEffects(prop, ctx)))
    && pattern.properties.filter(item => !isConsumedProp || !(isConsumedProp(item)
      || !computedKeyHasSideEffects(item, ctx) && patternFullyConsumed(item.value, isConsumedProp, ctx))).length > 1
    && !pattern.properties.includes(prop)
    && !(kind !== 'static' && adapter && initReReadsFree);
  // a pattern-valued prop keyed by the real `Symbol.iterator`, asked of the key's scoped fold with its
  // provenance at this captured level, which may sit below the host's root pattern. An alias of the
  // symbol counts like its dotted spelling. A relocated root may lack source offsets but keeps its path.
  const symbolPattern = symbolPatternCandidate && !!hostPath && !!adapter
    && (patternPath?.node === pattern ? patternPath : pattern === hostPath.node.id
      ? hostPath.get('id') : pathOfNode(hostPath, pattern))?.get('properties').some(path => path.node.computed
      && path.node.value?.type === 'ObjectPattern'
      && computedKeyWellKnownSymbolName({ keyNode: path.node.key, scope: path.scope, adapter, path }) === 'iterator');
  const proxyMemberElement = !assignment && init.type === 'ArrayExpression' && init.elements.some(
    element => globalProxyMemberName({ node: peelTransparentExpr(element), scope: hostPath?.scope, adapter, path: hostPath }) !== null,
  );
  if (!narrow && !consumed && !rest && !nestedDefault && !symbolPattern && !nestedSibling
    && !((assignment || pattern.properties.length > 1 || proxyMemberElement)
      && pattern.properties.includes(prop) && computedKeyHasSideEffects(prop, ctx))
    && !(assignment && spelledWriteSlot(prop?.value) && pattern.properties.includes(prop))
    // A moved leaf on this pass's local capture uses the same ordered render without another memo.
    && !keyOrderSplit && !(receiverRef && isCapturedKeyedPattern(pattern) && kind === 'instance' && entry
      && (entry !== 'get-iterator-method' || target?.type === 'Identifier') && pattern.properties.includes(prop))) return null;
  const primaryStatic = (consumed || rest) && kind !== 'instance' && initCtorName() && resolveStaticProp
    ? resolveStaticProp({
      prop,
      receiverName: initCtorName(),
      resolvePure,
      allowPattern: assignment,
      keyName: resolveKey({
        node: prop.key,
        computed: prop.computed,
        scope: hostPath.scope,
        adapter,
        path: hostPath,
        keepsKeyNode: true,
      }),
    }) : null;
  if ((consumed || rest) && kind !== 'instance' && !primaryStatic && !narrow) return null;
  const retainedStatic = !presence && !narrow && (consumed || rest ? !!primaryStatic : kind === 'static' || kind === 'global')
    && (!assignment || target?.type === 'Identifier' || consumed && target?.type === 'ObjectPattern' || ((keyOrderSplit || rest || consumed)
      && !!memberTargetTakesExtraction(prop.value, { hostPattern: hostPath?.node?.left, prop })))
    && pattern.properties.includes(prop)
    && (consumed || rest || symbolPattern || computedKeyHasSideEffects(prop, ctx) || keyOrderSplit);
  if (kind !== 'instance' && !symbolPattern && !retainedStatic && !nestedSibling && !narrow) return null;
  // Read the iterator after its key and before its default or the next sibling.
  const orderedIterator = keyedElement && entry === 'get-iterator-method'
    && target?.type === 'Identifier' && (pattern.properties.length > 1 || assignment && pattern.properties[0] === prop);
  // A consumed global assignment must still yield the realm while its target receives the
  // polyfilled value. A discarded continuation with a key effect uses that same capture;
  // quiet hops and source discarded writes keep their existing direct extraction.
  // ... asked of the init as written (`writtenInit`): the realm route that owns it reads that spelling
  if (!presence && !provenCtorName && !symbolPattern && !nestedSibling && !orderedIterator && adapter
    && (kind !== 'global' || !assignment || assignmentValueDiscarded(hostPath) && (!servedGlobal || target?.type !== 'ObjectPattern'))
    && allProxySelectingInit(writtenInit ?? init, { ...ctx, injectorState })) return null;
  const siblingStatics = siblingStaticEntries();
  const hostPattern = hostPath?.node?.type === 'VariableDeclarator' ? hostPath.node.id : hostPath?.node?.left;
  const receiverNeverNullish = !isCapturedKeyedPattern(pattern)
    && keyedReadReceiverProven({ init, hostPath, adapter, nested: hostPattern !== pattern });
  // Rest gathers the original receiver with the same exclusions. Only pristine statics
  // admit the repeated exclusion reads; user getters stay on the ordinary native route.
  // Key effects run with their ordered writes, then the exclusions use their folded keys.
  // ... a MEMBER target the extraction canon admits is written like a binding there too
  // ... and on an assignment's nested level, where no other route extracts, a sibling with no static of
  // its own rides the rest's residual as written, read once in its own slot, its key's effect after the
  // extracted writes (`restRiders`)
  const lastStatic = rest ? pattern.properties.findLastIndex(item => item === prop || siblingStatics?.has(item)) : -1;
  const initRuns = !!rest && retainedStatic && !!adapter && residualInitRunsEffects({ init, ...ctx });
  const hasTrailingSibling = initRuns && pattern.properties.some(
    (item, at) => item !== rest && item !== prop && !siblingStatics?.has(item) && at > lastStatic,
  );
  const trailingRestRider = hasTrailingSibling && pattern.properties.every(
    (item, at) => item === rest || item === prop || siblingStatics?.has(item) || at > lastStatic,
  );
  const exclusions = rest && ((selectedRealm || selectedSlot) && narrow || presence || repeatedRealm && guardedPlan
    || hasTrailingSibling && !trailingRestRider)
    ? restExclusions(prop, resolvedMeta.key, siblingStatics) : null;
  const restRiders = new Set(rest && !exclusions && (assignment && pattern !== hostPattern || trailingRestRider)
    ? pattern.properties.filter(item => item !== rest && item !== prop && !siblingStatics?.has(item)) : []);
  if (rest && !exclusions && (!retainedStatic || pattern.properties.some(item => item !== rest && !restRiders.has(item)
    && ((!propBindingIdentifier(item.value) && !(assignment && memberTargetTakesExtraction(item.value)))
      || (item !== prop && !siblingStatics?.has(item)))))) return null;
  return {
    pattern,
    init,
    assignment,
    prop,
    exclusions,
    // This route admits forward binding reads in a flat key; the render must evaluate them.
    keepKeyReads: !!ordered?.flat || orderedIterator,
    readStaticSlots: !!keyedStaticGroup && !assignment,
    narrow,
    retainedStatic,
    primaryPure: primaryStatic?.pure,
    siblingStatics,
    restRiders,
    readsReceiver: !!keyedStaticGroup && !assignment || !!narrow || !retainedStatic || !!rest
      || pattern.properties.some(item => item !== prop && !isClaimedProp?.(item)
        && (!siblingStatics?.has(item) || siblingStatics.get(item).native || siblingStatics.get(item).narrow)),
    rest,
    // the receiver IS a constructor the read side names, on a spelling that cannot come out nullish
    // (no `?.`, no lowered short-circuit), or a value that never is: the null rejection the keyed read
    // would keep in front of the key's effects is dead there
    provenReceiver: !narrow && keyedReadReceiverProven({ init, hostPath, adapter, nested: true }) || receiverNeverNullish,
    // A source receiver with a proven fallback cannot be nullish (`x || Object`). A moved leaf
    // reads a captured property instead; its constructor-name projection depends on hop relocation.
    receiverNeverNullish,
    // the constructor an assignment's memo holds: a residual left on the memo resolves through it
    receiverName: assignment && !POSSIBLE_GLOBAL_OBJECTS.has(initCtorName() ?? '') ? initCtorName() : null,
    primaryKey: narrow ? resolvedMeta.key : rest || keyedStaticGroup ? resolveKey({
      node: prop.key,
      computed: prop.computed,
      keepsKeyNode: true,
      scope: hostPath.scope,
      adapter,
      path: hostPath,
    }) : null,
    // the props an EARLIER channel already owns: its write stands where the source's claim was
    // taken, so this render neither re-extracts them nor re-spells them off the memo - a native
    // re-read there would overwrite that write with the realm's own value. one binding's channel
    // removes such a prop before this render sees it, the other's defers the removal to its drain,
    // and the render owes the same output either way
    claimedProps: assignment && isClaimedProp
      ? new Set(pattern.properties.filter(item => isClaimedProp(item))) : null,
  };
}

// the receiver of a keyed destructure read IS a constructor the read side names, or a value that is
// never nullish, on a spelling that cannot come out nullish (no `?.`, no lowered short-circuit): the
// null-first rejection the read keeps in front of the key's effects is dead there
// `nested`: the pattern reads a SLOT of the init (an array-wrapper element, a captured hop), which
// only a constructor-named init still proves
export function keyedReadReceiverProven({ init, hostPath, adapter, nested = false }) {
  if (!adapter || !init) return false;
  const ctx = { scope: hostPath?.scope, adapter, path: hostPath };
  // ... a value the build decides is the value of it that runs, behind an effect prefix too (`decidedRunningValue`)
  const running = decidedRunningValue(init, ctx);
  const pending = [{ node: running, ctx }];
  // An alias can lead back into a fallback; revisiting that source proves nothing.
  const seen = new Set();
  while (pending.length) {
    const hop = pending.pop();
    if (seen.has(hop.node)) return false;
    seen.add(hop.node);
    // A constructor name does not prove the value held by an alias is present.
    const spelling = unwrapRuntimeExpr(installedWriteValue(hop.node));
    const source = followConstIdentifierInit({ ...hop, node: spelling, readNode: spelling });
    const value = unwrapRuntimeExpr(installedWriteValue(source.node));
    if (valueMayBeNullish(value)) return false;
    // a `||` / `??` selection yields its LEFT only where that is truthy / non-nullish, so a right operand
    // proven here proves the whole value (`x || Object`): the null probe would guard a value never nullish
    if (value?.type === 'LogicalExpression' && value.operator !== '&&') {
      pending.push({ node: value.right, ctx: source.ctx });
      continue;
    }
    // a conditional yields one of its arms, so the two proven prove it
    if (!nested && value?.type === 'ConditionalExpression') {
      pending.push({ node: value.consequent, ctx: source.ctx }, { node: value.alternate, ctx: source.ctx });
      continue;
    }
    // ... and so does a value that names nothing: a literal, a literal binding, a built-in's prototype
    if (!nested && receiverValueNeverNullish(spelling, hop.ctx)) continue;
    const name = resolveObjectName({ objectNode: spelling, ...hop.ctx })
      ?? staticContainerReceiverName({ node: spelling, ...hop.ctx, rescuesReceiverRead: true });
    if (!isKnownStaticGlobal(name ?? '', adapter)
      || isMutatedGlobalSlot(adapter, name, { node: spelling, path: hop.ctx.path })) return false;
    // A native realm probe can yield undefined before the first computed key.
    if (POSSIBLE_GLOBAL_OBJECTS.has(name) && !servedRead(spelling, hop.ctx)?.substituted) return false;
  }
  return true;
}

// what a sole keyed read owes a receiver nothing reads: proven, it takes no null rejection, and served
// by name, it takes no dispatch, so no capture is read and the receiver is owed only what discarding it
// runs (the rescue canon), ahead of the keys. null where a read needs the receiver bound
export function keyedReadDiscardedReceiver({ receiver, proven, readsReceiver, ctx }) {
  return proven && !readsReceiver && ctx?.adapter
    ? discardRescueNodesWithReads({ node: unwrapRuntimeExpr(receiver), ...ctx }) : null;
}

// Finish the sole-key plan before either binding rewrites its source. A receiver
// with no reader owes only its effects; otherwise it is reused, delayed past the key
// under a non-null proof, or captured once. Deferred apply supplies the live receiver
// and the saved proof/effect slots, without proving a rewritten initializer again.
export function keyedReadEvaluation(plan, {
  init,
  hostPath,
  readsReceiver,
  ctx,
  receiver = plan.receiver,
  proven = keyedReadReceiverProven({ init, hostPath, adapter: ctx?.adapter }),
  discarded = keyedReadDiscardedReceiver({ receiver, proven, readsReceiver, ctx }),
}) {
  const discardedSlots = ctx && discarded?.map(node => node === receiver ? plan.receiverSlot : findNodeSlot(receiver, node));
  const inlineReceiver = proven && plan.inlineReceiver;
  const reuseReceiver = inlineReceiver || plan.reuseReceiver && unwrapRuntimeExpr(receiver)?.type === 'Identifier';
  return {
    proven,
    inlineReceiver,
    reuseReceiver,
    get discarded() {
      return discardedSlots ? discardedSlots.map((slot, index) => slot ? slot.owner[slot.key] : discarded[index]) : discarded;
    },
    storeReceiver: plan.exported && !reuseReceiver && !discarded,
  };
}

// the target of a leaf the render serves a value that is never undefined: its default leaves the tree, and
// the writes in it with it
function droppedDefaultTarget(prop) {
  if (prop.value.type === 'AssignmentPattern') noteRenderRetiredWrites(prop.value.right);
  return patternSlotTarget(prop.value);
}

// Keep native property patterns around the claimed read so keys, defaults and sibling
// effects retain their positions. A static-only rest uses one native exclusion pattern.
// Convert owned nodes with sourceNode before claiming their host identities; embed keeps
// those identities through final conversion, while borrowed rest targets stay visitable.
// eslint-disable-next-line max-statements -- one ordered render for every retained property role
export function renderRetainedObjectCapture(plan, {
  mintRef,
  mintDeclaredRef,
  mintReceiverRef = mintDeclaredRef,
  injectImport,
  entry,
  hintName,
  embed = node => node,
  bind = null,
  anchorPure = null,
  noteStaticAlias = null,
  mintUnused = mintRef,
  claimProperties = null,
  ctx = null,
  noteRefAlias = null,
  resolveGlobalPolyfill = null,
  sourceNode = node => node,
  renderDefaultGuard = renderInstanceDefaultGuard,
}) {
  function restMethod(object, key, subpath) {
    const meta = { kind: 'property', object, key, placement: 'static', restHelper: true };
    if (ctx && !ctx.adapter.hasBinding({ ...ctx, name: object })
      && !ctx.adapter.hasDynamicRealmWrite() && !ctx.adapter.isMutatedStaticSlot(object, key)
      && !ctx.adapter.served({ kind: 'global', name: object }, null)?.substituted
      && ctx.adapter.served(meta, null)?.substituted === false) return memberFromKeyName(identifier(object), key);
    return identifier(injectImport(subpath, `${ object }$${ key }`));
  }
  function instanceRead(receiver) {
    return callExpression(renderInstanceLookup(entry, hintName, ctx?.path, ctx?.adapter, injectImport, plan.primaryKey), [receiver]);
  }
  function binding(prop, target, effects = [], keepsKey = !!plan.rest && !prop.computed) {
    return bind ? bind(prop, target, keepsKey, effects) : embed(target);
  }
  function renderNested(child, receiver) {
    return renderRetainedObjectCapture(child, {
      mintRef,
      mintDeclaredRef,
      injectImport,
      entry,
      hintName,
      anchorPure,
      noteStaticAlias,
      mintUnused,
      claimProperties,
      sourceNode,
      renderDefaultGuard,
      bind,
      ctx,
      embed: receiver ? node => node === receiver ? node : embed(node) : embed,
    });
  }
  if (plan.defaultCapture) return renderRetainedDefaultCapture(plan.defaultCapture, {
    mintRef,
    mintDeclaredRef,
    injectImport,
    resolveGlobalPolyfill,
    adapter: ctx?.adapter,
    embed,
    sourceNode,
    claimProperties,
  });
  if (plan.restPure) {
    claimProperties?.(plan.pattern.properties.filter(item => hostSlotNode(item).type !== 'RestElement'));
    const pattern = embed(plan.pattern);
    const init = plan.restSource ? embed(plan.restSource) : sequenceExpression([
      ...plan.restEffects.map(embed),
      identifier(injectImport(plan.restPure.entry, plan.restPure.hintName)),
    ]);
    return plan.assignment ? { expression: assignmentExpression('=', pattern, init) }
      : { declarations: [variableDeclarator(pattern, init)] };
  }
  // A static assignment before a single native key can stay inside its original pattern.
  // The following computed key publishes the binding after coercion and before its Get.
  if (plan.assignment && plan.capture && !plan.capture.splitCapture && !plan.capture.hostRest
    && plan.innerPlan?.primaryPure?.kind === 'static' && !plan.innerPlan.narrow
    && !plan.innerPlan.readStaticSlots && !plan.innerPlan.patchedSlots) {
    const { ancestors, leafPattern } = plan.capture;
    const [claim, next] = leafPattern.properties;
    if (plan.innerPlan.prop === claim && !claim.computed && claim.value.type === 'Identifier'
      && leafPattern.properties.length === 2 && !isRestProperty(next)
      && !plan.innerPlan.siblingStatics?.size && !plan.innerPlan.claimedProps?.size) {
      const key = !next.computed && next.key.type === 'Identifier' ? valueLiteral(next.key.name) : embed(next.key);
      const write = assignmentExpression('=', embed(claim.value), identifier(injectImport(entry, hintName)));
      let pattern = objectPattern([objectProperty(sequenceExpression([write, key]), embed(next.value), { computed: true })]);
      for (const level of ancestors.toReversed()) {
        const target = level.defaultValue ? { type: 'AssignmentPattern', left: pattern, right: embed(level.defaultValue.right) } : pattern;
        pattern = objectPattern([objectProperty(embed(level.prop.key), target, { computed: level.prop.computed })]);
      }
      return { expression: assignmentExpression('=', pattern, embed(plan.init ?? plan.capture.init)) };
    }
  }
  // a leaf plan reading nothing of its receiver leaves the capture to coerce it in place (`{ K: {} }`)
  const coerceLeaf = plan.innerPlan?.readsReceiver === false && plan.innerPlan.coerceReceiver;
  if (plan.arrayCapture || plan.capture && !plan.assignment) {
    const capturePlan = plan.arrayCapture ?? plan.capture;
    const elementPattern = plan.elementPattern ?? capturePlan.leafPattern;
    const renderCapture = plan.arrayCapture ? renderArrayWrapperCapture : renderNestedKeyedPatternCapture;
    const captured = renderCapture({ ...capturePlan, init: plan.init ?? capturePlan.init }, {
      mintRef: plan.assignment ? mintDeclaredRef : mintRef,
      mintUnused,
      embed,
      receiverRef: !plan.assignment ? plan.receiverRef : null,
      receiverNode: !plan.assignment ? plan.receiverNode : null,
      anchorPure,
      injectImport,
      coerceLeaf,
    });
    const capturedElement = captured.elements.find(item => item.pattern === elementPattern);
    const receiverRef = capturedElement.ref;
    const inner = plan.elementPlan || plan.innerPlan ? renderNested({
      ...plan.elementPlan ?? plan.innerPlan,
      init: receiverRef ? identifier(receiverRef) : voidZero(),
      receiverRef,
      reuseReceiver: !!capturedElement.receiver,
      receiverAlreadyEvaluated: !receiverRef,
      coerceReceiver: !!receiverRef && (plan.elementPlan ?? plan.innerPlan).coerceReceiver,
      preserveResult: false,
    }) : null;
    if (!plan.assignment) return {
      declarations: [
        captured.capture,
        ...captured.elements.flatMap(element => element.pattern === elementPattern && inner ? inner.declarations
          : element.declarator ? [element.declarator] : []),
      ],
    };
    const result = plan.preserveResult !== false ? identifier(mintDeclaredRef()) : null;
    return {
      expression: sequenceExpression([
        assignmentExpression(
          '=',
          captured.capture.id,
          result ? assignmentExpression('=', result, captured.capture.init) : captured.capture.init,
        ),
        ...captured.elements.flatMap(element => element.pattern === elementPattern ? [inner.expression]
        : element.declarator ? [assignmentExpression('=', element.declarator.id, element.declarator.init)] : []),
        ...result ? [result] : [],
      ]),
    };
  }
  if (plan.capture) return renderNestedKeyedPatternCapture({ ...plan.capture, init: plan.init ?? plan.capture.init }, {
    mintUnused,
    mintRef: mintDeclaredRef,
    mintReceiverRef,
    // A nested native plan owns its captured source and the residual reads tied to it.
    receiverRef: plan.innerPlan ? null : plan.receiverRef,
    receiverNode: plan.innerPlan ? null : plan.receiverNode,
    embed,
    assignment: true,
    preserveResult: plan.preserveResult !== false,
    injectImport,
    anchorPure,
    noteRefAlias,
    coerceLeaf,
    renderLeaf: plan.innerPlan ? init => renderNested({
      ...plan.innerPlan,
      init: init ?? voidZero(),
      receiverRef: init?.name,
      preserveResult: false,
      coerceReceiver: !!init && plan.innerPlan.coerceReceiver,
      receiverAlreadyEvaluated: !init,
    }, init).expression : plan.capture.inlineLeaf ? receiver => assignmentExpression(
      '=',
      binding(plan.capture.leaf, plan.capture.leaf.value),
      instanceRead(receiver),
    ) : null,
  });
  entry = plan.primaryPure?.entry ?? entry;
  hintName = plan.primaryPure?.hintName ?? hintName;
  // one fresh node per position: a binding that inserts ESTree as is must not find the memo's own
  // binding when it later swaps a node it reached through one of the reads
  let refName = plan.receiverRef;
  // ... and whether anything read it - a reused source name is spelled before any read
  let receiverRead = false;
  function ref() {
    receiverRead = true;
    if (plan.receiverNode) return embed(cloneNode(plan.receiverNode));
    if (plan.inlineReceiver) return embed(cloneNode(plan.init));
    if (!refName) {
      refName = plan.assignment ? mintReceiverRef() : mintRef();
      if (plan.receiverName) noteRefAlias?.(refName, plan.receiverName);
    }
    return identifier(refName);
  }
  const init = embed(plan.init);
  const declarations = [];
  // A leading native pattern already rejects null before any effectful key.
  const firstProp = plan.pattern.properties.find(prop => !plan.claimedProps?.has(prop));
  const firstNative = firstProp && firstProp !== plan.prop && firstProp !== plan.rest
    && firstProp !== plan.nestedRest?.prop && !plan.siblingStatics?.has(firstProp)
    && !computedKeyHasSideEffects(firstProp, ctx);
  // A prefix still evaluates its complete initializer before any native or claimed read.
  const prefixedReuse = plan.reuseReceiver && unwrapRuntimeExpr(plan.init)?.type === 'SequenceExpression';
  const coerceReuse = plan.reuseReceiver && (!plan.provenReceiver && (plan.assignment || !firstNative)
    || prefixedReuse && !plan.assignment);
  if (!plan.assignment) {
    if (coerceReuse) {
      declarations.push(variableDeclarator(objectPattern([]), init));
    } else if (!plan.receiverRef && !plan.receiverNode && !plan.inlineReceiver && !plan.receiverAlreadyEvaluated) {
      declarations.push(variableDeclarator(ref(), init));
    }
    // a coerced receiver throws where native does, before any claim binds - as in the assignment render
    if (plan.coerceReceiver && !plan.reuseReceiver) declarations.push(variableDeclarator(objectPattern([]), ref()));
  }
  const assignments = [];
  const excludedKeys = [];
  // Interleaved native slots keep their one Get and their place before the final rest copy.
  const restWrites = plan.restRiders?.size && plan.pattern.properties.findIndex(item => plan.restRiders.has(item))
    < plan.pattern.properties.findLastIndex(item => item === plan.prop || plan.siblingStatics?.has(item)) ? new Map() : null;
  let receiverCoerced = !!plan.coerceReceiver || !!coerceReuse || !!plan.receiverAlreadyEvaluated;
  for (const prop of plan.pattern.properties) {
    let capturedKey;
    if (plan.exclusions?.has(prop)) {
      const key = plan.exclusions.get(prop);
      if (key === null) capturedKey = identifier(mintDeclaredRef());
      excludedKeys.push(capturedKey ?? valueLiteral(key));
    }
    if (plan.claimedProps?.has(prop) || plan.restRiders?.has(prop)) continue;
    const assignmentStart = assignments.length;
    if (prop === plan.rest) {
      if (plan.exclusions) {
        const value = renderObjectRestAfterRead(ref(), excludedKeys, { restMethod, mintRef, rest: prop });
        if (plan.assignment) assignments.push(assignmentExpression('=', embed(prop.argument), value));
        else declarations.push(variableDeclarator(embed(prop.argument), value));
        continue;
      }
      const sentinel = plan.assignment ? mintUnused(true) : null;
      const residual = sourceNode(objectPattern(plan.pattern.properties.map(item => item === prop || plan.restRiders?.has(item)
        ? embed(item) : objectProperty(restWrites?.get(item) ?? (item.computed
          ? valueLiteral(item === plan.prop ? plan.primaryKey : plan.siblingStatics.get(item).key)
          : embed(cloneNode(item.key))), identifier(sentinel ?? mintUnused(false)), { computed: restWrites?.has(item) }))));
      // Mark the inserted host properties; rest and its live child claims remain visitable.
      claimProperties?.(residual.properties.filter(item => hostSlotNode(item).type !== 'RestElement'));
      if (plan.assignment) assignments.push(assignmentExpression('=', embed(residual), ref()));
      else declarations.push(variableDeclarator(embed(residual), ref()));
    } else if (prop === plan.nestedRest?.prop || plan.siblingStatics?.get(prop)?.plan) {
      const nested = prop === plan.nestedRest?.prop ? plan.nestedRest : plan.siblingStatics.get(prop);
      const { plan: leaf, key } = nested;
      if (nested.singleStatic) {
        function put(left, right) {
          if (plan.assignment) assignments.push(assignmentExpression('=', left, right));
          else declarations.push(variableDeclarator(left, right));
        }
        // A pure static can bind before the excluded constructor is read. Keep
        // both keys ahead of the write and the write ahead of the rest getters.
        const excluded = nested.useSentinel ? identifier(mintUnused(plan.assignment)) : objectPattern([]);
        const slot = objectProperty(prop.computed ? valueLiteral(key) : embed(prop.key), excluded);
        const target = droppedDefaultTarget(leaf.prop);
        if (target.type === 'Identifier') noteStaticAlias?.(target.name, entry);
        const keys = [];
        for (const item of [prop, leaf.prop]) {
          if (!item.computed) continue;
          const { prefix, tail } = peelNestedSequenceExpressions(item.key);
          keys.push(...[...prefix, tail].filter(value => callArgumentMayBeObserved(value, ctx)).map(embed));
        }
        const dest = binding(leaf.prop, target, keys, false);
        const read = identifier(injectImport(entry, hintName));
        // Reject an absent source before key effects, including in a lowered for head.
        if (!plan.provenReceiver) keys.unshift(assignmentExpression('=', objectPattern([]), ref()));
        if (plan.assignment) assignments.push(...keys);
        put(dest, !plan.assignment && keys.length ? sequenceExpression([...keys, read]) : read);
        put(objectPattern([slot, embed(plan.rest)]), ref());
        break;
      }
      let nestedInit = prop.computed
        ? memberExpression(ref(), embed(prop.key), { computed: true }) : memberFromKeyName(ref(), key);
      if (!plan.assignment && !plan.provenReceiver && !receiverCoerced && computedKeyHasSideEffects(prop, ctx)) {
        nestedInit = conditionalExpression(
          nullFirstGuardTest(ref()),
          memberExpression(ref(), valueLiteral(''), { computed: true }),
          nestedInit,
        );
      }
      if (!plan.assignment) receiverCoerced = true;
      // the nested plan carries the host's result flag, but only the host's own render yields a result
      const inner = renderNested({
        ...leaf,
        narrow: nested.repeatedRealm && leaf.narrow
          ? { ...leaf.narrow, realm: ref(), servesMissingOwner: nested.servesMissingOwner } : leaf.narrow,
        init: nestedInit,
        preserveResult: false,
      }, nestedInit);
      if (plan.assignment) assignments.push(inner.expression);
      else declarations.push(...inner.declarations);
    } else if (plan.retainedStatic && !plan.assignment && prop === plan.prop) {
      // The key observes the old binding; later siblings observe the initialized pure value.
      const target = droppedDefaultTarget(prop);
      if (plan.primaryPure?.kind !== 'global' && target.type === 'Identifier') noteStaticAlias?.(target.name, entry);
      const { prefix, tail } = peelNestedSequenceExpressions(prop.key);
      const keys = observableSequenceElements([...prefix, tail], ctx).map(embed);
      if (plan.readStaticSlots) keys.push(memberFromKeyName(ref(), plan.primaryKey));
      const read = identifier(injectImport(entry, hintName));
      declarations.push(plan.provenReceiver || receiverCoerced
        ? variableDeclarator(binding(prop, target, keys), keys.length ? sequenceExpression([...keys, read]) : read)
        : renderKeyedDestructureRead({ receiverName: refName, receiver: ref(), binding: binding(prop, target, keys), keys, read }).at(-1));
    } else if (!plan.assignment && prop === plan.prop && entry) {
      const defaulted = prop.value.type === 'AssignmentPattern';
      const target = defaulted ? prop.value.left : prop.value;
      // The guarded plan owns the static branch and its instance or native fallback.
      let read = plan.narrow
        ? renderCtorIdentityNarrow(plan.narrow, memberFromKeyName(ref(), plan.primaryKey), { injectImport, spellRecv: ref })
        : instanceRead(ref());
      if (defaulted) {
        const memo = mintDeclaredRef();
        read = renderDefaultGuard({
          assignedRef: identifier(memo),
          call: read,
          reread: identifier(memo),
          defaultValue: embed(prop.value.right),
          defaultPattern: prop.value,
          defaultName: target.name,
        });
      }
      const { prefix, tail } = peelNestedSequenceExpressions(prop.key);
      const keyEffects = prop.computed
        ? observableSequenceElements([...prefix, tail], ctx, { preserveSourceReads: plan.keepKeyReads }).map(embed) : [];
      // Source key reads can throw even without side effects; they follow the receiver
      // coercion and precede the dispatch, including a later binding in its TDZ.
      declarations.push(keyEffects.length ? renderKeyedDestructureRead({
        receiverName: refName,
        receiver: ref(),
        binding: binding(prop, target, keyEffects),
        keys: keyEffects,
        read,
        proven: plan.receiverNeverNullish || receiverCoerced,
      }).at(-1) : variableDeclarator(binding(prop, target), read));
      receiverCoerced = true;
    } else if (plan.assignment && prop === plan.prop) {
      const defaulted = prop.value.type === 'AssignmentPattern';
      const target = plan.retainedStatic && !plan.narrow ? droppedDefaultTarget(prop) : patternSlotTarget(prop.value);
      if (plan.retainedStatic && plan.primaryPure?.kind !== 'global' && target.type === 'Identifier') {
        noteStaticAlias?.(target.name, entry);
      }
      // The guarded plan owns the static branch and its instance or native fallback.
      let read = plan.narrow ? renderCtorIdentityNarrow(
        plan.narrow,
        memberFromKeyName(ref(), plan.primaryKey),
        { injectImport, spellRecv: ref },
      )
        : plan.retainedStatic ? identifier(injectImport(entry, hintName)) : instanceRead(ref());
      if (defaulted && (!plan.retainedStatic || plan.narrow)) {
        const memo = mintDeclaredRef();
        read = renderDefaultGuard({
          assignedRef: identifier(memo),
          call: read,
          reread: identifier(memo),
          defaultValue: embed(prop.value.right),
          defaultPattern: prop.value,
          defaultName: target.name,
        });
      }
      const { prefix, tail } = peelNestedSequenceExpressions(prop.key);
      const keyEffects = prop.computed
        ? observableSequenceElements([...prefix, tail], ctx, { preserveSourceReads: plan.keepKeyReads }).map(embed) : [];
      // The iterator lookup rejects null before a simple binding is written.
      // An effectful key or a member target still needs the earlier check.
      if (entry === 'get-iterator-method' && !plan.narrow && !plan.retainedStatic && !keyEffects.length
        && unwrapRuntimeExpr(prop.value)?.type === 'Identifier' && plan.pattern.properties.length === 1) receiverCoerced = true;
      const write = assignmentExpression('=', binding(prop, target, keyEffects), read);
      assignments.push(keyEffects.length ? sequenceExpression([...keyEffects, write]) : write);
    } else if (plan.siblingStatics?.has(prop)) {
      // A direct polyfill drops the dead default; a guarded native fallback keeps it.
      const { entry: siblingEntry, hint, native, key, narrow } = plan.siblingStatics.get(prop);
      const target = narrow ? patternSlotTarget(prop.value) : droppedDefaultTarget(prop);
      if (!native && !narrow && target.type === 'Identifier') noteStaticAlias?.(target.name, siblingEntry);
      const raw = narrow || native ? memberFromKeyName(ref(), key) : null;
      let read = narrow ? renderCtorIdentityNarrow(narrow, raw, { injectImport, spellRecv: ref })
        : native ? raw : identifier(injectImport(siblingEntry, hint));
      if (narrow && prop.value.type === 'AssignmentPattern') {
        const memo = mintDeclaredRef();
        read = renderDefaultGuard({
          assignedRef: identifier(memo),
          call: read,
          reread: identifier(memo),
          defaultValue: embed(prop.value.right),
          defaultPattern: prop.value,
          defaultName: target.name,
        });
      }
      // the read is gone, the key's own effects are not: they ran where the source spelled them
      const { prefix: siblingPrefix, tail: siblingTail } = peelNestedSequenceExpressions(prop.key);
      const siblingKeyEffects = prop.computed
        ? observableSequenceElements([...siblingPrefix, siblingTail], ctx).map(embed) : [];
      if (plan.readStaticSlots && !native && !narrow) siblingKeyEffects.push(memberFromKeyName(ref(), key));
      if (plan.assignment) {
        const siblingWrite = assignmentExpression('=', binding(prop, target, siblingKeyEffects), read);
        assignments.push(siblingKeyEffects.length
          ? sequenceExpression([...siblingKeyEffects, siblingWrite]) : siblingWrite);
      } else {
        const dest = binding(prop, target, siblingKeyEffects);
        declarations.push(siblingKeyEffects.length ? renderKeyedDestructureRead({
          receiverName: refName,
          receiver: ref(),
          binding: dest,
          keys: siblingKeyEffects,
          read,
          proven: plan.provenReceiver || receiverCoerced,
        }).at(-1) : variableDeclarator(dest, read));
        if (siblingKeyEffects.length || narrow || native) receiverCoerced = true;
      }
    } else {
      let native = prop;
      if (capturedKey) {
        // A computed key can coerce an object or yield a symbol. Get the property key
        // once, at its original position, and exclude that same value from the rest.
        const ownKeys = restMethod('Reflect', 'ownKeys', 'reflect/own-keys');
        const single = objectExpression([objectProperty(embed(prop.key), valueLiteral(0), { computed: true })]);
        const actual = memberExpression(callExpression(ownKeys, [single]), valueLiteral(0), { computed: true });
        native = { ...prop, computed: true, key: sourceNode(assignmentExpression('=', cloneNode(capturedKey), actual)) };
      }
      const residual = { ...plan.pattern, properties: [native] };
      if (isCapturedKeyedPattern(plan.pattern)) markCapturedKeyedPattern(residual);
      const source = capturedPatternSource(plan.pattern);
      if (source) markCapturedPatternSource(residual, source);
      const pattern = embed(residual);
      const ctor = plan.patchedSlots?.get(prop);
      const sourceRef = ctor ? identifier(injectImport(ctor.entry, ctor.hintName)) : ref();
      if (plan.assignment) assignments.push(assignmentExpression('=', pattern, sourceRef));
      else declarations.push(variableDeclarator(pattern, sourceRef));
      receiverCoerced = true;
    }
    if (restWrites && prop !== plan.rest) {
      const key = prop === plan.prop ? plan.primaryKey : plan.siblingStatics.get(prop).key;
      restWrites.set(prop, sequenceExpression([...assignments.splice(assignmentStart), valueLiteral(key)]));
      continue;
    }
    // A computed key rejects null before its effects. A plain member target is evaluated
    // first, so keep its native assignment ahead of the property read's null rejection.
    if (plan.assignment && prop.computed && !plan.provenReceiver && !receiverCoerced) {
      assignments.push(conditionalExpression(
        nullFirstGuardTest(ref()),
        memberExpression(ref(), valueLiteral(''), { computed: true }),
        sequenceExpression(assignments.splice(assignmentStart)),
      ));
    }
  }
  // the memo leads the rebuilt expression, so an effect the source ran AHEAD of the pattern runs
  // there, once, in the slot the source gave it - this render performs it and no channel may lift
  // it a second time. reading the bare tail instead would take the prefix out of the tree before
  // the walk reaches it, and the claims INSIDE it go out unrendered
  const readByClaims = receiverRead;
  if (plan.coerceReceiver && !plan.reuseReceiver) ref();
  const result = plan.assignment && plan.preserveResult !== false ? ref() : null;
  // ... and an init nothing reads and nothing coerces is owed only what discarding it runs - the discard
  // rescue the statement host lifts: its effects and a read only a getter answers, of a selection its left
  // decides the live left's (a TS wrapper leaves with the value it wraps)
  // A surviving pattern can still lose children to later claims. Keep its source
  // initializer so those claims recognize and place the prefix before their bindings;
  // a minted sequence would look like a completed receiver render and escape that lift.
  const coercedOnly = !plan.assignment && coerceReuse && declarations.length > 1;
  const discarded = (plan.assignment ? !receiverRead : coercedOnly) && plan.provenReceiver && ctx
    ? discardRescueNodesWithReads({ node: unwrapRuntimeExpr(plan.init), ...ctx }).map(embed) : null;
  if (coercedOnly && discarded) {
    declarations.shift();
    const [{ id, init: next }] = declarations;
    const spelled = next.type === 'SequenceExpression' ? next.expressions : [next];
    const target = hostSlotNode(id);
    if (discarded.length) declarations[0] = variableDeclarator(id, target?.type === 'Identifier' || target === plan.prop?.value
      ? sequenceExpression([...discarded, ...spelled]) : init);
  }
  // A fully consumed assignment still rejects a nullish source before writing its first target.
  const unreadInit = !readByClaims && !plan.provenReceiver && !plan.coerceReceiver
    ? assignmentExpression('=', objectPattern([]), init) : init;
  return plan.assignment ? {
    refName,
    expression: sequenceExpression([
      ...plan.receiverAlreadyEvaluated || plan.inlineReceiver ? [] : plan.reuseReceiver
        ? coerceReuse ? [assignmentExpression('=', objectPattern([]), init)] : prefixedReuse ? discarded ?? [init] : []
        : plan.receiverRef ? [] : refName ? [assignmentExpression('=', ref(), unreadInit)] : discarded ?? [unreadInit],
      ...plan.coerceReceiver && !plan.reuseReceiver ? [assignmentExpression('=', objectPattern([]), ref())] : [],
      ...assignments,
      ...result ? [result] : [],
    ]),
  } : { refName, declarations };
}

// --- the minifier-sequence split ---
// Collect only matching statement positions during the existing file census. Keep the source
// nodes and operands intact: directives and the other reducers still read the pristine tree.
// Read the host's declared slots: statement-shaped sidecars are not list members.
// The plan consumes this index without walking unrelated subtrees a second time.
export function minifierSequenceReducer() {
  const minifierSequences = [];
  return {
    types: ['SwitchCase', ...STATEMENT_LIST_HOST_TYPES, ...SINGLE_STATEMENT_SLOTS.keys()],
    visit(host) {
      const statements = statementListOf(host);
      if (statements) for (const statement of statements) {
        const expressions = getMinifierSequenceExpressions(statement);
        if (expressions) minifierSequences.push({ statements, statement, expressions });
      }
      const slots = SINGLE_STATEMENT_SLOTS.get(host.type);
      if (slots) for (const key of slots) {
        const statement = host[key];
        const expressions = getMinifierSequenceExpressions(statement);
        if (expressions) minifierSequences.push({ host, key, statement, expressions });
      }
    },
    result: () => ({ minifierSequences }),
  };
}

// `(prefixExpr, ..., ({pat} = R), ...);` collapses a destructure assignment into ANY slot of a
// statement-position SequenceExpression (a minified tail, comma-joined statements, nested
// sequences), a shape the destructure gates peel past only Paren+TS and so silently bail on. the
// plan lists every such statement with the products that replace it: one ExpressionStatement per
// operand, in source order. A script exposes the final operand's completion value.
// An operand that is itself a minifier sequence splits in the same plan,
// so the tree is walked once and no fixpoint over it is needed. each product carries its operand's
// own span - `start` / `end`, and the `loc` a parser gave it - so the products read as the
// author's own statements to everything that asks a STATEMENT where it stands: the entry
// detection, which takes a span-less statement for a sibling's synthesis and skips it (babel), and
// asks the opt-out gate of the entry statement whole (unplugin); the print's own margins. a claim
// inside a product is asked by its own node, spans or not. a statement-list member is
// planned with its list; an un-braced control-flow slot (`if (c) (eff(), ({ at } = src));`) holds
// ONE statement and is planned with its host and key, the binding bracing the slot around the
// products (a block around a sequence's operands declares nothing, so the added scope is
// unobservable). `embed` wraps each operand for the binding's dialect - `hostSlot` on babel,
// identity where the tree already is canonical ESTree. the surgery is the binding's: babel
// converts the products and inherits the replaced statement's attached comments, unplugin
// splices as is. the entries hold nodes, so a binding applies them by identity and reads a
// statement's index at apply time. Retired sequences, parens and quiet literals hand their comment
// objects to surviving products without changing source owners. `onDropLiteral` reports each
// discarded operand so a binding can distinguish a real deletion from regrouping live products.
// Bindings supply their census; standalone callers collect it here.
export function planMinifierSequenceSplit(root, { embed = node => node, census = null, onDropLiteral = null } = {}) {
  const { minifierSequences } = census ?? collectFileCensus(root, [minifierSequenceReducer()]);
  // Script evaluation exposes the last operand, including a literal in a nested sequence.
  function operandProducts(operand, keepValue, knownExpressions = null) {
    if (!keepValue && isQuietLiteralOperand(operand)) {
      onDropLiteral?.();
      return [];
    }
    const nested = knownExpressions ?? getMinifierSequenceExpressions(expressionStatement(operand));
    if (nested) {
      const groups = nested.map((value, index) => operandProducts(value, keepValue && index === nested.length - 1));
      const products = groups.flat();
      let previous;
      for (const [index, group] of groups.entries()) {
        if (group.length) {
          previous = group.at(-1);
          continue;
        }
        // Removed literals keep their trivia beside the nearest surviving operand.
        const product = previous ?? products[0];
        const key = previous ? 'trailingComments' : 'leadingComments';
        for (let source = nested[index]; source; source = source.expression) {
          if (source.leadingComments?.length) (product[key] ??= []).push(...source.leadingComments);
          if (source.trailingComments?.length) (product[key] ??= []).push(...source.trailingComments);
        }
      }
      // Retired sequence containers keep their comments on their first and last products.
      for (let source = operand; source; source = source.expression) {
        if (source.leadingComments?.length) (products[0].leadingComments ??= []).push(...source.leadingComments);
        if (source.trailingComments?.length) (products.at(-1).trailingComments ??= []).push(...source.trailingComments);
        if (source.type === 'SequenceExpression') break;
      }
      return products;
    }
    // A retained string can become the first statement when an entry import disappears.
    const product = expressionStatement(keepValue && typeof unwrapRuntimeExpr(operand)?.value === 'string'
      ? sequenceExpression([valueLiteral(0), embed(operand)]) : embed(operand));
    product.start = operand.start;
    product.end = operand.end;
    product.loc = operand.loc;
    return [product];
  }
  return minifierSequences.map(({ expressions, ...position }) => ({
    ...position,
    products: operandProducts(position.statement.expression, root.sourceType === 'script', expressions),
  }));
}

// Apply the planned list edits together. Keep the lists themselves live for their owners.
export function replaceSequenceStatements(replacements) {
  for (const [statements, edits] of replacements) {
    const original = statements.slice();
    statements.length = 0;
    for (const statement of original) {
      const products = edits.get(statement);
      if (products) for (const product of products) statements.push(product);
      else statements.push(statement);
    }
  }
}
